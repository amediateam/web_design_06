import {saturate,smooth} from '../math.ts';
// V3 sampled oracle, including degenerate edges producing NaN.
export function edgeSmoothstep(a:number,b:number,x:number):number {return smooth(saturate((x-a)/(b-a)));}
export function segment(v:number,a:number,b:number):number {return saturate((v-a)/(b-a));}
