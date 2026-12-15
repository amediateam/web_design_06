import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
const out='evidence/v2';await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
const rows=[];
try{
 for(const [target,base] of [['original','https://gethoy.app'],['prototype','http://127.0.0.1:4173']]){
  for(const [width,height] of [[1440,900],[390,844]]){
   const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce',serviceWorkers:'block'});
   const page=await context.newPage();const errors=[],failed=[],external=new Set(),network=new Map();
   page.on('response',r=>{const u=new URL(r.url());if(u.origin===base)network.set(u.pathname,{path:u.pathname,status:r.status(),kind:r.request().resourceType()})});
   page.on('pageerror',e=>errors.push(e.message.slice(0,250)));
   page.on('requestfailed',r=>failed.push({url:r.url().split('?')[0],error:r.failure()?.errorText}));
   await context.route('**/*',route=>{const req=route.request();const u=new URL(req.url());if(req.method()!=='GET'&&req.method()!=='HEAD')return route.abort();if(u.origin!==base&&['http:','https:'].includes(u.protocol)){external.add(u.origin);return route.abort();}return route.continue()});
   for(const path of ['/','/why','/terms','/privacy-policy','/changelog']){
    errors.length=0;failed.length=0;external.clear();network.clear();
    const row={target,width,height,path};rows.push(row);
    try{
     const res=await page.goto(base+path,{waitUntil:'domcontentloaded',timeout:30000});await page.waitForTimeout(500);
     row.status=res?.status();row.final=new URL(page.url()).pathname+new URL(page.url()).hash;
     row.samples=[];
     for(const fraction of path==='/'?[0,0.25,0.5,0.75,1]:[0]){
      await page.evaluate(f=>window.scrollTo(0,(document.documentElement.scrollHeight-innerHeight)*f),fraction);await page.waitForTimeout(180);
      row.samples.push(await page.evaluate(()=>({y:scrollY,scrollHeight:document.documentElement.scrollHeight,innerWidth,scrollWidth:document.documentElement.scrollWidth,canvas:document.querySelectorAll('canvas').length,svg:document.querySelectorAll('svg').length,sections:document.querySelectorAll('section').length,headings:document.querySelectorAll('h1').length,globals:{face:typeof window.HoyFace,field:typeof window.HoyField}})));
     }
     row.errors=[...errors];row.failed=[...failed];row.blockedOrigins=[...external];row.network=[...network.values()];
     row.pass=row.status===200&&row.errors.length===0&&(path!=='/privacy-policy'||row.final==='/terms#privacy');
     if(target==='prototype'&&path==='/'){
      await page.getByRole('button',{name:'Next',exact:true}).first().scrollIntoViewIfNeeded();
      const next=page.getByRole('button',{name:'Next',exact:true}).first();
      // Manual navigation check from any current scene.
      const prev=page.getByRole('button',{name:'Previous',exact:true}).first();
      if(await prev.isEnabled())await prev.click();else if(await next.isEnabled())await next.click();
      row.manualControl=await page.getByRole('button',{name:'Follow scroll',exact:true}).count()===1;
      row.pass&&=row.manualControl;
     }
    }catch(e){row.pass=false;row.error=String(e.message).slice(0,300)}
   }
   await context.close();
  }
 }
}finally{await browser.close();await writeFile(out+'/browser.json',JSON.stringify(rows,null,2));console.log('V2_BROWSER '+JSON.stringify(rows.map(r=>({target:r.target,width:r.width,path:r.path,status:r.status,final:r.final,pass:r.pass,errors:r.errors,error:r.error,manualControl:r.manualControl,samples:r.samples,blockedOrigins:r.blockedOrigins,failedCount:r.failed?.length,networkCount:r.network?.length}))));}
if(rows.some(r=>!r.pass))process.exitCode=2;
