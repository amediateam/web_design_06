import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
const out='evidence/v3';await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const rows=[],routes=[],lab=[];
const configs=[[1440,900],[390,844]];
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function setup(base,width,height,reduced,forcedCpu=false){
 const context=await browser.newContext({viewport:{width,height},reducedMotion:reduced?'reduce':'no-preference',serviceWorkers:'block'});
 await context.route('**/*',route=>{const r=route.request(),u=new URL(r.url());return ['GET','HEAD'].includes(r.method())&&(!['http:','https:'].includes(u.protocol)||u.origin===base)?route.continue():route.abort()});
 await context.addInitScript(({forcedCpu})=>{
  const records=[],contexts=new WeakMap(),original=HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext=function(type,...args){
   if(forcedCpu&&/^(webgl2?|experimental-webgl)$/i.test(type)){records.push({type,success:false,forced:true});return null;}
   const value=original.call(this,type,...args);records.push({type,success:!!value});if(value)contexts.set(this,{type,value});return value;
  };
  Object.defineProperty(window,'__v3probe',{value:{records,contexts}});
 },{forcedCpu});
 const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message.slice(0,220)));return {context,page,errors};
}
async function sample(page){
 return page.evaluate(()=>{
  const round=x=>Math.round(x*100)/100;
  const rect=el=>{const r=el.getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(round)};
  const describe=key=>{const obj=window[key];return obj&&typeof obj==='object'?Object.keys(obj).map(k=>({key:k,type:typeof obj[k],arity:typeof obj[k]==='function'?obj[k].length:null})):[]};
  return {y:scrollY,scrollHeight:document.documentElement.scrollHeight,scrollWidth:document.documentElement.scrollWidth,viewport:[innerWidth,innerHeight],reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,canvases:[...document.querySelectorAll('canvas')].map(c=>({id:c.id,rect:rect(c),width:c.width,height:c.height,context:window.__v3probe.contexts.get(c)?.type??null,display:getComputedStyle(c).display})),sections:[...document.querySelectorAll('section')].map(e=>({id:e.id,rect:rect(e)})),svg:document.querySelectorAll('svg').length,face:describe('HoyFace'),field:describe('HoyField'),requests:window.__v3probe.records.slice()};
 });
}
try{
 for(const [w,h] of configs){
  for(const reduced of [true,false]){
   for(const forcedCpu of [false,true]){
    const base='https://gethoy.app';const {context,page,errors}=await setup(base,w,h,reduced,forcedCpu);
    const row={target:'original',width:w,height:h,reduced,forcedCpu,samples:[]};rows.push(row);
    try{const r=await page.goto(base+'/',{waitUntil:'domcontentloaded',timeout:25000});row.status=r.status();await page.waitForTimeout(400);
     for(const fraction of [0,.25,.5,.75,1]){await page.evaluate(f=>window.scrollTo(0,(document.documentElement.scrollHeight-innerHeight)*f),fraction);await page.waitForTimeout(180);row.samples.push(await sample(page));}
     row.errors=errors.slice();row.pass=row.status===200&&!errors.length&&row.samples.length===5;
    }catch(e){row.pass=false;row.error=String(e.message).slice(0,300)}
    await context.close();
   }
  }
  for(const [target,base] of [['original','https://gethoy.app'],['prototype','http://127.0.0.1:4173']]){
   const {context,page,errors}=await setup(base,w,h,true);
   for(const path of ['/','/why','/terms','/privacy-policy','/changelog']){
    const row={target,width:w,height:h,path};routes.push(row);errors.length=0;
    try{const r=await page.goto(base+path,{waitUntil:'domcontentloaded',timeout:25000});row.status=r.status();await page.waitForTimeout(250);
     if(target==='prototype'&&path==='/'){
      const next=page.getByRole('button',{name:'Next',exact:true}),prev=page.getByRole('button',{name:'Previous',exact:true}),reset=page.getByRole('button',{name:'Reset scenes',exact:true});
      await next.click({timeout:5000});row.next=await page.getByText('2 / 8',{exact:true}).count()===1;
      await prev.click({timeout:5000});row.prev=await page.getByText('1 / 8',{exact:true}).count()===1;
      await next.click({timeout:5000});await reset.click({timeout:5000});row.reset=await page.getByText('1 / 8',{exact:true}).count()===1;
      await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));await page.waitForTimeout(200);row.reducedStable=await page.getByText('1 / 8',{exact:true}).count()===1;
     }
     row.final=new URL(page.url()).pathname+new URL(page.url()).hash;row.errors=errors.slice();row.pass=row.status===200&&!errors.length&&(path!=='/privacy-policy'||row.final==='/terms#privacy')&&(target!=='prototype'||path!=='/'||row.next&&row.prev&&row.reset&&row.reducedStable);
    }catch(e){row.pass=false;row.error=String(e.message).slice(0,300)}
   }await context.close();
  }
  const base='http://127.0.0.1:4174';const {context,page,errors}=await setup(base,w,h,false);
  try{
   await page.goto(base+'/lab.html',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>!!window.hoyLab,{},{timeout:10000});
   const result=await page.evaluate(async()=>{
    const l=window.hoyLab,wait=ms=>new Promise(r=>setTimeout(r,ms)),r={};
    r.mode=l.field.mode;r.cpuMode=l.cpu.mode;
    const a=l.field.pixels(),b=l.cpu.pixels();let diff=0;for(let i=0;i<a.length;i+=4)if(a[i]!==b[i])diff++;r.pixelDiff=diff;r.pixelTotal=a.length/4;
    const g=l.geometry('sample',100);r.faceDeterministic=JSON.stringify(g)===JSON.stringify(l.geometry('sample',100));r.faceDistinct=l.seed32('sample')!==l.seed32('other');r.blinkReduced=l.blinkAt(.09,true)===1;r.blinkCloses=l.blinkAt(.09,false)<.2;
    let s={position:0,velocity:0};for(let i=0;i<240;i++)s=l.springStep(s,1,1/120);r.springError=Math.abs(1-s.position);
    r.camera=l.project({x:5,y:8},l.mixCamera({x:0,y:0,scale:1},{x:2,y:4,scale:2},1));r.track=l.sampleTrack([{time:0,value:0},{time:2,value:10}],1,(a,b,t)=>a+(b-a)*t);
    const loop=l.startFrameLoop(()=>{});await wait(100);loop.destroy();const n=loop.count;await wait(100);r.rafStopped=loop.count===n&&!loop.pending;
    const reducedLoop=l.startFrameLoop(()=>{},true);await wait(100);r.reducedFrames=reducedLoop.count;reducedLoop.destroy();
    const extension=l.field.lossExtension();r.contextRecovery='UNAVAILABLE';
    if(extension&&l.field.mode==='gpu'){extension.loseContext();for(let i=0;i<40&&l.field.mode!=='cpu';i++)await wait(25);r.lostToCpu=l.field.mode==='cpu';await wait(200);extension.restoreContext();for(let i=0;i<80&&l.field.mode!=='gpu';i++)await wait(25);r.contextRecovery=l.field.mode==='gpu'?'RESTORED':'HOLD';r.contextCounts=l.field.counts;}
    l.field.destroy();l.cpu.destroy();r.cleaned=document.querySelectorAll('#field canvas,#cpu canvas').length===0;
    const host=document.createElement('div');document.body.append(host);for(let i=0;i<10;i++){const f=l.createField(host,true);f.destroy();f.destroy();}r.repeatClean=host.childElementCount===0;host.remove();return r;
   });
   lab.push({width:w,height:h,...result,errors:errors.slice(),pass:result.mode==='gpu'&&result.cpuMode==='cpu'&&result.pixelDiff<=4&&result.faceDeterministic&&result.faceDistinct&&result.blinkReduced&&result.blinkCloses&&result.springError<.001&&result.camera.x===6&&result.camera.y===8&&result.track===5&&result.rafStopped&&result.reducedFrames===1&&result.cleaned&&result.repeatClean&&result.lostToCpu&&result.contextRecovery==='RESTORED'&&!errors.length});
  }catch(e){lab.push({width:w,height:h,pass:false,error:String(e.message).slice(0,300),errors:errors.slice()})}await context.close();
 }
}finally{
 await browser.close();await writeFile(out+'/runtime.json',JSON.stringify({rows,routes,lab},null,2));
 const summary={runtime:rows.map(r=>({width:r.width,reduced:r.reduced,forcedCpu:r.forcedCpu,status:r.status,pass:r.pass,error:r.error,errors:r.errors,samples:r.samples.map(s=>({y:s.y,scrollHeight:s.scrollHeight,scrollWidth:s.scrollWidth,canvases:s.canvases,contexts:s.requests,face:s.face,field:s.field}))})),routes,lab};
 console.log('V3_RUNTIME '+JSON.stringify(summary));
}
if([...rows,...routes,...lab].some(r=>!r.pass))process.exitCode=2;
