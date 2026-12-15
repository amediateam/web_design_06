// TODO: inferred from build — neutral placeholders, not official legal copy.
import React from 'react';
import {Link} from 'react-router-dom';
const docs={why:['About the study','The prototype explores a desktop collaboration presentation using local demonstration data.'],terms:['Terms and privacy','This local prototype is not the original product. No account, purchase, recording, or messaging service is implemented.'],changelog:['Reconstruction changes','V0.1: initial inferred presentation and route scaffold.'],notFound:['Page not found','Return to the home page.']};
export default function Info({kind}){
 const [title,body]=docs[kind]??docs.notFound;
 return <article className="section document"><h1>{title}</h1><p>{body}</p>{kind==='terms'&&<section id="privacy"><h2>Privacy</h2><p>The sample interactions are held in local React state.</p></section>}<Link to="/">Back to home</Link></article>;
}
