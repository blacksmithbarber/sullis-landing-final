/* Home #maze v4 — the brain maze with looping route stories.
   Data: js/data/brain-maze-geo.js (walls + story routes, generated) and js/data/maze-stories.js (copy, durations).
   One time-based player drives one renderer:
     · 3D (js/maze-3d.js, three.js, lazy-loaded near the viewport): low glass walls, routes glowing through them,
       pointer tilt (±8° Y, ±5° X), hemisphere lift on hover, idle sway on touch;
     · 2D SVG (below 768px, no WebGL, or while 3D loads): the same loops as stroke animation, no tilt.
   Reduced motion: no loops, no tilt — every route of the active state drawn, with its result.
   Each hemisphere loops its own stories; a story draws from the stem, holds its result, fades, then the next one
   starts (Studio: Venture A → B → C → A …, never two at once). Loops pause offscreen and in a hidden tab.
   window.SullisMaze.mount(root, { manual }) → controller { setState, step(ms), render(), renderer, ready } */
(() => {
  const STO = window.SullisMazeStories, GEO = window.SullisBrainMazeGeo;
  if (!STO || !GEO) return;
  const COL = { venture: '#f94d00', studio: '#8b7bff' };
  const SIDES = ['venture', 'studio'];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = matchMedia('(max-width: 767px)');
  const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const SCRIPT = document.currentScript && document.currentScript.src;
  const VB = [-96, -70, GEO.W + 192, GEO.H + 120];

  /* ================= 2D SVG renderer ================= */
  function svgRenderer(box, GEO) {
    const NS = 'http://www.w3.org/2000/svg', D = (pts, close) => 'M' + pts.map(q => q[0] + ' ' + q[1]).join('L') + (close ? 'Z' : '');
    const blob = (p, col, n, r) => { let s = ''; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + .6, d = i ? r * .75 : 0; s += `<circle cx="${(p[0] + Math.cos(a) * d).toFixed(1)}" cy="${(p[1] + Math.sin(a) * d).toFixed(1)}" r="${(i ? r * .8 : r * 1.15).toFixed(2)}" fill="${col}"/>`; } return s; };
    let s = `<svg xmlns="${NS}" viewBox="${VB.join(' ')}" class="bmaze" aria-hidden="true" overflow="visible" preserveAspectRatio="xMidYMid meet">`;
    s += `<defs><filter id="mz2-glow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3"/></filter>`;
    s += `<radialGradient id="mz2-rg"><stop offset=".78" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>`;
    s += `<mask id="mz2-reveal" maskUnits="userSpaceOnUse" x="${VB[0]}" y="${VB[1]}" width="${VB[2]}" height="${VB[3]}"><circle data-reveal cx="${GEO.W / 2}" cy="${GEO.H / 2}" r="900" fill="url(#mz2-rg)"/></mask></defs>`;
    s += `<g mask="url(#mz2-reveal)">`;
    for (const side of SIDES) {
      const W = GEO.walls[side];
      s += `<path class="bmaze__walls" data-side="${side}" d="${W.filter(w => !w.o).map(w => D(w.p, w.c)).join('')}" fill="none" stroke="rgba(252,250,253,.45)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`;
      s += `<path class="bmaze__outline" data-side="${side}" d="${W.filter(w => w.o).map(w => D(w.p, w.c)).join('')}" fill="none" stroke="rgba(252,250,253,.7)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`;
    }
    s += `</g>`;
    for (const side of SIDES) for (const st of ['without', 'with']) GEO.stories[side][st].forEach((r, i) => {
      const k = `${side}|${st}|${i}`, col = COL[side], fail = (STO.states[st][side][i] || {}).outcome === 'fail';
      s += `<g class="bmaze__story" data-k="${k}" data-side="${side}" style="opacity:0">`;
      s += `<path class="bmaze__glow" d="${D(r.pts)}" fill="none" stroke="${col}" stroke-opacity=".35" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" filter="url(#mz2-glow)"/>`;
      s += `<path class="bmaze__route" d="${D(r.pts)}" fill="none" stroke="${col}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
      r.gates.forEach((g, j) => { s += `<g class="bmaze__node" data-f="${g.f}">${blob(g.p, col, 5, 4.2)}<circle cx="${g.p[0]}" cy="${g.p[1]}" r="1.8" fill="#0d0f1d"/></g>`; });
      s += `<g class="bmaze__node" data-f="1">${fail ? `<circle cx="${r.end.p[0]}" cy="${r.end.p[1]}" r="5.5" fill="#8a8c99"/>` : blob(r.end.p, col, 5, 4.4)}</g>`;
      s += `</g>`;
    });
    box.insertAdjacentHTML('beforeend', s + '</svg>');
    const svg = box.querySelector('svg.bmaze');
    const stories = {};
    svg.querySelectorAll('.bmaze__story').forEach(g => {
      const paths = [...g.querySelectorAll('.bmaze__route, .bmaze__glow')];
      paths.forEach(p => { p._L = p.getTotalLength(); p.style.strokeDasharray = `${p._L} ${p._L}`; p.style.strokeDashoffset = p._L; });
      stories[g.dataset.k] = { g, paths, nodes: [...g.querySelectorAll('.bmaze__node')].map(n => ({ el: n, f: +n.dataset.f })) };
    });
    const reveal = svg.querySelector('[data-reveal]');
    function strokes() { const brain = svg.getBoundingClientRect().width * GEO.W / VB[2]; const w = Math.max(1.5, 2 * brain / GEO.W).toFixed(2); svg.querySelectorAll('.bmaze__walls, .bmaze__outline').forEach(p => p.setAttribute('stroke-width', w)); }
    return {
      kind: '2d', el: svg,
      show(frame) {
        for (const k in stories) {
          const S = stories[k], [side, st, i] = k.split('|'), F = frame[side], on = F && F.state === st && (F.all || F.i === +i);
          const p = on ? (F.all ? 1 : F.p) : 0, a = on ? F.alpha * (frame.dim && frame.dim[side] ? .6 : 1) : 0;
          S.g.style.opacity = a.toFixed(3);
          if (!on) continue;
          S.paths.forEach(path => { path.style.strokeDashoffset = (path._L * (1 - p)).toFixed(1); });
          S.nodes.forEach(n => { n.el.style.opacity = p >= n.f - .002 ? 1 : 0; });
        }
      },
      project(pt) {                                         // maze units → px inside the box
        const m = svg.getScreenCTM(), b = box.getBoundingClientRect(); if (!m) return [0, 0];
        return [m.a * pt[0] + m.c * pt[1] + m.e - b.left, m.b * pt[0] + m.d * pt[1] + m.f - b.top];
      },
      reveal(t) { reveal.setAttribute('r', (t >= 1 ? 900 : 640 * t).toFixed(1)); },
      resize: strokes, pointer() {}, hover() {}, destroy() { svg.remove(); },
    };
  }

  /* ================= the controller ================= */
  function mount(root, opts = {}) {
    const GEO = opts.geo || window.SullisBrainMazeGeo;
    const stage = root.querySelector('[data-maze-stage]'), seg = root.querySelector('[data-maze-seg]');
    stage.innerHTML = '';
    const box = document.createElement('div'); box.className = 'maze-box'; stage.appendChild(box);
    const lay = document.createElement('div'); lay.className = 'maze-labels'; lay.setAttribute('aria-hidden', 'true');
    let R = svgRenderer(box, GEO); box.appendChild(lay);
    // HTML labels for every story: gates, marks (rework / iterate), the result (+ a grey × on failures)
    const labels = [];
    for (const side of SIDES) for (const st of ['without', 'with']) GEO.stories[side][st].forEach((r, i) => {
      const cfg = STO.states[st][side][i] || {}, add = (cls, html, pt, extra) => { const el = document.createElement('span'); el.className = 'maze-lbl ' + cls; el.innerHTML = html; lay.appendChild(el); labels.push({ el, side, st, i, pt, ...extra }); };
      r.gates.forEach((g, j) => cfg.gates && cfg.gates[j] && add('maze-lbl--gate', esc(cfg.gates[j]), g.lp || g.p, { kind: 'gate', f: g.f }));
      r.marks.forEach(m => { const mk = cfg.marks && cfg.marks[m.kind]; if (mk) add('maze-lbl--mark', esc(mk.text), m.lp || m.p, { kind: 'mark', f: m.f, hold: mk.hold / cfg.draw }); });
      add('maze-lbl--result', esc(cfg.result || ''), r.end.lp || r.end.p, { kind: 'result', f: 1 });
      if (cfg.outcome === 'fail') add('maze-lbl--x', '×', r.end.p, { kind: 'result', f: 1 });
    });
    const clocks = Object.fromEntries(SIDES.map(s => [s, root.querySelector(`[data-clock="${s}"]`)]));

    /* ---- player state ---- */
    let state = 'with', T = 0, running = false, visible = false, raf = 0, last = 0, introT = -1, switching = null;
    const pos = { venture: { i: 0, t0: 0 }, studio: { i: 0, t0: 0 } };
    let hot = null;
    const seqOf = (st, side) => STO.states[st][side];
    function sideFrame(st, side) {
      const seq = seqOf(st, side), P = pos[side]; if (!seq || !seq.length) return null;
      let cfg = seq[P.i], tot = cfg.draw + STO.hold + STO.fade, u = T - P.t0;
      while (u >= tot) { P.t0 += tot; P.i = (P.i + 1) % seq.length; cfg = seq[P.i]; tot = cfg.draw + STO.hold + STO.fade; u = T - P.t0; }
      const p = clamp(u / cfg.draw), alpha = u < cfg.draw + STO.hold ? 1 : 1 - clamp((u - cfg.draw - STO.hold) / STO.fade);
      return { state: st, i: P.i, p, alpha, cfg };
    }
    function compute() {
      const frame = { dim: hot ? { venture: hot === 'studio', studio: hot === 'venture' } : null };
      if (reduce) { SIDES.forEach(side => { frame[side] = { state, all: true, p: 1, alpha: 1 }; }); return frame; }
      let st = state, k = 1;
      if (switching) { const t = (T - switching.at) / STO.switchFade; if (t >= 1) { state = switching.to; switching = null; SIDES.forEach(s => { pos[s] = { i: 0, t0: T }; }); st = state; } else { st = switching.from; k = 1 - t; } }
      SIDES.forEach(side => { const f = sideFrame(st, side); if (f) { f.alpha *= k; frame[side] = f; } });
      return frame;
    }
    function apply(frame) {
      R.show(frame);
      // labels follow the projected points (they move with the tilt)
      for (const L of labels) {
        const F = frame[L.side], on = F && F.state === L.st && (F.all || F.i === L.i);
        let a = 0;
        if (on) {
          if (F.all) a = L.kind === 'mark' ? 0 : 1;
          else if (L.kind === 'mark') a = F.p >= L.f && F.p < L.f + L.hold ? 1 : 0;
          else a = F.p >= L.f - .002 ? 1 : 0;
          a *= F.alpha * (frame.dim && frame.dim[L.side] ? .6 : 1);
        }
        if (a <= .001) { if (L.el.style.opacity !== '0') L.el.style.opacity = 0; continue; }
        const [x, y] = R.project(L.pt);
        L.el.style.opacity = a.toFixed(3); L.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`;
      }
      // the running time under each figure
      SIDES.forEach(side => {
        const F = frame[side], el = clocks[side]; if (!el || !F) return;
        if (F.all) { const last = seqOf(state, side).slice(-1)[0]; el.textContent = `${last.unit} ${last.to}`; return; }
        const c = F.cfg, n = Math.max(1, Math.ceil(F.p * c.to - 1e-6));
        const t = `${c.name ? c.name + ' · ' : ''}${c.unit} ${n}`; if (el.textContent !== t) el.textContent = t;
        el.style.opacity = (.35 + .65 * F.alpha).toFixed(2);
      });
    }
    function figures(s) {
      SIDES.forEach(side => {
        const f = STO.states[s].figures[side];
        const b = root.querySelector(`[data-metric="${side}"]`), u = root.querySelector(`[data-metric-unit="${side}"]`), n = root.querySelector(`[data-note="${side}"]`);
        if (b) b.textContent = f.value; if (u) u.textContent = f.unit;
        if (n && n.textContent !== f.note) { n.textContent = f.note; n.classList.remove('swap'); void n.offsetWidth; n.classList.add('swap'); }
      });
      if (seg) {
        seg.dataset.state = s; seg.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.val === s)));
        const btn = seg.querySelector(`button[data-val="${s}"]`), th = seg.querySelector('.seg__thumb'); if (btn && th) { th.style.left = btn.offsetLeft + 'px'; th.style.width = btn.offsetWidth + 'px'; }
      }
      root.dataset.state = s;
      const sr = root.querySelector('[data-maze-sr]');
      if (sr) sr.textContent = s === 'with'
        ? 'With Sullis: the venture route on the left passes discovery (one quick iteration), validation, economics and plan, and exits build-ready in week 6. On the right, three studio ventures run one after another: A stops at the first gate in week 2, B at the second gate in week 4, C reaches the portfolio in week 7. The routes are short and direct.'
        : 'Without Sullis: the venture route on the left winds through detours and two dead ends (rework) and stops late, in month 5. On the right, three studio ventures run one after another, each taking months: A fails late in month 6, B reaches the portfolio in month 9, C loops back and iterates in month 7.';
    }
    function setState(s) {
      if (s === state && !switching) return;
      const target = s; figures(target);
      if (reduce || !running) { state = target; switching = null; SIDES.forEach(x => { pos[x] = { i: 0, t0: T }; }); render(); return; }
      switching = { from: switching ? switching.from : state, to: target, at: T };
    }
    function render() { apply(compute()); }
    function step(ms) { T += ms; if (introT >= 0 && R.reveal) { R.reveal(clamp((T - introT) / 600)); } render(); }
    function loop(now) {
      raf = 0; if (!running || !visible || document.hidden) { last = 0; return; }
      const dt = last ? Math.min(100, now - last) : 16; last = now; step(dt);
      if (R.frame) R.frame(dt);
      raf = requestAnimationFrame(loop);
    }
    const kick = () => { if (!raf && running && visible && !document.hidden && !opts.manual) raf = requestAnimationFrame(loop); };
    function start() {                                      // first time in view: walls appear, then the loops begin
      if (running) return; running = true;
      if (reduce) { R.reveal && R.reveal(1); render(); return; }
      introT = T; SIDES.forEach(s => { pos[s] = { i: 0, t0: T + 650 }; });
      kick();
    }
    figures(state); render();
    seg && seg.querySelectorAll('button').forEach(b => b.addEventListener('click', () => { start(); setState(b.dataset.val); }));
    if (!opts.manual) {
      new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) { start(); kick(); } }, { threshold: .25 }).observe(stage);
      document.addEventListener('visibilitychange', kick);
    } else { visible = true; running = true; introT = -1; R.reveal && R.reveal(1); }
    if (!reduce && !opts.manual) R.reveal && R.reveal(0);

    /* ---- pointer: tilt (3D) + hemisphere hover (both) ---- */
    const setHot = side => {
      if (side === hot) return; hot = side; root.dataset.hot = side || '';
      root.querySelectorAll('.maze__side').forEach(el => { el.classList.toggle('is-hot', !!side && el.dataset.side === side); el.classList.toggle('is-dim', !!side && el.dataset.side !== side); });
      R.hover && R.hover(side); if (!running || reduce) render();
    };
    stage.addEventListener('pointermove', e => {
      const b = stage.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height;
      if (e.pointerType !== 'touch') { R.pointer && R.pointer(x * 2 - 1, y * 2 - 1, true); setHot(x < .5 ? 'venture' : 'studio'); }
    });
    stage.addEventListener('pointerleave', () => { R.pointer && R.pointer(0, 0, false); setHot(null); });
    root.querySelectorAll('.maze__side').forEach(el => { el.addEventListener('pointerenter', () => setHot(el.dataset.side)); el.addEventListener('pointerleave', () => setHot(null)); });
    let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { R.resize && R.resize(); figures(state); render(); }, 120); });
    R.resize && R.resize();

    /* ---- 3D: lazy-load near the viewport (not below 768px, not with reduced motion, needs WebGL) ---- */
    const ctl = { setState, step, render, get renderer() { return R; }, get state() { return state; }, ready: Promise.resolve(R),
      play() { opts.manual = false; start(); visible = true; kick(); }, pause() { running = false; cancelAnimationFrame(raf); raf = 0; },
      setManual(v) { opts.manual = !!v; if (v) { cancelAnimationFrame(raf); raf = 0; running = true; visible = true; introT = -1; R.reveal && R.reveal(1); } else kick(); },
      restart() { SIDES.forEach(x => { pos[x] = { i: 0, t0: T }; }); render(); },
      destroy() { cancelAnimationFrame(raf); running = false; R.destroy && R.destroy(); stage.innerHTML = ''; },
      tick(ms) { step(ms); R.frame && R.frame(ms); } };
    const want3d = () => !reduce && !small.matches && !opts.no3d && (() => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } })();
    if (want3d() && SCRIPT) {
      ctl.ready = new Promise(res => {
        const go = () => import(new URL('maze-3d.js?v=3', SCRIPT).href).then(m => m.create(box, GEO, STO, { col: COL, vb: VB })).then(R3 => {
          if (!R3) return res(R);
          R.el.style.display = 'none'; R = R3; root.classList.add('is-3d'); R.resize(); render(); res(R);
        }).catch(err => { console.warn('[maze] 3D unavailable, keeping the 2D maze', err); res(R); });
        if (opts.manual) go();
        else { const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { io.disconnect(); go(); } }, { rootMargin: '600px 0px' }); io.observe(stage); }
      });
    }
    return ctl;
  }

  window.SullisMaze = { mount };
  const home = document.querySelector('#maze [data-maze]');
  if (home && !home.hasAttribute('data-maze-manual')) window.SullisMaze.home = mount(home);
})();
