/* <sullis-pattern> — the Sullis "living pattern" (Liquid Dots), one component for every pattern on the site.
   A fixed halftone grid; only dot SIZE changes. A slow, domain-warped fbm field (3D simplex, time as the
   3rd coordinate) drives the size; strong dots turn into rounded squares and merge with their neighbours
   through a polynomial smooth-min (liquid necks); merged cores can be lighter.

   Rendering: one shared WebGL context (WebGL2, else WebGL1) draws every instance and copies the result
   into the instance's own canvas, so there is no per-page context limit.
     1. field pass  → a tiny texture, one texel per grid cell (radius + field value)
     2. trail pass  → 128×128 ping-pong "wake" texture for the pointer (interactive instances)
     3. dot pass    → full resolution: 3×3 neighbouring cells, rounded-box SDFs, smooth-min, AA
   No WebGL: a child <img> (the old static pattern) is shown, else a Canvas 2D still frame.
   prefers-reduced-motion: one static frame, no pointer distortion.

   Attributes: preset, color, background, opacity, cell, min, max, merge, speed, scale, seed, threshold,
   highlight, interactive, mask, static, shape ("blob"), shape-box ("cx,cy,rx,ry" as fractions),
   outer (preset outside the shape), avoid (CSS selector: calm zones), feather, pointer-target (selector).

   preset "sulci" (+ attribute `page`): the site background. A ridged, domain-warped fold field (gyri and sulci)
   on a fixed grid of round dots, no merging. In `page` mode the element owns ONE fixed full-viewport canvas with its
   own WebGL context (same shaders), paints each section's own background colour behind the dots, picks Snow or Ink
   dots from the section's data-nav-theme, shifts with 8% scroll parallax, breathes every 10–14s and bends away from
   the pointer. Extra attributes: blob (fold size, px), warp (px), sharp (ridge power), breath (0–1), light-opacity. */
