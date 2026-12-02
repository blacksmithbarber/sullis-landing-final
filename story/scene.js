import {paintBubble} from './bubble.js';
import {paintPraise,paintBurst,proofTint} from './liquid.js';
import {getBrainRenderer} from './brain.js';
import {hemisphereMaze} from './hemisphere-maze.js';
import {choiceProgress,choiceGeometry,choicePath,choiceState} from './choice.js';
import {paintProof} from './proof.js';
import {paintMazeMaterial} from './maze-material.js';
export {paintBubble} from './bubble.js';
const INK='#0d0f1d', WHITE='#fcfafd', VIOLET='#8c71ff', EMBER='#f94d00';
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>(t=clamp(t))*t*(3-2*t);
function random(seed){let s=seed;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};}


export function createScene(canvas,{staticScene=false}={}){
  const ctx=canvas.getContext('2d',{alpha:false});if(!ctx)return null;
  const anatomicalBrain=getBrainRenderer();let lastProgress=0,lastTime=0;
  anatomicalBrain.ready.then(()=>{if(staticScene)render(lastProgress,lastTime);});
  addEventListener('brain-poster-ready',()=>{if(staticScene)render(lastProgress,lastTime);});
  let w=1,h=1,dpr=1;
  const pointer={x:0,y:0,targetX:0,targetY:0},surface=canvas.closest('.story-viewport')||(!staticScene&&document.querySelector('#story .story-viewport'))||canvas;
  const finePointer=matchMedia('(hover:hover) and (pointer:fine)'),reducedMotion=matchMedia('(prefers-reduced-motion:reduce)');
  const resetPointer=()=>{pointer.targetX=pointer.targetY=0;};
  const movePointer=event=>{
    if(staticScene||event.pointerType!=='mouse'||!finePointer.matches||reducedMotion.matches)return;
    const rect=canvas.getBoundingClientRect();
    pointer.targetX=clamp((event.clientX-rect.left)/rect.width*2-1,-1,1);pointer.targetY=clamp((event.clientY-rect.top)/rect.height*2-1,-1,1);
  };
  if(!staticScene){surface.addEventListener('pointermove',movePointer,{passive:true});surface.addEventListener('pointerleave',resetPointer);addEventListener('blur',resetPointer);}
  const rng=random(430),stars=Array.from({length:110},()=>({x:rng(),y:rng(),r:.25+rng()*.8,a:.12+rng()*.3}));
  const signals=Array.from({length:30},(_,i)=>({x:.12+rng()*.28,y:.40+rng()*.35,z:rng(),i}));
  const decisionRoute=[[.14,.76],[.19,.67],[.25,.62],[.28,.53],[.34,.49],[.37,.42]];
  decisionRoute.forEach(([x,y],i)=>Object.assign(signals[i],{x,y}));
  const edges=[];for(let i=0;i<signals.length;i++)for(let j=i+1;j<signals.length;j++){const d=Math.hypot(signals[i].x-signals[j].x,signals[i].y-signals[j].y);if(d<.09)edges.push([i,j]);}
  function resize(){const r=canvas.getBoundingClientRect();w=Math.max(1,r.width);h=Math.max(1,r.height);dpr=Math.min(window.devicePixelRatio||1,2);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);}
  const ro=new ResizeObserver(resize);ro.observe(canvas);resize();
  const line=(pts,color,width=1,alpha=1)=>{if(!pts.length)return;ctx.globalAlpha=alpha;ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();ctx.globalAlpha=1;};
  function dot(x,y,r,color=WHITE,alpha=1,glow=0){ctx.globalAlpha=alpha;if(glow){const g=ctx.createRadialGradient(x,y,0,x,y,glow);g.addColorStop(0,color);g.addColorStop(.12,color+'aa');g.addColorStop(1,color+'00');ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,glow,0,Math.PI*2);ctx.fill();}ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,Math.max(.2,r),0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;}
  function brain(mode,alpha,time,split=0,overhead=0,morph=0){
    const cx=w*(staticScene?.5:mix(.69,.5,split)),cy=h*(staticScene?.53:mix(.59,.60,overhead)),R=Math.min(w*(staticScene?.37:.205),h*(staticScene?.35:mix(.275,.23,overhead)));
    const model=anatomicalBrain.draw(mode,staticScene?0:time,split,overhead,morph,lastProgress);
    if(!model.image)return;
    ctx.save();ctx.globalAlpha=alpha;ctx.drawImage(model.image,cx-R*1.6,cy-R*1.6,R*3.2,R*3.2);ctx.restore();
    return model;
  }
  function drawSignals(time){
    const p=lastProgress,fade=1-smooth((p-.66)/.025);
    const positions=signals.map(s=>[s.x*w,s.y*h+Math.sin(time*.35+s.i)*1.3]);
    ctx.save();ctx.beginPath();ctx.rect(w*.08,h*.36,w*.36,h*.45);ctx.clip();
    for(const [k,[i,j]]of edges.entries()){
      if(k%3===0)continue;
      const connect=smooth((p-.522-(k%7)*.0025)/.022)*fade;
      if(connect>0)line([positions[i],positions[j]],'#8c88b1',.8,connect*.4);
    }
    for(const s of signals){
      const born=.443+s.i*.0014,appear=smooth((p-born)/.012)*fade;
      if(appear<=0)continue;
      const pulse=.7+.3*Math.sin(time*.8+s.i),[x,y]=positions[s.i];
      dot(x,y,s.i<6?1.8:1.15,WHITE,appear*(s.i<6?.95:.65)*pulse,s.i<6?6:0);
    }
    if(p>=.59&&fade>0){const route=positions.slice(0,decisionRoute.length);ctx.shadowColor=EMBER;ctx.shadowBlur=9;trace(route,smooth((p-.59)/.045)*fade,EMBER,2);ctx.shadowBlur=0;}
    ctx.restore();
  }
  function trace(points,progress,color,width){if(progress<=0||!points.length)return;const total=(points.length-1)*progress,end=Math.floor(total),arr=points.slice(0,end+1);if(end<points.length-1){const a=points[end],b=points[end+1],t=total-end;arr.push([mix(a[0],b[0],t),mix(a[1],b[1],t)]);}line(arr,color,width,.95);const tip=arr.at(-1);if(tip)dot(tip[0],tip[1],2,color,1,9);}
  function shineRoute(points,progress,color,core,width=2.2,alpha=1,time=0){
    if(progress<=0||!points.length)return;
    const total=(points.length-1)*clamp(progress),end=Math.floor(total),arr=points.slice(0,end+1);
    if(end<points.length-1){const a=points[end],b=points[end+1],t=total-end;arr.push([mix(a[0],b[0],t),mix(a[1],b[1],t)]);}
    ctx.save();ctx.lineJoin='round';ctx.lineCap='round';ctx.beginPath();arr.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
    ctx.globalAlpha=alpha*.85;ctx.strokeStyle=color;ctx.lineWidth=width;ctx.shadowColor=color;ctx.shadowBlur=12;ctx.stroke();
    ctx.shadowBlur=0;ctx.strokeStyle=core;ctx.lineWidth=width*.38;ctx.globalAlpha=alpha;ctx.stroke();
    const tip=arr.at(-1);if(tip)dot(...tip,2.1,core,alpha,11);
    if(!staticScene&&progress>.98){
      const at=(time*.11%1)*(arr.length-1),i=Math.floor(at),a=arr[i],b=arr[Math.min(i+1,arr.length-1)],t=at-i;
      dot(mix(a[0],b[0],t),mix(a[1],b[1],t),1.5,core,alpha*.8,7);
    }
    ctx.restore();
  }
  function mazeProjection(progress,R,cx,cy){
    // Lower the viewpoint during the routes, then return overhead for the card morph.
    const amount=staticScene?1:smooth((progress-.78)/.075)*(1-smooth((progress-.91)/.025));
    const pitch=(staticScene?.30:.39)*amount+pointer.y*.04*amount,yaw=pointer.x*.055*amount;
    const c=Math.cos(yaw),s=Math.sin(yaw),a=Math.cos(pitch),b=Math.sin(pitch);
    return ([x,y,z=0])=>{
      const u=x*c-y*s,v=x*s+y*c,perspective=1/(1-(v*b+z*a)*.13*amount);
      return [cx+u*R*perspective+pointer.x*2*amount,cy+(v*a-z*b)*R*perspective+pointer.y*1.5*amount];
    };
  }
  function drawMaze(progress,alpha,time=0){
    const R=Math.min(w*(staticScene?.37:.205),h*(staticScene?.35:.23)),cx=w*.5,cy=h*(staticScene?.53:.60);
    const project=mazeProjection(progress,R,cx,cy);
    paintMazeMaterial(ctx,{project,scale:R,alpha});
    const paths=hemisphereMaze.routes.map(p=>p.map(project)),venture=smooth((progress-.78)/.075),studio=smooth((progress-.86)/.075);
    shineRoute(paths[0],venture,'#ff762d','#ffe2c6',2.4,alpha,time);
    shineRoute(paths[1],studio,'#a98aff','#f0e5ff',2.4,alpha,time);
    shineRoute(paths[2],smooth((progress-.875)/.06),'#9d7bff','#e9dcff',2.1,alpha*.85,time);
    shineRoute(paths[3],smooth((progress-.89)/.04)*.6,'#9d7bff','#e9dcff',1.9,alpha*.65,time);
    const entryAlpha=alpha*smooth((progress-.78)/.012),entry=project([0,1.12]);for(const path of hemisphereMaze.routes.slice(0,2)){const elbow=project([0,path[0][1]]);line([entry,elbow,project(path[0])],WHITE,.8,entryAlpha*.5);}dot(...entry,2,WHITE,entryAlpha,9);
    if(venture>.98)dot(...paths[0].at(-1),3,EMBER,alpha,16);
    if(studio>.98){dot(...paths[1].at(-1),3,'#c7baff',alpha,16);dot(...paths[2].at(-1),3,'#c7baff',alpha,16);const stop=paths[3][Math.floor(paths[3].length*.6)];dot(...stop,2.5,'#9a9cb0',alpha,7);}
  }
  function render(progress,time=0){
    lastProgress=progress;lastTime=time;
    pointer.x=mix(pointer.x,pointer.targetX,.14);pointer.y=mix(pointer.y,pointer.targetY,.14);
    const p=clamp(progress),tint=proofTint(p);ctx.globalAlpha=1;
    ctx.fillStyle=tint>0?'rgb('+[13,15,29].map((v,i)=>Math.round(mix(v,[74,43,255][i],tint))).join(',')+')':INK;ctx.fillRect(0,0,w,h);
    if(tint<1){
      const halo=ctx.createRadialGradient(w*.5,h*.54,0,w*.5,h*.54,Math.max(w,h)*.55);halo.addColorStop(0,'#14204466');halo.addColorStop(1,'#0d0f1d00');ctx.globalAlpha=1-tint;ctx.fillStyle=halo;ctx.fillRect(0,0,w,h);ctx.globalAlpha=1;
      for(const s of stars)dot(s.x*w,s.y*h,s.r,'#b5add8',s.a*(.7+Math.sin(time*.2+s.x*60)*.15)*(1-tint));
    }
    if(p<.265)paintPraise(ctx,w,h,p,staticScene);
    else if(p<.31)paintBurst(ctx,w,h,p,staticScene);
    else if(p<.44)paintProof(ctx,w,h,p,time,tint,staticScene);
    else if(p<.78){
      const intro=smooth((p-.44)/.035),split=smooth((p-.66)/.03);if(split<1&&!staticScene)drawSignals(time);
      if(p<.52)brain('sense',intro,time);else if(p<.59)brain('decide',1,time);else if(p<.66)brain('build',1,time);else brain('split',1,time,split,smooth((p-.695)/.04),smooth((p-.735)/.045));
      if(p>.765){
        const R=Math.min(w*.205,h*.23),material=smooth((p-.765)/.015);
        paintMazeMaterial(ctx,{project:([x,y])=>[w*.5+x*R,h*.60+y*R],scale:R,alpha:material,depth:material});
      }
    }
    else if(p<.935||staticScene||!choiceState.targets.length)drawMaze(Math.min(p,.949),1,time);
    else drawChoiceMorph(choiceProgress(p));
  }
  function drawChoiceMorph(t){
    for(let i=0;i<2;i++){
      const color=i?VIOLET:EMBER,{box,source,target,contour}=choiceGeometry(w,h,i,t),side=i?1:-1;
      const sourceMin=i?.05:-.95;
      // Keep the maze's proportions as its container unfolds around it.
      const settle=smooth(t),artWidth=mix(source.width,target.width*.47,settle),artHeight=mix(source.height,target.height*.70,settle);
      const artX=box.x+(box.width-artWidth-box.width*.03)*settle,artY=box.y+box.height*.06*settle;
      const project=([x,y])=>[artX+(x-sourceMin)/.9*artWidth,artY+(y+1)/2*artHeight];
      const silhouette=new Path2D(choicePath(contour,box)),edge=smooth(t/.18)*(1-smooth((t-.86)/.14));
      ctx.save();ctx.fillStyle=i?'rgba(83,54,171,.05)':'rgba(151,55,22,.05)';ctx.globalAlpha=smooth(t/.18);ctx.fill(silhouette);ctx.strokeStyle=color;ctx.lineWidth=.8;ctx.shadowColor=color;ctx.shadowBlur=Math.sin(t*Math.PI)*12;ctx.globalAlpha=edge*.65;ctx.stroke(silhouette);ctx.globalAlpha=1;ctx.clip(silhouette);ctx.shadowBlur=0;
      const artAlpha=1-settle*.45;
      paintMazeMaterial(ctx,{project,scale:artHeight/2,alpha:artAlpha,side,depth:1-settle*.85,foundation:1-settle});
      for(const routeIndex of i?[1,2,3]:[0]){const path=hemisphereMaze.routes[routeIndex].map(project);shineRoute(path,routeIndex===3?.6:1,routeIndex===0?'#ff762d':'#a98aff',routeIndex===0?'#ffe2c6':'#f0e5ff',1.8,artAlpha*(1-settle*.5));}
      ctx.restore();
    }
  }
  return {render,resize,destroy(){ro.disconnect();if(!staticScene){surface.removeEventListener('pointermove',movePointer);surface.removeEventListener('pointerleave',resetPointer);removeEventListener('blur',resetPointer);}}};
}
