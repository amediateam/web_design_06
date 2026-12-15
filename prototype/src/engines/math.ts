// Independent numeric candidates; V2 oracle defines accepted sample scope.
export const saturate = (x: number): number => Math.max(0, Math.min(1, x));
export const clamp = (x: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, x));
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const smooth = (x: number): number => x * x * (3 - 2 * x);
// TODO: inferred from build — smoothstep not yet oracle-verified.
export const smoothstep = (x: number): number => {const t=saturate(x);return t*t*(3-2*t);};
export const easeOut = (x: number): number => 1 - (1-x)**3;
export const inout = (x: number): number => x < 0.5 ? 4*x*x*x : 1-(-2*x+2)**3/2;
