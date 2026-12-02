const clamp=t=>Math.max(0,Math.min(1,t));
const ease=t=>(t=clamp(t))*t*(3-2*t);
const mix=(a,b,t)=>a+(b-a)*t;
export function paintProof(ctx,w,h,p,time=0,tint=1,staticScene=false){
 const enter=staticScene?1:ease((p-.31)/.018),exit=staticScene?1:1-ease((p-.432)/.008),alpha=enter*exit;
 if(alpha<=0)return;
 const stage=clamp((p-.318)/.108)*2,scale=staticScene?Math.min(w/700,h/560):Math.min(w/1440,h/900),r=54*scale;
 // Shared composition: wide shoulders, an open center, and a full-size third lens.
 const core={x:w*.5,y:h*(staticScene?.23:.51)},lenses=staticScene?
  [{x:w*.18,y:h*.65},{x:w*.5,y:h*.65},{x:w*.82,y:h*.65}]:
  [{x:w*.275,y:h*.555},{x:w*.725,y:h*.555},{x:w*.5,y:h*.715}];
 const white=tint>.4?'#fcfafd':'#d9d3f8';
 const line=(points,opacity=.3,width=.8)=>{ctx.globalAlpha=alpha*opacity;ctx.strokeStyle=white;ctx.lineWidth=width;ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();};
 const dot=(x,y,size,opacity=1)=>{ctx.globalAlpha=alpha*opacity;ctx.fillStyle=white;ctx.beginPath();ctx.arc(x,y,size,0,Math.PI*2);ctx.fill();};
 ctx.save();
 // Three tilted optical rings make a dimensional core around the original idea.
 for(let ring=0;ring<3;ring++){
  let last;
  const yaw=ring*Math.PI/3+(staticScene?0:time*.035),tilt=.48+ring*.32,R=r*(1.25+ring*.14);
  for(let j=0;j<=120;j++){
   const a=j/120*Math.PI*2,x=Math.cos(a)*R,y=Math.sin(a)*R*Math.cos(tilt),z=Math.sin(a)*R*Math.sin(tilt);
   const px=core.x+x*Math.cos(yaw)-y*Math.sin(yaw),py=core.y+x*Math.sin(yaw)+y*Math.cos(yaw);
   if(last)line([last,[px,py]],(.12+(z/R+1)*.19),z>0?1.1:.65);last=[px,py];
  }
 }
 lenses.forEach((lens,i)=>{
  const focus=Math.max(.12,1-Math.abs(stage-i)),resolved=staticScene?1:ease((p-(.318+i*.034))/.034);
  const radius=staticScene?Math.min(w*.13,h*.19):100*scale;
  const dx=lens.x-core.x,dy=lens.y-core.y,distance=Math.hypot(dx,dy),ux=dx/distance,uy=dy/distance;
  const start=[core.x+ux*r*.7,core.y+uy*r*.7],end=[lens.x-ux*radius,lens.y-uy*radius];
  const bend=[(start[0]+end[0])/2-uy*r*.32,(start[1]+end[1])/2+ux*r*.32];
  ctx.globalAlpha=alpha*(.18+focus*.22);ctx.strokeStyle=white;ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(...start);ctx.quadraticCurveTo(...bend,...end);ctx.stroke();
  const travel=staticScene?.65:(time*.17+i*.31)%1,q=1-travel;
  dot(q*q*start[0]+2*q*travel*bend[0]+travel*travel*end[0],q*q*start[1]+2*q*travel*bend[1]+travel*travel*end[1],1.6*scale,.55+focus*.4);
  // A translucent, double-rimmed aperture; a moving highlight implies refraction.
  ctx.globalAlpha=alpha;const glass=ctx.createRadialGradient(lens.x-radius*.35,lens.y-radius*.45,0,lens.x,lens.y,radius);
  glass.addColorStop(0,`rgba(245,239,255,${.12+focus*.1})`);glass.addColorStop(.6,'rgba(204,187,255,.035)');glass.addColorStop(1,'rgba(20,12,79,.15)');ctx.fillStyle=glass;ctx.beginPath();ctx.arc(lens.x,lens.y,radius,0,Math.PI*2);ctx.fill();
  ctx.globalAlpha=alpha*(.25+focus*.45);ctx.strokeStyle=white;ctx.lineWidth=.9;ctx.stroke();
  ctx.globalAlpha=alpha*.2;ctx.beginPath();ctx.arc(lens.x,lens.y,radius+5*scale,0,Math.PI*2);ctx.stroke();
  ctx.globalAlpha=alpha*(.5+focus*.4);ctx.lineWidth=1.8;ctx.beginPath();ctx.arc(lens.x,lens.y,radius,-2.7,-1.5);ctx.stroke();
  ctx.save();ctx.beginPath();ctx.arc(lens.x,lens.y,radius-7*scale,0,Math.PI*2);ctx.clip();
  let pattern;
  if(i===0)pattern=[[-.38,.15],[-.17,-.25],[.17,-.28],[.39,.08],[.1,.32],[-.08,.03]];
  else if(i===1)pattern=[[-.4,.28],[-.4,-.18],[0,-.18],[0,.18],[.38,.18],[.38,-.27]];
  else pattern=[[-.4,.25],[-.1,.25],[-.1,-.05],[.23,-.05],[.23,-.4],[.4,-.4]];
  const points=pattern.map(([x,y],j)=>{
   const a=j*2.399+i;
   return [lens.x+mix(Math.cos(a)*.7,x,resolved)*radius,lens.y+mix(Math.sin(a)*.7,y,resolved)*radius];
  });
  for(let j=0;j<16;j++){
   const a=j*2.399963,dist=radius*(.32+(j%5)*.12);
   dot(lens.x+Math.cos(a)*dist,lens.y+Math.sin(a)*dist,.7*scale,(1-resolved)*.5+.08);
  }
  if(i===0){for(const [a,b]of [[0,1],[1,2],[2,3],[3,4],[4,0],[1,5],[3,5]])line([points[a],points[b]],resolved*(.25+focus*.3));}
  else{line(points,resolved*(.35+focus*.4),1.2);}
  points.forEach(([x,y],j)=>dot(x,y,(j===points.length-1?2.7:1.6)*scale,.35+resolved*.55));
  ctx.restore();
  // Incomplete perimeter ticks evoke inspection, never a fabricated proof score.
  for(let k=0;k<3;k++){
   const a=-Math.PI*.5+k*Math.PI*2/3;
   line([[lens.x+Math.cos(a)*(radius+11*scale),lens.y+Math.sin(a)*(radius+11*scale)],[lens.x+Math.cos(a)*(radius+15*scale),lens.y+Math.sin(a)*(radius+15*scale)]],.35);
  }
 });
 const glow=ctx.createRadialGradient(core.x,core.y,0,core.x,core.y,r*.55);glow.addColorStop(0,'#fcfafdcc');glow.addColorStop(.12,'#ede7ff55');glow.addColorStop(1,'#eee4ff00');ctx.globalAlpha=alpha;ctx.fillStyle=glow;ctx.fillRect(core.x-r,core.y-r,r*2,r*2);dot(core.x,core.y,3.5*scale,1);
 ctx.globalAlpha=alpha*.95;ctx.fillStyle=white;ctx.font=`${staticScene?12:Math.max(12,12*scale)}px "JetBrains Mono",monospace`;ctx.textAlign='center';ctx.fillText('YOUR IDEA',core.x,core.y+r*.65);
 ctx.restore();
}
