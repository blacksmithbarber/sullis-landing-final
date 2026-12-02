// Shared volumetric liquid: reflective coalescence, rupture, and a wash across the lens.
let renderer,joinSprite;
const vertex=`attribute vec2 position;varying vec2 uv;void main(){uv=position*.5+.5;gl_Position=vec4(position,0.,1.);}`;
const fragment=`
precision highp float;
varying vec2 uv;
uniform vec2 size;
uniform vec2 center;
uniform float radius;
uniform float phase;
uniform float joining;
uniform vec4 core;
uniform vec4 drops[12];
uniform float impact;
float hash(float n){return fract(sin(n*127.1)*43758.5453);}
float noise(vec3 p){return sin(p.x*2.7+sin(p.z*3.1))*sin(p.y*3.3+sin(p.x*2.1))*.6+sin(p.z*5.3+p.x*2.)*.25;}
float blend(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float field(vec3 p){
 if(joining>.5){
  vec3 scale=vec3(1.+impact*.02,1.-impact*.014,1.);
  float d=length((p-core.xyz)/scale)-core.w;
  for(int i=0;i<12;i++){if(drops[i].w>.001){float drop=length(p-drops[i].xyz)-drops[i].w;d=blend(d,drop,min(core.w,drops[i].w)*1.2+.09);}}
  return d+noise(p*4.+vec3(phase*5.))*.012*impact;
 }
 float f=smoothstep(0.,.48,phase);
 vec3 mainP=p-vec3(-.18*f,-.1*f,.25*f);
 float d=(length(mainP/vec3(1.+f*.24,1.-f*.18,1.))-1.15+f*.78)*.85;
 for(int i=0;i<6;i++){
  float n=float(i),a=n*2.39996+.42;
  vec3 c=vec3(cos(a)*(1.1+hash(n+3.)*1.2),sin(a)*(.65+hash(n+9.)*1.1),hash(n+21.)*1.8-.6)*f;
  vec3 stretch=vec3(.48+hash(n+4.)*.35,.45+hash(n+14.)*.4,.6+hash(n+6.)*.5);
  float drop=(length((p-c)/stretch)-1.)*min(stretch.x,min(stretch.y,stretch.z));
  d=blend(d,drop,.22*(1.-f*.5));
 }
 return d+noise(p*3.8+vec3(phase*1.7))*.038*f;
}
vec3 normal(vec3 p){vec2 e=vec2(.006,0.);return normalize(vec3(field(p+e.xyy)-field(p-e.xyy),field(p+e.yxy)-field(p-e.yxy),field(p+e.yyx)-field(p-e.yyx)));}
void main(){
 float zoom=joining>.5?1.:1.+smoothstep(.18,.97,phase)*5.8;
 vec2 screen=vec2(uv.x*size.x-center.x,(1.-uv.y)*size.y-center.y)/radius;
 vec3 ro=vec3(screen.x/zoom,-screen.y/zoom,4.8),rd=vec3(0.,0.,-1.);
 vec4 result=vec4(0.);
 bool intersects=length(ro.xy)<4.2;
 if(joining>.5){intersects=length(ro.xy-core.xy)<core.w+.25;for(int i=0;i<12;i++){if(drops[i].w>.001&&length(ro.xy-drops[i].xy)<drops[i].w+.22)intersects=true;}}
 if(intersects){
  float travel=0.;vec3 p=ro;bool hit=false;
  for(int i=0;i<56;i++){p=ro+rd*travel;float d=field(p);if(d<(joining>.5?.0025:.008)){hit=true;break;}travel+=max(d*.8,joining>.5?.003:.012);if(travel>8.)break;}
  if(hit){
   vec3 n=normal(p),view=-rd,light=normalize(vec3(-.6,1.,1.6));
   float diffuse=max(dot(n,light),0.),fresnel=pow(1.-max(dot(n,view),0.),3.);
   float spec=pow(max(dot(n,normalize(light+view)),0.),85.);
   // Softbox reflections and absorption give the liquid its thickness.
   vec3 reflectDir=reflect(-view,n);
   float softbox=exp(-pow((reflectDir.x+.34)/.24,2.)-pow((reflectDir.y-.56)/.44,2.));
   float secondary=exp(-pow((reflectDir.x-.7)/.12,2.)-pow((reflectDir.y+.14)/.8,2.));
   vec3 pigment=mix(vec3(.10,.025,.31),vec3(.31,.12,.96),.3+diffuse*.7);
   vec3 color=pigment*(.35+diffuse*.85)+vec3(.42,.27,.85)*fresnel*.6;
   color+=vec3(.82,.75,1.)*(softbox*.65+secondary*.16+spec*.32);
   result=vec4(color,1.);
  }
 }
 // A curved, turbulent wet front overtakes the view, then settles into the proof color.
 if(joining<.5){
 float sweep=smoothstep(.57,.99,phase);
 vec2 st=uv;float front=(st.x*.57+(1.-st.y)*.43);
 front+=sin(st.y*11.+st.x*5.+phase*3.)*.032+sin(st.x*21.-st.y*9.)*.012;
 float wet=smoothstep(front-.05,front+.05,sweep*1.22-.1);
 float edge=exp(-pow((front-(sweep*1.22-.1))/.022,2.));
 vec3 wash=vec3(.29,.169,1.)+vec3(.13,.1,.2)*edge*(1.-sweep);
 result=mix(result,vec4(wash,1.),wet);
 float settle=smoothstep(.91,1.,phase);result=mix(result,vec4(.290196,.168627,1.,1.),settle);
 }
 gl_FragColor=result;
}`;
function makeRenderer(){
 const canvas=document.createElement('canvas'),gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,preserveDrawingBuffer:true});
 if(!gl)return null;
 try{
  const shader=(type,code)=>{const s=gl.createShader(type);gl.shaderSource(s,code);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error('Rupture shader unavailable');return s;};
  const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null;
  gl.useProgram(program);const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);
  const loc=gl.getAttribLocation(program,'position');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
  let last='';
  return {draw(w,h,r,x,y,q,joinData=null){const key=[w,h,r,x,y,q,JSON.stringify(joinData)].join(':');if(key!==last){
   const ratio=Math.min(1,1400/w);canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);gl.viewport(0,0,canvas.width,canvas.height);gl.useProgram(program);
   gl.uniform2f(gl.getUniformLocation(program,'size'),w,h);gl.uniform2f(gl.getUniformLocation(program,'center'),x,y);gl.uniform1f(gl.getUniformLocation(program,'radius'),r);gl.uniform1f(gl.getUniformLocation(program,'phase'),q);
   gl.uniform1f(gl.getUniformLocation(program,'joining'),joinData?1:0);
   if(joinData){gl.uniform4fv(gl.getUniformLocation(program,'core'),joinData.core);gl.uniform4fv(gl.getUniformLocation(program,'drops[0]'),joinData.drops);gl.uniform1f(gl.getUniformLocation(program,'impact'),joinData.impact);}
   gl.drawArrays(gl.TRIANGLES,0,6);last=key;
  }return canvas;}};
 }catch{return null;}
}
const clamp=t=>Math.max(0,Math.min(1,t));
const smooth=t=>(t=clamp(t))*t*(3-2*t);
export function paintVolumetricJoin(ctx,w,h,center,drops,progress=0,alpha=1){
 if(renderer===undefined)renderer=makeRenderer();if(!renderer)return false;
 const unit=Math.min(w*.16,h*.18),data={core:[0,0,0,center.r/unit],drops:Array(48).fill(0),impact:0};
 const near=[],far=[];
 for(const d of drops)(Math.hypot(d.x-center.x,d.y-center.y)>center.r+d.r+unit*.3?far:near).push(d);
 if(far.length&&!joinSprite){
  joinSprite=document.createElement('canvas');joinSprite.width=joinSprite.height=256;
  joinSprite.getContext('2d').drawImage(renderer.draw(256,256,100,128,128,0,{core:[0,0,0,1],drops:Array(48).fill(0),impact:0}),0,0);
 }
 ctx.save();ctx.globalAlpha*=alpha;
 for(const d of far)ctx.drawImage(joinSprite,d.x-d.r*1.28,d.y-d.r*1.28,d.r*2.56,d.r*2.56);
 near.slice(0,12).forEach((d,i)=>{
  const distance=Math.hypot(d.x-center.x,d.y-center.y),contact=1-smooth(Math.abs(distance-center.r-d.r)/(unit*.38));
  data.impact+=contact*.55;
  const depth=Math.sin(((d.id??i)+1)*2.4)*d.r*.4/unit;
  data.drops.splice(i*4,4,(d.x-center.x)/unit,(center.y-d.y)/unit,depth,d.r/unit);
 });
 ctx.drawImage(renderer.draw(w,h,unit,center.x,center.y,progress,data),0,0,w,h);ctx.restore();return true;
}
export function paintVolumetricBurst(ctx,w,h,q,r,x,y){
 // Fine ballistic spray, with size, depth, and focus varying independently.
 const cover=Math.hypot(w,h),fade=1-smooth((q-.65)/.3);
 for(let i=0;i<120;i++){
  const seed=Math.sin(i*127.1+4.7)*43758.5453,random=seed-Math.floor(seed),angle=i*2.39996+.4;
  const flight=clamp((q-random*.08)/.7),reach=r*(.8+flight*(1+random*4.5));
  const px=x+Math.cos(angle)*reach,py=y+Math.sin(angle)*reach*.78+flight*flight*r*.6;
  const size=(.65+random*random*4.3)*(1+flight*.6),alpha=fade*(.16+random*.5)*smooth(q/.04);
  ctx.save();ctx.globalAlpha=alpha;ctx.translate(px,py);ctx.rotate(angle);ctx.scale(1+flight*1.3,.8);
  const shine=ctx.createRadialGradient(-size*.25,-size*.3,0,0,0,size);shine.addColorStop(0,'#d4c6ff');shine.addColorStop(.28,'#9877ff');shine.addColorStop(.7,'#5427dc');shine.addColorStop(1,'#250e63');ctx.fillStyle=shine;ctx.beginPath();ctx.arc(0,0,size,0,Math.PI*2);ctx.fill();ctx.restore();
 }
 if(renderer===undefined)renderer=makeRenderer();
 if(renderer){ctx.drawImage(renderer.draw(w,h,r,x,y,q),0,0,w,h);return;}
 // Soft rolling wash for browsers without WebGL.
 ctx.save();ctx.globalAlpha=smooth(q/.8);const wash=ctx.createRadialGradient(x-r*.3,y-r*.4,0,x,y,r+cover*q*q);wash.addColorStop(0,'#8d6bff');wash.addColorStop(.45,'#4a2bff');wash.addColorStop(1,'#25115500');ctx.fillStyle=wash;ctx.fillRect(0,0,w,h);ctx.globalAlpha=smooth((q-.6)/.4);ctx.fillStyle='#4a2bff';ctx.fillRect(0,0,w,h);ctx.restore();
}
