// TODO: inferred from build — not recovered original timing or thresholds.
import { useEffect, useState } from 'react';
export function useScrollProgress(ref) {
  const [progress,setProgress]=useState(0);
  useEffect(()=>{
    let frame=0;
    const measure=()=>{frame=0; const el=ref.current; if(!el)return;
      const rect=el.getBoundingClientRect();
      const distance=Math.max(1,rect.height-window.innerHeight);
      setProgress(Math.min(1,Math.max(0,-rect.top/distance)));
    };
    const schedule=()=>{if(!frame)frame=requestAnimationFrame(measure)};
    window.addEventListener('scroll',schedule,{passive:true});
    window.addEventListener('resize',schedule);
    const observer=typeof ResizeObserver==='function'?new ResizeObserver(schedule):null;
    if(ref.current) observer?.observe(ref.current);
    schedule();
    return ()=>{window.removeEventListener('scroll',schedule);window.removeEventListener('resize',schedule);observer?.disconnect();if(frame)cancelAnimationFrame(frame)};
  },[ref]);
  return progress;
}
