import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {parse} from 'acorn';
import {analyze} from 'eslint-scope';
import {candidates} from '../../prototype/src/engines/lab/oracle-candidates.ts';
const baseline=JSON.parse(await readFile('audit/discovery-v1.json','utf8'));
const sha=b=>createHash('sha256').update(b).digest('hex');
const selected=new Set(['fnv','draws','saturate','smoothstep','seg','clamp','lerp','smooth','inout','easeOut','toLinear','toScreen8','toLab','spring','ring','roundedBox','stateAt','camera','eyes','blink','onGPU','onCPU']);
const callable=new Set(['fnv','saturate','smoothstep','seg','clamp','lerp','smooth','inout','easeOut','toLinear','toScreen8']);
const results=[], structures=[];
const fn=n=>['FunctionDeclaration','FunctionExpression','ArrowFunctionExpression'].includes(n?.type);
const walk=(n,cb,p=null)=>{if(!n||typeof n!=='object')return;if(Array.isArray(n)){n.forEach(x=>walk(x,cb,p));return;}if(!n.type)return;cb(n,p);for(const [k,v] of Object.entries(n))if(!['start','end','loc','range'].includes(k))walk(v,cb,n)};
const encode=v=>typeof v==='bigint'?{bigint:String(v)}:typeof v==='number'&&!Number.isFinite(v)?{number:String(v)}:v;
const same=(a,b)=>typeof a==='bigint'||typeof b==='bigint'?a===b:typeof a==='number'&&typeof b==='number'?(Object.is(a,b)||Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=1e-10*Math.max(1,Math.abs(a))):a===b;
for(const input of baseline.resources.filter(r=>r.kind==='script'&&r.status===200)){
 const response=await fetch(input.url,{redirect:'error',signal:AbortSignal.timeout(15000)});if(!response.ok)throw Error('HTTP '+response.status);
 const bytes=Buffer.from(await response.arrayBuffer());if(sha(bytes)!==input.sha256)throw Error('baseline changed '+input.url);
 const source=bytes.toString(),file=new URL(input.url).pathname.split('/').pop(),tree=parse(source,{ecmaVersion:2022,sourceType:'script',ranges:true,locations:true});
 const names=new Map(), funcs=[];
 walk(tree,(n,p)=>{if(fn(n)){const name=n.id?.name||(p?.type==='VariableDeclarator'?p.id.name:p?.type==='Property'?p.key.name:null)||'(anonymous)';names.set(n,name);if(selected.has(name))funcs.push(n)}});
 const manager=analyze(tree,{ecmaVersion:2022,sourceType:'script'});
 const refs=new Map(),declarations=new Map();
 for(const s of manager.scopes){for(const r of s.references)refs.set(r.identifier,r.resolved);for(const v of s.variables){for(const id of v.identifiers)declarations.set(id,v)}}
 for(const node of funcs){
  const name=names.get(node),params=node.params.map(p=>p.type==='Identifier'?p.name:p.type==='AssignmentPattern'&&p.left.type==='Identifier'?p.left.name:p.type);
  const entry={file,id:file+':'+node.start,name,line:node.loc.start.line,end:node.loc.end.line,params,bodyHash:sha(source.slice(node.body.start,node.body.end)),nodeKinds:{}};
  walk(node.body,n=>entry.nodeKinds[n.type]=(entry.nodeKinds[n.type]||0)+1);structures.push(entry);
  if(!callable.has(name))continue;
  let budget=0;
  const tick=()=>{if(++budget>6000)throw Error('budget exceeded')};
  const constants=new Set();
  const math={abs:Math.abs,min:Math.min,max:Math.max,pow:Math.pow,round:Math.round,floor:Math.floor,ceil:Math.ceil,sqrt:Math.sqrt,sign:Math.sign,trunc:Math.trunc};
  function lookup(n,env){
   const b=refs.get(n)||declarations.get(n);if(b&&env.has(b))return env.get(b);
   if(!b)throw Error('external identifier '+n.name);
   const d=b.defs[0];if(d?.type==='Variable'&&d.parent?.kind==='const'&&d.node.init&&!fn(d.node.init)){
    if(constants.has(b))throw Error('constant cycle');constants.add(b);try{return expr(d.node.init,env)}finally{constants.delete(b)}
   }throw Error('unsupported binding '+n.name)
  }
  const binary=(op,a,b)=>{switch(op){case '+':return a+b;case '-':return a-b;case '*':return a*b;case '/':return a/b;case '%':return a%b;case '**':if(typeof b==='bigint'&&b>64n)throw Error('large exponent');return a**b;case '&':return a&b;case '|':return a|b;case '^':return a^b;case '<<':if(b>128)throw Error('large shift');return a<<b;case '>>':return a>>b;case '>>>':return a>>>b;case '<':return a<b;case '<=':return a<=b;case '>':return a>b;case '>=':return a>=b;case '===':return a===b;case '!==':return a!==b;default:throw Error('operator '+op)}};
  function expr(n,env){
   tick();if(!n)throw Error('empty expression');
   if(n.type==='Literal'&&['number','bigint','string','boolean'].includes(typeof n.value))return n.value;
   if(n.type==='Identifier')return lookup(n,env);
   if(n.type==='UnaryExpression'){const a=expr(n.argument,env);if(n.operator==='+')return +a;if(n.operator==='-')return -a;if(n.operator==='!')return !a;if(n.operator==='~')return ~a}
   if(n.type==='BinaryExpression')return binary(n.operator,expr(n.left,env),expr(n.right,env));
   if(n.type==='LogicalExpression'){const a=expr(n.left,env);if(n.operator==='&&')return a&&expr(n.right,env);if(n.operator==='||')return a||expr(n.right,env);if(n.operator==='??')return a??expr(n.right,env)}
   if(n.type==='ConditionalExpression')return expr(n.test,env)?expr(n.consequent,env):expr(n.alternate,env);
   if(n.type==='AssignmentExpression'&&n.left.type==='Identifier'){
    const b=refs.get(n.left);if(!env.has(b))throw Error('nonlocal write');const value=expr(n.right,env);const v=n.operator==='='?value:binary(n.operator.slice(0,-1),env.get(b),value);env.set(b,v);return v;
   }
   if(n.type==='UpdateExpression'&&n.argument.type==='Identifier'){const b=refs.get(n.argument);if(!env.has(b))throw Error('nonlocal update');const old=env.get(b),v=old+(n.operator==='++'?1:-1);env.set(b,v);return n.prefix?v:old}
   if(n.type==='MemberExpression'&&!n.computed&&n.property.name==='length'){const a=expr(n.object,env);if(typeof a==='string')return a.length}
   if(n.type==='NewExpression'&&n.callee.type==='Identifier'&&n.callee.name==='TextEncoder'&&!refs.get(n.callee)&&n.arguments.length===0)return new TextEncoder();
   if(n.type==='CallExpression'){
    const args=n.arguments.map(a=>expr(a,env));const c=n.callee;
    if(c.type==='Identifier'){
     const b=refs.get(c);
     if(!b){if(c.name==='String')return String(args[0]);if(c.name==='Number')return Number(args[0]);if(c.name==='BigInt')return BigInt(args[0]);}
     const d=b?.defs[0],target=fn(d?.node)?d.node:d?.node?.init;
     if(fn(target)&&callable.has(names.get(target)))return invoke(target,args);
    }
    if(c.type==='MemberExpression'&&!c.computed){
     const prop=c.property.name;
     if(c.object.type==='Identifier'&&!refs.get(c.object)){
      if(c.object.name==='Math'&&Object.hasOwn(math,prop))return math[prop](...args);
      if(c.object.name==='BigInt'&&prop==='asUintN'&&args[0]>=0&&args[0]<=128)return BigInt.asUintN(...args);
     }
     const value=expr(c.object,env);if(typeof value==='string'&&['charCodeAt','codePointAt'].includes(prop))return value[prop](...args);if(value instanceof TextEncoder&&prop==='encode'&&typeof args[0]==='string'&&args[0].length<=128)return value.encode(args[0]);
    }
   }
   throw Error('unsupported '+n.type)
  }
  function declare(n,env){for(const d of n.declarations){if(d.id.type!=='Identifier')throw Error('destructure');env.set(declarations.get(d.id),d.init?expr(d.init,env):undefined)}}
  function stmt(n,env){
   tick();
   if(n.type==='BlockStatement'){for(const s of n.body){const r=stmt(s,env);if(r?.returned)return r}return}
   if(n.type==='ReturnStatement')return {returned:true,value:expr(n.argument,env)};
   if(n.type==='VariableDeclaration'){declare(n,env);return}
   if(n.type==='ExpressionStatement'){expr(n.expression,env);return}
   if(n.type==='IfStatement'){if(expr(n.test,env))return stmt(n.consequent,env);if(n.alternate)return stmt(n.alternate,env);return}
   if(n.type==='ForOfStatement'&&n.left.type==='VariableDeclaration'&&n.left.declarations.length===1){
    const v=expr(n.right,env);if((typeof v!=='string'&&!(v instanceof Uint8Array))||v.length>512)throw Error('unsupported iterable');
    const b=declarations.get(n.left.declarations[0].id);for(const ch of v){env.set(b,ch);const r=stmt(n.body,env);if(r?.returned)return r}return
   }
   if(n.type==='ForStatement'){if(n.init?.type==='VariableDeclaration')declare(n.init,env);else if(n.init)expr(n.init,env);for(let i=0;i<256;i++){if(n.test&&!expr(n.test,env))return;const r=stmt(n.body,env);if(r?.returned)return r;if(n.update)expr(n.update,env)}throw Error('loop cap')}
   throw Error('unsupported statement '+n.type)
  }
  function invoke(target,args){tick();const env=new Map();target.params.forEach((p,i)=>{const id=p.type==='AssignmentPattern'?p.left:p;if(id.type!=='Identifier')throw Error('parameter');env.set(declarations.get(id),args[i]===undefined&&p.type==='AssignmentPattern'?expr(p.right,env):args[i])});return target.body.type==='BlockStatement'?stmt(target.body,env)?.value:expr(target.body,env)}
  const grid=[-2,-1,-.25,0,.0031308,.04045,.125,.25,.5,.75,1,1.25,2,128,255];
  let inputs;
  if(name==='fnv')inputs=['','a','abc','HOY','Toshkent','é','😀','a😀b','123','Z'].map(s=>[s]);
  else if(node.params.length>=1&&node.params.length<=3){inputs=[[]];for(const p of node.params)inputs=inputs.flatMap(a=>grid.map(x=>[...a,x]))}else{results.push({...entry,status:'HOLD',reason:'arity'});continue}
  const samples=[];let rejected=0,reason=null;
  for(const a of inputs){budget=0;try{const value=invoke(node,a);if(typeof value==='number'||typeof value==='bigint'||typeof value==='string')samples.push({args:a,value});else rejected++}catch(e){rejected++;reason=String(e.message);}}
  const comparisons=(candidates[name]||[]).map(c=>{let matches=0;const mismatch=[];for(const s of samples){let actual;try{actual=c.fn(...s.args)}catch{}if(same(s.value,actual))matches++;else if(mismatch.length<3)mismatch.push({args:s.args,expected:encode(s.value),actual:encode(actual)})}return {candidate:c.id,matches,total:samples.length,status:samples.length===inputs.length&&matches===samples.length?'PASS_SAMPLED':'HOLD',mismatch}});
  results.push({...entry,status:comparisons.some(c=>c.status==='PASS_SAMPLED')?'PASS_SAMPLED':'HOLD',attempted:inputs.length,valid:samples.length,rejected,reason,comparisons,examples:samples.slice(0,10).map(s=>({...s,value:encode(s.value)}))});
 }
}
await mkdir('evidence/v3',{recursive:true});await writeFile('evidence/v3/pure-oracle.json',JSON.stringify({structures,results},null,2));console.log('V3_ORACLE '+JSON.stringify({structures,results}));
