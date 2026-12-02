import {createScene} from './scene.js';
import {mountHero} from './hero.js';
import {praiseQuoteState} from './liquid.js';
import {mountChoice} from './choice.js';

const heroMotion=mountHero(document.querySelector('#hero-canvas'));

const states=[
  {at:0,kicker:'GOOD INTENTIONS. UNTESTED ASSUMPTIONS.',title:'Everyone says your idea is great.',deck:'But is it worth building?',context:'Evidence-driven venture building.<br>For one idea or a whole pipeline.'},
  {at:.265,kicker:'THE MOMENT TO ASK A HARDER QUESTION',title:'That’s the problem.',deck:'Confidence can grow before the evidence does.',context:'Keep the idea.<br>Start questioning the assumptions.'},
  {at:.31,kicker:'A BETTER STARTING POINT',title:'Praise isn’t proof.',deck:'The right questions change the next move.',context:'The idea is still yours. Let it earn your confidence.'},
  {at:.44,kicker:'01 / SENSE',title:'Sullis is your business’s brain.',deck:'Sense the market. Perceive what matters.',context:'Customer behavior. Competition. Market shifts.<br>Start with what is happening.'},
  {at:.52,kicker:'02 / DECIDE',title:'Turn signals into a clearer picture.',deck:'The frontal cortex turns perception into a decision.',context:'Scope the business. Model the economics.<br>Choose a direction with reasons.'},
  {at:.59,kicker:'03 / ACT · BUILD',title:'Turn evidence into your next move.',deck:'The central cortex turns the decision into action.',context:'Product strategy. Product tactics. Product build.<br>Then learn from what happens.'},
  {at:.66,kicker:'THE SHARED INTELLIGENCE CORE',title:'One intelligence. Two hemispheres.',deck:'Two ways to build. One commitment to evidence.',context:'Depth for one venture.<br>Perspective across a whole pipeline.'},
  {at:.78,kicker:'SULLIS VENTURE / FOR FOUNDERS',title:'One idea, all the way through.',deck:'One clear route from idea to evidence.',context:'Discovery → validation → economics<br>→ a build-ready plan.'},
  {at:.86,kicker:'SULLIS STUDIO / FOR VENTURE TEAMS',title:'A whole pipeline.',deck:'Test more. Stop earlier. Back what works.',context:'Explore the branches. Pause or stop earlier.<br>Build a portfolio of supported ventures.'}
];
const story=document.querySelector('#story'),hero=document.querySelector('#hero'),canvas=document.querySelector('#hero-canvas')||document.querySelector('#story-canvas');
let scene=canvas?createScene(canvas):null,lastIndex=-1,active=true,p=0,lastFrame=0,connected=false;
const choice=mountChoice(story);
const motion=matchMedia('(prefers-reduced-motion: reduce)'),desktop=matchMedia('(min-width:901px)');
const heroScroll=document.querySelector('.ambient-hero-scroll');
function updateHeroScroll(){if(heroScroll)heroScroll.href=desktop.matches&&!motion.matches?'#story':'#mobile-story';}
updateHeroScroll();desktop.addEventListener('change',updateHeroScroll);motion.addEventListener('change',updateHeroScroll);
heroScroll?.addEventListener('click',event=>{if(!connected)return;event.preventDefault();const top=scrollY+story.getBoundingClientRect().top;scrollTo({top:top+(story.offsetHeight-innerHeight)*.12,behavior:'smooth'});});
const labels=document.querySelector('#scene-labels');
function label(text,x,y,type=''){return `<span class="floating-label ${type}" style="left:${x}%;top:${y}%">${text}</span>`;}
function sceneLabels(i){
  if(i===2)return label('<small>01 / CUSTOMER DISCOVERY</small><b>Who has this problem?</b>',27.5,39,'question proof-question')+label('<small>02 / ALTERNATIVES</small><b>What do they do today?</b>',72.5,39,'question proof-question')+label('<small>03 / WILLINGNESS TO PAY</small><b>Will they pay to fix it?</b>',50,39,'question proof-question proof-question-pay');
  if(i>=3&&i<=5){
    const region=(name,description,x,y,stage,color)=>label(`<b>${name}</b><small>${description}</small>`,x,y,`brain-region ${color} ${i===stage?'is-active':''}`);
    return label('CUSTOMER INTERVIEW',19,37)+label('SEARCH TREND',29,50)+label('SUPPORT TICKETS',14,64)+label('COMPETITOR PRICE',34,74)+label('YOUR IDEA',14,80)
      +(i===3?region('SENSE / PERCEIVE','BACK · THE MARKET',70,85,3,'region-sense'):i===4?region('DECIDE','FRONTAL CORTEX',70,85,4,'region-decide'):region('ACT / BUILD','CENTRAL CORTEX',70,85,5,'region-act'))
      +(i===5?label('NEXT MOVE',39,40,'accent'):'');
  }
  if(i===6)return label('SULLIS VENTURE',28,54,'accent')+label('FOR FOUNDERS',28,58)+label('SULLIS STUDIO',72,54,'studio')+label('FOR VENTURE TEAMS',72,58);
  if(i===7||i===8)return label('SULLIS VENTURE',28,47,'accent')+label('SULLIS STUDIO',72,47,'studio')+label('DISCOVERY',32,73)+label('VALIDATION',31,63)+label('ECONOMICS',32,54)+label('BUILD-READY PLAN',37,40,'accent')+(i===8?label('PORTFOLIO',65,40,'studio')+label('PAUSE / STOP',70,67):'');
  return '';
}
const smoothIntro=t=>(t=Math.max(0,Math.min(1,t)))*t*(3-2*t);
function update(){
  if(!story)return;
  const top=scrollY+story.getBoundingClientRect().top,travel=story.offsetHeight-innerHeight;
  p=Math.max(0,Math.min(1,(scrollY-top)/Math.max(1,travel)));
  choice.update(p);
  let idx=0;states.forEach((s,i)=>{if(p>=s.at)idx=i;});
  document.querySelector('#story-progress').style.transform=`scaleX(${p})`;
  if(idx!==lastIndex){lastIndex=idx;const s=states[idx];document.querySelector('#story-kicker').textContent=s.kicker;document.querySelector('#story-title').textContent=s.title;document.querySelector('#story-deck').textContent=s.deck;document.querySelector('#story-context').innerHTML=s.context;document.querySelector('#scene-count').textContent=String(idx+1).padStart(2,'0');labels.innerHTML=sceneLabels(idx);document.querySelector('.story-heading').classList.toggle('is-final',idx===9);document.querySelector('.story-viewport').classList.toggle('is-maze',idx===7||idx===8);}
  const reveal=connected?smoothIntro((p-.045)/.055):1;
  document.querySelector('.story-viewport').classList.toggle('is-hemispheres',idx===6);
  document.querySelector('.story-viewport').classList.toggle('is-proof',idx===2);
  document.body.classList.toggle('purple-story',connected&&p>=.3&&p<.435);
  if(connected){
    heroMotion?.setTransition(p/.12);heroMotion?.setEnabled(p<.12);
    const opacity=1-smoothIntro((p-.015)/.055),copy=hero.querySelector('.ambient-hero-copy');
    copy.style.opacity=String(opacity);copy.style.pointerEvents=opacity>.5?'auto':'none';
    heroScroll.style.opacity=String(opacity);heroScroll.style.pointerEvents=opacity>.5?'auto':'none';
    hero.querySelector('.hero-signal-disclosure').style.opacity=String(1-smoothIntro(p/.03));
  }
  const handoff=p>=.77&&p<.78?1-smoothIntro((p-.77)/.01):p>=.78&&p<.792?smoothIntro((p-.78)/.012):1;
  const exit=connected?1-smoothIntro((p-.925)/.025):1;
  for(const selector of ['.story-heading','#story-context','.story-bottom','#scene-labels']){const el=document.querySelector(selector);el.style.opacity=String(reveal*exit*(selector==='.story-bottom'?1:handoff));if(selector==='#story-context'||selector==='.story-bottom')el.style.pointerEvents=reveal*exit>.8?'auto':'none';}
  document.querySelector('#praise-quotes').style.opacity=String(idx===0?reveal:0);
  for(const [i,selector]of ['.quote-a','.quote-b','.quote-c'].entries()){
    const quote=document.querySelector(selector),state=praiseQuoteState(p,i);
    quote.style.opacity=String(state.opacity);
    quote.style.transform=`translateY(${state.y}px) scale(${state.scale})`;
  }
  document.querySelector('#scroll-invitation').style.opacity=String(idx===0?reveal:0);
}
function configureHero(){
  if(!story||!hero)return;
  connected=desktop.matches&&!motion.matches&&!!scene&&!!heroMotion;
  story.classList.toggle('has-connected-hero',connected);
  choice.configure(connected);
  if(connected)story.querySelector('.story-viewport').prepend(hero);else{
    document.querySelector('#main').insertBefore(hero,story);
    heroMotion?.setTransition(0);heroMotion?.setEnabled(true);
    for(const el of [hero.querySelector('.ambient-hero-copy'),heroScroll,hero.querySelector('.hero-signal-disclosure')]){el.style.opacity='';el.style.pointerEvents='';}
  }
  heroMotion?.resize();update();
}
if(story){new IntersectionObserver(entries=>{active=entries[0].isIntersecting;},{rootMargin:'100px'}).observe(story);addEventListener('scroll',update,{passive:true});addEventListener('resize',update);motion.addEventListener('change',configureHero);desktop.addEventListener('change',configureHero);configureHero();}
function tick(time){requestAnimationFrame(tick);const shouldConnect=desktop.matches&&!motion.matches&&!!scene&&!!heroMotion;if(connected!==shouldConnect)configureHero();if(!scene||!active||!desktop.matches||motion.matches||(connected&&p<.12))return;if(time-lastFrame<32)return;lastFrame=time;scene.render(p,time/1000);}
if(scene)requestAnimationFrame(tick);

