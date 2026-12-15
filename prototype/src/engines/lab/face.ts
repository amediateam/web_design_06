// HOLD: independent fixture geometry; original HoyFace seed/contours not yet verified.
export interface FaceGeometry {head:{x:number;y:number;radius:number};eyes:{x:number;y:number;radius:number}[];hue:number}
export function seed32(text:string):number {let h=2166136261;for(const ch of text){h=Math.imul(h^ch.codePointAt(0)!,16777619);}return h>>>0;}
export function geometry(seed:string,size:number):FaceGeometry {
 const r=Math.max(1,size)/2,h=seed32(seed),x=r,y=r;
 return {head:{x,y,radius:r*.87},eyes:[{x:x-r*.31,y:y-r*.12,radius:r*.08},{x:x+r*.31,y:y-r*.12,radius:r*.08}],hue:h%360};
}
export function blinkAt(seconds:number,reduced=false):number {
 if(reduced)return 1;const phase=((seconds%4)+4)%4;return phase<.18?Math.max(.08,Math.abs(phase-.09)/.09):1;
}
export function paintFace(ctx:CanvasRenderingContext2D,g:FaceGeometry,openness:number):void {
 ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);
 ctx.fillStyle='hsl('+g.hue+' 45% 72%)';ctx.beginPath();ctx.arc(g.head.x,g.head.y,g.head.radius,0,Math.PI*2);ctx.fill();
 ctx.fillStyle='#222';for(const eye of g.eyes){ctx.beginPath();ctx.ellipse(eye.x,eye.y,eye.radius,eye.radius*Math.max(.05,openness),0,0,Math.PI*2);ctx.fill();}
}
