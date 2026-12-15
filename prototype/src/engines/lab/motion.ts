// HOLD: independent spring/camera/timeline fixtures, not original coefficients.
import {saturate,lerp,smooth} from '../math.ts';
export interface SpringState {position:number;velocity:number}
export function springStep(s:SpringState,target:number,dt:number,k=100,damping=20):SpringState {
 let p=s.position,v=s.velocity,remaining=Math.max(0,Math.min(.25,dt));
 while(remaining>1e-10){const h=Math.min(remaining,1/120);v+=(k*(target-p)-damping*v)*h;p+=v*h;remaining-=h;}
 return {position:p,velocity:v};
}
export interface Camera {x:number;y:number;scale:number}
export function mixCamera(a:Camera,b:Camera,p:number):Camera {const t=smooth(saturate(p));return {x:lerp(a.x,b.x,t),y:lerp(a.y,b.y,t),scale:lerp(a.scale,b.scale,t)}}
export function project(p:{x:number;y:number},camera:Camera){return {x:(p.x-camera.x)*camera.scale,y:(p.y-camera.y)*camera.scale}}
export function sampleTrack<T>(keys:readonly {time:number;value:T}[],time:number,mix:(a:T,b:T,t:number)=>T):T {
 if(!keys.length)throw Error('empty track');if(!Number.isFinite(time))throw Error('invalid time');
 if(time<=keys[0].time)return keys[0].value;
 for(let i=1;i<keys.length;i++){const a=keys[i-1],b=keys[i];if(b.time<=a.time)throw Error('non-increasing keyframes');if(time<=b.time)return mix(a.value,b.value,saturate((time-a.time)/(b.time-a.time)));}
 return keys[keys.length-1].value;
}