const mobileStory=document.querySelector('#mobile-story');
if(mobileStory){const mobileStates=[{i:0,p:.252,head:'Everyone says your idea is great.',body:'Praise can grow your confidence before you understand the demand.'},{i:2,p:.438,head:'Praise isn’t proof.',body:'Who has the problem? What do they do today? Will they pay to fix it?'},{i:5,p:.625,head:'Sullis is your business’s brain.',body:'Sense the signals. Weigh the evidence. Build the next move.'},{i:7,p:.85,head:'One idea, all the way through.',body:'Sullis Venture connects discovery, validation, economics and your product plan.'},{i:8,p:.945,head:'A whole pipeline.',body:'Sullis Studio helps venture teams test more, stop earlier and back what works.'}];mobileStory.innerHTML=mobileStates.map((s,i)=>`<section class="mobile-scene"><p class="eyebrow">${states[s.i].kicker}</p><h2>${s.head}</h2><canvas data-progress="${s.p}" aria-hidden="true"></canvas><p>${s.body}</p></section>`).join('');const staticScenes=[...mobileStory.querySelectorAll('canvas')].map(c=>({el:c,scene:createScene(c,{staticScene:true})}));const drawStatic=()=>{if(!mobileStory.offsetWidth)return;staticScenes.forEach(({el,scene})=>{scene?.resize();scene?.render(Number(el.dataset.progress),0);});};requestAnimationFrame(drawStatic);addEventListener('resize',drawStatic);motion.addEventListener('change',drawStatic);desktop.addEventListener('change',drawStatic);}

