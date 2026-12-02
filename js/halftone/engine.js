/* Sullis halftone engine.
   A fixed dot grid where shapes come only from dot SIZE (5 quantised steps) and tone.
   Usage:  <canvas data-halftone="people"></canvas>  +  SullisHalftone.scenes.people = { sample, stillTime, loop }
   scene.sample(u, v, t, grid) -> { d: 0..1, tone: 'snow' | 'ember' | 'violet' }  (or a number = snow density)
   grid = { cols, rows, aspect, du, dv }  (du/dv = one cell in u/v units; aspect = width / height)
   One shared rAF loop drives every instance; off-screen and hidden-tab instances do no work. */
(() => {
  const H = (window.SullisHalftone = window.SullisHalftone || {});
  H.scenes = H.scenes || {};

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const STEPS = [1.0, 1.6, 2.2, 2.7];            // px radii; max < pitch / 2
  const GHOST_R = .6, GHOST_A = .16, DOT_A = .95;
  const FRAME_MS = 1000 / 60 - 1;                 // cap at 60fps on high-refresh screens
  const TONES = ['snow', 'ember', 'violet'];

  // colours come from the site's tokens, never new hex values
  let colors = null;
  function readTokens() {
    // resolve through the DOM so tokens (and the violet lift) arrive as plain rgb()
    const probe = document.createElement('i'); probe.style.display = 'none'; document.body.appendChild(probe);
    const get = v => { probe.style.color = v; return getComputedStyle(probe).color; };
    colors = {
      snow: get('var(--snow)'), ember: get('var(--ember)'),
      // Studio Violet is dark on ink; lift it toward snow so small dots still carry
      violet: get('color-mix(in srgb, var(--violet) 70%, var(--snow))'),
    };
    if (!colors.violet || colors.violet === 'rgba(0, 0, 0, 0)' || colors.violet === colors.snow) colors.violet = get('var(--signal)');
    probe.remove();
  }
  const toneColor = t => colors[t] || colors.snow;

  const step = d => (d < .08 ? -1 : d < .3 ? 0 : d < .55 ? 1 : d < .8 ? 2 : 3);
  const instances = [];

  class Instance {
    constructor(canvas, scene, opts) {
      this.c = canvas; this.ctx = canvas.getContext('2d'); this.scene = scene;
      this.pitch = opts.pitch || 6; this.visible = false;
      this.t = scene.stillTime || 0;               // first frame is already a composed state
      this.speed = 1; this.lens = 0; this.hover = false; this.px = -999; this.py = -999;
      this.host = canvas.closest(opts.hover || '.rule') || canvas.parentElement;
      this.measure();
      new ResizeObserver(() => { this.measure(); this.draw(); }).observe(canvas);
      new IntersectionObserver(es => { this.visible = es[0].isIntersecting; if (this.visible) tick.start(); }).observe(canvas);
      if (!reduce) {
        this.host.addEventListener('pointerenter', () => { this.hover = true; });
        this.host.addEventListener('pointerleave', () => { this.hover = false; });
        canvas.parentElement.addEventListener('pointermove', e => { const r = canvas.getBoundingClientRect(); this.px = e.clientX - r.left; this.py = e.clientY - r.top; });
      }
    }
    measure() {
      const r = this.c.getBoundingClientRect();
      const dpr = Math.min(devicePixelRatio || 1, 2);
      this.w = r.width; this.h = r.height; this.dpr = dpr;
      this.c.width = Math.max(1, Math.round(r.width * dpr)); this.c.height = Math.max(1, Math.round(r.height * dpr));
      const p = this.pitch;
      this.cols = Math.max(1, Math.floor(r.width / p)); this.rows = Math.max(1, Math.floor(r.height / p));
      // centre the grid with an even margin
      this.ox = (r.width - (this.cols - 1) * p) / 2; this.oy = (r.height - (this.rows - 1) * p) / 2;
      this.grid = { cols: this.cols, rows: this.rows, aspect: r.width / Math.max(1, r.height), du: 1 / Math.max(1, this.cols - 1), dv: 1 / Math.max(1, this.rows - 1) };
      // the ghost grid never changes: draw it once, blit it every frame (live dots cover it)
      const gl = this.ghost || (this.ghost = document.createElement('canvas'));
      gl.width = this.c.width; gl.height = this.c.height;
      const g = gl.getContext('2d'), path = new Path2D();
      for (let rr = 0; rr < this.rows; rr++) for (let cc = 0; cc < this.cols; cc++) {
        const x = this.ox + cc * p, y = this.oy + rr * p; path.moveTo(x + GHOST_R, y); path.arc(x, y, GHOST_R, 0, 6.2832);
      }
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalAlpha = GHOST_A; g.fillStyle = colors.snow; g.fill(path);
    }
    advance(dt) {
      // hover: speed x1.6 and a soft lens, eased over ~300ms
      const k = 1 - Math.exp(-dt / .1);
      this.speed += ((this.hover ? 1.6 : 1) - this.speed) * k;
      this.lens += ((this.hover ? 1 : 0) - this.lens) * k;
      this.t += dt * this.speed;
      const L = this.scene.loop; if (L) this.t %= L;
    }
    draw() {
      const { ctx, cols, rows, pitch, ox, oy, scene, grid } = this;
      if (!this.w) return;
      const paths = { snow: new Path2D(), ember: new Path2D(), violet: new Path2D() };
      const lensR = 40, lensOn = this.lens > .02;
      for (let r = 0; r < rows; r++) {
        const y = oy + r * pitch, v = rows > 1 ? r / (rows - 1) : .5;
        for (let c = 0; c < cols; c++) {
          const x = ox + c * pitch, u = cols > 1 ? c / (cols - 1) : .5;
          let s = scene.sample(u, v, this.t, grid), d, tone = 'snow';
          if (typeof s === 'number') d = s; else { d = s.d; tone = s.tone || 'snow'; }
          let st = step(d);
          if (lensOn && st >= 0) {
            const dx = x - this.px, dy = y - this.py, R = lensR * this.lens;
            if (dx * dx + dy * dy < R * R) st = Math.min(3, st + 1);
          }
          if (st < 0) continue;
          const rad = STEPS[st], p = paths[tone] || paths.snow;
          p.moveTo(x + rad, y); p.arc(x, y, rad, 0, 6.2832);
        }
      }
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.clearRect(0, 0, this.w, this.h);
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(this.ghost, 0, 0); ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.globalAlpha = DOT_A;
      for (const t of TONES) { ctx.fillStyle = toneColor(t); ctx.fill(paths[t]); }
      ctx.globalAlpha = 1;
    }
  }

  // one shared loop for every instance
  const tick = {
    raf: 0, last: 0, running: false,
    start() { if (reduce || this.running || document.hidden) return; this.running = true; this.last = performance.now(); this.raf = requestAnimationFrame(this.frame); },
    stop() { this.running = false; cancelAnimationFrame(this.raf); },
    frame: now => {
      const live = instances.filter(i => i.visible);
      if (!live.length || document.hidden) { tick.running = false; return; }
      const el = now - tick.last;
      if (el >= FRAME_MS) {
        const dt = Math.min(.05, el / 1000); tick.last = now;
        for (const i of live) { i.advance(dt); i.draw(); }
      }
      tick.raf = requestAnimationFrame(tick.frame);
    },
  };
  document.addEventListener('visibilitychange', () => (document.hidden ? tick.stop() : tick.start()));

  H.instances = instances;   // exposed for debugging / perf checks
  H.mount = function mount(root = document, opts = {}) {
    readTokens();
    root.querySelectorAll('canvas[data-halftone]').forEach(c => {
      if (c._ht) return;
      const scene = H.scenes[c.dataset.halftone]; if (!scene) return;
      const inst = new Instance(c, scene, { pitch: +c.dataset.pitch || opts.pitch, hover: opts.hover });
      c._ht = inst; instances.push(inst); inst.draw();   // composed still on first paint
    });
    tick.start();
  };
})();
