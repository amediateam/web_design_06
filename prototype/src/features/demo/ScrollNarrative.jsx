import React,{useRef,useState} from 'react';
import {useScrollProgress} from '../../hooks/useScrollProgress.js';
import {scenes,sceneIndex} from './scenes.js';
import DemoPanel from './DemoPanel.jsx';
export default function ScrollNarrative(){
 const ref=useRef(null);
 const {progress,reduced}=useScrollProgress(ref);
 const [manual,setManual]=useState(null);
 const active=manual??(reduced?0:sceneIndex(progress));
 return <section className="story" ref={ref} aria-label="Interactive product narrative"><div className="sticky">
   <DemoPanel scene={scenes[active]}/>
   <div className="scene-controls"><button disabled={active===0} onClick={()=>setManual(Math.max(0,active-1))}>Previous</button><span aria-live="polite">{active+1} / {scenes.length}</span><button disabled={active===scenes.length-1} onClick={()=>setManual(Math.min(scenes.length-1,active+1))}>Next</button><button disabled={manual===null} onClick={()=>setManual(null)}>{reduced?'Reset scenes':'Follow scroll'}</button></div>
 </div></section>;
}
