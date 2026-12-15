import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import * as accepted from '../../prototype/src/engines/accepted/index.ts';
import {candidates} from '../../prototype/src/engines/lab/oracle-candidates.ts';
import {atObservedKey,interpolateRect} from '../../prototype/src/engines/lab/v4/timeline.ts';
import {roundedBoxSdf,ringCoverage,circlePath} from '../../prototype/src/engines/lab/v4/geometry.ts';
import {createFixtureDraws,fixturePalette} from '../../prototype/src/engines/lab/v4/prng.ts';
const json=async path=>JSON.parse(await readFile(path,'utf8'));
const manifest=await json('audit/v3/verified-algorithms.json');
const pure=await json('audit/v3/pure-final.json');
const runtime=await json('audit/v3/runtime-final.json');
const profile=await json('audit/v2/profile-final.json');
const fn={fnv:accepted.faceSeed,smoothstep:accepted.edgeSmoothstep,seg:accepted.segment,saturate:accepted.saturate,clamp:accepted.clamp,lerp:accepted.lerp,smooth:accepted.smooth,inout:accepted.inout,easeOut:accepted.easeOut,toLinear:accepted.toLinear,toScreen8:accepted.toScreen8};
const decode=x=>x&&typeof x==='object'?Object.hasOwn(x,'bigint')?BigInt(x.bigint):Object.hasOwn(x,'number')?Number(x.number):x:x;
const equal=(a,b)=>Object.is(a,b)||(typeof a==='number'&&typeof b==='number'&&Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=1e-10*Math.max(1,Math.abs(a)));
const archived=[], consistency=[], fixture=[], evidence=[], tracks=[], geometry=[];
for(const v of manifest.verified){
 const p=pure.results.find(r=>r.id===v.sourceId&&r.bodyHash===v.bodyHash);
 assert(p,'missing original sample '+v.sourceId);
 const prior=p.comparisons.find(c=>c.candidate===v.candidate&&c.status==='PASS_SAMPLED');
 assert(prior&&prior.matches===v.matches&&prior.total===v.total);
 for(const s of p.examples)archived.push({id:v.sourceId,args:s.args,expected:s.value,pass:equal(fn[v.name](...s.args),decode(s.value))});
 // Check parity with previous accepted implementation, NOT a new original comparison.
 const old=candidates[v.name].find(c=>c.id===v.candidate).fn;
 const grid=[-3,-1,-.25,0,.0031308,.04045,.125,.25,.5,.75,1,1.5,3,128,255];
 let inputs=v.name==='fnv'?['','a','abc','HOY','Toshkent','é','😀','a😀b','123','Z','Ўзбекистон','\u0000','e\u0301','\ud800'].map(x=>[x]):[[]];
 if(v.name!=='fnv')for(let i=0;i<p.params.length;i++)inputs=inputs.flatMap(a=>grid.map(x=>[...a,x]));
 let matches=0;for(const args of inputs)if(equal(fn[v.name](...args),old(...args)))matches++;
 consistency.push({id:v.sourceId,name:v.name,matches,total:inputs.length,pass:matches===inputs.length});
}
const heightByWidth={1440:900,390:844};
for(const row of runtime.runtime){
 for(let ci=0;ci<2;ci++){
  const keys=row.samples.map(s=>({scrollY:s.y,scrollHeight:s.scrollHeight,rect:s.canvases[ci].rect,bitmap:[s.canvases[ci].width,s.canvases[ci].height],context:s.canvases[ci].context}));
  for(const k of keys){const hit=atObservedKey(keys,k.scrollY);evidence.push({width:row.width,reduced:row.reduced,forcedCpu:row.forcedCpu,canvas:ci,scrollY:k.scrollY,scrollHeight:k.scrollHeight,rect:k.rect,bitmap:k.bitmap,context:k.context,pass:hit===k});}
  assert.equal(atObservedKey(keys,-1),null);
  assert.equal(keys[0].scrollY,0);assert.equal(keys.at(-1).scrollY,keys.at(-1).scrollHeight-heightByWidth[row.width]);
  if(row.reduced)assert(keys.every(k=>k.rect.every(x=>x===0)&&k.context===null));
  else if(ci===1)assert(keys.every(k=>k.context===(row.forcedCpu?'2d':'webgl')));
 }
}
for(const width of [1440,390])for(const reduced of [true,false]){
 const gpu=runtime.runtime.find(r=>r.width===width&&r.reduced===reduced&&!r.forcedCpu),cpu=runtime.runtime.find(r=>r.width===width&&r.reduced===reduced&&r.forcedCpu);
 for(let i=0;i<gpu.samples.length;i++)for(let ci=0;ci<2;ci++){
  const g=gpu.samples[i].canvases[ci],c=cpu.samples[i].canvases[ci],delta=g.rect.map((x,k)=>Math.round((x-c.rect[k])*100)/100);
  geometry.push({width,reduced,index:i,scrollY:gpu.samples[i].y,canvas:ci,gpu:g.rect,cpu:c.rect,delta,maxAbs:Math.max(...delta.map(Math.abs)),bitmapEqual:g.width===c.width&&g.height===c.height});
 }
}
for(const t of profile.tracks){
 const s=pure.structures.find(s=>s.file===t.file&&s.name===t.name&&s.line===t.start);
 tracks.push({...t,bodyHash:s?.bodyHash??null,parameterNames:s?.params??null,gate:'HOLD_ORIGINAL_BEHAVIOR'});
}
function check(name,pass){fixture.push({name,pass:!!pass});}
for(const seed of ['abc','HOY','é','😀','Toshkent']){
 const a=createFixtureDraws(seed),b=createFixtureDraws(seed);
 for(let i=0;i<64;i++){const x=a(),y=b();check('fixture PRNG '+seed+' '+i,x===y&&x>=0&&x<1);}
 check('fixture palette '+seed,['#123','#456','#789'].includes(fixturePalette(seed,['#123','#456','#789'])));
}
for(const x of [-12,-5,0,5,12])for(const y of [-8,0,8]){
 check('SDF symmetry '+x+','+y,roundedBoxSdf(x,y,10,8,2)===roundedBoxSdf(-x,-y,10,8,2));
}
check('SDF center inside',roundedBoxSdf(0,0,10,8,2)<0);
check('SDF edge',roundedBoxSdf(10,0,10,8,2)===0);
check('SDF outside',roundedBoxSdf(11,0,10,8,2)>0);
check('ring center',ringCoverage(3,3,2)===1);check('ring outside',ringCoverage(7,3,2)===0);
check('circle path',circlePath(10,10,5)==='M 5 10 A 5 5 0 1 0 15 10 A 5 5 0 1 0 5 10 Z');
check('rect interpolation midpoint',JSON.stringify(interpolateRect([0,0,10,10],[2,4,20,30],.5))===JSON.stringify([1,2,15,20]));
const summary={archived:{passed:archived.filter(x=>x.pass).length,total:archived.length},consistency:{passed:consistency.reduce((s,x)=>s+x.matches,0),total:consistency.reduce((s,x)=>s+x.total,0),algorithms:consistency.length},fixture:{passed:fixture.filter(x=>x.pass).length,total:fixture.length},geometry:{observations:evidence.length,paired:geometry.length,exact:geometry.filter(x=>x.maxAbs===0).length,bitmapEqual:geometry.filter(x=>x.bitmapEqual).length,maxDelta:Math.max(...geometry.map(x=>x.maxAbs)),largest:geometry.filter(x=>x.maxAbs>0).sort((a,b)=>b.maxAbs-a.maxAbs).slice(0,6)},tracks:tracks.length,shaderMetadata:profile.shaderMetadata,priorComparisons:manifest.comparisons,productionRequests:0};
await mkdir('evidence/v4',{recursive:true});
await writeFile('evidence/v4/replay.json',JSON.stringify({summary,archived,consistency,fixture,evidence,geometry,tracks},null,2));
console.log('V4_REPLAY '+JSON.stringify(summary));
if([...archived,...consistency,...fixture,...evidence].some(x=>!x.pass))process.exitCode=2;
