import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const p=JSON.parse(await readFile('evidence/v2/deep-profile.json','utf8'));
const unique=[...new Set(p.media.map(m=>m.url))];
const rows=[];
for(const url of unique){
 const u=new URL(url);
 if(u.origin!=='https://gethoy.app'){rows.push({url,status:'EXTERNAL_NOT_FETCHED'});continue;}
 try{
  const r=await fetch(url,{redirect:'manual',signal:AbortSignal.timeout(12000)});
  const row={url,status:r.status,type:r.headers.get('content-type'),declaredBytes:r.headers.get('content-length')};rows.push(row);
  if(!r.ok||!r.body){await r.body?.cancel();continue}
  const reader=r.body.getReader(),hash=createHash('sha256');let bytes=0;
  while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.length;if(bytes>8*1024*1024){row.truncated=true;await reader.cancel();break;}hash.update(value);}
  row.bytes=bytes;if(!row.truncated)row.sha256=hash.digest('hex');
 }catch(e){rows.push({url,status:'ERROR',error:String(e.message)});}
}
await writeFile('evidence/v2/assets.json',JSON.stringify(rows,null,2));
console.log('V2_ASSETS '+JSON.stringify(rows));