const evidence={source:{label:'01 / THE SOURCE',quote:'“We call every patient to confirm their booking.”',body:'An observation from a sample customer conversation. It tells us what happens today; it does not yet tell us whether someone will pay for a different solution.',tags:['Customer behavior','Interview excerpt','Context + date'],note:'Illustrative example · not a customer result'},meaning:{label:'02 / THE INTERPRETATION',quote:'Manual reminders may be a problem worth investigating.',body:'The current workaround suggests staff effort. Frequency, financial cost and willingness to pay remain unknown. Keep the observation separate from the conclusion.',tags:['Supported observation','Open assumptions','Buyer unknown'],note:'Illustrative example · reasoning remains inspectable'},action:{label:'03 / THE NEXT MOVE',quote:'Speak to the administrator and the budget owner.',body:'Understand how reminders work today, what the missed appointments cost and who decides to buy a solution. Record what would strengthen or change the decision.',tags:['Customer discovery','Buyer interview','Next test'],note:'Illustrative example · a supported next step'}};
const detail=document.querySelector('#evidence-detail');
function showEvidence(key){if(!detail)return;const e=evidence[key];detail.innerHTML=`<p class="eyebrow">${e.label}</p><blockquote>${e.quote}</blockquote><p class="detail-body">${e.body}</p><div class="detail-meta">${e.tags.map(t=>`<span>${t}</span>`).join('')}</div><p class="sample-label">${e.note}</p>`;detail.setAttribute('aria-labelledby','tab-'+key);document.querySelectorAll('[data-evidence]').forEach(b=>{const selected=b.dataset.evidence===key;b.setAttribute('aria-selected',selected);b.tabIndex=selected?0:-1;});}
document.querySelectorAll('[data-evidence]').forEach((b,i,all)=>{b.addEventListener('click',()=>showEvidence(b.dataset.evidence));b.addEventListener('keydown',e=>{let next;if(e.key==='ArrowDown'||e.key==='ArrowRight')next=(i+1)%all.length;if(e.key==='ArrowUp'||e.key==='ArrowLeft')next=(i+all.length-1)%all.length;if(e.key==='Home')next=0;if(e.key==='End')next=all.length-1;if(next!==undefined){e.preventDefault();all[next].focus();showEvidence(all[next].dataset.evidence);}});});showEvidence('source');

// A missing renderer must never block the content or product routes.
if(canvas&&!scene){document.querySelector('.story-track').style.display='none';document.querySelector('.mobile-story').style.display='block';}
