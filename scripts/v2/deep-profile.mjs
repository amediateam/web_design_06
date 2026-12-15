import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {parse} from 'acorn';
import {analyze} from 'eslint-scope';
import postcss from 'postcss';
import * as cheerio from 'cheerio';
const baseline=JSON.parse(await readFile('audit/discovery-v1.json','utf8'));
const sha=b=>createHash('sha256').update(b).digest('hex');
const origin='https://gethoy.app';
const out='evidence/v2';
await mkdir(out,{recursive:true});
const resources=[], functions=[], scopes=[], bindings=[], references=[], edges=[], calls=[], gpu=[], lifecycle=[], shaders=[], tracks=[], styles=[], media=[], documents=[], oracle=[];
const raw=new Map();
const name=n=>n?.type==='Identifier'?n.name:n?.type==='MemberExpression'?[name(n.object),n.computed?(n.property.type==='Literal'?String(n.property.value):'[dynamic]'):name(n.property)].filter(Boolean).join('.'):null;
const fn=n=>['ArrowFunctionExpression','FunctionExpression','FunctionDeclaration'].includes(n?.type);
const walk=(n,cb,p=null)=>{if(!n||typeof n!=='object')return;if(Array.isArray(n)){n.forEach(x=>walk(x,cb,p));return;}if(!n.type)return;cb(n,p);for(const [k,v] of Object.entries(n))if(!['loc','range','start','end','parent'].includes(k))walk(v,cb,n)};
const clean=x=>typeof x==='string'&&x.length<200&&!/[\r\n]/.test(x)?x:null;
function asset(base,ref,kind){
 if(!ref||ref.startsWith('#')||/^(data:|blob:|mailto:|tel:|javascript:)/i.test(ref))return;
 try{const u=new URL(ref,base);u.hash='';if(!['http:','https:'].includes(u.protocol))return;media.push({parent:base,url:u.href,kind,sameOrigin:u.origin===origin});}catch{}
}
for(const r of baseline.resources.filter(r=>r.status===200)){
 const response=await fetch(r.url,{signal:AbortSignal.timeout(20000),redirect:'follow'});
 if(!response.ok||new URL(response.url).origin!==origin)throw Error('Unexpected response '+r.url);
 const b=Buffer.from(await response.arrayBuffer());const digest=sha(b);
 resources.push({url:r.url,bytes:b.length,sha256:digest,match:digest===r.sha256,final:response.url});
 raw.set(r.url,b.toString('utf8'));
}
const confirmed=resources.filter(x=>x.match);
for(const r of baseline.resources.filter(r=>r.kind==='script'&&r.status===200)){
 const file=new URL(r.url).pathname.split('/').pop(), source=raw.get(r.url);
 const tree=parse(source,{ecmaVersion:2022,sourceType:'script',locations:true,ranges:true});
 const parents=new Map(), nodes=new Map(), functionIds=new Map(), nodeFunction=new Map();
 walk(tree,(n,p)=>{parents.set(n,p);nodes.set(n.start+':'+n.end,n);if(fn(n)){
  const label=n.id?.name||(p?.type==='VariableDeclarator'?name(p.id):p?.type==='Property'||p?.type==='MethodDefinition'?name(p.key):p?.type==='AssignmentExpression'?name(p.left):null)||'(anonymous)';
  const id=file+':'+n.start;functionIds.set(n,id);
  functions.push({id,file,name:label,start:n.loc.start.line,end:n.loc.end.line,bytes:n.end-n.start,params:n.params.length,bodyHash:sha(source.slice(n.body.start,n.body.end)),async:!!n.async});
 }});
 function owner(n){for(let p=n;p;p=parents.get(p)){if(functionIds.has(p))return functionIds.get(p)}return file+':program'}
 const manager=analyze(tree,{ecmaVersion:2022,sourceType:'script',optimistic:false,ignoreEval:false});
 const scopeIds=new Map(manager.scopes.map((s,i)=>[s,file+':scope:'+i]));
 const variableIds=new Map();
 for(const s of manager.scopes){
  scopes.push({id:scopeIds.get(s),file,type:s.type,parent:scopeIds.get(s.upper)||null,owner:owner(s.block)});
  for(const v of s.variables){
   const id=scopeIds.get(s)+':'+v.name;variableIds.set(v,id);
   const targets=[];
   for(const d of v.defs){if(fn(d.node))targets.push(functionIds.get(d.node));else if(fn(d.node?.init))targets.push(functionIds.get(d.node.init));}
   bindings.push({id,scope:scopeIds.get(s),name:v.name,defs:v.defs.map(d=>({type:d.type,line:d.name?.loc?.start.line??null})),targets:targets.filter(Boolean)});
  }
 }
 const refByNode=new Map(), bindById=new Map(bindings.map(b=>[b.id,b]));
 for(const s of manager.scopes)for(const ref of s.references){
  const b=variableIds.get(ref.resolved)||null;const id=file+':ref:'+ref.identifier.start;refByNode.set(ref.identifier,b);
  references.push({id,file,scope:scopeIds.get(s),owner:owner(ref.identifier),name:ref.identifier.name,line:ref.identifier.loc.start.line,binding:b,read:ref.isRead(),write:ref.isWrite()});
  if(b)edges.push({from:owner(ref.identifier),to:b,type:ref.isWrite()?'write':'read'});
 }
 walk(tree,(n,p)=>{
  if(n.type==='CallExpression'||n.type==='NewExpression'){
   const label=name(n.callee)||'(computed)';
   const binding=n.callee.type==='Identifier'?refByNode.get(n.callee):null;
   const candidates=bindById.get(binding)?.targets||[];
   const entry={file,from:owner(n),line:n.loc.start.line,label,binding:binding||null,candidates,kind:candidates.length?'lexical-candidate':n.callee.type==='MemberExpression'?'member-unresolved':'unresolved'};
   calls.push(entry);for(const to of candidates)edges.push({from:entry.from,to,type:'call-candidate'});
   if(/(?:getContext|createShader|shaderSource|compileShader|linkProgram|uniform|drawArrays|drawElements|createBuffer|deleteBuffer|deleteProgram|deleteShader)/i.test(label))gpu.push(entry);
   if(/(?:requestAnimationFrame|cancelAnimationFrame|setTimeout|clearTimeout|setInterval|clearInterval|addEventListener|removeEventListener|ResizeObserver|IntersectionObserver)/.test(label))lifecycle.push({...entry,event:clean(n.arguments[0]?.value)});
  }
  if(n.type==='Literal'||n.type==='TemplateLiteral'){
   const val=n.type==='Literal'?n.value:n.expressions.length===0?n.quasis[0]?.value.cooked:null;
   if(typeof val==='string'&&/\bvoid\s+main\s*\(/.test(val)&&/\b(gl_Position|gl_FragColor|uniform|precision)\b/.test(val)){
    shaders.push({file,line:n.loc.start.line,sha256:sha(val),chars:val.length,uniforms:[...val.matchAll(/\buniform\s+(\w+)\s+(\w+)/g)].map(m=>({type:m[1],name:m[2]}))});
   }
   if(typeof val==='string'&&/^(?:\/assets\/|\.\/assets\/)/.test(val))asset(r.url,val,'js-literal');
  }
 });
 for(const f of functions.filter(f=>f.file===file&&/Track$|^stateAt$|^sampled$|^spring$|^camera$|^frame$|^tick$/.test(f.name)))tracks.push(f);
 // Restricted numeric oracle: parse a single expression only; never execute fetched code.
 const allowedNames=new Set(['clamp','lerp','smooth','smoothstep','saturate','easeOut','inout']);
 for(const [n,id] of functionIds){
  const f=functions.find(f=>f.id===id);if(!allowedNames.has(f.name)||n.params.some(p=>p.type!=='Identifier'))continue;
  const expr=n.body.type==='BlockStatement'&&n.body.body.length===1&&n.body.body[0].type==='ReturnStatement'?n.body.body[0].argument:n.body.type!=='BlockStatement'?n.body:null;
  if(!expr)continue;
  const params=n.params.map(p=>p.name);
  const ops=new Set(['+','-','*','/','%','**','<','<=','>','>=','===','!==']);
  function evaluate(e,env){
   if(e.type==='Literal'&&typeof e.value==='number')return e.value;
   if(e.type==='Identifier'&&Object.hasOwn(env,e.name))return env[e.name];
   if(e.type==='UnaryExpression'&&['+','-'].includes(e.operator)){const a=evaluate(e.argument,env);return e.operator==='-'?-a:+a;}
   if(e.type==='BinaryExpression'&&ops.has(e.operator)){
    const a=evaluate(e.left,env),b=evaluate(e.right,env);
    switch(e.operator){case '+':return a+b;case '-':return a-b;case '*':return a*b;case '/':return a/b;case '%':return a%b;case '**':return a**b;case '<':return a<b;case '<=':return a<=b;case '>':return a>b;case '>=':return a>=b;case '===':return a===b;case '!==':return a!==b;}
   }
   if(e.type==='ConditionalExpression')return evaluate(e.test,env)?evaluate(e.consequent,env):evaluate(e.alternate,env);
   if(e.type==='CallExpression'&&['Math.min','Math.max','Math.abs','Math.pow'].includes(name(e.callee)))return ({'Math.min':Math.min,'Math.max':Math.max,'Math.abs':Math.abs,'Math.pow':Math.pow})[name(e.callee)](...e.arguments.map(a=>evaluate(a,env)));
   throw Error('unsupported '+e.type);
  }
  try{
   const grid=[-2,-1,-0.25,0,0.125,0.25,0.5,0.75,1,1.25,2];
   if(params.length<1||params.length>3)continue;
   let args=[[]];for(const p of params)args=args.flatMap(a=>grid.map(v=>[...a,v]));
   const samples=args.map(a=>({args:a,value:evaluate(expr,Object.fromEntries(params.map((p,i)=>[p,a[i]])))})).filter(x=>typeof x.value==='number'&&Number.isFinite(x.value));
   oracle.push({id,file,name:f.name,params,bodyHash:f.bodyHash,samples});
  }catch(e){oracle.push({id,file,name:f.name,params,bodyHash:f.bodyHash,hold:String(e.message)});}
 }
}
for(const r of baseline.resources.filter(r=>r.kind==='page'&&r.status===200)){
 const $=cheerio.load(raw.get(r.url));const base=r.final_url;
 documents.push({url:r.url,final:base,sections:$('section').length,inlineSvg:$('svg').length,svgPaths:$('svg path').length,canvases:$('canvas').length,images:$('img').length,videos:$('video').length,ids:$('[id]').length,scriptCount:$('script').length});
 $('img,source,video,audio,track,script,link,svg use,image').each((_,el)=>{for(const attr of ['src','href','xlink:href','poster'])asset(base,$(el).attr(attr),el.tagName+':'+attr);for(const chunk of ($(el).attr('srcset')||'').split(','))asset(base,chunk.trim().split(/\s+/)[0],'srcset')});
}
for(const r of baseline.resources.filter(r=>r.kind==='link'&&r.status===200)){
 const root=postcss.parse(raw.get(r.url));let rules=0,declarations=0;const at={},properties={},custom=new Set(),breakpoints=[];
 root.walkRules(()=>rules++);root.walkAtRules(a=>{at[a.name]=(at[a.name]||0)+1;if(a.name==='media')breakpoints.push(a.params)});
 root.walkDecls(d=>{declarations++;properties[d.prop]=(properties[d.prop]||0)+1;if(d.prop.startsWith('--'))custom.add(d.prop);for(const m of d.value.matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/g))asset(r.url,m[1],'css-url')});
 styles.push({url:r.url,rules,declarations,at,properties,custom:[...custom],breakpoints});
}
const uniqueMedia=[...new Map(media.map(m=>[m.parent+'|'+m.url+'|'+m.kind,m])).values()];
const result={resources,functions,scopes,bindings,references,edges,calls,gpu,lifecycle,shaders,tracks,styles,media:uniqueMedia,documents,oracle};
await writeFile(out+'/deep-profile.json',JSON.stringify(result,null,2));
const summary={resources:resources.map(r=>({url:r.url,match:r.match,bytes:r.bytes})),counts:Object.fromEntries(Object.entries(result).map(([k,v])=>[k,v.length])),resolvedCalls:calls.filter(c=>c.candidates.length).length,unresolvedRefs:references.filter(r=>!r.binding).length,shaderMetadata:shaders,tracks:tracks.map(({name,file,start,end})=>({name,file,start,end})),documents,styles:styles.map(({url,rules,declarations,at,custom,breakpoints})=>({url,rules,declarations,at,customCount:custom.length,breakpoints})),assetUnique:new Set(uniqueMedia.map(x=>x.url)).size,oracle:oracle.map(({id,name,file,params,samples,hold})=>({id,name,file,params,count:samples?.length||0,hold,examples:samples?.filter(s=>s.args.every(x=>[0,0.25,0.5,1].includes(x))).slice(0,12)}))};
console.log('V2_PROFILE '+JSON.stringify(summary));
if(resources.some(r=>!r.match)||functions.length!==345)process.exitCode=2;
