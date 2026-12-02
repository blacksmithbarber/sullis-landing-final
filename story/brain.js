// Anatomical coordinates shape a transparent 3D graph of nodes and connections.
import {hemisphereMaze} from './hemisphere-maze.js';
const smooth=t=>(t=Math.max(0,Math.min(1,t)))*t*(3-2*t);
const meshReady=fetch(new URL('./assets/brain-mesh.bin',import.meta.url)).then(r=>{if(!r.ok)throw Error('Brain mesh unavailable');return r.arrayBuffer();}).then(buffer=>{
 const header=new Uint32Array(buffer,0,2),vertices=new Float32Array(buffer,8,header[0]*7),indices=new Uint16Array(buffer,8+vertices.byteLength,header[1]);
 // Keep an irregularly spaced surface network, with local spatial connections.
 const cells=new Set(),sample=[];
 for(let i=0;i<vertices.length;i+=7){
  const key=[0,1,2].map(c=>Math.round(vertices[i+c]/.055)).join(',');
  if(cells.has(key))continue;cells.add(key);
  if(Math.sin(i*12.9898)*43758.5453%1>.55)continue;
  sample.push(...vertices.subarray(i,i+7));
 }
 const network=new Float32Array(sample),edges=[];
 for(let i=0;i<network.length/7;i++){
  const neighbors=[];
  for(let j=i+1;j<network.length/7;j++){
   if(network[i*7+6]!==network[j*7+6])continue;
   if(network[i*7]*network[j*7]<0&&network[i*7+6]<1.5)continue;
   const d=(network[i*7]-network[j*7])**2+(network[i*7+1]-network[j*7+1])**2+(network[i*7+2]-network[j*7+2])**2;
   if(d>.0003&&d<.0324)neighbors.push({j,d});
  }
  neighbors.sort((a,b)=>a.d-b.d);for(const {j}of neighbors.slice(0,4))edges.push(i,j);
 }
 const targets=hemisphereMaze.walls.flatMap(([x,y,xx,yy])=>Array.from({length:5},(_,i)=>[x+(xx-x)*i/4,y+(yy-y)*i/4]));
 const packed=[];
 for(let i=0;i<network.length;i+=7){
  let nearest=targets[0],distance=Infinity;
  for(const t of targets){if(t[0]*network[i]<0)continue;const d=(t[0]-network[i])**2+(t[1]-network[i+2])**2;if(d<distance){distance=d;nearest=t;}}
  packed.push(...network.subarray(i,i+7),nearest[0],0,nearest[1]);
 }
 const mazeVertices=[];
 for(const [x,y,xx,yy]of hemisphereMaze.walls){
  for(let k=0;k<4;k++)for(const t of [k/4,(k+1)/4]){
   const tx=x+(xx-x)*t,tz=y+(yy-y)*t;let nearest=0,distance=Infinity;
   for(let i=0;i<network.length;i+=7){if(network[i+6]!==0||network[i]*tx<0)continue;const d=(network[i]-tx)**2+(network[i+2]-tz)**2+(network[i+1]-.5)**2*.12;if(d<distance){distance=d;nearest=i;}}
   mazeVertices.push(...network.subarray(nearest,nearest+7),tx,0,tz);
  }
 }
 return {vertices,indices,network:new Float32Array(packed),edges:new Uint16Array(edges),mazeVertices:new Float32Array(mazeVertices)};
}).catch(()=>null);
const poster=new Image();poster.src=new URL('./assets/brain-fallback.png',import.meta.url).href;
poster.addEventListener('load',()=>dispatchEvent(new Event('brain-poster-ready')));
let renderer;
export function anatomyPose(p){
 let yaw=1.12+(2.55-1.12)*smooth((p-.44)/.05),pitch=.18;
 if(p>=.52)yaw=2.55+(.55-2.55)*smooth((p-.52)/.04);
 if(p>=.59){yaw=.55+(1.15-.55)*smooth((p-.59)/.035);pitch=.18+.47*smooth((p-.59)/.035);}
 if(p>=.66){yaw=1.15+(.04-1.15)*smooth((p-.66)/.03);pitch=.65+(.18-.65)*smooth((p-.66)/.03);}
 return {yaw,pitch};
}