(() => {
  if (!window.customElements || customElements.get('sullis-pattern')) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const TOKENS = { snow: [252, 250, 253], ink: [13, 15, 29], ember: [249, 77, 0], violet: [74, 43, 255], signal: [161, 147, 255], paper: [239, 238, 243] };
  const PRESETS = {
    texture:{ cell: 16, min: .035, max: .13, merge: 0,  speed: .02, scale: 1.4, threshold: .45, highlight: 0,   opacity: .28 },   // section backgrounds: small dots only, never competes with content
    quiet:  { cell: 16, min: .04, max: .28, merge: .2,  speed: .03, scale: 1.4, threshold: .28, highlight: 0,   opacity: .5 },
    brain:  { cell: 14, min: .04, max: .58, merge: .35, speed: .05, scale: 1,   threshold: .38, highlight: .4,  opacity: 1 },
    liquid: { cell: 14, min: .1,  max: .7,  merge: .6,  speed: .06, scale: .9,  threshold: .58, highlight: .35, opacity: 1 },
    hero:   { cell: 12, min: .07, max: .64, merge: .45, speed: .05, scale: 1.1, threshold: .54, highlight: .3,  opacity: 1 },
    // the site background: brain-surface folds, round dots 0.08–0.48 of the pitch, no merging
    sulci:  { cell: 9,  min: .08, max: .48, merge: 0,   speed: .015, scale: 1,  threshold: .5,  highlight: 0,   opacity: .08, mode: 1, blob: 380, warp: 120, sharp: 1.6, breath: 1, 'light-opacity': .06 },
  };
  const DEFAULTS = { color: 'snow', background: 'transparent', opacity: 1, cell: 14, min: .08, max: .62, merge: .35, speed: .05, scale: 1, seed: 0, threshold: .5, highlight: .25, mode: 0, blob: 380, warp: 120, sharp: 1.6, breath: 1, 'light-opacity': .06 };
  const NUM = ['opacity', 'cell', 'min', 'max', 'merge', 'speed', 'scale', 'seed', 'threshold', 'highlight', 'feather', 'blob', 'warp', 'sharp', 'breath', 'light-opacity'];
  const ATTRS = ['preset', 'color', 'background', 'interactive', 'mask', 'static', 'shape', 'shape-box', 'outer', 'avoid', 'pointer-target', 'page', ...NUM];
  const colorOf = v => { if (!v || v === 'transparent') return null; if (TOKENS[v]) return TOKENS[v]; const m = String(v).match(/^#?([0-9a-f]{6})$/i); if (m) { const n = parseInt(m[1], 16); return [n >> 16, (n >> 8) & 255, n & 255]; } return TOKENS.snow; };
  const MAX_LIVE = 3, MAX_AVOID = 16, MAX_BANDS = 16;

  /* ================= shaders ================= */
  const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const NOISE = `
vec3 m289(vec3 x){return x-floor(x*(1./289.))*289.;}vec4 m289(vec4 x){return x-floor(x*(1./289.))*289.;}
vec4 perm(vec4 x){return m289(((x*34.)+1.)*x);}vec4 tis(vec4 r){return 1.79284291400159-.85373472095314*r;}
float snoise(vec3 v){const vec2 C=vec2(1./6.,1./3.);const vec4 D=vec4(0.,.5,1.,2.);
vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.-g;
vec3 i1=min(g.xyz,l.zxy);vec3 i2=max(g.xyz,l.zxy);vec3 x1=x0-i1+C.xxx;vec3 x2=x0-i2+C.yyy;vec3 x3=x0-D.yyy;
i=m289(i);vec4 p=perm(perm(perm(i.z+vec4(0.,i1.z,i2.z,1.))+i.y+vec4(0.,i1.y,i2.y,1.))+i.x+vec4(0.,i1.x,i2.x,1.));
float n_=.142857142857;vec3 ns=n_*D.wyz-D.xzx;vec4 j=p-49.*floor(p*ns.z*ns.z);vec4 x_=floor(j*ns.z);vec4 y_=floor(j-7.*x_);
vec4 x=x_*ns.x+ns.yyyy;vec4 y=y_*ns.x+ns.yyyy;vec4 h=1.-abs(x)-abs(y);vec4 b0=vec4(x.xy,y.xy);vec4 b1=vec4(x.zw,y.zw);
vec4 s0=floor(b0)*2.+1.;vec4 s1=floor(b1)*2.+1.;vec4 sh=-step(h,vec4(0.));vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
vec3 p0=vec3(a0.xy,h.x);vec3 p1=vec3(a0.zw,h.y);vec3 p2=vec3(a1.xy,h.z);vec3 p3=vec3(a1.zw,h.w);
vec4 norm=tis(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
vec4 m=max(.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.);m=m*m;
return 42.*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));}
float fbm(vec3 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*snoise(p);p=p*2.02+vec3(17.1,9.3,3.7);a*=.5;}return s;}`;

  // field pass: one texel per grid cell. R = radius (fraction of the cell), G = field value (for light cores)
  const FS_FIELD = `precision highp float;
uniform vec2 uCells;uniform float uCell;uniform vec2 uRes;uniform float uT,uScale,uThr,uMin,uMax,uSeed;
uniform vec4 uOuter;uniform float uShape;uniform vec4 uBox;uniform sampler2D uMask;uniform float uHasMask;
uniform sampler2D uTrail;uniform float uHasTrail;uniform vec4 uPtr;uniform float uPtrOn,uR;
uniform vec4 uAvoid[${MAX_AVOID}];uniform float uAvoidN,uFeather,uCalmK;
uniform float uMode,uBlob,uWarp,uSharp,uSec,uFlow,uScroll,uPush;uniform vec2 uBreath;
${NOISE}
float fbm3(vec3 p){float s=0.,a=.55;for(int i=0;i<3;i++){s+=a*snoise(p);p=p*1.97+vec3(17.1,9.3,3.7);a*=.42;}return s;}
float fbmS(vec3 p){float s=0.,a=.6;for(int i=0;i<4;i++){s+=a*snoise(p);p=p*1.88+vec3(17.1,9.3,3.7);a*=.38;}return s;}   // soft 4-octave fbm (sulci)
float field(vec2 c){vec2 p=c/(430.*uScale*uCell/14.)+vec2(uSeed*7.31,uSeed*3.17);float t=uT;   // domain-warped fbm: smooth folded islands
 vec2 q=vec2(fbm3(vec3(p,t)),fbm3(vec3(p+vec2(5.2,1.3),t)));
 vec2 r=vec2(fbm3(vec3(p+.85*q+vec2(1.7,9.2),t*1.15)),fbm3(vec3(p+.85*q+vec2(8.3,2.8),t*1.15)));
 return clamp(.5+1.15*fbm3(vec3(p+.6*r,t*.8)),0.,1.);}
float sdBox(vec2 p,vec2 b){vec2 d=abs(p)-b;return length(max(d,0.))+min(max(d.x,d.y),0.);}
 float calmAt(vec2 c){float calm=1.;for(int i=0;i<${MAX_AVOID};i++){if(float(i)>=uAvoidN)break;vec4 b=uAvoid[i];
  calm*=smoothstep(0.,uFeather,sdBox(c-b.xy,b.zw));}return mix(uCalmK,1.,calm);}
void main(){
 vec2 cell=floor(gl_FragCoord.xy);vec2 c=(cell+.5)*uCell;            // cell centre, device px, y up
 if(uMode>.5){                                                        // ---- sulci: ridged, domain-warped folds
  vec2 s=c+vec2(0.,uScroll);                                          // scroll parallax: one continuous surface
  if(uPtrOn>.001){vec2 d=c-uPtr.xy;float dist=length(d);float k=clamp(1.-dist/uR,0.,1.);k=k*k*(3.-2.*k)*uPtrOn;
   s-=(dist>.001?d/dist:vec2(0.))*k*uPush;}                            // folds bend away from the pointer
  if(uHasTrail>.5){vec4 tr=texture2D(uTrail,c/uRes);s-=(tr.gb-.5)*2.*tr.r*uPush;}   // …and heal over ~1s
  vec2 p=s/uBlob+vec2(uSeed*7.31,uSeed*3.17);
  vec2 fl=vec2(.8,.6)*uSec*uFlow/uBlob;                               // the warp field itself flows (~6px/s)
  vec2 w=vec2(fbmS(vec3(p*.6+fl+vec2(3.1,7.7),uT*.7)),fbmS(vec3(p*.6+fl+vec2(8.3,2.8),uT*.7)));
  float n=clamp(.5+.95*fbmS(vec3(p+w*(1.6*uWarp/uBlob),uT)),0.,1.);   // folds = the zero lines of the noise
  float ridge=pow(1.-abs(n*2.-1.),uSharp);                          // long winding gyri, darker sulci between
  float a=smoothstep(.25,.85,ridge);
  float dd=(c.x/uRes.x+1.-c.y/uRes.y)*.5;                            // breathing: a soft diagonal wave
  float br=1.+.15*uBreath.y*exp(-pow((dd-uBreath.x)/.09,2.));
  float r=mix(uMin,uMax,a)*br;
  if(uAvoidN>.5)r*=calmAt(c);
  gl_FragColor=vec4(clamp(r/.8,0.,1.),a,1.,1.);return;}
 vec2 s=c;float swell=0.;
 if(uPtrOn>0.001){                                                      // pointer: distort the FIELD, not the grid
  vec2 d=c-uPtr.xy;float dist=length(d);float k=clamp(1.-dist/uR,0.,1.);k*=k*uPtrOn;
  vec2 dir=dist>.001?d/dist:vec2(0.);
  float spd=clamp(length(uPtr.zw)*.035,0.,1.4);
  float ang=k*spd*sign(d.x*uPtr.w-d.y*uPtr.z+1e-4)*1.1;                 // swirl from velocity
  vec2 rel=s-uPtr.xy;rel=mat2(cos(ang),-sin(ang),sin(ang),cos(ang))*rel;s=uPtr.xy+rel;
  s+=dir*k*uR*.42;                                                     // push
  swell+=k*.35;}                                                       // swell
 if(uHasTrail>.5){vec4 tr=texture2D(uTrail,c/uRes);s+=(tr.gb-.5)*tr.r*uR*.9;swell+=tr.r*.35;}
 float f=field(s);
 float cut=1.-uThr;
 float a=smoothstep(cut-.24,cut+.24,f+swell);
 float rIn=mix(uMin,uMax,a);
 float m=1.;
 if(uShape>.5){                                                        // organic blob shape, soft edge
  vec2 e=(c-uBox.xy)/uBox.zw;float n=fbm(vec3(c/(900.*uCell/14.),uT*.5+3.));
  m=1.-smoothstep(.55,1.05,length(e)+.24*n);}
 if(uHasMask>.5){m*=texture2D(uMask,vec2(c.x/uRes.x,1.-c.y/uRes.y)).a;}
 float r=rIn;
 if(uOuter.w>.5){float ao=smoothstep(1.-uOuter.x-.2,1.-uOuter.x+.2,f);r=mix(mix(uOuter.y,uOuter.z,ao),rIn,m);}
 else r=mix(0.,rIn,m);
 if(uAvoidN>.5)r*=calmAt(c);
 gl_FragColor=vec4(clamp(r/.8,0.,1.),a,m,1.);}`;

  // dot pass: rounded-box SDF per neighbour cell, smooth-min = liquid necks, AA, premultiplied output
  const FS_DOT = `precision highp float;
uniform sampler2D uField;uniform vec2 uCells;uniform float uCell,uMerge,uHi,uOpacity;uniform vec3 uColor;uniform vec4 uBg;
uniform float uMode,uPaint,uBandN,uOpLight;uniform vec4 uBand[${MAX_BANDS}];uniform vec3 uBandBg[${MAX_BANDS}];uniform vec3 uBaseBg,uColLight;
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float sdRound(vec2 p,float b,float rc){vec2 q=abs(p)-vec2(b)+rc;return length(max(q,0.))+min(max(q.x,q.y),0.)-rc;}
void main(){
 vec2 px=gl_FragCoord.xy;vec2 ci0=floor(px/uCell);
 if(uMode>.5){                                                        // ---- sulci: one round dot per cell, no merging
  vec4 fv=texture2D(uField,(ci0+.5)/uCells);float r=fv.r*.8*uCell;
  float d=length(px-(ci0+.5)*uCell)-r;float cov=r<.15?0.:1.-smoothstep(-.65,.65,d);
  vec3 bg=uBaseBg;vec3 col=uColor;float op=uOpacity;
  for(int i=0;i<${MAX_BANDS};i++){if(float(i)>=uBandN)break;vec4 b=uBand[i];
   if(px.y>=b.x&&px.y<b.y){bg=uBandBg[i];if(b.z>.5){col=uColLight;op=uOpLight;}else{col=uColor;op=uOpacity;}if(b.w>0.)op=b.w;}}
  float al=cov*op;
  if(uPaint>.5)gl_FragColor=vec4(mix(bg,col,al),1.);else gl_FragColor=vec4(col*al,al);
  return;}
 vec2 g=px/uCell-.5;vec2 g0=floor(g);vec2 gf=g-g0;gf=gf*gf*(3.-2.*gf);           // smooth field value at this pixel
 float f00=texture2D(uField,(g0+.5)/uCells).g,f10=texture2D(uField,(g0+vec2(1.,0.)+.5)/uCells).g;
 float f01=texture2D(uField,(g0+vec2(0.,1.)+.5)/uCells).g,f11=texture2D(uField,(g0+vec2(1.)+.5)/uCells).g;
 float fs=mix(mix(f00,f10,gf.x),mix(f01,f11,gf.x),gf.y);
 float d=1e5;float own=0.;
 float k=max(uMerge*uCell*mix(.22,1.,smoothstep(.62,.97,fs)),.001);          // necks mostly where the field is strong
 for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
  vec2 ci=ci0+vec2(float(i),float(j));
  if(ci.x<0.||ci.y<0.||ci.x>=uCells.x||ci.y>=uCells.y)continue;
  vec4 fv=texture2D(uField,(ci+.5)/uCells);
  float rf=fv.r*.8;float r=rf*.72*uCell;if(r<.15)continue;               // radius fraction → half-size (max ≈ touching)
  float sq=smoothstep(.3,.62,rf);                                        // big dots → rounded squares
  float di=sdRound(px-(ci+.5)*uCell,r,r*mix(1.,.42,sq));
  d=smin(d,di,k);
  if(i==0&&j==0)own=fv.g;}
 float aa=1.;float cov=1.-smoothstep(-aa,aa,d);
 if(cov<=0.){gl_FragColor=uBg;return;}
 float core=uHi*smoothstep(.6,1.,fs)*smoothstep(0.,-uCell*.9,d);    // lighter merged cores, soft
 vec3 col=uColor;float al=cov*uOpacity;
 if(uBg.a>0.){col=mix(col,uBg.rgb/max(uBg.a,.001),core);gl_FragColor=vec4(col*al,al)+uBg*(1.-al);}
 else{al*=1.-core;gl_FragColor=vec4(col*al,al);}}`;

  // trail pass: decay ×.94, slight blur, splat the pointer (R = intensity, GB = velocity)
  const FS_TRAIL = `precision highp float;
uniform sampler2D uPrev;uniform vec2 uP;uniform vec2 uVel;uniform float uSplat,uSize,uAspect;
void main(){vec2 uv=gl_FragCoord.xy/128.;vec2 o=vec2(1./128.);
 vec4 s=texture2D(uPrev,uv)*.4+(texture2D(uPrev,uv+vec2(o.x,0.))+texture2D(uPrev,uv-vec2(o.x,0.))+texture2D(uPrev,uv+vec2(0.,o.y))+texture2D(uPrev,uv-vec2(0.,o.y)))*.15;
 s.r*=.94;s.gb=mix(vec2(.5),s.gb,.97);
 vec2 dd=uv-uP;dd.x*=uAspect;float g=exp(-dot(dd,dd)/(uSize*uSize))*uSplat;
 s.r=max(s.r,g);s.gb=mix(s.gb,.5+clamp(uVel,-1.,1.)*.5,clamp(g*1.5,0.,1.));
 gl_FragColor=vec4(s.rgb,1.);}`;

  /* ================= shared WebGL engine ================= */
  const E = { ok: false, tried: false };                                 // the shared engine (offscreen canvas)
  function initGL() {
    if (E.tried) return E.ok; E.tried = true;
    return engine(document.createElement('canvas'), E, false);
  }
  // build an engine (context + programs + quad) on a canvas; `own` = the canvas is the visible one (page background)
  function engine(c, E, own) {
    const opts = { alpha: !own, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false, powerPreference: 'low-power' };
    const gl = c.getContext('webgl2', opts) || c.getContext('webgl', opts) || c.getContext('experimental-webgl', opts);
    if (!gl) return false;
    const prog = fs => {
      const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
      const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
      gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      const cache = {}; return { p, u: n => (n in cache ? cache[n] : (cache[n] = gl.getUniformLocation(p, n))) };
    };
    try { E.field = prog(FS_FIELD); E.dot = prog(FS_DOT); E.trail = prog(FS_TRAIL); }
    catch (err) { console.warn('[sullis-pattern] WebGL shader failed, using fallback', err); return false; }
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    E.gl = gl; E.canvas = c; E.ok = true; E.own = own;
    c.addEventListener('webglcontextlost', e => { e.preventDefault(); E.ok = false; instances.forEach(i => { if (i._eng === E) i._fallback(); }); });
    return true;
  }
  function tex(w, h, filter, EN = E) {
    const gl = EN.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  function target(w, h, filter, EN = E) { const gl = EN.gl, t = tex(w, h, filter, EN), f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h }; }
  function freeTarget(x, EN = E) { if (!x || !EN.gl) return; EN.gl.deleteTexture(x.t); EN.gl.deleteFramebuffer(x.f); }

  /* ================= instances + scheduler ================= */
  const instances = new Set();
  let raf = 0, last = 0;
  const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };
  function loop(now) {
    raf = 0;
    const dt = Math.min(.05, last ? (now - last) / 1000 : .016); last = now;
    if (document.hidden) { last = 0; return; }
    instances.forEach(i => { if (i._page && i._gl && (i._animated() || i._dirty)) { if (i._animated()) { i._t += dt * i.o.speed; i._sec += dt; } i._tick(dt); i._render(); i._dirty = false; } });
    const live = [...instances].filter(i => !i._page && i._visible && i._animated()).sort((a, b) => (b._interacting - a._interacting) || (b._area - a._area));
    live.slice(0, MAX_LIVE).forEach(i => { i._t += dt * i.o.speed; i._tick(dt); i._render(); });
    live.slice(MAX_LIVE).forEach(i => { if (i._dirty) { i._render(); i._dirty = false; } });   // beyond the budget: static
    instances.forEach(i => { if (!i._page && i._dirty && i._visible && !i._animated()) { i._render(); i._dirty = false; } });
    if (live.length || [...instances].some(i => i._page && i._gl && i._animated())) kick();
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) kick(); });
  addEventListener('resize', () => { instances.forEach(i => { i._dirty = true; if (i._page) i._read(); }); kick(); });
  addEventListener('scroll', () => { instances.forEach(i => { if (i._page) i._dirty = true; }); kick(); }, { passive: true });

  class SullisPattern extends HTMLElement {
    static get observedAttributes() { return ATTRS; }
    connectedCallback() {
      if (this._ready) return; this._ready = true;
      if (getComputedStyle(this).position === 'static') this.style.position = 'relative';
      if (getComputedStyle(this).display === 'inline') this.style.display = 'block';
      this._img = this.querySelector('img');
      this._page = this.hasAttribute('page');
      this.canvas = document.createElement('canvas');
      this.canvas.setAttribute('aria-hidden', 'true');
      this.canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none';
      this.appendChild(this.canvas);
      this._t = 0; this._sec = 0; this._visible = false; this._dirty = true; this._area = 0; this._interacting = 0;
      this._ptr = { x: 0, y: 0, sx: 0, sy: 0, vx: 0, vy: 0, on: 0, tOn: 0, has: false };
      this._read();
      if (this._page) {                                                  // the site background: its own canvas + context
        this._eng = { ok: false };
        this._gl = engine(this.canvas, this._eng, true);
        if (this._gl) { pageBackgrounds(this); this._visible = true; }
        else this._fallback();
      } else {
        this.ctx = this.canvas.getContext('2d');
        this._eng = E;
        this._gl = initGL();
        if (!this._gl) this._fallback();
        else if (this._img) this._img.style.display = 'none';
      }
      if (!this._page) this._io = new IntersectionObserver(es => { const e = es[es.length - 1]; this._visible = e.isIntersecting; this._area = e.intersectionRect.width * e.intersectionRect.height; if (this._visible) { this._dirty = true; kick(); } }, { rootMargin: '120px' });
      if (this._io) this._io.observe(this);
      this._bindPointer();
      instances.add(this); kick();
    }
    disconnectedCallback() { instances.delete(this); this._io && this._io.disconnect(); const EN = this._eng || E; freeTarget(this._fld, EN); freeTarget(this._trA, EN); freeTarget(this._trB, EN); this._ready = false; this._unbind && this._unbind(); }
    attributeChangedCallback() { if (!this._ready) return; this._read(); this._dirty = true; if (!this._gl) this._fallback(); kick(); }
    _read() {
      const pre = PRESETS[this.getAttribute('preset')] || {};
      const o = { ...DEFAULTS, ...pre };
      NUM.forEach(k => { const v = this.getAttribute(k); if (v !== null && v !== '' && !isNaN(+v)) o[k] = +v; });
      o.color = colorOf(this.getAttribute('color') || 'snow') || TOKENS.snow;
      o.background = colorOf(this.getAttribute('background'));
      const b = n => { const v = this.getAttribute(n); return v !== null && v !== 'false'; };
      o.interactive = b('interactive') && !reduce; o.static = b('static') || reduce;
      o.shape = this.getAttribute('shape') === 'blob';
      o.box = (this.getAttribute('shape-box') || '.5,.5,.4,.4').split(',').map(Number);
      const outer = PRESETS[this.getAttribute('outer')]; o.outer = outer || null;
      o.avoid = this.getAttribute('avoid'); o.feather = o.feather || 120;
      o.pointerTarget = this.getAttribute('pointer-target');
      if (o.mode === 1 && !this.hasAttribute('cell')) o.cell = Math.min(10, Math.max(7, innerWidth * .0062));   // clamp(7px, .62vw, 10px)
      if (this.hasAttribute('page')) { o.avoid = o.avoid || '[data-calm], .head, .pg-head, .prose, .hero__title, .hero__sub, .hero__offer';
        o.feather = +this.getAttribute('feather') || 80; o.interactive = !reduce && matchMedia('(hover: hover) and (pointer: fine)').matches; }
      if (!this.hasAttribute('seed')) o.seed = (o.seed || 0) + (this._autoSeed || (this._autoSeed = Math.random() * 10));
      this.o = o; this._t = this._t || o.seed * 3;
      const mask = this.getAttribute('mask');
      if (mask !== this._maskUrl) { this._maskUrl = mask; this._maskImg = null; if (mask) { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => { this._maskImg = im; this._maskTex = null; this._dirty = true; kick(); }; im.src = mask; } }
    }
    _animated() { return this._gl && !this.o.static; }
    _bindPointer() {
      const host = this.hasAttribute('page') ? window : (this.getAttribute('pointer-target') && this.closest(this.getAttribute('pointer-target'))) || this;
      const P = this._ptr;
      const move = e => {
        if (!this.o.interactive) return;
        if (e.pointerType === 'touch' && (this._page || (!(e.buttons & 1) && e.type === 'pointermove'))) return;   // touch: only while dragging (never for the page background)
        const r = this.getBoundingClientRect();
        P.x = e.clientX - r.left; P.y = e.clientY - r.top; P.tOn = 1; this._interacting = 1;
        if (!P.has) { P.sx = P.x; P.sy = P.y; P.has = true; }
        kick();
      };
      const leave = () => { P.tOn = 0; this._interacting = 0; };
      host.addEventListener('pointermove', move, { passive: true }); host.addEventListener('pointerdown', move, { passive: true });
      if (host === window) document.documentElement.addEventListener('pointerleave', leave);
      host.addEventListener('pointerleave', leave); host.addEventListener('pointercancel', leave);
      this._unbind = () => { host.removeEventListener('pointermove', move); host.removeEventListener('pointerdown', move); host.removeEventListener('pointerleave', leave); host.removeEventListener('pointercancel', leave); };
    }
    _tick() {
      const P = this._ptr;
      const nx = P.sx + (P.x - P.sx) * .12, ny = P.sy + (P.y - P.sy) * .12;
      P.vx = P.vx * .8 + (nx - P.sx) * .2; P.vy = P.vy * .8 + (ny - P.sy) * .2;
      P.sx = nx; P.sy = ny; P.on += (P.tOn - P.on) * .08;
    }
    _size() {
      const r = this.getBoundingClientRect(), w = r.width, h = r.height;
      if (!w || !h) return null;
      const dpr = Math.min(devicePixelRatio || 1, this._page || w * h > 600000 ? 1.5 : 2);
      const pw = Math.max(1, Math.round(w * dpr)), ph = Math.max(1, Math.round(h * dpr));
      if (this.canvas.width !== pw || this.canvas.height !== ph) { this.canvas.width = pw; this.canvas.height = ph; }
      return { r, w, h, dpr, pw, ph };
    }
    _render() {
      const E2 = this._eng || E;
      if (!this._gl || !E2.ok) return;
      const S = this._size(); if (!S) return;
      const gl = E2.gl, o = this.o, { dpr, pw, ph } = S, sul = o.mode === 1;
      const cell = Math.max(3, o.cell * dpr), cols = Math.ceil(pw / cell) + 1, rows = Math.ceil(ph / cell) + 1;
      if (!this._fld || this._fld.w !== cols || this._fld.h !== rows) { freeTarget(this._fld, E2); this._fld = target(cols, rows, gl.NEAREST, E2); }
      if (!E2.own && (E2.canvas.width < pw || E2.canvas.height < ph)) { E2.canvas.width = Math.max(E2.canvas.width, pw); E2.canvas.height = Math.max(E2.canvas.height, ph); }
      const P = this._ptr, R = (sul ? 220 : 180) * dpr;
      // 1. trail (wake that heals in ~1s)
      let trail = null;
      if (o.interactive) {
        if (!this._trA) { this._trA = target(128, 128, gl.LINEAR, E2); this._trB = target(128, 128, gl.LINEAR, E2); }
        gl.useProgram(E2.trail.p); gl.bindFramebuffer(gl.FRAMEBUFFER, this._trB.f); gl.viewport(0, 0, 128, 128);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this._trA.t); gl.uniform1i(E2.trail.u('uPrev'), 0);
        gl.uniform2f(E2.trail.u('uP'), P.sx / S.w, 1 - P.sy / S.h);
        gl.uniform2f(E2.trail.u('uVel'), P.vx / 12, -P.vy / 12);
        gl.uniform1f(E2.trail.u('uSplat'), P.on * Math.min(1, Math.hypot(P.vx, P.vy) / 3) * .9);
        gl.uniform1f(E2.trail.u('uSize'), (sul ? 110 : 60) / Math.max(S.w, 1)); gl.uniform1f(E2.trail.u('uAspect'), S.w / S.h);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        [this._trA, this._trB] = [this._trB, this._trA]; trail = this._trA;
      }
      // 2. field (one texel per cell)
      const F = E2.field; gl.useProgram(F.p); gl.bindFramebuffer(gl.FRAMEBUFFER, this._fld.f); gl.viewport(0, 0, cols, rows);
      gl.uniform2f(F.u('uCells'), cols, rows); gl.uniform1f(F.u('uCell'), cell); gl.uniform2f(F.u('uRes'), pw, ph);
      gl.uniform1f(F.u('uT'), this._t); gl.uniform1f(F.u('uScale'), o.scale); gl.uniform1f(F.u('uThr'), o.threshold);
      gl.uniform1f(F.u('uMin'), o.min); gl.uniform1f(F.u('uMax'), o.max); gl.uniform1f(F.u('uSeed'), o.seed);
      const ou = o.outer; gl.uniform4f(F.u('uOuter'), ou ? ou.threshold : 0, ou ? ou.min : 0, ou ? ou.max : 0, ou ? 1 : 0);
      gl.uniform1f(F.u('uShape'), o.shape ? 1 : 0);
      gl.uniform4f(F.u('uBox'), o.box[0] * pw, (1 - o.box[1]) * ph, Math.max(1, o.box[2] * pw), Math.max(1, o.box[3] * ph));
      gl.activeTexture(gl.TEXTURE1);
      if (this._maskImg) { if (!this._maskTex) { this._maskTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this._maskTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this._maskImg); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); } gl.bindTexture(gl.TEXTURE_2D, this._maskTex); }
      else gl.bindTexture(gl.TEXTURE_2D, null);
      gl.uniform1i(F.u('uMask'), 1); gl.uniform1f(F.u('uHasMask'), this._maskImg ? 1 : 0);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, trail ? trail.t : null); gl.uniform1i(F.u('uTrail'), 2); gl.uniform1f(F.u('uHasTrail'), trail ? 1 : 0);
      gl.uniform4f(F.u('uPtr'), P.sx * dpr, ph - P.sy * dpr, P.vx * dpr, -P.vy * dpr);
      gl.uniform1f(F.u('uPtrOn'), o.interactive ? P.on : 0); gl.uniform1f(F.u('uR'), R);
      // sulci: fold size, warp, ridge, flow, scroll parallax (8%), pointer push (18px), breathing wave
      gl.uniform1f(F.u('uMode'), sul ? 1 : 0); gl.uniform1f(F.u('uBlob'), o.blob * o.scale * dpr); gl.uniform1f(F.u('uWarp'), o.warp * dpr);
      gl.uniform1f(F.u('uSharp'), o.sharp); gl.uniform1f(F.u('uSec'), this._sec); gl.uniform1f(F.u('uFlow'), (o.static ? 0 : 6) * dpr);
      gl.uniform1f(F.u('uScroll'), this._page && !reduce ? scrollY * .08 * dpr : 0); gl.uniform1f(F.u('uPush'), 18 * dpr);
      gl.uniform2f(F.u('uBreath'), ...(sul && !o.static ? this._breath() : [0, 0])); gl.uniform1f(F.u('uCalmK'), sul ? .35 : .18);
      // calm zones (e.g. behind a headline or body text)
      const av = new Float32Array(MAX_AVOID * 4); let n = 0;
      if (o.avoid) for (const el of document.querySelectorAll(o.avoid)) {
        if (n >= MAX_AVOID) break; const b = el.getBoundingClientRect(); if (!b.width) continue;
        const x0 = (b.left - S.r.left) * dpr, x1 = (b.right - S.r.left) * dpr, y0 = ph - (b.bottom - S.r.top) * dpr, y1 = ph - (b.top - S.r.top) * dpr;
        if (x1 < -o.feather * dpr || x0 > pw + o.feather * dpr || y1 < -o.feather * dpr || y0 > ph + o.feather * dpr) continue;
        av.set([(x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2], n * 4); n++;
      }
      gl.uniform4fv(F.u('uAvoid[0]') || F.u('uAvoid'), av); gl.uniform1f(F.u('uAvoidN'), n); gl.uniform1f(F.u('uFeather'), o.feather * dpr);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      // 3. dots
      const D2 = E2.dot; gl.useProgram(D2.p); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, pw, ph);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this._fld.t); gl.uniform1i(D2.u('uField'), 0);
      gl.uniform2f(D2.u('uCells'), cols, rows); gl.uniform1f(D2.u('uCell'), cell); gl.uniform1f(D2.u('uMerge'), o.merge);
      gl.uniform1f(D2.u('uHi'), o.highlight); gl.uniform1f(D2.u('uOpacity'), o.opacity);
      gl.uniform3f(D2.u('uColor'), o.color[0] / 255, o.color[1] / 255, o.color[2] / 255);
      const bg = o.background; gl.uniform4f(D2.u('uBg'), bg ? bg[0] / 255 : 0, bg ? bg[1] / 255 : 0, bg ? bg[2] / 255 : 0, bg ? 1 : 0);
      gl.uniform1f(D2.u('uMode'), sul ? 1 : 0);
      if (sul) {                                                        // per-section background + dot colour (Snow on Ink, Ink on Snow)
        const bands = new Float32Array(MAX_BANDS * 4), bbg = new Float32Array(MAX_BANDS * 3); let nb = 0;
        if (this._page) for (const B of this._bands || []) {
          if (nb >= MAX_BANDS) break; const r = B.el.getBoundingClientRect(); if (r.bottom < 0 || r.top > S.h || !r.height) continue;
          const light = (B.el.dataset.navTheme || B.theme) === 'light';
          bands.set([ph - r.bottom * dpr, ph - r.top * dpr, light ? 1 : 0, B.op || 0], nb * 4); bbg.set(B.bg, nb * 3); nb++;
        }
        gl.uniform4fv(D2.u('uBand[0]') || D2.u('uBand'), bands); gl.uniform3fv(D2.u('uBandBg[0]') || D2.u('uBandBg'), bbg); gl.uniform1f(D2.u('uBandN'), nb);
        const base = this._baseBg || (bg ? bg.map(v => v / 255) : [13 / 255, 15 / 255, 29 / 255]);
        gl.uniform3f(D2.u('uBaseBg'), base[0], base[1], base[2]);
        const lc = o.colorLight || TOKENS.ink; gl.uniform3f(D2.u('uColLight'), lc[0] / 255, lc[1] / 255, lc[2] / 255);
        gl.uniform1f(D2.u('uOpLight'), o['light-opacity']); gl.uniform1f(D2.u('uPaint'), this._page || bg ? 1 : 0);
      }
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (E2.own) return;                                               // the page background draws straight into its own canvas
      // copy into this instance's canvas (GL origin is bottom-left)
      this.ctx.clearRect(0, 0, pw, ph);
      this.ctx.drawImage(E2.canvas, 0, E2.canvas.height - ph, pw, ph, 0, 0, pw, ph);
    }
    // breathing: every 10–14s a soft wave of slightly larger dots crosses the screen diagonally in 4s → [position, strength]
    _breath() {
      const b = this._br || (this._br = { next: 4 + Math.random() * 3, k: 0 });
      if (this._sec >= b.next + 4) { b.k++; b.next = this._sec + 10 + 4 * ((Math.sin(b.k * 12.9898) * 43758.5453) % 1 + 1) % 1; }
      const u = (this._sec - b.next) / 4; if (u < 0 || u > 1) return [0, 0];
      return [-.25 + 1.5 * u, this.o.breath * Math.sin(Math.PI * u)];
    }
    /* no WebGL: the old static image if there is one, else a Canvas 2D still of the same field */
    _fallback() {
      this._gl = false;
      if (this._page) { this.classList.add('is-fallback'); this.canvas.style.display = 'none'; return; }   // CSS: a static PNG frame
      if (this._img) { this._img.style.display = ''; this.canvas.style.display = 'none'; return; }
      requestAnimationFrame(() => {
        const S = this._size(); if (!S) return;
        const { dpr, pw, ph } = S, o = this.o, cell = o.cell * dpr, c = this.ctx;
        const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7 + o.seed * 17.3) * 43758.5453; return s - Math.floor(s); };
        const vn = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
          return (hash(xi, yi) * (1 - u) + hash(xi + 1, yi) * u) * (1 - v) + (hash(xi, yi + 1) * (1 - u) + hash(xi + 1, yi + 1) * u) * v; };
        const fbm = (x, y) => vn(x, y) * .55 + vn(x * 2.1, y * 2.1) * .3 + vn(x * 4.3, y * 4.3) * .15;
        c.clearRect(0, 0, pw, ph); c.fillStyle = `rgba(${o.color.join(',')},${o.opacity})`;
        const sc = 260 * o.scale * dpr, cut = 1 - o.threshold;
        for (let y = cell / 2; y < ph + cell; y += cell) for (let x = cell / 2; x < pw + cell; x += cell) {
          const wx = x / sc + fbm(x / sc + 3.1, y / sc) * 1.2, wy = y / sc + fbm(x / sc, y / sc + 7.7) * 1.2;
          const f = fbm(wx, wy), t = Math.min(1, Math.max(0, (f - (cut - .16)) / .32)), a = t * t * (3 - 2 * t);
          const r = (o.min + (o.max - o.min) * a) * cell; if (r < .4) continue;
          c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fill();
        }
      });
    }
  }
  // the page background paints each plain section's own colour; those sections turn transparent above it.
  // Sections with a scene of their own (gradients, images, pinned canvases) keep their background and cover it.
  function pageBackgrounds(inst) {
    const parse = c => { const m = String(c).match(/[\d.]+/g); return m ? m.map(Number) : null; };
    const lum = v => (0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]) / 255;
    const bodyBg = parse(getComputedStyle(document.body).backgroundColor);
    inst._baseBg = (bodyBg && (bodyBg[3] === undefined || bodyBg[3] > .5) ? bodyBg : [13, 15, 29]).slice(0, 3).map(v => v / 255);
    const list = [];
    document.querySelectorAll('section, footer').forEach(el => {
      if (el.parentElement && el.parentElement.closest('section, footer')) return;
      const cs = getComputedStyle(el), c = parse(cs.backgroundColor), opaque = c && (c[3] === undefined || c[3] > .98);
      if (!el.hasAttribute('data-nav-theme')) el.dataset.navTheme = opaque && lum(c) > .6 ? 'light' : 'dark';
      const own = parseFloat(el.dataset.sulciOpacity) || 0;            // data-sulci-opacity: this section's own dot opacity
      if (cs.backgroundImage !== 'none') { if (own) list.push({ el, bg: inst._baseBg, theme: el.dataset.navTheme, op: own }); return; }   // its own scene covers the background
      const bg = opaque ? c.slice(0, 3) : (el.dataset.navTheme === 'light' ? [239, 238, 243] : inst._baseBg.map(v => v * 255));
      if (opaque) el.classList.add('is-sulci-through');
      list.push({ el, bg: bg.map(v => v / 255), theme: el.dataset.navTheme, op: own });
    });
    inst._bands = list;
    document.documentElement.classList.add('has-sulci');
  }
  customElements.define('sullis-pattern', SullisPattern);
  window.SullisPattern = { presets: PRESETS, tokens: TOKENS, instances, rerender: () => { instances.forEach(i => { i._dirty = true; }); kick(); } };
})();
