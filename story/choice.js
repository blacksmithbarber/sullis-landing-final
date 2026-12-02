const clamp=t=>Math.max(0,Math.min(1,t));
const ease=t=>(t=clamp(t))*t*(3-2*t);
export const choiceProgress=p=>ease((p-.935)/.06);
export const choiceState={targets:[]};
// Matching cubic segments let a hemisphere unfold into a rectangle without
// introducing new corners midway through the morph. Straight sections grow
// out of initially zero-length edges; the curved sections retain their tangents.
const hemisphere=[['M',1,0],['C',1,0,1,0,1,0],['L',1,1],['C',1,1,1,1,1,1],['L',1,1],['C',.447715,1,0,.776142,0,.5],['L',0,.5],['C',0,.223858,.447715,0,1,0],['L',1,0]];
const rectangle=[['M',1,0],['C',1,0,1,0,1,0],['L',1,1],['C',1,1,1,1,1,1],['L',0,1],['C',0,1,0,1,0,1],['L',0,0],['C',0,0,0,0,0,0],['L',1,0]];
export function choicePath(contour,{x=0,y=0,width,height}){
 return contour.map(([command,...points])=>command+points.map((v,i)=>((i%2?y:x)+v*(i%2?height:width)).toFixed(3)).join(' ')).join(' ')+' Z';
}
export function choiceGeometry(w,h,index,t){
 const R=Math.min(w*.205,h*.23),source={x:w*.5+(index? .05:-.95)*R,y:h*.60-R,width:R*.9,height:R*2};
 const target=choiceState.targets[index]||source;
 const box=Object.fromEntries(['x','y','width','height'].map(k=>[k,source[k]+(target[k]-source[k])*t]));
 const contour=hemisphere.map((segment,i)=>segment.map((v,k)=>{
  if(k===0)return v;
  const value=v+(rectangle[i][k]-v)*t;
  return index&&k%2===1?1-value:value;
 }));
 return {box,source,target,contour};
}
export function mountChoice(story){
 const products=document.querySelector('#products');if(!story||!products)return {update(){},configure(){}};
 const home=document.createComment('Product choice location');products.before(home);
 const viewport=story.querySelector('.story-viewport'),panels=[...products.querySelectorAll('.product-panel')];
 let connected=false,lastP=0;
 const contents=panels.map(panel=>{const content=document.createElement('div');content.className='choice-content';while(panel.firstChild)content.append(panel.firstChild);panel.append(content);return content;});
 function update(p){lastP=p;if(!connected)return;const t=choiceProgress(p),visible=p>=.935;
  products.style.visibility=visible?'visible':'hidden';products.inert=t<.82;products.style.pointerEvents=t>.82?'auto':'none';
  products.querySelector('.section-intro').style.opacity=String(ease((t-.45)/.4));
  products.querySelector('.section-intro').style.transform=`translateY(${18*(1-t)}px)`;
  panels.forEach((panel,i)=>{const {box,target,contour}=choiceGeometry(viewport.clientWidth,viewport.clientHeight,i,t);
   panel.style.transformOrigin='0 0';panel.style.transform=`translate(${box.x-target.x}px,${box.y-target.y}px) scale(${box.width/target.width},${box.height/target.height})`;
   panel.style.clipPath=`path('${choicePath(contour,{width:target.width,height:target.height})}')`;
   panel.style.setProperty('--choice-fill',String(ease((t-.4)/.6)*.78));panel.style.setProperty('--choice-edge',String(ease((t-.86)/.14)));
   contents[i].style.opacity=String(ease((t-.62)/.33));contents[i].style.transform=`translateY(${22*(1-t)}px)`;
  });
 }
 function layout(){if(!connected)return;panels.forEach(p=>{p.style.transform='none';});const base=viewport.getBoundingClientRect();choiceState.targets=panels.map(p=>{const r=p.getBoundingClientRect();return{x:r.left-base.left,y:r.top-base.top,width:r.width,height:r.height};});update(lastP);}
 function configure(value){connected=value;products.classList.remove('story-choice-handoff');products.classList.toggle('morph-choice',value);
  if(value){viewport.append(products);layout();}else{home.after(products);products.style.visibility='';products.style.pointerEvents='';products.inert=false;products.querySelector('.section-intro').style.cssText='';panels.forEach((p,i)=>{p.style.cssText='';contents[i].style.cssText='';});}
 }
 addEventListener('resize',layout);document.fonts?.ready.then(layout);
 document.addEventListener('click',event=>{const link=event.target.closest('a[href="#products"]');if(!connected||!link)return;event.preventDefault();const top=scrollY+story.getBoundingClientRect().top;scrollTo({top:top+story.offsetHeight-innerHeight,behavior:'smooth'});});
 return {update,configure};
}
