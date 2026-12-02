import './evidence-home.js';
const story=document.querySelector('.trust-story'),chapters=[...document.querySelectorAll('.chapter')], hero=document.querySelector('.hero-copy');
const mobile=matchMedia('(max-width:767px)'),reduced=matchMedia('(prefers-reduced-motion:reduce)');
let pending=false,last=-1,chapterTimer;
function update(){pending=false;const stacked=mobile.matches||reduced.matches;
 if(stacked){clearTimeout(chapterTimer);chapters.forEach(c=>{c.inert=false;c.classList.add('is-active')});hero.style.opacity=1;return}
 const r=story.getBoundingClientRect(),travel=story.offsetHeight-innerHeight;
 const p=Math.max(0,Math.min(1,-r.top/Math.max(1,travel)));
 const i=p<.28?0:p<.64?1:2;
 if(i!==last){clearTimeout(chapterTimer);chapters.forEach(c=>{c.inert=true;c.classList.remove('is-active')});chapterTimer=setTimeout(()=>{chapters[i].inert=false;chapters[i].classList.add('is-active')},920);last=i}
 hero.style.opacity=String(Math.max(0,1-scrollY/(innerHeight*.45)));
}
function queue(){if(!pending){pending=true;requestAnimationFrame(update)}}
addEventListener('scroll',queue,{passive:true});addEventListener('resize',()=>{last=-1;queue()});mobile.addEventListener('change',()=>{last=-1;queue()});reduced.addEventListener('change',()=>{last=-1;queue()});update();
