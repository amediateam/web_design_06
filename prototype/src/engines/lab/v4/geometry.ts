// Neutral geometry hypotheses only. Do not attribute to original field.js.
import {edgeSmoothstep} from '../../accepted/field-math.ts';
export function roundedBoxSdf(px:number,py:number,ex:number,ey:number,r:number):number {
 const qx=Math.abs(px)-ex+r,qy=Math.abs(py)-ey+r;
 return Math.hypot(Math.max(qx,0),Math.max(qy,0))+Math.min(Math.max(qx,qy),0)-r;
}
export function ringCoverage(distance:number,front:number,width:number):number {
 if(!(width>0))return 0;
 return 1-edgeSmoothstep(0,width,Math.abs(distance-front));
}
export function circlePath(cx:number,cy:number,r:number):string {
 if(![cx,cy,r].every(Number.isFinite)||r<0)throw Error('invalid circle');
 return `M ${cx-r} ${cy} A ${r} ${r} 0 1 0 ${cx+r} ${cy} A ${r} ${r} 0 1 0 ${cx-r} ${cy} Z`;
}
