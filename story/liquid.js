import {paintVolumetricBurst,paintVolumetricJoin} from './burst.js';
import {paintBubble} from './bubble.js';

const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>(x=clamp(x))*x*(3-2*x);
const polar=(c,r,a)=>({x:c.x+Math.cos(a)*r,y:c.y+Math.sin(a)*r});

function bridge(path,a,b){
  const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy),sum=a.r+b.r;
  if(d<Math.abs(a.r-b.r)+.1||d>sum+Math.min(a.r,b.r)*1.6)return false;
  const acos=x=>Math.acos(Math.max(-1,Math.min(1,x)));
  const u1=d<sum?acos((a.r*a.r+d*d-b.r*b.r)/(2*a.r*d)):0;
  const u2=d<sum?acos((b.r*b.r+d*d-a.r*a.r)/(2*b.r*d)):0;
  const angle=Math.atan2(dy,dx),spread=acos((a.r-b.r)/d);
  const v=.58*smooth(1-Math.max(0,d-sum)/(Math.min(a.r,b.r)*1.6));
  const angles=[angle+u1+(spread-u1)*v,angle-u1-(spread-u1)*v,angle+Math.PI-u2-(Math.PI-u2-spread)*v,angle-Math.PI+u2+(Math.PI-u2-spread)*v];
  const [p1,p2,p3,p4]=[polar(a,a.r,angles[0]),polar(a,a.r,angles[1]),polar(b,b.r,angles[2]),polar(b,b.r,angles[3])];
  const handle=Math.min(v*2.4,Math.hypot(p1.x-p3.x,p1.y-p3.y)/sum)*Math.min(1,d*2/sum);
  const c1=polar(p1,a.r*handle,angles[0]-Math.PI/2),c2=polar(p3,b.r*handle,angles[2]+Math.PI/2),c3=polar(p4,b.r*handle,angles[3]-Math.PI/2),c4=polar(p2,a.r*handle,angles[1]+Math.PI/2);
  // Match the circles' clockwise winding so overlaps fill as one liquid surface.
  path.moveTo(p1.x,p1.y);path.lineTo(p2.x,p2.y);path.bezierCurveTo(c4.x,c4.y,c3.x,c3.y,p4.x,p4.y);path.lineTo(p3.x,p3.y);path.bezierCurveTo(c2.x,c2.y,c1.x,c1.y,p1.x,p1.y);path.closePath();return true;
}

function paintUnion(ctx,center,drops){
  const path=new Path2D(),joined=[],far=[];
  for(const d of drops){if(bridge(path,center,d)||Math.hypot(d.x-center.x,d.y-center.y)<center.r+d.r)joined.push(d);else far.push(d);}
  for(const d of far)paintBubble(ctx,d.x,d.y,d.r);
  if(!joined.length){paintBubble(ctx,center.x,center.y,center.r);return;}
  for(const c of [center,...joined]){path.moveTo(c.x+c.r,c.y);path.arc(c.x,c.y,c.r,0,Math.PI*2);}
  ctx.save();const {x,y,r}=center;
  const g=ctx.createRadialGradient(x-r*.3,y-r*.4,r*.02,x+r*.1,y+r*.15,r*1.18);g.addColorStop(0,'#bdadff');g.addColorStop(.21,'#8d72ff');g.addColorStop(.49,'#5932f5');g.addColorStop(.8,'#35189c');g.addColorStop(1,'#35189c');ctx.fillStyle=g;ctx.fill(path);
  ctx.clip(path);const shine=ctx.createRadialGradient(x-r*.27,y-r*.45,0,x-r*.27,y-r*.45,r*.44);shine.addColorStop(0,'#ffffffbb');shine.addColorStop(.2,'#eae0ff66');shine.addColorStop(1,'#cab5ff00');ctx.fillStyle=shine;ctx.fillRect(x-r*3,y-r*3,r*6,r*6);
  for(const c of joined){const glow=ctx.createRadialGradient(c.x-c.r*.3,c.y-c.r*.4,0,c.x,c.y,c.r*1.15);glow.addColorStop(0,'#bdadff');glow.addColorStop(.25,'#8d72ff');glow.addColorStop(1,'#5932f500');ctx.fillStyle=glow;ctx.fillRect(c.x-c.r*1.5,c.y-c.r*1.5,c.r*3,c.r*3);}
  for(const c of [center,...joined]){ctx.fillStyle=c===center?'#ffffff99':'#e8ddff88';ctx.beginPath();ctx.ellipse(c.x-c.r*.31,c.y-c.r*.57,Math.max(.8,c.r*.11),Math.max(.5,c.r*.05),-.6,0,Math.PI*2);ctx.fill();}
  ctx.restore();
}

