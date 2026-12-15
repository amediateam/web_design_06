// Independent scroll controller. Reduced motion must not depend on mutable scene height.
import { useEffect, useState } from 'react';
import { saturate } from '../engines/math.ts';
export function useScrollProgress(ref) {
  const [progress,setProgress]=useState(0);
  const [reduced,setReduced]=useState(()=>typeof window!=='undefined'&&window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(()=>{
    const query=window.matchMedia('(prefers-reduced-motion: reduce)');
    const change=()=>setReduced(query.matches);
    query.addEventListener('change',change);change();
    return ()=>query.removeEventListener('change',change);
  },[]);
  useEffect(()=>{
    if(reduced){setProgress(0);return;}
    let frame=0;
    const measure=()=>{frame=0;const el=ref.current;if(!el)return;
      const rect=el.getBoundingClientRect(),distance=Math.max(1,rect.height-window.innerHeight);
      setProgress(saturate(-rect.top/distance));
    };
    const schedule=()=>{if(!frame)frame=requestAnimationFrame(measure)};
    window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule);
    const observer=typeof ResizeObserver==='function'?new ResizeObserver(schedule):null;
    if(ref.current)observer?.observe(ref.current);schedule();
    return ()=>{window.removeEventListener('scroll',schedule);window.removeEventListener('resize',schedule);observer?.disconnect();if(frame)cancelAnimationFrame(frame)};
  },[ref,reduced]);
  return {progress,reduced};
}
