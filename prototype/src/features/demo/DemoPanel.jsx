import React,{useState} from 'react';
const names=['A','B','C','D'];
export default function DemoPanel({scene}) {
 const [complete,setComplete]=useState(false);
 const [choice,setChoice]=useState('');
 const [note,setNote]=useState('');
 const [sent,setSent]=useState('');
 const [recording,setRecording]=useState(false);
 return <div className="window" aria-label="Simulated desktop">
   <div className="menubar"><span>◆</span><div className="avatars">{names.map((n,i)=><span className={'avatar avatar-'+i} key={n}>{n}</span>)}</div><time>9:41</time></div>
   <div className="panel"><small>LOCAL DEMO · {scene.id}</small><h2>{scene.title}</h2><p>{scene.detail}</p>
   {scene.id==='voice'&&<button onClick={()=>setRecording(v=>!v)} aria-pressed={recording}>{recording?'End simulated voice note':'Start simulated voice note'}</button>}
   {scene.id==='file'&&<div className="file">▧ Sample-image.png</div>}
   {scene.id==='note'&&<form onSubmit={e=>{e.preventDefault();if(note.trim()){setSent(note.trim());setNote('')}}}><label>Demo message<input value={note} onChange={e=>setNote(e.target.value)} maxLength={140}/></label><button>Send locally</button>{sent&&<p role="status">{sent}</p>}</form>}
   {scene.id==='call'&&<div><button onClick={()=>setChoice('Group selected')}>Group</button> <button onClick={()=>setChoice('Person selected')}>Person</button><p role="status">{choice}</p></div>}
   {scene.id==='record'&&<div className="file">▶ Sample recording · 0:08</div>}
   {scene.id==='task'&&<label><input type="checkbox" checked={complete} onChange={e=>setComplete(e.target.checked)}/> Sample reminder</label>}
   {scene.id==='folder'&&<ul><li>Sample-image.png</li><li>Sample-video.mov</li></ul>}
   </div>
 </div>;
}