const vertex=`
attribute vec3 aPosition;
attribute vec3 aNormal;
attribute float aPart;
attribute vec3 aTarget;
uniform mat3 uRotation;
uniform float uSplit;
uniform float uPass;
uniform float uMorph;
varying vec3 vNormal;
varying vec3 vPosition;
varying vec3 vView;
varying float vPart;
void main(){
 vec3 p=aPosition;if(aPart<1.5)p.x+=sign(p.x)*uSplit*.12;
 p=mix(p,aTarget,uMorph);vec3 view=uRotation*p;
 vPosition=aPosition;vNormal=uRotation*aNormal;vView=view;vPart=aPart;
 gl_Position=vec4(view.xy/1.6,-view.z/5.,1.);
 float sparkle=fract(sin(dot(aPosition,vec3(12.9898,78.233,37.719)))*43758.5453);
 gl_PointSize=(1.3+sparkle*1.5+max(view.z,0.)*.6)*(uPass>1.5?4.:1.);
}`;
const fragment=`
precision highp float;
uniform float uMode;
uniform float uTime;
uniform float uSplit;
uniform float uPass;
uniform float uMorph;
uniform float uLayer;
uniform float uOverhead;
varying vec3 vNormal;
varying vec3 vPosition;
varying vec3 vView;
varying float vPart;
void main(){
 vec3 n=normalize(vNormal);
 float back=1.-smoothstep(-.47,-.08,vPosition.z);
 float front=smoothstep(.26,.67,vPosition.z);
 float motor=exp(-pow((vPosition.z-.08)/.19,2.))*smoothstep(.05,.42,vPosition.y);
 if(vPart>.5){back*=.2;front=0.;motor*=.15;}
 float sense=1.-step(.5,uMode),decide=step(.5,uMode)*(1.-step(1.5,uMode)),act=step(1.5,uMode)*(1.-step(2.5,uMode));
 vec3 neutral=vec3(.72,.71,.85),violet=vec3(.65,.5,1.),ivory=vec3(.96,.94,1.),ember=vec3(1.,.39,.15);
 vec3 color=neutral;
 color=mix(color,violet,back*sense);
 color=mix(color,ivory,front*decide);
 color=mix(color,ember,motor*act);
 vec3 halfColor=vPosition.x<0.?ember:violet;if(vPart>1.5)halfColor=neutral;color=mix(color,mix(neutral,halfColor,.8),uSplit);
 float active=back*sense+front*decide+motor*act;
 float pulse=.5+.5*sin(uTime*1.7-vPosition.z*7.+vPosition.y*3.);
 float depth=smoothstep(-1.,.9,vView.z),facing=.5+.5*abs(n.z);
 float opacity=(.065+depth*.22)*facing*(.8+active*.6);
 if(uPass>.5){
  float radius=length(gl_PointCoord-vec2(.5))*2.;if(radius>1.)discard;
  opacity=(.25+depth*.65)*(1.-smoothstep(.2,1.,radius));
  if(uPass>1.5)opacity=exp(-radius*radius*5.)*(.07+active*.11)*( .35+depth*.65);
 }
 if(uLayer<.5)opacity*=1.-uMorph;else opacity=(uPass>.5?.65:.4)*uMorph;
 if(vPart>.5)opacity*=1.-uOverhead;
 gl_FragColor=vec4(color*(.86+active*pulse*.3),opacity);
}`;

