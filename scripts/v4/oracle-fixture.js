// Synthetic interpreter fixture, never original source.
const draws = seed => { let n=Number(seed); return () => { const x=n; n+=1; return x; }; };
const roundedBox=(px,py,ex,ey,r)=>{const x=Math.abs(px)-ex+r,y=Math.abs(py)-ey+r;return Math.hypot(Math.max(x,0),Math.max(y,0))+Math.min(Math.max(x,y),0)-r;};
const saturate=x=>Math.max(0,Math.min(1,x));
const smoothstep=(a,b,x)=>{const t=saturate((x-a)/(b-a));return t*t*(3-2*t);};
const ring=(d,front,width)=>width>0?1-smoothstep(0,width,Math.abs(d-front)):0;
const toLab=(r,g,b)=>[r+g,b-r,g-b];
// This must not execute; interpreter should reject external call.
const toLinear=x=>fetch('https://fixture.invalid/never');
