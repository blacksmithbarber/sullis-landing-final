/* Sullis — "Two hemispheres" maze.
   A brain-shaped maze, split down the middle. Left hemisphere = Sullis Venture
   (one idea, step by step), right = Sullis Studio (a whole pipeline in parallel).
   Without Sullis: the venture wanders for months into a dead end; the studio backs
   three ventures, two die late and the weakest one gets scaled. With Sullis: the
   venture goes gate by gate to the exit; the studio stops weak ideas early and backs
   the one with evidence. Lines advance at the same speed, so length reads as time. */
(() => {
  const root = document.querySelector('[data-maze]');
  if (!root) return;
  const canvas = root.querySelector('[data-maze-canvas]');
  const ctx = canvas.getContext('2d');
  const seg = document.querySelector('[data-maze-seg]');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- maze model ---------- */
  const COLS = 26, ROWS = 24, MID = 13;      // cols 0..12 left, 13..25 right
  const inMask = (c, r) => {
    const x = (c + .5) / COLS - .5, y = (r + .5) / ROWS - .47;
    const lobe = x < 0 ? -.012 : .012;         // tiny gap feel between hemispheres
    let d = (x - lobe) * (x - lobe) / (.49 * .49) + y * y / (.45 * .45);
    if (Math.abs(x) < .06 && y < -.36) d += .4; // notch at the top centre
    return d < 1 && r < ROWS - 1;
  };
  const idx = (c, r) => r * COLS + c;
  const cells = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) cells.push(inMask(c, r));
  // passages: open[i] holds neighbour indices
  const open = Array.from({ length: COLS * ROWS }, () => new Set());
  function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const side = c => c < MID ? 0 : 1;
  function lowest(c) { for (let r = ROWS - 1; r >= 0; r--) if (cells[idx(c, r)]) return idx(c, r); }
  const entry = [lowest(MID - 1), lowest(MID)];

  function carve(start, seed) {
    const rand = rng(seed), seen = new Set([start]), stack = [start], sd = side(start % COLS);
    while (stack.length) {
      const cur = stack[stack.length - 1], c = cur % COLS, r = (cur / COLS) | 0;
      const nb = [[c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1]].filter(([x, y]) => x >= 0 && y >= 0 && x < COLS && y < ROWS && cells[idx(x, y)] && side(x) === sd && !seen.has(idx(x, y)));
      if (!nb.length) { stack.pop(); continue; }
      const [x, y] = nb[(rand() * nb.length) | 0], n = idx(x, y);
      open[cur].add(n); open[n].add(cur); seen.add(n); stack.push(n);
    }
  }
  function bfs(start) {
    const dist = new Map([[start, 0]]), par = new Map(), q = [start];
    while (q.length) { const v = q.shift(); for (const n of open[v]) if (!dist.has(n)) { dist.set(n, dist.get(v) + 1); par.set(n, v); q.push(n); } }
    return { dist, path: t => { const p = [t]; while (p[p.length - 1] !== start) p.push(par.get(p[p.length - 1])); return p.reverse(); } };
  }
  const boundary = (i, dirs) => { const c = i % COLS, r = (i / COLS) | 0; return dirs.some(([dx, dy]) => { const x = c + dx, y = r + dy; return x < 0 || y < 0 || x >= COLS || y >= ROWS || !cells[idx(x, y)]; }); };
  const pick = (list, score) => list.reduce((a, b) => (score(b) < score(a) ? b : a));
  const cr = i => [i % COLS, (i / COLS) | 0];
  const clearSide = sd => { for (let i = 0; i < open.length; i++) if (cells[i] && side(i % COLS) === sd) open[i].clear(); };
  const deadEndsOf = (bf, sd) => [...bf.dist.keys()].filter(i => open[i].size === 1 && i !== entry[sd]);

  // Left (Venture): the evidence route to the exit is short; the longest dead end is far.
  function solveLeft() {
    const bf = bfs(entry[0]), D = i => bf.dist.get(i);
    const cand = [...bf.dist.keys()].filter(i => { const [c, r] = cr(i); return r < ROWS * .34 && c < COLS * .36 && boundary(i, [[0, -1], [-1, 0]]); });
    if (!cand.length) return null;
    const exit = pick(cand, D), onPath = new Set(bf.path(exit));
    const deads = deadEndsOf(bf, 0).filter(i => !onPath.has(i));
    if (!deads.length) return null;
    const dead = pick(deads, i => -D(i));
    return { bf, exit, dead, score: D(dead) / D(exit), ok: D(exit) >= 18 };
  }
  // Right (Studio): the backed venture exits fast, two weak ones stop early, two die late.
  function solveRight() {
    const bf = bfs(entry[1]), D = i => bf.dist.get(i);
    const candA = [...bf.dist.keys()].filter(i => { const [c, r] = cr(i); return r < ROWS * .34 && c > COLS * .64 && boundary(i, [[0, -1], [1, 0]]); });
    const candB = [...bf.dist.keys()].filter(i => { const [c, r] = cr(i); return r > ROWS * .42 && r < ROWS * .7 && c > COLS * .8 && boundary(i, [[1, 0]]); });
    if (!candA.length || !candB.length) return null;
    const exitA = pick(candA, D), exitB = pick(candB, i => -D(i)), pathA = new Set(bf.path(exitA));
    const deads = deadEndsOf(bf, 1).filter(i => !pathA.has(i)).sort((x, y) => D(x) - D(y));
    const early = deads.filter(i => D(i) >= 5 && D(i) <= D(exitA) * .7);
    if (early.length < 2 || deads.length < 4) return null;
    const stop = early[0], pause = early.find(i => i !== stop && bf.path(i)[3] !== bf.path(stop)[3]) || early[1];
    const late1 = deads[deads.length - 1], late2 = [...deads].reverse().find(i => i !== late1 && bf.path(i)[8] !== bf.path(late1)[8]) || deads[deads.length - 2];
    const lateMin = Math.min(D(late1), D(late2));
    return { bf, exitA, exitB, stop, pause, late1, late2, score: lateMin / D(exitA) + (D(exitB) > D(exitA) ? .5 : 0), ok: D(exitA) >= 14 };
  }
  // deterministic: try seeds, keep the layout that tells the story most clearly
  function search(sd, solve) {
    let best = null, bestSeed = 1;
    for (let seed = 1; seed <= 240; seed++) {
      clearSide(sd); carve(entry[sd], seed);
      const r = solve(); if (r && r.ok && (!best || r.score > best.score)) { best = r; bestSeed = seed; }
    }
    clearSide(sd); carve(entry[sd], bestSeed); return solve();
  }
  const Lft = search(0, solveLeft), Rt = search(1, solveRight);
  const B = [Lft.bf, Rt.bf];
  const vExit = Lft.exit, vDead = Lft.dead;
  const sExitA = Rt.exitA, sExitB = Rt.exitB, sStop = Rt.stop, sPause = Rt.pause, sLate1 = Rt.late1, sLate2 = Rt.late2;

  const V = '#ff6a26', S = '#d9d3ff';
  const ROUTES = {
    without: [
      { sd: 0, end: vDead, color: V, kind: 'dead', tag: 'Dead end · month 5' },
      { sd: 1, end: sLate1, color: S, kind: 'dead', tag: 'Failed · month 9' },
      { sd: 1, end: sLate2, color: S, kind: 'dead', tag: 'Failed · month 11' },
      { sd: 1, end: sExitB, color: S, kind: 'exit-bad', tag: 'Backed on the pitch' },
    ],
    with: [
      { sd: 0, end: vExit, color: V, kind: 'exit', tag: 'Build-ready venture', gates: ['Discovery', 'Validation', 'Economics', 'Plan'] },
      { sd: 1, end: sExitA, color: S, kind: 'exit', tag: 'Portfolio' },
      { sd: 1, end: sStop, color: S, kind: 'stop', tag: 'Stop' },
      { sd: 1, end: sPause, color: S, kind: 'stop', tag: 'Pause' },
    ],
  };
  const METRICS = {
    without: { venture: [5, 'months', 'Built first, asked later. Five months in, a dead end: the owner won’t pay.'], studio: [11, 'months', 'Three ventures backed on the pitch. Two fail late; the one that gets out is a weak idea, now scaled.'] },
    with: { venture: [6, 'weeks', 'Gate by gate: discovery, validation, economics, plan. Out the other side, build-ready, in six weeks.'], studio: [7, 'weeks', 'Same three ventures. Two stopped at a gate in weeks; the one with evidence goes to the portfolio.'] },
  };

  /* =========================================================
     3D dot rendering. The maze above is laid out in cell units;
     here every part of it becomes dots: a quiet floor grid, walls
     as short stacks of dots, paths as rows of bright dots that swell
     and merge (liquid) at turns, dead ends and gates. One canvas,
     projected with a gentle perspective tilt that follows the pointer.
     ========================================================= */
  const stage = canvas.parentElement, sec = root.closest('section') || root;
  const hoverless = matchMedia('(hover: none)').matches;
  const sides = [root.querySelector('[data-side="venture"]'), root.querySelector('[data-side="studio"]')];
  const labelsBox = document.createElement('div');
  labelsBox.className = 'maze__labels'; labelsBox.setAttribute('aria-hidden', 'true');
  stage.appendChild(labelsBox);

  const COL_V = '#ff6a26', COL_S = '#a193ff';
  const REST_RX = 18, FLAT_RX = 60, MAX_RY = 10, MAX_DRX = 6, LIFT = 8, F = 1200, DUR = 900;
  const cellXY = i => { const [c, r] = cr(i); return [c + .5, r + .5]; };
  const ey = cellXY(entry[0])[1];
  const MEET = [COLS / 2, ey + 1.15];                         // where both paths start: the bottom of the brain

  /* ---------- static dots: floor + walls (cell units, z up toward the viewer) ---------- */
  const near = (gx, gy) => {
    const c0 = Math.floor(gx), r0 = Math.floor(gy);
    for (let dr = -1; dr <= 0; dr++) for (let dc = -1; dc <= 0; dc++) {
      const c = c0 + dc, r = r0 + dr; if (c >= 0 && r >= 0 && c < COLS && r < ROWS && cells[idx(c, r)]) return true;
    }
    return false;
  };
  const SX = [], SY = [], SZ = [], SS = [], SL = [], SD = [];   // x, y, z, side, layer (0 floor, 1 wall), centre distance
  const addDot = (x, y, z, sd, layer) => {
    SX.push(x); SY.push(y); SZ.push(z); SS.push(sd); SL.push(layer);
    SD.push(Math.min(1, Math.hypot((x - COLS / 2) / (COLS / 2), (y - ROWS / 2) / (ROWS / 2))));
  };
  for (let gy = .5; gy <= ROWS; gy += 1) for (let gx = .5; gx <= COLS; gx += 1) if (near(gx + .5, gy + .5) || near(gx, gy)) addDot(gx, gy, 0, gx < MID ? 0 : 1, 0);
  {
    const isOuterC = (e, x, y) => { const [ex2, ey2] = cellXY(e); const c = e % COLS; return (y < ey2 - .4) || (c < MID ? x < ex2 - .4 : x > ex2 + .4); };
    const exits = [[vExit, 0], [sExitA, 1], [sExitB, 1]];
    const seen = new Set(), LEVELS = [0, .85];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const i = idx(c, r); if (!cells[i]) continue;
      const Rn = c + 1 < COLS ? idx(c + 1, r) : -1, Dn = r + 1 < ROWS ? idx(c, r + 1) : -1, L = c > 0 ? idx(c - 1, r) : -1, U = r > 0 ? idx(c, r - 1) : -1;
      const wall = n => n < 0 || !cells[n] || !open[i].has(n);
      const segs = [];
      if (wall(Rn) && c !== MID - 1) segs.push([c + 1, r, c + 1, r + 1]);
      if (wall(Dn)) segs.push([c, r + 1, c + 1, r + 1]);
      if (L < 0 || !cells[L]) segs.push([c, r, c, r + 1]);
      if (U < 0 || !cells[U]) segs.push([c, r, c + 1, r]);
      for (const [x1, y1, x2, y2] of segs) for (let t = 0; t <= 1; t += .5) {
        const x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t, key = x * 2 * 1000 + y * 2;
        if (seen.has(key)) continue;
        if (exits.some(([e, es]) => es === side(c) && Math.hypot(x - cellXY(e)[0], y - cellXY(e)[1]) < .62 && isOuterC(e, x, y))) continue;
        seen.add(key);
        for (const z of LEVELS) addDot(x, y, z, side(c), 1);
      }
    }
  }
  const N = SX.length;
  root.dataset.dots = N;
  const PX = new Float32Array(N), PY = new Float32Array(N), PS = new Float32Array(N);

  /* ---------- camera ---------- */
  let W = 0, H = 0, dpr = 1, cs = 0, cx = 0, cy = 0;
  const cam = { rx: reduce ? REST_RX : FLAT_RX, ry: 0 }, tgt = { rx: REST_RX, ry: 0 };
  const lift = [0, 0], liftT = [0, 0];
  let ca = 1, sa = 0, cb = 1, sb = 0;
  function setCam() { const a = cam.rx * Math.PI / 180, b = cam.ry * Math.PI / 180; ca = Math.cos(a); sa = Math.sin(a); cb = Math.cos(b); sb = Math.sin(b); }
  function proj(x, y, z, sd, out) {               // cell units → screen px
    const X = (x - COLS / 2) * cs, Y = (y - ROWS / 2) * cs, Z = z * cs + lift[sd];
    const y1 = Y * ca - Z * sa, z1 = Y * sa + Z * ca;
    const x2 = X * cb + z1 * sb, z2 = -X * sb + z1 * cb;
    const s = F / (F - z2);
    out[0] = cx + x2 * s; out[1] = cy + y1 * s; out[2] = s; return out;
  }
  function layout() {
    const r = canvas.getBoundingClientRect();
    W = Math.round(r.width); H = Math.round(r.height);
    dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = W * dpr; canvas.height = H * dpr;
    cs = Math.min(W / (COLS + 5), H / (ROWS + 5));
    cx = W / 2; cy = H * .5;
  }

  /* ---------- routes in cell units ---------- */
  function outside(e) { const [x, y] = cellXY(e), c = e % COLS, r = (e / COLS) | 0; const up = r > 0 && !cells[idx(c, r - 1)]; const dx = c < MID ? -1 : 1; return up ? [x + dx * 1.4, y - 2.4] : [x + dx * 2.6, y - .6]; }
  function routePts(R) {
    const pts = B[R.sd].path(R.end).map(cellXY);
    const [ex] = cellXY(entry[R.sd]);
    pts.unshift([ex, ey + .9]); pts.unshift(MEET.slice());
    if (R.kind === 'exit' || R.kind === 'exit-bad') pts.push(outside(R.end));
    let L = 0; const acc = [0];
    for (let i = 1; i < pts.length; i++) { L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); acc.push(L); }
    // dots along the path, and the places where dots swell and merge
    const dots = [], swell = [];
    for (let d = 0; d <= L; d += .42) { const [p] = along({ pts, acc }, d); dots.push([p[0], p[1], d]); }
    for (let i = 2; i < pts.length - 1; i++) {
      const a = pts[i - 1], b = pts[i], c = pts[i + 1];
      if (Math.abs((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])) > 1e-6) swell.push([b[0], b[1], acc[i], .55]);
    }
    const end = pts[pts.length - 1];
    if (R.kind === 'dead' || R.kind === 'stop') swell.push([end[0], end[1], L, 1.15]);
    if (R.gates) R.gates.forEach((g, k) => { const at = L * (.2 + k * .2); const [p] = along({ pts, acc }, at); swell.push([p[0], p[1], at, 1.2]); });
    return { pts, acc, L, dots, swell, end };
  }
  function along(r, d) {
    const { pts, acc } = r; if (d <= 0) return [pts[0], 0];
    let i = 1; while (i < acc.length && acc[i] < d) i++;
    if (i >= acc.length) return [pts[pts.length - 1], pts.length - 1];
    const t = (d - acc[i - 1]) / (acc[i] - acc[i - 1]); const a = pts[i - 1], b = pts[i];
    return [[a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], i - 1];
  }

  /* ---------- labels: HTML over the canvas, placed from projected points ---------- */
  function makeLabels(rs) {
    labelsBox.textContent = '';
    const out = [];
    const add = (text, x, y, z, sd, at, align, tone, dy = 0) => {
      const el = document.createElement('span');
      el.className = `maze-tag maze-tag--${tone}`; el.textContent = text;
      labelsBox.appendChild(el); out.push({ el, x, y, z, sd, at, align, dy });
    };
    rs.forEach(r => {
      const [x, y] = r.end, left = r.sd === 0;
      if (r.kind === 'dead') add(r.tag, x, y, 0, r.sd, r.L, left ? 'l' : 'r', 'mute');
      else if (r.kind === 'stop') add(r.tag, x, y, 0, r.sd, r.L, 'c', 'mute', 1);
      else if (r.kind === 'exit') add(r.tag, x, y, 0, r.sd, r.L, 'c', left ? 'v' : 's', -1);
      else { add(r.tag, x, y, 0, r.sd, r.L, 'c', 'mute', -1); add('weak idea, scaled', x, y, 0, r.sd, r.L, 'c', 'dim', 1); }
      if (r.gates) r.gates.forEach((g, k) => { const at = r.L * (.2 + k * .2); const [p] = along(r, at); add(g, p[0], p[1], 0, r.sd, at, left ? 'l' : 'r', 'gate'); });
    });
    return out;
  }
  const tmp = [0, 0, 0];
  function placeLabels(list, dHead) {
    for (const L of list) {
      proj(L.x, L.y, L.z, L.sd, tmp);
      const off = cs * tmp[2];
      if (!L.w) { L.w = L.el.offsetWidth; L.h = L.el.offsetHeight; }
      const w = L.w, y = tmp[1] + L.dy * off * 1.6;
      let left = L.align === 'l' ? tmp[0] - off * .75 - w : L.align === 'r' ? tmp[0] + off * .75 : tmp[0] - w / 2;
      left = Math.max(2, Math.min(W - w - 2, left));               // never past the stage edge
      const top = Math.max(2, Math.min(H - L.h - 2, y - L.h / 2));
      L.el.style.transform = `translate3d(${left.toFixed(1)}px,${top.toFixed(1)}px,0)`;
      L.el.classList.toggle('is-on', dHead >= L.at);
    }
  }

  /* ---------- state ---------- */
  let state = root.dataset.state || 'without', started = 0, routes = [], labels = [], prev = null, prevAt = 0;
  let hot = -1;                                   // hovered hemisphere
  const speedOf = rs => Math.max(...rs.map(r => r.L)) / DUR;   // ms → shared speed, so length still reads as time
  let speed = 1;
  function setState(s, animate = true) {
    const now = performance.now();
    if (routes.length && animate && !reduce) { prev = { routes, dHead: headDist(now), speed }; prevAt = now; }
    state = s; root.dataset.state = s;
    if (seg) {
      seg.dataset.state = s;
      seg.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.val === s)));
      const btn = seg.querySelector(`button[data-val="${s}"]`), th = seg.querySelector('.seg__thumb');
      th.style.left = btn.offsetLeft + 'px'; th.style.width = btn.offsetWidth + 'px';
    }
    routes = ROUTES[s].map(R => ({ ...R, ...routePts(R) }));
    speed = speedOf(routes);
    labels = makeLabels(routes);
    root._routes = routes.map(r => [r.sd, r.kind, Math.round(r.L)]);
    ['venture', 'studio'].forEach(k => {
      const [, unit, note] = METRICS[s][k];
      root.querySelector(`[data-metric-unit="${k}"]`).textContent = unit;
      const n = root.querySelector(`[data-note="${k}"]`); n.textContent = note; n.classList.remove('swap'); void n.offsetWidth; n.classList.add('swap');
    });
    root.querySelector('[data-maze-sr]').textContent = `${s === 'with' ? 'With' : 'Without'} Sullis. Venture: ${METRICS[s].venture[2]} Studio: ${METRICS[s].studio[2]}`;
    started = animate ? now : -1e9;
    if (reduce && animate) { canvas.style.opacity = '0'; labelsBox.style.opacity = '0'; requestAnimationFrame(() => { draw(performance.now()); canvas.style.opacity = ''; labelsBox.style.opacity = ''; }); }
    kick();
  }
  const headDist = now => (reduce ? 1e9 : Math.max(0, now - started) * speed);

  /* ---------- drawing ---------- */
  let introAt = reduce ? -1e9 : 0, introP = reduce ? 1 : 0;
  const smooth = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  function blob(path, x, y, r) { path.moveTo(x + r, y); path.arc(x, y, r, 0, 6.2832); }

  function drawRoutes(rs, dHead, fade, now) {
    for (const r of rs) {
      const done = dHead >= r.L, failed = done && r.kind === 'dead';
      const col = r.sd === 0 ? COL_V : COL_S;
      const dim = hot < 0 ? 1 : hot === r.sd ? 1 : .6;
      const bright = hot === r.sd ? 1.12 : 1;
      ctx.globalAlpha = fade * dim * (failed ? .55 : 1) * (r.kind === 'exit-bad' && done ? .85 : 1);
      const p = new Path2D(), rp = cs * .13 * bright;
      for (const [x, y, d] of r.dots) {
        if (d > dHead) break;
        const grow = Math.min(1, (dHead - d) / 1.2);              // dots grow in behind the head: the path "moves"
        proj(x, y, .04, r.sd, tmp); blob(p, tmp[0], tmp[1], rp * tmp[2] * (.35 + .65 * grow));
      }
      for (const [x, y, d, k] of r.swell) {
        if (d > dHead) continue;
        const g = Math.min(1, (dHead - d) / 2) * k;
        proj(x, y, .04, r.sd, tmp); const s = tmp[2], X = tmp[0], Y = tmp[1];
        blob(p, X, Y, rp * 1.75 * g * s);                         // three overlapping dots read as one liquid drop
        blob(p, X - cs * .24 * s, Y + cs * .06 * s, rp * 1.25 * g * s);
        blob(p, X + cs * .22 * s, Y - cs * .05 * s, rp * 1.15 * g * s);
      }
      ctx.fillStyle = col; ctx.fill(p);
      if (done && (r.kind === 'exit' || r.kind === 'exit-bad')) {
        proj(r.end[0], r.end[1], .04, r.sd, tmp);
        const good = r.kind === 'exit', c = good ? (r.sd === 0 ? '255,106,38' : '161,147,255') : '252,250,253', R = cs * 2 * tmp[2];
        const g = ctx.createRadialGradient(tmp[0], tmp[1], 0, tmp[0], tmp[1], R);
        g.addColorStop(0, `rgba(${c},${good ? .55 : .25})`); g.addColorStop(1, `rgba(${c},0)`);
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(tmp[0], tmp[1], R, 0, 6.2832); ctx.fill();
        const q = new Path2D(), s = tmp[2];
        blob(q, tmp[0], tmp[1], cs * .3 * s); blob(q, tmp[0] - cs * .3 * s, tmp[1] + cs * .1 * s, cs * .2 * s); blob(q, tmp[0] + cs * .28 * s, tmp[1] + cs * .12 * s, cs * .19 * s); blob(q, tmp[0], tmp[1] - cs * .3 * s, cs * .17 * s);
        ctx.fillStyle = good ? '#fcfafd' : `rgba(252,250,253,.6)`; ctx.fill(q);
      }
      if (!done) {                                                // travelling head
        const [h] = along(r, dHead); proj(h[0], h[1], .04, r.sd, tmp);
        ctx.globalAlpha = fade; ctx.fillStyle = '#fcfafd'; ctx.beginPath(); ctx.arc(tmp[0], tmp[1], cs * .2 * tmp[2], 0, 6.2832); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  function draw(now) {
    // camera: rise from flat on first view, then follow the pointer (lerp .08)
    if (!reduce) {
      introP = introAt ? smooth(0, 1, (now - introAt) / 1000) : 0;
      const base = FLAT_RX + (REST_RX - FLAT_RX) * introP;
      if (hoverless && visible) tgt.ry = 3 * Math.sin(now / 8000 * 6.2832);
      const rx = base + (tgt.rx - REST_RX), k = introP < 1 ? 1 : .08;
      cam.rx += (rx - cam.rx) * k; cam.ry += (tgt.ry - cam.ry) * .08;
      for (const sd of [0, 1]) lift[sd] += (liftT[sd] - lift[sd]) * .12;
    } else { cam.rx = REST_RX; cam.ry = 0; lift[0] = liftT[0]; lift[1] = liftT[1]; introP = 1; }
    setCam();

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    // floor + walls, batched in four layers
    const bk = [new Path2D(), new Path2D(), new Path2D(), new Path2D()];
    const rf = cs * .055, rw = cs * .075, reveal = introP * 1.4;
    for (let i = 0; i < N; i++) {
      proj(SX[i], SY[i], SZ[i], SS[i], tmp);
      const k = reduce ? 1 : smooth(0, .4, reveal - SD[i]);    // dots appear from the centre outward
      if (k <= .02) continue;
      const r = (SL[i] ? rw : rf) * tmp[2] * k;
      blob(bk[SL[i] * 2 + SS[i]], tmp[0], tmp[1], r < .5 ? .5 : r);
    }
    const hd = sd => (hot < 0 ? 1 : hot === sd ? 1 : .6);
    ctx.fillStyle = '#fcfafd';
    ctx.globalAlpha = .15 * hd(0); ctx.fill(bk[0]);
    ctx.globalAlpha = .15 * hd(1); ctx.fill(bk[1]);
    ctx.fillStyle = '#ffd6c4'; ctx.globalAlpha = .38 * hd(0) * (hot === 0 ? 1.25 : 1); ctx.fill(bk[2]);
    ctx.fillStyle = '#d9d2ff'; ctx.globalAlpha = .38 * hd(1) * (hot === 1 ? 1.25 : 1); ctx.fill(bk[3]);
    ctx.globalAlpha = 1;

    // the meeting point at the bottom: a small liquid cluster of snow dots
    const m = new Path2D(); proj(MEET[0], MEET[1], .04, 0, tmp); const s = tmp[2], X = tmp[0], Y = tmp[1];
    blob(m, X, Y, cs * .26 * s); blob(m, X - cs * .3 * s, Y + cs * .05 * s, cs * .17 * s); blob(m, X + cs * .3 * s, Y + cs * .05 * s, cs * .17 * s); blob(m, X, Y + cs * .3 * s, cs * .15 * s);
    ctx.globalAlpha = introP; ctx.fillStyle = '#fcfafd'; ctx.fill(m); ctx.globalAlpha = 1;

    let busy = false;
    if (prev) {
      const f = 1 - (now - prevAt) / 300;
      if (f > 0) { drawRoutes(prev.routes, prev.dHead, f, now); busy = true; } else prev = null;
    }
    const dHead = introP < .6 && !reduce ? 0 : headDist(now);
    drawRoutes(routes, dHead, 1, now);
    placeLabels(labels, dHead);

    // counters follow each hemisphere's longest line
    ['venture', 'studio'].forEach((k, sd) => {
      const maxL = Math.max(...routes.filter(q => q.sd === sd).map(q => q.L));
      const v = Math.round(METRICS[state][k][0] * Math.min(1, dHead / maxL));
      const b = root.querySelector(`[data-metric="${k}"]`); if (b.textContent !== String(v)) b.textContent = v;
    });

    busy = busy || (!reduce && (introP < 1 || hoverless || dHead < Math.max(...routes.map(r => r.L)) + 2 ||
      Math.abs(cam.ry - tgt.ry) > .02 || Math.abs(cam.rx - (tgt.rx)) > .02 || Math.abs(lift[0] - liftT[0]) > .05 || Math.abs(lift[1] - liftT[1]) > .05));
    return busy;
  }

  /* ---------- loop: only while something moves, only while in view ---------- */
  let raf = 0, visible = false, running = false;
  function loop(now) { running = false; if (!visible) return; if (draw(now)) { running = true; raf = requestAnimationFrame(loop); } }
  function kick() { if (!visible) return; if (!running) { running = true; raf = requestAnimationFrame(loop); } }

  /* ---------- pointer: tilt + hemisphere hover ---------- */
  const setHot = sd => {
    if (sd === hot) return; hot = sd;
    liftT[0] = sd === 0 ? LIFT : 0; liftT[1] = sd === 1 ? LIFT : 0;
    sides.forEach((el, i) => { if (!el) return; el.classList.toggle('is-hot', sd === i); el.classList.toggle('is-dim', sd >= 0 && sd !== i); });
    if (reduce) draw(performance.now()); else kick();
  };
  const sideAt = e => { const b = stage.getBoundingClientRect(); if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) return -1; proj(COLS / 2, ROWS / 2, 0, 0, tmp); return e.clientX - b.left < tmp[0] ? 0 : 1; };
  if (!hoverless) {
    sec.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      if (!reduce) {
        const b = stage.getBoundingClientRect(), sb2 = sec.getBoundingClientRect();
        const nx = Math.max(-1, Math.min(1, (e.clientX - (b.left + b.width / 2)) / (sb2.width / 2)));
        const ny = Math.max(-1, Math.min(1, (e.clientY - (b.top + b.height / 2)) / (sb2.height / 2)));
        tgt.ry = nx * MAX_RY; tgt.rx = REST_RX + ny * MAX_DRX; kick();
      }
      if (!e.target.closest('.maze__side')) setHot(sideAt(e));
    });
    sec.addEventListener('pointerleave', () => { tgt.ry = 0; tgt.rx = REST_RX; setHot(-1); kick(); });
    sides.forEach((el, i) => el && el.addEventListener('pointerenter', () => setHot(i)));
  }
  stage.addEventListener('click', e => { if (hoverless || e.pointerType === 'touch') { const sd = sideAt(e); setHot(sd === hot ? -1 : sd); } });

  /* ---------- toggle + first view ---------- */
  let touched = false;
  seg && seg.querySelectorAll('button').forEach(b => b.addEventListener('click', () => { touched = true; if (b.dataset.val !== state) setState(b.dataset.val); }));
  let firstView = true;
  new IntersectionObserver(es => {
    visible = es[0].isIntersecting;
    if (!visible) { cancelAnimationFrame(raf); running = false; return; }
    if (firstView) {
      firstView = false;
      if (!reduce) { introAt = performance.now(); routes = []; setState('without'); started = introAt + 650; setTimeout(() => { if (!touched) setState('with'); }, 650 + DUR + 2800); }
      else draw(performance.now());
    }
    kick();
  }, { threshold: .25 }).observe(root);

  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { layout(); setState(state, false); draw(performance.now()); }, 150); });
  layout(); setState('without', false); setCam(); draw(performance.now());
  if (document.fonts) document.fonts.ready.then(() => { layout(); setState(state, false); draw(performance.now()); });
  root._bench = n => { const t = performance.now(); for (let i = 0; i < n; i++) draw(t + i * 16); return (performance.now() - t) / n; };
})();
