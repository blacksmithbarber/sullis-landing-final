import {DEMO_SIGNALS} from './signals.js';
import {paintBubble} from './bubble.js';
import {paintVolumetricJoin} from './burst.js';

// Each ambient point owns a sample signal. A stronger pulse reveals its label.
export function mountHero(canvas){
  if(!canvas)return;
  const ctx=canvas.getContext('2d',{alpha:false});if(!ctx)return;
  const hero=canvas.parentElement,copy=hero.querySelector('.ambient-hero-copy');
  const layer=document.createElement('div');layer.className='hero-signal-layer';layer.setAttribute('aria-hidden','true');hero.appendChild(layer);
  const disclosure=document.createElement('p');disclosure.className='hero-signal-disclosure';disclosure.textContent='Illustrative signals · sample data';hero.appendChild(disclosure);
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let seed=8391,w=1,h=1,dpr=1,active=true,last=0,pointerX=0,pointerY=0,nextSignal=0,cursor=0,transition=0,enabled=true,origin=null,movingPoint=null;
  const smooth=t=>(t=Math.max(0,Math.min(1,t)))*t*(3-2*t);
  const rng=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  const points=Array.from({length:290},(_,i)=>({x:rng(),y:rng(),depth:.2+rng()*.8,r:.35+rng()*1.05,phase:rng()*Math.PI*2,speed:.32+rng()*.65,drift:rng()*Math.PI*2,bright:rng()>.81,signal:DEMO_SIGNALS[i%DEMO_SIGNALS.length]}));
  const visible=[];
  const pointPosition=(p,time)=>({x:p.x*w+Math.sin(time*.065+p.drift)*9*p.depth+pointerX*p.depth*5,y:p.y*h+Math.cos(time*.055+p.drift)*7*p.depth+pointerY*p.depth*4});
  const intersects=(a,b,pad=0)=>a.x<b.x+b.width+pad&&a.x+a.width>b.x-pad&&a.y<b.y+b.height+pad&&a.y+a.height>b.y-pad;
  function blockers(){const base=hero.getBoundingClientRect();return [copy,disclosure,hero.querySelector('.ambient-hero-scroll')].filter(Boolean).map(el=>{const r=el.getBoundingClientRect();return{x:r.left-base.left,y:r.top-base.top,width:r.width,height:r.height};});}
  function placement(pos,width,height,blocked){
    const margin=w<600?20:30,top=w<600?104:115;
    const candidates=[{x:pos.x+16,y:pos.y-10},{x:pos.x-width-16,y:pos.y-10},{x:pos.x-width/2,y:pos.y-height-15},{x:pos.x-width/2,y:pos.y+15}];
    for(const p of candidates){const rect={...p,width,height};if(p.x<margin||p.x+width>w-margin||p.y<top||p.y+height>h-50)continue;if(blocked.some(b=>intersects(rect,b,20)))continue;if(visible.some(v=>v.rect&&intersects(rect,v.rect,18)))continue;return rect;}return null;
  }
  function addSignal(time,blocked){
    if(visible.length>=(w<600?1:3))return;
    const node=document.createElement('div');node.className='hero-signal-label';
    const text=document.createElement('span');text.className='hero-signal-text';node.appendChild(text);layer.appendChild(node);
    const amount=w<600?155:points.length;
    for(let n=0;n<amount;n++){
      const index=(cursor+n*37)%amount,p=points[index];if(visible.some(v=>v.point===p))continue;
      text.textContent=p.signal.text;
      const position=pointPosition(p,time),rect=placement(position,node.offsetWidth,node.offsetHeight,blocked);if(!rect)continue;
      visible.push({point:p,node,born:time,rect,offsetX:rect.x-position.x,offsetY:rect.y-position.y});cursor=(index+41)%amount;return;
    }
    node.remove();
  }
  function clearLabels(){for(const v of visible)v.node.remove();visible.length=0;nextSignal=0;}
  function render(seconds){
    ctx.fillStyle='#0d0f1d';ctx.fillRect(0,0,w,h);
    const ambience=ctx.createRadialGradient(w*.5,h*.48,0,w*.5,h*.48,Math.max(w,h)*.62);ambience.addColorStop(0,'#141b3760');ambience.addColorStop(1,'#0d0f1d00');ctx.fillStyle=ambience;ctx.fillRect(0,0,w,h);
    const blocked=blockers();
    layer.style.opacity=String(1-smooth(transition/.3));
    if(!reduce.matches){for(let i=visible.length-1;i>=0;i--)if(seconds-visible[i].born>6.5){visible[i].node.remove();visible.splice(i,1);}}
    if(transition===0&&((reduce.matches&&!visible.length)||(!reduce.matches&&seconds>=nextSignal))){addSignal(seconds,blocked);nextSignal=seconds+2.7;}
    const amount=w<600?155:points.length;
    for(let i=0;i<amount;i++){
      const p=points[i],{x,y}=pointPosition(p,seconds),selected=visible.find(v=>v.point===p);
      if(transition>0&&p===movingPoint)continue;
      const wave=(Math.sin(seconds*p.speed+p.phase)+1)/2;
      const age=selected?seconds-selected.born:0;
      const envelope=selected?(reduce.matches?1:Math.min(1,age/.55,(6.5-age)/.85)):0;
      const wink=Math.max(wave**9,envelope);
      const centerMask=Math.exp(-(((x-w*.5)/(w*.36))**2+((y-h*.47)/(h*.3))**2));
      const alpha=(selected?.35+wink*.6:(.08+p.depth*.12+wink*(p.bright?.75:.37))*(1-centerMask*.6))*(1-smooth(transition)*.65);
      const radius=p.r*(.75+wink*.3)+(selected?.4:0);
      if(p.bright||wink>.7){const glow=ctx.createRadialGradient(x,y,0,x,y,3+radius*5);glow.addColorStop(0,`rgba(211,207,255,${alpha*.8})`);glow.addColorStop(.18,`rgba(165,157,235,${alpha*.3})`);glow.addColorStop(1,'rgba(156,147,230,0)');ctx.fillStyle=glow;ctx.beginPath();ctx.arc(x,y,3+radius*5,0,Math.PI*2);ctx.fill();}
      ctx.fillStyle=`rgba(${p.bright||selected?'236,233,255':'170,171,209'},${alpha})`;ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);ctx.fill();
      if(selected){
        // The label stays attached to its node throughout the same pulse.
        const target={...selected.rect,x:x+selected.offsetX,y:y+selected.offsetY};selected.rect=target;
        selected.node.style.transform=`translate3d(${target.x}px,${target.y}px,0)`;selected.node.style.opacity=String(Math.max(0,envelope));
        const lx=target.x>x?target.x-5:Math.min(target.x+target.width+5,x),ly=Math.max(target.y+7,Math.min(y,target.y+target.height-5));
        ctx.strokeStyle=`rgba(161,147,255,${envelope*.26})`;ctx.lineWidth=.6;ctx.beginPath();ctx.moveTo(x+3,y);ctx.lineTo(lx,ly);ctx.stroke();
      }
    }
    if(transition>0&&origin&&movingPoint){
      const travel=smooth((transition-.06)/.6),growth=smooth((transition-.42)/.58);
      const x=origin.x*w+(w*.5-origin.x*w)*travel,y=origin.y*h+(h*.54-origin.y*h)*travel;
      const radius=movingPoint.r+(Math.min(w*.16,h*.18)*.38-movingPoint.r)*growth;
      const shell=smooth((transition-.3)/.22);
      if(shell>0&&!paintVolumetricJoin(ctx,w,h,{x,y,r:Math.max(1,radius)},[],0,shell))paintBubble(ctx,x,y,Math.max(1,radius),shell);
      ctx.save();ctx.globalAlpha=1-shell;
      const glow=ctx.createRadialGradient(x,y,0,x,y,12);glow.addColorStop(0,'#fcfafd');glow.addColorStop(.15,'#fcfafd99');glow.addColorStop(1,'#fcfafd00');ctx.fillStyle=glow;ctx.fillRect(x-12,y-12,24,24);
      ctx.fillStyle='#fcfafd';ctx.beginPath();ctx.arc(x,y,2.5,0,Math.PI*2);ctx.fill();
      ctx.restore();
    }
  }
  function resize(){const box=canvas.getBoundingClientRect();w=Math.max(1,box.width);h=Math.max(1,box.height);dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);clearLabels();if(enabled)render(reduce.matches?0:performance.now()/1000);}
  const ro=new ResizeObserver(resize);ro.observe(canvas);resize();document.fonts?.ready.then(resize);
  const observer=new IntersectionObserver(entries=>{active=entries[0].isIntersecting;});observer.observe(canvas);
  hero.addEventListener('pointermove',e=>{const r=canvas.getBoundingClientRect();pointerX=(e.clientX-r.left)/r.width-.5;pointerY=(e.clientY-r.top)/r.height-.5;},{passive:true});
  reduce.addEventListener('change',resize);
  function tick(time){requestAnimationFrame(tick);if(!enabled||!active||reduce.matches||document.hidden||time-last<32)return;last=time;render(time/1000);}
  requestAnimationFrame(tick);
  return {
    setTransition(value){
      transition=Math.max(0,Math.min(1,value));
      layer.style.opacity=String(1-smooth(transition/.3));
      if(transition>0&&!origin){movingPoint=visible[0]?.point||points.reduce((a,b)=>Math.hypot(a.x-.23,a.y-.25)<Math.hypot(b.x-.23,b.y-.25)?a:b);const p=pointPosition(movingPoint,performance.now()/1000);origin={x:p.x/w,y:p.y/h};}
      if(transition===0){origin=null;movingPoint=null;}
    },
    setEnabled(value){enabled=value;},
    resize
  };
}