function makeRenderer(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=800;
 const gl=canvas.getContext('webgl',{alpha:true,antialias:true,preserveDrawingBuffer:true,premultipliedAlpha:true});
 let program=null,mesh=null,failed=!gl,networkBuffer,mazeBuffer;const surfaceCache=new Map();
 if(gl){
  try{
   const shader=(kind,source)=>{const s=gl.createShader(kind);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;};
   program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Brain shader link failed');
   gl.useProgram(program);gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.clearColor(0,0,0,0);
   canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();failed=true;});
  }catch{failed=true;}
 }
 const ready=meshReady.then(data=>{
  mesh=data;if(!data||failed)return;
  gl.useProgram(program);
  networkBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,networkBuffer);gl.bufferData(gl.ARRAY_BUFFER,data.network,gl.STATIC_DRAW);
  mazeBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,mazeBuffer);gl.bufferData(gl.ARRAY_BUFFER,data.mazeVertices,gl.STATIC_DRAW);
  const elements=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,elements);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,data.edges,gl.STATIC_DRAW);
 });
 function draw(mode,time,split=0,overhead=0,morph=0,storyProgress=null){
  const pose=storyProgress===null?{yaw:1.12*(1-split)+.04*split,pitch:.18}:anatomyPose(storyProgress);
  const yaw=pose.yaw*(1-overhead),pitch=pose.pitch+(Math.PI/2-pose.pitch)*overhead;
  const c=Math.cos(yaw),s=Math.sin(yaw),a=Math.cos(pitch),b=Math.sin(pitch);
  // Column-major Y then X rotation: posterior stays left, frontal stays right.
  const rotation=new Float32Array([c,b*s,-a*s,0,a,b,s,-b*c,a*c]);
  function project(point){
   const p=[...point];p[0]+=Math.sign(p[0])*split*.12;
   return [rotation[0]*p[0]+rotation[3]*p[1]+rotation[6]*p[2],rotation[1]*p[0]+rotation[4]*p[1]+rotation[7]*p[2],rotation[2]*p[0]+rotation[5]*p[1]+rotation[8]*p[2]];
  }
  function surface(target){
   if(!mesh)return target;
   const key=target.join(',');if(surfaceCache.has(key))return surfaceCache.get(key);
   let best=target,distance=Infinity;
   for(let i=0;i<mesh.vertices.length;i+=7){const p=mesh.vertices;
    if(p[i+6]!==0||p[i]>-.12)continue;
    const d=(p[i]-target[0])**2+(p[i+1]-target[1])**2+(p[i+2]-target[2])**2;
    if(d<distance){distance=d;best=[p[i],p[i+1],p[i+2]];}
   }surfaceCache.set(key,best);return best;
  }
  if(!failed&&mesh){
   gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(program);
   gl.uniformMatrix3fv(gl.getUniformLocation(program,'uRotation'),false,rotation);gl.uniform1f(gl.getUniformLocation(program,'uSplit'),split);
   gl.uniform1f(gl.getUniformLocation(program,'uMode'),{sense:0,decide:1,build:2,split:3}[mode]);gl.uniform1f(gl.getUniformLocation(program,'uTime'),time);
   gl.uniform1f(gl.getUniformLocation(program,'uMorph'),morph);
   gl.uniform1f(gl.getUniformLocation(program,'uOverhead'),overhead);
   const bind=buffer=>{gl.bindBuffer(gl.ARRAY_BUFFER,buffer);for(const [name,size,offset]of [['aPosition',3,0],['aNormal',3,12],['aPart',1,24],['aTarget',3,28]]){const loc=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,gl.FLOAT,false,40,offset);}};
   bind(networkBuffer);gl.uniform1f(gl.getUniformLocation(program,'uLayer'),0);
   gl.uniform1f(gl.getUniformLocation(program,'uPass'),0);gl.drawElements(gl.LINES,mesh.edges.length,gl.UNSIGNED_SHORT,0);
   gl.uniform1f(gl.getUniformLocation(program,'uPass'),2);gl.drawArrays(gl.POINTS,0,mesh.network.length/10);
   gl.uniform1f(gl.getUniformLocation(program,'uPass'),1);gl.drawArrays(gl.POINTS,0,mesh.network.length/10);
   if(morph>0){bind(mazeBuffer);gl.uniform1f(gl.getUniformLocation(program,'uLayer'),1);gl.uniform1f(gl.getUniformLocation(program,'uPass'),0);gl.drawArrays(gl.LINES,0,mesh.mazeVertices.length/10);}
  }
  return {image:!failed&&mesh?canvas:poster.complete&&poster.naturalWidth?poster:null,project,surface,ready:!!mesh&&!failed};
 }
 return {draw,ready};
}

export function getBrainRenderer(){return renderer??=makeRenderer();}
export {smooth as brainEase};
