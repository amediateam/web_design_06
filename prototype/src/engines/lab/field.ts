// HOLD: original shader not copied; neutral circle-field fixture for CPU/GPU and cleanup tests.
export type FieldMode='gpu'|'cpu';
export function fieldAlpha(x:number,y:number,cx:number,cy:number,r:number):number {return Math.hypot(x-cx,y-cy)<=r?1:0;}
const VS='attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FS='precision mediump float;uniform vec2 size;uniform vec3 circle;void main(){vec2 q=vec2(gl_FragCoord.x,size.y-gl_FragCoord.y);float a=step(distance(q,circle.xy),circle.z);gl_FragColor=vec4(a,a,a,1.);}';
function makeGpu(gl:WebGLRenderingContext){
 const shaders:WebGLShader[]=[];let program:WebGLProgram|null=null,buffer:WebGLBuffer|null=null;
 const dispose=()=>{if(buffer)gl.deleteBuffer(buffer);if(program)gl.deleteProgram(program);for(const s of shaders)gl.deleteShader(s);};
 try{
  for(const [kind,source] of [[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,FS]] as const){const s=gl.createShader(kind);if(!s)throw Error('shader allocation');shaders.push(s);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error('shader compile');}
  program=gl.createProgram();if(!program)throw Error('program allocation');for(const s of shaders)gl.attachShader(program,s);gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('link failed');
  buffer=gl.createBuffer();if(!buffer)throw Error('buffer allocation');gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const p=gl.getAttribLocation(program,'p'),size=gl.getUniformLocation(program,'size'),circle=gl.getUniformLocation(program,'circle');
  return {paint(w:number,h:number,cx:number,cy:number,r:number){gl.viewport(0,0,w,h);gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.enableVertexAttribArray(p);gl.vertexAttribPointer(p,2,gl.FLOAT,false,0,0);gl.uniform2f(size,w,h);gl.uniform3f(circle,cx,cy,r);gl.drawArrays(gl.TRIANGLES,0,3);},dispose};
 }catch(e){dispose();throw e;}
}
export function createField(host:HTMLElement,forceCpu=false){
 const gpuCanvas=document.createElement('canvas'),cpuCanvas=document.createElement('canvas');
 for(const c of [gpuCanvas,cpuCanvas]){c.width=128;c.height=96;host.append(c);}
 const gl=forceCpu?null:gpuCanvas.getContext('webgl',{preserveDrawingBuffer:true,antialias:false});
 const ctx=cpuCanvas.getContext('2d');if(!ctx){gpuCanvas.remove();cpuCanvas.remove();throw Error('2d unavailable');}
 let gpu:ReturnType<typeof makeGpu>|null=null,disposed=false,mode:FieldMode='cpu',lostCount=0,restoredCount=0;
 const select=()=>{mode=gpu&&gl&&!gl.isContextLost()?'gpu':'cpu';gpuCanvas.hidden=mode!=='gpu';cpuCanvas.hidden=mode!=='cpu'};
 const paint=()=>{if(disposed)return;select();if(mode==='gpu'){gpu!.paint(128,96,64,48,28);return;}
 const image=ctx.createImageData(128,96);for(let y=0;y<96;y++)for(let x=0;x<128;x++){const i=4*(y*128+x),a=fieldAlpha(x+.5,y+.5,64,48,28)*255;image.data.set([a,a,a,255],i);}ctx.putImageData(image,0,0);};
 const lost=(e:Event)=>{e.preventDefault();lostCount++;gpu=null;paint();};
 const restore=()=>{if(disposed||!gl)return;restoredCount++;try{gpu=makeGpu(gl)}catch{gpu=null}paint();};
 if(gl){try{gpu=makeGpu(gl)}catch{gpu=null}}
 gpuCanvas.addEventListener('webglcontextlost',lost);gpuCanvas.addEventListener('webglcontextrestored',restore);paint();
 return {get mode(){return mode},get counts(){return{lost:lostCount,restored:restoredCount}},get canvas(){return mode==='gpu'?gpuCanvas:cpuCanvas},paint,
  pixels(){if(mode==='gpu'&&gl){const b=new Uint8Array(128*96*4);gl.readPixels(0,0,128,96,gl.RGBA,gl.UNSIGNED_BYTE,b);const out=new Uint8Array(b.length);for(let y=0;y<96;y++)out.set(b.subarray(y*512,(y+1)*512),(95-y)*512);return out;}return new Uint8Array(ctx.getImageData(0,0,128,96).data);},
  lossExtension(){return gl?.getExtension('WEBGL_lose_context')??null;},
  destroy(){if(disposed)return;disposed=true;gpuCanvas.removeEventListener('webglcontextlost',lost);gpuCanvas.removeEventListener('webglcontextrestored',restore);gpu?.dispose();gpu=null;gpuCanvas.remove();cpuCanvas.remove();}
 };
}
