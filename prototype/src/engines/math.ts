// Independent candidate formulas. Only the differential oracle may confirm them.
export const saturate = (x: number): number => Math.max(0, Math.min(1, x));
export const clamp = (x: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, x));
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const smooth = (x: number): number => x * x * (3 - 2 * x);
export const smoothstep = (x: number): number => {const t=saturate(x);return t*t*(3-2*t);};
export const easeOut = (x: number): number => 1 - (1-x)**3;
export const inout = (x: number): number => x < 0.5 ? 2*x*x : 1-(-2*x+2)**2/2;
