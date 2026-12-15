import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { parse } from 'acorn';

const evidence = JSON.parse(await readFile('audit/discovery-v1.json', 'utf8'));
const inputs = evidence.resources.filter(r => r.kind === 'script' && r.status === 200);
const safeName = name => typeof name === 'string' && /^[\w$.-]{1,100}$/.test(name) ? name : null;
const named = node => node?.type === 'Identifier' ? node.name : node?.type === 'MemberExpression' ? [named(node.object), node.computed ? safeName(node.property.value) : named(node.property)].filter(Boolean).join('.') : null;
const str = node => node?.type === 'Literal' && typeof node.value === 'string' ? node.value : null;
function collect(tree) {
  const functions=[], classes=[], globals=[], events={}, calls={}, selectors={}, imports=[], exports=[], counts={};
  const inc=(obj,k)=>{if(k && k.length <= 160 && !/[\r\n]/.test(k)) obj[k]=(obj[k]||0)+1};
  function walk(n, parent, scope=[]) {
    if (!n || typeof n !== 'object') return;
    if (Array.isArray(n)) {n.forEach(x=>walk(x,parent,scope));return;}
    if (typeof n.type !== 'string') return;
    inc(counts,n.type);
    let next=scope;
    if (/Function(?:Declaration|Expression)$/.test(n.type)||n.type==='ArrowFunctionExpression') {
      const name=n.id?.name || (parent?.type==='VariableDeclarator' ? named(parent.id) : parent?.type==='Property' || parent?.type==='MethodDefinition' ? named(parent.key) : parent?.type==='AssignmentExpression' ? named(parent.left) : null) || '(anonymous)';
      functions.push({name,scope:scope.join('/'),start:n.loc.start.line,end:n.loc.end.line,params:n.params.length,async:!!n.async});
      next=[...scope,name];
    }
    if(n.type==='ClassDeclaration'||n.type==='ClassExpression') classes.push({name:n.id?.name||'(anonymous)',start:n.loc.start.line,end:n.loc.end.line});
    if(n.type==='AssignmentExpression' && n.left?.type==='MemberExpression') {
      const key=named(n.left);
      if(key && /^(window|globalThis|self)\./.test(key)) globals.push({name:key,line:n.loc.start.line});
    }
    if(n.type==='CallExpression'||n.type==='NewExpression'){
      const key=named(n.callee);inc(calls,key);
      if(key && /\.(addEventListener|removeEventListener)$/.test(key)) inc(events,key.split('.').pop()+':'+str(n.arguments[0]));
      if(key && /\.(querySelector|querySelectorAll|getElementById|closest|matches)$/.test(key)) {
        const s=str(n.arguments[0]); if(s && /^[\w#.\[\]="': >+~,*()-]+$/.test(s)) inc(selectors,s);
      }
    }
    if(n.type==='ImportDeclaration'||n.type==='ImportExpression') imports.push({type:n.type,source:str(n.source),line:n.loc.start.line});
    if(n.type.startsWith('Export')) exports.push({type:n.type,line:n.loc.start.line});
    for(const [k,v] of Object.entries(n)) if(!['loc','start','end','type'].includes(k)) walk(v,n,next);
  }
  walk(tree,null);
  const top=o=>Object.entries(o).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
  return {functions,classes,globals,events:top(events),calls:top(calls),selectors:top(selectors),imports,exports,counts};
}
const results=[];
for(const input of inputs){
  const res=await fetch(input.url,{redirect:'error',signal:AbortSignal.timeout(20000)});
  if(!res.ok) throw Error('HTTP '+res.status+' '+input.url);
  const bytes=Buffer.from(await res.arrayBuffer());
  const sha256=createHash('sha256').update(bytes).digest('hex');
  const source=bytes.toString('utf8');
  let tree, mode='script';
  try{tree=parse(source,{ecmaVersion:'latest',sourceType:mode,locations:true,allowHashBang:true});}
  catch(e){mode='module';tree=parse(source,{ecmaVersion:'latest',sourceType:mode,locations:true,allowHashBang:true});}
  results.push({url:input.url,sha256,baselineMatch:sha256===input.sha256,bytes:bytes.length,lines:source.split(/\r?\n/).length,mode,...collect(tree)});
}
await mkdir('evidence',{recursive:true});
await writeFile('evidence/ast-profile.json',JSON.stringify(results,null,2));
for(const r of results) {
  console.log(JSON.stringify({url:r.url,sha256:r.sha256,baselineMatch:r.baselineMatch,bytes:r.bytes,lines:r.lines,mode:r.mode,functionCount:r.functions.length,functions:r.functions.filter(f=>f.name!=='(anonymous)').slice(0,180),classes:r.classes,globals:r.globals,events:r.events,calls:r.calls.slice(0,35),selectors:r.selectors.slice(0,50),imports:r.imports,exports:r.exports,counts:r.counts}));
}
if(results.some(r=>!r.baselineMatch)) process.exitCode=2;
