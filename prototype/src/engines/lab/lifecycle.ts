// Independent disposable RAF controller.
export function startFrameLoop(draw:(time:number)=>void,reduced=false){
 let stopped=false,frame=0,count=0;
 const tick=(t:number)=>{frame=0;if(stopped)return;count++;draw(t);if(!stopped&&!reduced)frame=requestAnimationFrame(tick);};
 frame=requestAnimationFrame(tick);
 return {get count(){return count},get pending(){return !!frame},destroy(){stopped=true;if(frame)cancelAnimationFrame(frame);frame=0;}};
}
