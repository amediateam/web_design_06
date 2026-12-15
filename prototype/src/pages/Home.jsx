import React from 'react';
import ScrollNarrative from '../features/demo/ScrollNarrative.jsx';
import {Link} from 'react-router-dom';
export default function Home(){
 return <><section className="hero"><p className="eyebrow">A desktop interaction study</p><h1>Keep your team close.</h1><p>Explore an independent reconstruction of a scroll-driven desktop collaboration demo.</p><a href="#demo" className="cta">Explore demo ↓</a></section>
 <div id="demo"><ScrollNarrative/></div>
 <section className="section"><h2>One interface, many handoffs.</h2><p>Voice, files, messages, calls and reminders are represented with local sample data. Nothing is sent or recorded.</p></section>
 <section className="section"><h2>Mobile companion</h2><div className="phone">{['Design','Studio','Projects'].map(x=><div className="channel" key={x}>{x}<small>Sample conversation</small></div>)}</div></section>
 <section className="section"><h2>About this prototype</h2><p>Layout, motion and typography are inferred and not visually accepted.</p><Link to="/why">Read the reconstruction scope</Link></section></>;
}
