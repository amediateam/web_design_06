import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve,basename} from 'node:path';
const baseline=JSON.parse(await readFile('audit/discovery-v1.json','utf8'));
const root=resolve(process.argv[2]||'evidence/raw/assets');
const rows=[];
for(const input of baseline.resources.filter(r=>r.kind==='script'&&r.status===200)){
 const file=basename(new URL(input.url).pathname);
 const row={file,expected:input.sha256,status:'MISSING'};rows.push(row);
 try{const b=await readFile(resolve(root,file));row.actual=createHash('sha256').update(b).digest('hex');row.bytes=b.length;row.status=row.actual===row.expected?'MATCH':'MISMATCH';}catch(e){if(e.code!=='ENOENT'){row.status='ERROR';row.error=e.code||'read error';}}
}
const result={status:rows.every(r=>r.status==='MATCH')?'READY':'HOLD_LOCAL_SOURCE',productionRequests:0,rows};
await mkdir('evidence/v4',{recursive:true});await writeFile('evidence/v4/source-preflight.json',JSON.stringify(result,null,2));console.log('V4_SOURCE '+JSON.stringify(result));
if(process.argv.includes('--require')&&result.status!=='READY')process.exitCode=2;
