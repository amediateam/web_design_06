// Independent hypotheses. Each accepted only over the recorded oracle samples.
import {saturate,clamp,lerp,smooth,inout,easeOut} from '../math.ts';
type Candidate={id:string;fn:(...args:any[])=>any};
const fnvUnits=(s:string)=>{let h=14695981039346656037n;for(let i=0;i<s.length;i++)h=BigInt.asUintN(64,(h^BigInt(s.charCodeAt(i)))*1099511628211n);return h};
const fnvPoints=(s:string)=>{let h=14695981039346656037n;for(const c of s)h=BigInt.asUintN(64,(h^BigInt(c.codePointAt(0)!))*1099511628211n);return h};
const fnvBytes=(s:string)=>{let h=14695981039346656037n;for(const b of new TextEncoder().encode(s))h=BigInt.asUintN(64,(h^BigInt(b))*1099511628211n);return h};
const linear=(x:number)=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4;
const screen=(x:number)=>x<=.0031308?12.92*x:1.055*x**(1/2.4)-.055;
const curve=(t:number)=>t*t*(3-2*t);
export const candidates:Record<string,Candidate[]>={
 fnv:[{id:'fnv1a64-code-units',fn:fnvUnits},{id:'fnv1a64-code-points',fn:fnvPoints},{id:'fnv1a64-utf8',fn:fnvBytes}],
 saturate:[{id:'v2',fn:saturate}],clamp:[{id:'v2',fn:clamp}],lerp:[{id:'v2',fn:lerp}],smooth:[{id:'v2',fn:smooth}],inout:[{id:'v2',fn:inout}],easeOut:[{id:'v2',fn:easeOut}],
 seg:[{id:'segment-x-a-b',fn:(x,a,b)=>saturate((x-a)/(b-a))},{id:'segment-a-b-x',fn:(a,b,x)=>saturate((x-a)/(b-a))}],
 smoothstep:[{id:'cubic-clamped-unit',fn:x=>curve(saturate(x))},{id:'cubic-unit',fn:curve},{id:'edge-a-b-x',fn:(a,b,x)=>curve(saturate((x-a)/(b-a)))},{id:'edge-x-a-b',fn:(x,a,b)=>curve(saturate((x-a)/(b-a)))}],
 toLinear:[{id:'srgb-unit',fn:linear},{id:'srgb-byte',fn:x=>linear(x/255)}],
 toScreen8:[{id:'srgb-byte-rounded',fn:x=>Math.round(screen(x)*255)},{id:'srgb-byte-clamped-rounded',fn:x=>Math.round(screen(saturate(x))*255)},{id:'srgb-byte',fn:x=>screen(x)*255}]
};
