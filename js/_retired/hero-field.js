/* Sullis hero — halftone field.
   1) "Gyrus": a few curved, tapered bands (a close-up quarter of a cortex, after the
      Sybiosme hero shape). Each band is shaded like a rotating tube, so the highlight
      slides across it, and the whole set sways like fabric in the wind.
   2) Background wave: the pointer sends ripples through the dot grid of the whole
      hero (not through the shape), like the reference.
   Every grid cell becomes a dot whose radius follows brightness. */
(() => {
  const canvas = document.querySelector('[data-field]');
  if (!canvas) return;
  const hero = canvas.closest('.hero');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ctx = canvas.getContext('2d');

  // bands in the region's own 0..1 space: cubic control points, max width (× region width), brightness
  const BANDS = [
    { p: [[.27, .05], [.55, .10], [.86, .45], [.93, .93]], w: .017, b: 1.00, taper: [.02, .55], ph: 0 },     // long thin arc
    { p: [[.73, .34], [.85, .44], [.955, .62], [.955, .88]], w: .062, b: 1.25, taper: [.0, 1.0], ph: 1.3 },  // bright blade
    { p: [[.41, .21], [.61, .27], [.79, .55], [.80, .84]], w: .011, b: .7, taper: [.1, .6], ph: 2.2 },     // inner fold
    { p: [[.06, .24], [.30, .16], [.56, .44], [.63, .82]], w: .085, b: .30, taper: [.0, 1.0], ph: .7 },     // out-of-focus gyrus
  ];
  const N = 90;

  let W = 0, H = 0, G = 9, dpr = 1, cols = 0, rows = 0, R = null, curves = [], soft = [];

  const bez = (p, t) => {
    const u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
    return [a * p[0][0] + b * p[1][0] + c * p[2][0] + d * p[3][0], a * p[0][1] + b * p[1][1] + c * p[2][1] + d * p[3][1]];
  };

  function layout() {
    const r = hero.getBoundingClientRect();
    W = Math.round(r.width); H = Math.round(r.height);
    dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    G = W < 700 ? 7 : 9;
    hero.style.setProperty('--g', G + 'px');
    cols = Math.ceil(W / G); rows = Math.ceil(H / G);
    const mobile = W < 700;
    // the region marked on the reference: upper-left, above the hairline
    R = mobile ? { x: -W * .25, y: H * .02, w: W * 1.25, h: H * .36 } : { x: W * .04, y: H * .03, w: W * .555, h: (H - 118) * .96 };
    curves = BANDS.map(B => {
      const pts = [];
      for (let i = 0; i <= N; i++) {
        const s = i / N, q = bez(B.p, s), q2 = bez(B.p, Math.min(1, s + .002)), q1 = bez(B.p, Math.max(0, s - .002));
        const x = R.x + q[0] * R.w, y = R.y + q[1] * R.h;
        let tx = (q2[0] - q1[0]) * R.w, ty = (q2[1] - q1[1]) * R.h; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
        pts.push({ x, y, nx: -ty, ny: tx, s });
      }
      const wmax = B.w * R.w;
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      pts.forEach(p => { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); });
      const pad = wmax * 3.5 + 24;
      return { B, pts, wmax, c0: Math.max(0, Math.floor((x0 - pad) / G)), c1: Math.min(cols, Math.ceil((x1 + pad) / G)), r0: Math.max(0, Math.floor((y0 - pad) / G)), r1: Math.min(rows, Math.ceil((y1 + pad) / G)) };
    });
    soft = [...hero.querySelectorAll('[data-soft]')].map(el => {
      const q = el.getBoundingClientRect();
      return { x: q.left - r.left + q.width / 2, y: q.top - r.top + q.height / 2, rx: q.width * .6, ry: q.height * .68 };
    });
    shape = new Float32Array(cols * rows);
  }
  let shape = null;

  /* ---------- shape ---------- */
  function renderShape(t) {
    shape.fill(0);
    const theta = .75 * Math.sin(t * .33) + .25 * Math.sin(t * .71);   // the "turn": light angle across each tube
    for (const C of curves) {
      const { B, pts, wmax } = C;
      const lt = theta + B.ph * .25, ls = Math.sin(lt), lc = Math.cos(lt);
      for (let r = C.r0; r < C.r1; r++) {
        const y = r * G + G / 2;
        for (let c = C.c0; c < C.c1; c++) {
          const x = c * G + G / 2;
          // fabric sway: the field is displaced by slow travelling waves
          const v = (y - R.y) / R.h, u = (x - R.x) / R.w;
          const amp = 14 * (.35 + .65 * Math.min(1, Math.max(0, v)));
          const qx = x + amp * Math.sin(y * .011 - t * 1.25 + B.ph) + 5 * Math.sin(y * .03 - t * 2.1);
          const qy = y + amp * .55 * Math.sin(x * .009 - t * 1.05 + B.ph * .5 + u * 2);
          // nearest sample: coarse then fine
          let bi = 0, bd = 1e12;
          for (let i = 0; i <= N; i += 6) { const p = pts[i], dx = qx - p.x, dy = qy - p.y, d = dx * dx + dy * dy; if (d < bd) { bd = d; bi = i; } }
          const a = Math.max(0, bi - 6), b = Math.min(N, bi + 6);
          for (let i = a; i <= b; i++) { const p = pts[i], dx = qx - p.x, dy = qy - p.y, d = dx * dx + dy * dy; if (d < bd) { bd = d; bi = i; } }
          const p = pts[bi], s = p.s;
          if ((bi === 0 || bi === N) && Math.sqrt(bd) > wmax * .8) continue;   // past the ends
          // tapered width that breathes along the band
          const tin = B.taper[0] ? Math.min(1, s / Math.max(.01, B.taper[1])) : Math.sin(Math.PI * s);
          const taper = B.taper[0] ? Math.pow(tin, 1.2) * (1 - Math.pow(Math.max(0, s - .9) / .1, 2) * .7) : Math.pow(Math.max(0, tin), .75);
          const w = wmax * taper * (1 + .16 * Math.sin(s * 9 - t * 1.6 + B.ph));
          if (w < .4) continue;
          const sd = (qx - p.x) * p.nx + (qy - p.y) * p.ny, ad = Math.abs(sd);
          let L = 0;
          if (ad < w) {
            const tx = sd / w, nz = Math.sqrt(1 - tx * tx);
            const diff = Math.max(0, tx * ls + nz * lc);
            L = B.b * Math.pow(nz, .3) * (.38 + .72 * diff + .55 * Math.pow(diff, 16));
            L *= .88 + .12 * Math.sin(s * 7 - t * 2 + B.ph);
          } else {
            const k = (ad - w) / (w * 2.6 + 10);
            L = B.b * .26 * Math.exp(-k * k * 2.2);
          }
          const i2 = r * cols + c;
          if (L > shape[i2]) shape[i2] = L;
        }
      }
    }
  }

  /* ---------- background ripples from the pointer ---------- */
  const ripples = []; let lastDrop = 0;
  const mouse = { x: -999, y: -999, in: 0, k: 0 };
  hero.addEventListener('pointermove', e => {
    const r = hero.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; mouse.in = 1;
    const now = performance.now();
    if (now - lastDrop > 70) { lastDrop = now; ripples.push({ x: mouse.x, y: mouse.y, t: now }); if (ripples.length > 14) ripples.shift(); }
  });
  hero.addEventListener('pointerleave', () => { mouse.in = 0; });

  /* ---------- draw ---------- */
  const t0 = performance.now();
  function frame(now) {
    const t = reduce ? 4 : (now - t0) / 1000;
    mouse.k += (mouse.in - mouse.k) * .08;
    renderShape(t);
    const intro = reduce ? 1 : Math.min(1, Math.max(0, (t - .25) / 1.8));
    const maxR = G * .64, base = .78;
    for (let i = ripples.length - 1; i >= 0; i--) if (now - ripples[i].t > 1800) ripples.splice(i, 1);
    const live = ripples.length > 0 || mouse.k > .02;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const shapePath = new Path2D(), wavePath = new Path2D();
    for (let r = 0; r < rows; r++) {
      const y = r * G + G / 2;
      for (let c = 0; c < cols; c++) {
        const x = c * G + G / 2;
        let L = shape[r * cols + c];
        if (L > .02) {
          L *= Math.min(1, Math.max(0, intro * 1.8 - (x / W) * .9));
          for (let k = 0; k < soft.length; k++) {
            const s = soft[k], dx = (x - s.x) / s.rx, dy = (y - s.y) / s.ry, dd = dx * dx + dy * dy;
            if (dd < 1) L *= .3 + .7 * dd;
          }
          const rad = maxR * Math.min(1, L);
          if (rad > base + .25) { shapePath.moveTo(x + rad, y); shapePath.arc(x, y, rad, 0, 6.2832); continue; }
        }
        if (!live) continue;
        // ripple rings + a soft swell under the pointer
        let amp = 0;
        for (let k = 0; k < ripples.length; k++) {
          const q = ripples[k], age = (now - q.t) / 1000, ring = age * 420;
          const d = Math.hypot(x - q.x, y - q.y) - ring;
          if (d > -60 && d < 60) amp += Math.exp(-age * 2) * Math.exp(-(d * d) / 900) * Math.max(0, 1 - ring / 900);
        }
        const dm = Math.hypot(x - mouse.x, y - mouse.y);
        if (dm < 160) amp += mouse.k * .9 * (1 - dm / 160) * (1 - dm / 160);
        if (amp < .04) continue;
        const rad = base + Math.min(1, amp) * G * .32;
        wavePath.moveTo(x + rad, y); wavePath.arc(x, y, rad, 0, 6.2832);
      }
    }
    ctx.fillStyle = 'rgba(252,250,253,.55)'; ctx.fill(wavePath);
    ctx.fillStyle = '#fcfafd'; ctx.fill(shapePath);
  }

  let running = false, raf = 0;
  const loop = now => { frame(now); raf = requestAnimationFrame(loop); };
  const start = () => { if (!running) { running = true; raf = requestAnimationFrame(loop); } };
  const stop = () => { running = false; cancelAnimationFrame(raf); };
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { layout(); if (!running) frame(performance.now()); }, 120); });
  layout();
  if (document.fonts) document.fonts.ready.then(layout);
  if (reduce) { frame(performance.now()); return; }
  new IntersectionObserver(es => es[0].isIntersecting ? start() : stop()).observe(hero);
})();
