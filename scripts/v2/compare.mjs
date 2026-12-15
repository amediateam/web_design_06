import {readFile,writeFile} from 'node:fs/promises';
import * as candidates from '../../prototype/src/engines/math.ts';
const p=JSON.parse(await readFile('evidence/v2/deep-profile.json','utf8'));
const rows=[];
for(const o of p.oracle){
 const f=candidates[o.name];if(!o.samples||typeof f!=='function'||f.length!==o.params.length){rows.push({id:o.id,name:o.name,status:'HOLD',reason:o.hold||'arity or candidate mismatch'});continue}
 let matches=0,maxError=0;const mismatches=[];
 for(const s of o.samples){const y=f(...s.args),err=Math.abs(y-s.value);maxError=Math.max(maxError,err);if(err<=1e-10*Math.max(1,Math.abs(s.value)))matches++;else if(mismatches.length<5)mismatches.push({args:s.args,expected:s.value,actual:y});}
 rows.push({id:o.id,name:o.name,status:o.samples.length&&matches===o.samples.length?'PASS_SAMPLED':'HOLD',matches,total:o.samples.length,maxError,mismatches});
}
await writeFile('evidence/v2/math-comparison.json',JSON.stringify(rows,null,2));console.log('V2_MATH '+JSON.stringify(rows));
