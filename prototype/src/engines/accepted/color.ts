import {saturate} from '../math.ts';
// V3 sampled sRGB conversions, not evidence of the complete original palette.
export function toLinear(c:number):number {return c<=.04045?c/12.92:((c+.055)/1.055)**2.4;}
export function toScreen8(c:number):number {const x=saturate(c);return Math.round(255*(x<=.0031308?12.92*x:1.055*x**(1/2.4)-.055));}
