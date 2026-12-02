/* DotField — one continuous dot field per page (Venture / Studio).
   Fixed canvas behind the content. 18px grid of round dots whose radius and alpha follow a
   smooth field f (0..1) made of 3 drifting gaussian blobs with scroll parallax.
   - Readability: f is capped near text columns and cards ([data-mask]), feathered over 120px.
   - Snow chapters (.pg-sec--light): dots turn ink and faint, blended over a 160px band.
   - 30fps, pauses when hidden, DPR ≤ 2; reduced motion = still field (redrawn only on scroll). */
(() => {
  const canvas = document.querySelector('[data-dotfield]');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const PITCH = 18, RMIN = .7, RSPAN = 4.8, BUCKETS = 10;

  // colours from tokens (resolved through the DOM so they arrive as rgb)
  const probe = document.createElement('i'); probe.style.display = 'none'; document.body.appendChild(probe);
  const rgb = v => { probe.style.color = v; const m = getComputedStyle(probe).color.match(/[\d.]+/g); return m ? m.slice(0, 3).map(Number) : [255, 255, 255]; };
  const accentVar = getComputedStyle(document.body).getPropertyValue('--accent').trim() || 'var(--ember)';
  const ACC = rgb(accentVar), MUTED = rgb('var(--muted)'), INK = rgb('var(--ink)');
  probe.remove();
  const mix = (a, b, k) => a.map((x, i) => Math.round(x + (b[i] - x) * k));
  const smooth = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

  // per-bucket colours: dark field (accent ↔ muted) and light field (ink)
  const darkStyle = [], lightStyle = [];
  for (let b = 0; b < BUCKETS; b++) {
    const f = (b + .5) / BUCKETS;
    const c = mix(MUTED, ACC, smooth(.1, .75, f));
    darkStyle.push(`rgba(${c[0]},${c[1]},${c[2]},${(.1 + .45 * f).toFixed(3)})`);
    lightStyle.push(`rgba(${INK[0]},${INK[1]},${INK[2]},${(.06 + .12 * f).toFixed(3)})`);
  }

  let W = 0, H = 0, dpr = 1, masks = [], lights = [], docH = 0;
  // 3 blobs in "field space" (x in px, y in px of a repeating vertical period)
  // blobs sit toward the margins; amplitudes < 1 keep the field quiet between them
  const blobs = [
    { x: .94, y: .16, s: 340, a: .9, px: .3, py: 1.7 },
    { x: .04, y: .5, s: 320, a: .8, px: 2.1, py: .6 },
    { x: .88, y: .82, s: 380, a: .75, px: 4.2, py: 3.3 },
  ];

  function measure() {
    W = innerWidth; H = innerHeight; dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    const sy = scrollY;
    // readability masks and snow chapters, in page coordinates
    masks = [...document.querySelectorAll('[data-mask]')].map(el => { const r = el.getBoundingClientRect(); return [r.left, r.top + sy, r.right, r.bottom + sy]; });
    lights = [...document.querySelectorAll('.pg-sec--light, .footer')].map(el => { const r = el.getBoundingClientRect(); return [r.top + sy, r.bottom + sy]; });
    docH = document.documentElement.scrollHeight;
  }

  function field(x, y, t, sy) {
    // y here is page y; the field scrolls at 0.25 and repeats every 1.5 viewports
    const period = Math.max(1200, H * 2.2);   // one set of blobs per ~2 viewports
    const fy = y - sy * .75;          // page y minus 0.75*scroll == screen y + 0.25*scroll
    let f = 0;
    for (const b of blobs) {
      const bx = b.x * W + (reduce ? 0 : 140 * Math.sin(t * 2 * Math.PI / 40 + b.px));
      const by = b.y * period + (reduce ? 0 : 110 * Math.sin(t * 2 * Math.PI / 40 * .8 + b.py));
      let dy = ((fy - by) % period + period * 1.5) % period - period / 2;
      const dx = x - bx;
      f += b.a * Math.exp(-(dx * dx + dy * dy) / (2 * b.s * b.s));
    }
    // soft threshold: low values stay ghost-quiet, peaks stay continuous
    return smooth(.12, 1, Math.min(1, f));
  }
  function maskCap(x, y) {
    let cap = 1;
    for (const [l, t, r, b] of masks) {
      const dx = Math.max(l - x, 0, x - r), dy = Math.max(t - y, 0, y - b);
      if (dx > 120 || dy > 120) continue;
      const d = Math.hypot(dx, dy);
      cap = Math.min(cap, .25 + .75 * smooth(0, 120, d));
    }
    return cap;
  }
  // snow chapters: which palette (hard, at the section edge, like the background) and an
  // edge fade so the field thins out across a 160px band around every edge (no seam)
  function chapter(y) {
    let light = false, fade = 1;
    for (const [t, b] of lights) {
      if (y >= t && y <= b) light = true;
      const d = Math.min(Math.abs(y - t), Math.abs(y - b));
      if (d < 80) fade = Math.min(fade, smooth(0, 80, d));
    }
    return { light, fade };
  }

  const t0 = performance.now();
  function draw(now) {
    const t = (now - t0) / 1000, sy = scrollY;
    const dark = Array.from({ length: BUCKETS }, () => new Path2D());
    const light = Array.from({ length: BUCKETS }, () => new Path2D());
    const ghostD = new Path2D(), ghostL = new Path2D();
    const off = -(sy % PITCH);
    // only visible mask rects matter this frame
    const visMasks = masks.filter(m => m[3] > sy - 140 && m[1] < sy + H + 140);
    const all = masks; masks = visMasks;
    for (let gy = off + PITCH / 2; gy < H + PITCH; gy += PITCH) {
      const py = gy + sy, ch = chapter(py), lw = ch.light ? 1 : 0;
      for (let gx = PITCH / 2; gx < W + PITCH; gx += PITCH) {
        let f = field(gx, py, t, sy) * ch.fade;
        if (f > .02) f = Math.min(f, maskCap(gx, py));
        const r = RMIN + RSPAN * Math.pow(smooth(0, 1, f), 1.4);
        if (f < .05) { const g = lw > .5 ? ghostL : ghostD; g.moveTo(gx + RMIN, gy); g.arc(gx, gy, RMIN, 0, 6.2832); continue; }
        const b = Math.min(BUCKETS - 1, Math.floor(f * BUCKETS));
        const p = lw > .5 ? light[b] : dark[b];
        p.moveTo(gx + r, gy); p.arc(gx, gy, r, 0, 6.2832);
      }
    }
    masks = all;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(252,250,253,.1)'; ctx.fill(ghostD);
    ctx.fillStyle = `rgba(${INK[0]},${INK[1]},${INK[2]},.06)`; ctx.fill(ghostL);
    for (let b = 0; b < BUCKETS; b++) {
      ctx.fillStyle = darkStyle[b]; ctx.fill(dark[b]);
      ctx.fillStyle = lightStyle[b]; ctx.fill(light[b]);
    }
  }

  // 30fps loop; pauses when the tab is hidden
  let raf = 0, last = 0;
  const loop = now => {
    if (document.hidden) { raf = 0; return; }
    if (now - last >= 33) { last = now; draw(now); }
    raf = requestAnimationFrame(loop);
  };
  const start = () => { if (!raf && !reduce) raf = requestAnimationFrame(loop); };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) start(); });

  let rz;
  const remeasure = () => { clearTimeout(rz); rz = setTimeout(() => { measure(); draw(performance.now()); }, 120); };
  addEventListener('resize', remeasure);
  new ResizeObserver(remeasure).observe(document.body);
  if (reduce) addEventListener('scroll', () => draw(performance.now()), { passive: true });
  if (document.fonts) document.fonts.ready.then(remeasure);
  measure(); draw(performance.now()); start();
  window.SullisDotField = { measure, draw, bench(n = 60) { const a = performance.now(); for (let i = 0; i < n; i++) draw(a + i * 33); return (performance.now() - a) / n; } };
})();