export function praiseGeometry(w,h,p,staticScene=false){
  const base=Math.min(w*.16,h*.18),cx=w*.5,cy=h*(staticScene?.51:.54);
  // Twelve independent arrivals; quote timing is deliberately separate.
  const angles=[-2.85,-.32,2.55,.65,-2.4,.08,2.95,.98,-3.05,-.6,2.2,.35];
  const phases=angles.map((_,i)=>clamp((p-(.121+i*.0084))/.047));
  const absorbed=phases.reduce((sum,t)=>sum+smooth((t-.67)/.33),0)/phases.length;
  const center={x:cx,y:cy,r:base*(.38+.77*absorbed)};
  const drops=phases.flatMap((t,i)=>{
    if(t<=0||t>=.999)return [];
    const angle=angles[i],dx=Math.cos(angle),dy=Math.sin(angle),radius=base*(.13+(i*7%5)*.027);
    const margin=radius*2+28;
    const edge=Math.min((dx<0?cx+margin:w-cx+margin)/Math.abs(dx),(dy<0?cy+margin:h-cy+margin)/Math.abs(dy));
    const distance=edge*(1-smooth(t)),bend=Math.sin(t*Math.PI)*base*(i%2?.28:-.28);
    return [{x:cx+dx*distance-dy*bend,y:cy+dy*distance+dx*bend,r:radius*(1-.96*smooth((t-.78)/.22)),phase:t,id:i}];
  });
  return {center,drops};
}

export function praiseQuoteState(p,index){
  const start=.121+index*.045,local=(p-start)/.045;
  const opacity=smooth(local/.18)*(1-smooth((local-.66)/.34));
  return {opacity,scale:.96+.09*smooth(local/.3),y:10*(1-smooth(local/.25))-8*smooth((local-.66)/.34)};
}

export function paintPraise(ctx,w,h,p,staticScene=false,alpha=1){
  const {center,drops}=praiseGeometry(w,h,p,staticScene);
  if(!paintVolumetricJoin(ctx,w,h,center,drops,p,alpha)){ctx.save();ctx.globalAlpha=alpha;paintUnion(ctx,center,drops);ctx.restore();}return center;
}

export function proofTint(p){return p<.31?0:p<.37?1:1-smooth((p-.37)/.065);}

export function paintBurst(ctx,w,h,p,staticScene=false){
  const base=Math.min(w*.16,h*.18),x=w*.5,y=h*(staticScene?.51:.54),t=clamp((p-.265)/.045),r=base*1.15;
  if(t<.14){
    const pressure=Math.sin(t/.14*Math.PI)*.025;
    if(!paintVolumetricJoin(ctx,w,h,{x,y,r:r*(1+pressure)},[],p))paintBubble(ctx,x,y,r);return;
  }
  // A quick release spends most of the scroll distance on the slower liquid wash.
  // Remap animation time rather than changing or intercepting the user's scroll.
  const release=clamp((t-.14)/.86),q=1-(1-release)**3;
  if(q<.07&&!paintVolumetricJoin(ctx,w,h,{x,y,r},[],p))paintBubble(ctx,x,y,r);
  ctx.save();ctx.globalAlpha=smooth(q/.07);paintVolumetricBurst(ctx,w,h,q,r,x,y);ctx.restore();
}
