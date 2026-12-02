/* Sullis — brain maze (Home #maze, /maze-lab/). Style of /reference/brain_maze.png, rebuilt as SVG:
   two hemispheres seen from above, a gap between them, a lobed outline (js/data/brain-outline.js), 1–3 curved
   corridors that follow the outline, and an orthogonal labyrinth inside. Thin walls, wide corridors.

   Geometry (px at 1440; the SVG scales):
   · a distance field of each outline gives exact insets: wall k is the line at distance k·c from the outline,
     corridor k runs along distance (k−½)·c, so a route on it is always c/2 from both walls;
   · the inner maze is a grid (cell = c) inside the innermost wall; cells whose centre is closer than c/2 to that
     wall are left out, and grid walls are clipped to it (stubs under c/2 removed);
   · ring nodes (every c along each corridor) + grid cells form ONE graph; a seeded recursive backtracker makes it
     a perfect maze (fixed seed → always the same maze); every opening is cut into the wall it crosses.
   Routes are BFS paths on that graph (unique in a perfect maze), drawn along corridor centres with 8px rounded
   corners: Venture (left, Ember) one route + 4 gates; Studio (right, Violet) three routes: STOP, PAUSE, PORTFOLIO.
   window.SullisBrainMaze = { build(opts) → model, svg(model, state, opts) → string, clearance(model, state) } */
(() => {
  const O = window.SullisBrainOutline;
  const BW = O ? O.width : 680, BH = O ? O.height : 760, MID = BW / 2;
  const DEF = { corridor: 27, wall: 2, seed: 88, contours: 3 };   // seed 88: every route resolves, clearance ≥ 12.7px
  const COL = { venture: '#f94d00', studio: '#8b7bff' };
  const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const hyp = Math.hypot, lerp = (a, b, t) => a + (b - a) * t;

  /* ---------- SVG path (M L C Z, absolute) → polygon ---------- */
  function samplePath(d, step = 2) {
    const tok = d.match(/[MLCZ]|-?\d*\.?\d+(?:e-?\d+)?/gi), pts = []; let i = 0, cmd = '', cur = [0, 0], start = [0, 0];
    const num = () => +tok[i++];
    while (i < tok.length) {
      if (/[MLCZ]/i.test(tok[i])) cmd = tok[i++].toUpperCase();
      if (cmd === 'M') { cur = [num(), num()]; start = cur; pts.push(cur); cmd = 'L'; }
      else if (cmd === 'L') { const p = [num(), num()]; const n = Math.max(1, Math.ceil(hyp(p[0] - cur[0], p[1] - cur[1]) / step)); for (let k = 1; k <= n; k++) pts.push([lerp(cur[0], p[0], k / n), lerp(cur[1], p[1], k / n)]); cur = p; }
      else if (cmd === 'C') { const a = [num(), num()], b = [num(), num()], p = [num(), num()]; const n = Math.max(2, Math.ceil((hyp(a[0] - cur[0], a[1] - cur[1]) + hyp(b[0] - a[0], b[1] - a[1]) + hyp(p[0] - b[0], p[1] - b[1])) / step));
        for (let k = 1; k <= n; k++) { const t = k / n, u = 1 - t; pts.push([u * u * u * cur[0] + 3 * u * u * t * a[0] + 3 * u * t * t * b[0] + t * t * t * p[0], u * u * u * cur[1] + 3 * u * u * t * a[1] + 3 * u * t * t * b[1] + t * t * t * p[1]]); } cur = p; }
      else if (cmd === 'Z') { cur = start; }
      else i++;
    }
    if (pts.length > 1 && hyp(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1]) < .5) pts.pop();
    return pts;
  }
  const inside = (P, x, y) => { let s = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) s = !s; } return s; };
  const segDist = (px, py, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l)) : 0; return hyp(px - ax - t * dx, py - ay - t * dy); };
  const polyDist = (P, x, y, closed = true) => { let m = 1e9; const n = P.length; for (let i = closed ? 0 : 1; i < n; i++) { const a = P[(i - 1 + n) % n], b = P[i]; const d = segDist(x, y, a[0], a[1], b[0], b[1]); if (d < m) m = d; } return m; };
  function resample(P, step, closed = true) {
    const n = P.length, L = [0], m = closed ? n : n - 1;
    for (let i = 1; i <= m; i++) L.push(L[i - 1] + hyp(P[i % n][0] - P[i - 1][0], P[i % n][1] - P[i - 1][1]));
    const tot = L[m], k = Math.max(3, Math.round(tot / step)), out = []; let j = 0;
    for (let i = 0; i < (closed ? k : k + 1); i++) { const s = Math.min(tot, i * tot / k); while (j < m - 1 && L[j + 1] < s) j++; const t = (s - L[j]) / Math.max(1e-9, L[j + 1] - L[j]), A = P[j], B = P[(j + 1) % n]; out.push([lerp(A[0], B[0], t), lerp(A[1], B[1], t)]); }
    return out;
  }

  /* ---------- distance field + iso-lines (marching squares) ---------- */
  function field(P) {
    const xs = P.map(p => p[0]), ys = P.map(p => p[1]), R = 3;
    const x0 = Math.floor(Math.min(...xs)) - 6, y0 = Math.floor(Math.min(...ys)) - 6, nx = Math.ceil((Math.max(...xs) - x0 + 6) / R) + 1, ny = Math.ceil((Math.max(...ys) - y0 + 6) / R) + 1;
    const Q = resample(P, 4), v = new Float32Array(nx * ny);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = x0 + i * R, y = y0 + j * R; const d = polyDist(Q, x, y); v[j * nx + i] = inside(P, x, y) ? d : -d; }
    const at = (x, y) => { const fx = (x - x0) / R, fy = (y - y0) / R, i = Math.max(0, Math.min(nx - 2, Math.floor(fx))), j = Math.max(0, Math.min(ny - 2, Math.floor(fy))), u = fx - i, w = fy - j;
      return lerp(lerp(v[j * nx + i], v[j * nx + i + 1], u), lerp(v[(j + 1) * nx + i], v[(j + 1) * nx + i + 1], u), w); };
    const exact = (x, y) => { const d = polyDist(Q, x, y); return inside(P, x, y) ? d : -d; };
    const grad = (x, y) => { const e = 1.5, gx = at(x + e, y) - at(x - e, y), gy = at(x, y + e) - at(x, y - e), l = hyp(gx, gy) || 1; return [gx / l, gy / l]; };   // points inward
    function iso(L) {                                     // the longest closed iso-line at distance L
      const segs = new Map(), key = (t, i, j) => t + i + ',' + j, pt = new Map();
      const cross = (t, i, j) => { const k = key(t, i, j); if (!pt.has(k)) { const a = t === 'h' ? v[j * nx + i] : v[j * nx + i], b = t === 'h' ? v[j * nx + i + 1] : v[(j + 1) * nx + i], f = (L - a) / (b - a);
        pt.set(k, t === 'h' ? [x0 + (i + f) * R, y0 + j * R] : [x0 + i * R, y0 + (j + f) * R]); } return k; };
      const link = (a, b) => { (segs.get(a) || segs.set(a, []).get(a)).push(b); (segs.get(b) || segs.set(b, []).get(b)).push(a); };
      for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
        const a = v[j * nx + i] >= L, b = v[j * nx + i + 1] >= L, c = v[(j + 1) * nx + i + 1] >= L, d = v[(j + 1) * nx + i] >= L, cs = a | b << 1 | c << 2 | d << 3;
        if (!cs || cs === 15) continue;
        const T = () => cross('h', i, j), Rr = () => cross('v', i + 1, j), B = () => cross('h', i, j + 1), Lf = () => cross('v', i, j);
        switch (cs) {
          case 1: case 14: link(Lf(), T()); break; case 2: case 13: link(T(), Rr()); break; case 4: case 11: link(Rr(), B()); break; case 8: case 7: link(B(), Lf()); break;
          case 3: case 12: link(Lf(), Rr()); break; case 6: case 9: link(T(), B()); break;
          case 5: case 10: { const ctr = (v[j * nx + i] + v[j * nx + i + 1] + v[(j + 1) * nx + i + 1] + v[(j + 1) * nx + i]) / 4 >= L;
            if ((cs === 5) === ctr) { link(Lf(), T()); link(Rr(), B()); } else { link(T(), Rr()); link(B(), Lf()); } break; }
        }
      }
      const seen = new Set(); let best = [];
      for (const k0 of segs.keys()) { if (seen.has(k0)) continue; const loop = []; let prev = null, k = k0;
        while (k && !seen.has(k)) { seen.add(k); loop.push(pt.get(k)); const nb = segs.get(k).find(q => q !== prev && !seen.has(q)); prev = k; k = nb; }
        if (loop.length > best.length) best = loop; }
      let S = resample(best, 2);
      for (let it = 0; it < 2; it++) S = S.map((_, i) => { const a = S[(i - 1 + S.length) % S.length], b = S[i], c = S[(i + 1) % S.length]; return [(a[0] + 2 * b[0] + c[0]) / 4, (a[1] + 2 * b[1] + c[1]) / 4]; });
      return S;
    }
    return { at, exact, grad, iso };
  }

  /* ---------- one hemisphere: rings, grid, candidate graph ---------- */
  function hemiGeometry(side, o) {
    const c = o.corridor, N = o.contours, P = samplePath(side < 0 ? O.left : O.right, 2), F = field(P);
    const M = MID + side * O.gap / 2;
    const walls = [P];                                    // wall 0 = the outline
    for (let k = 1; k <= N; k++) walls.push(F.iso(k * c));
    const nodes = [], nid = new Map(), add = (id, x, y, extra) => { nid.set(id, nodes.length); nodes.push({ id, x, y, ...extra }); return nodes.length - 1; };
    const edges = [];                                     // {a, b, path: [[x,y]…], cross: [{wall, x, y}] , kind}
    // ring nodes on each corridor centre line
    // inner grid first: columns aligned to the innermost wall along the gap
    const edgeX = M - side * N * c, gx0 = edgeX - (side < 0 ? Math.ceil(edgeX / c) * c : 0), gy0 = (BH % c) / 2;
    const inner = N * c, cells = new Map(), ck = (i, j) => `g${i}_${j}`;
    for (let j = 0; gy0 + j * c < BH; j++) for (let i = 0; gx0 + i * c < BW; i++) {
      const x = gx0 + (i + .5) * c, y = gy0 + (j + .5) * c; if (side < 0 ? x > M : x < M) continue;
      if (F.exact(x, y) >= inner + c / 2 - .5) cells.set(ck(i, j), add(ck(i, j), x, y, { gi: i, gj: j }));
    }
    const clearOK = (a, b, min) => { for (let t = 0; t <= 1.0001; t += .125) if (F.exact(lerp(a[0], b[0], t), lerp(a[1], b[1], t)) < min) return false; return true; };
    for (const [, id] of cells) {
      const { gi, gj } = nodes[id];
      for (const [di, dj] of [[1, 0], [0, 1]]) { const nk = ck(gi + di, gj + dj); if (!cells.has(nk)) continue; const b = cells.get(nk);
        const pa = [nodes[id].x, nodes[id].y], pb = [nodes[b].x, nodes[b].y];
        if (clearOK(pa, pb, inner + c / 2 - 1)) edges.push({ a: id, b, path: [pa, pb], cross: [], kind: 'grid', cellEdge: [gi, gj, di, dj] }); }
    }
    // corridor centre lines (fine, 2px) with an arc-length parameter
    const lines = [];
    for (let k = 1; k <= N; k++) { const fine = resample(F.iso((k - .5) * c), 2); lines.push({ k, fine, len: perim(fine) }); }
    const param = (Ln, p) => { let b = 0, m = 1e9; Ln.fine.forEach((q, j) => { const d = hyp(q[0] - p[0], q[1] - p[1]); if (d < m) { m = d; b = j; } }); return b; };   // index on the fine loop
    // keep slots spaced ≥ ~c along the loop; fill long gaps with evenly spaced nodes
    function settle(Ln, cand) {
      const n = Ln.fine.length, step = Ln.len / n, minGap = Math.ceil(c * .98 / step);
      cand.sort((u, v) => u.j - v.j);
      const acc = []; for (const q of cand) if (!acc.length || q.j - acc[acc.length - 1].j >= minGap) acc.push(q);
      if (acc.length > 1 && acc[0].j + n - acc[acc.length - 1].j < minGap) acc.pop();
      if (!acc.length) acc.push({ j: 0 });
      const out = [];
      acc.forEach((q, i) => { out.push(q); const nx = acc[(i + 1) % acc.length], gap = ((nx.j - q.j + n) % n) || n, fill = Math.floor(gap * step / c) - 1;
        for (let f = 1; f <= fill; f++) out.push({ j: (q.j + Math.round(gap * f / (fill + 1))) % n }); });
      return out.sort((u, v) => u.j - v.j);
    }
    // innermost corridor: a slot wherever a boundary cell points straight out at it (orthogonal links)
    const ring = new Array(N);
    {
      const Ln = lines[N - 1], cand = [];
      for (const [, id] of cells) {
        const nd = nodes[id];
        for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          if (cells.has(ck(nd.gi + di, nd.gj + dj))) continue;
          let hitP = null; for (let t = c / 2; t < c * 1.8; t += 1) { const x = nd.x + di * t, y = nd.y + dj * t; if (F.exact(x, y) <= (N - .5) * c) { hitP = [x, y]; break; } }
          if (!hitP) continue;
          const j = param(Ln, hitP); if (hyp(Ln.fine[j][0] - hitP[0], Ln.fine[j][1] - hitP[1]) > 2.5) continue;
          cand.push({ j, link: { cell: id, dir: [di, dj], p: hitP } });
        }
      }
      ring[N - 1] = settle(Ln, cand);
    }
    // outer corridors: slots projected outward from the corridor inside them (perpendicular hops)
    for (let k = N - 1; k >= 1; k--) {
      const Ln = lines[k - 1], In = lines[k], cand = [];
      ring[k].forEach((q, qi) => { const p = In.fine[q.j], g = F.grad(p[0], p[1]), o = [p[0] - g[0] * c, p[1] - g[1] * c], j = param(Ln, o);
        if (hyp(Ln.fine[j][0] - o[0], Ln.fine[j][1] - o[1]) < 3) cand.push({ j, parent: qi }); });
      ring[k - 1] = settle(Ln, cand);
    }
    // nodes + along edges (the fine centre line between neighbouring slots)
    const R = ring.map((slots, ki) => {
      const k = ki + 1, Ln = lines[ki], n = Ln.fine.length;
      const S = slots.map(q => q.link ? q.link.p : Ln.fine[q.j]);
      const idx = S.map((p, i) => add(`r${k}_${i}`, p[0], p[1], { ring: k, i }));
      slots.forEach((q, i) => {
        const nx = slots[(i + 1) % slots.length], path = [];
        for (let j = q.j; ; j = (j + 1) % n) { path.push(Ln.fine[j]); if (j === nx.j || path.length > n) break; }
        path[0] = S[i]; path[path.length - 1] = S[(i + 1) % slots.length];
        edges.push({ a: idx[i], b: idx[(i + 1) % slots.length], path, cross: [], kind: 'along', ring: k, i, n: slots.length });
      });
      return { k, C: Ln.fine, S, idx, slots };
    });
    // perpendicular hops between corridors (through wall k)
    for (let k = 1; k < N; k++) R[k - 1].slots.forEach((q, i) => {
      if (q.parent === undefined) return;
      const p = R[k - 1].S[i], qq = R[k].S[q.parent], da = F.exact(p[0], p[1]), db = F.exact(qq[0], qq[1]), t = (k * c - da) / (db - da);
      edges.push({ a: R[k - 1].idx[i], b: R[k].idx[q.parent], path: [p, qq], cross: [{ wall: k, x: lerp(p[0], qq[0], t), y: lerp(p[1], qq[1], t) }], kind: 'radial' });
    });
    // orthogonal links: boundary cell → innermost corridor (through the cell's outer edge and wall N)
    R[N - 1].slots.forEach((q, i) => {
      if (!q.link) return; const nd = nodes[q.link.cell], hp = q.link.p, [di, dj] = q.link.dir;
      const t0 = (F.exact(nd.x, nd.y) - inner) / Math.max(1e-6, F.exact(nd.x, nd.y) - F.exact(hp[0], hp[1]));
      edges.push({ a: q.link.cell, b: R[N - 1].idx[i], path: [[nd.x, nd.y], hp], cross: [{ wall: N, x: lerp(nd.x, hp[0], t0), y: lerp(nd.y, hp[1], t0) }], kind: 'link', cellOut: [nd.gi, nd.gj, di, dj] });
    });
    ring.length = 0; R.forEach(r => ring.push(r));
    // stem entry (bottom, at the gap) and exit (top, outer corner) on corridor 1, through the outline
    const R1 = ring[0];
    const pick = f => { let b = 0, m = 1e9; R1.S.forEach((p, i) => { const s = f(p); if (s < m) { m = s; b = i; } }); return b; };
    const entryI = pick(p => -p[1] + 1.4 * Math.abs(p[0] - (M - side * c * .5)));
    const exitI = pick(p => p[1] + 0.85 * Math.abs(p[0] - (side < 0 ? 0 : BW)));
    const entry = R1.idx[entryI], exit = R1.idx[exitI];
    const ep = R1.S[entryI], xp = R1.S[exitI], gx = F.grad(xp[0], xp[1]);
    const stem = [[M - side * 6, BH + 26], [M - side * 6, ep[1]], ep];                             // up the stem notch, then into corridor 1
    const out = [xp, [xp[0] - gx[0] * c * 1.5, xp[1] - gx[1] * c * 1.5]];                         // straight out through the outline
    const G = { side, c, N, P, F, walls, nodes, edges, cells, ring, entry, exit, stem, out, M, gx0, gy0, inner };
    G.edges = safeEdges(G);
    return G;
  }
  /* Every candidate passage is tested against every wall that COULD be drawn (corridor walls, all cross cuts, all
     cell edges, clipped). The walls a passage opens are skipped: openings are cut around the passage itself.
     A passage closer than CLEAR to any other wall is dropped, so any maze carved from the rest is safe. */
  const CLEAR = 12.6, HOLE = 14.5;
  function cutOf(G, e) { const m = e.path[Math.floor(e.path.length / 2)], g = G.F.grad(m[0], m[1]), r = G.c / 2; return [[m[0] - g[0] * r, m[1] - g[1] * r], [m[0] + g[0] * r, m[1] + g[1] * r]]; }
  function cellEdges(G) {                                // every cell edge, keyed "gi,gj,di,dj" (di/dj ∈ {1,0} or {0,1} or outward)
    const out = [], h = G.c / 2, ck = (i, j) => `g${i}_${j}`;
    for (const [, id] of G.cells) { const { gi, gj, x, y } = G.nodes[id];
      for (const [di, dj, a, b] of [[1, 0, [x + h, y - h], [x + h, y + h]], [0, 1, [x - h, y + h], [x + h, y + h]], [-1, 0, [x - h, y - h], [x - h, y + h]], [0, -1, [x - h, y - h], [x + h, y - h]]]) {
        const nb = G.cells.has(ck(gi + di, gj + dj)); if (nb && (di < 0 || dj < 0)) continue;
        out.push({ key: [gi, gj, di, dj].join(','), alt: nb ? [gi + di, gj + dj, -di, -dj].join(',') : null, segs: clipInner(G, a, b) }); } }
    return out;
  }
  function safeEdges(G) {
    const pot = [];                                      // [ax, ay, bx, by, tag]
    G.walls.forEach((W, w) => { for (let i = 0; i < W.length; i++) { const a = W[i], b = W[(i + 1) % W.length]; pot.push([a[0], a[1], b[0], b[1], 'w' + w]); } });
    G.edges.forEach((e, k) => { if (e.kind === 'along') { const [a, b] = cutOf(G, e); pot.push([a[0], a[1], b[0], b[1], 'cut' + k]); } });
    G.cellE = cellEdges(G);
    G.cellE.forEach(ce => ce.segs.forEach(([a, b]) => pot.push([a[0], a[1], b[0], b[1], 'c' + ce.key])));
    const B = 32, hash = new Map(), put = (k, v) => (hash.get(k) || hash.set(k, []).get(k)).push(v);
    pot.forEach((sg, i) => { const x0 = Math.floor(Math.min(sg[0], sg[2]) / B), x1 = Math.floor(Math.max(sg[0], sg[2]) / B), y0 = Math.floor(Math.min(sg[1], sg[3]) / B), y1 = Math.floor(Math.max(sg[1], sg[3]) / B);
      for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) put(x + ',' + y, i); });
    const ok = (path, skip) => {
      const S = resample(path, 2, false);
      for (const p of S) { const cx = Math.floor(p[0] / B), cy = Math.floor(p[1] / B);
        for (let x = cx - 1; x <= cx + 1; x++) for (let y = cy - 1; y <= cy + 1; y++) for (const i of hash.get(x + ',' + y) || []) {
          const sg = pot[i]; if (skip(sg[4])) continue; if (segDist(p[0], p[1], sg[0], sg[1], sg[2], sg[3]) < CLEAR) return false; } }
      return true;
    };
    const keep = G.edges.map((e, k) => {
      const walls = new Set(e.cross.map(h => 'w' + h.wall));
      const own = e.kind === 'along' ? 'cut' + k : null;
      const cellKeys = new Set();
      if (e.cellEdge) { const [i, j, di, dj] = e.cellEdge; cellKeys.add('c' + [i, j, di, dj].join(',')); cellKeys.add('c' + [i + di, j + dj, -di, -dj].join(',')); }
      if (e.cellOut) cellKeys.add('c' + e.cellOut.join(','));
      return ok(e.path, tag => walls.has(tag) || tag === own || cellKeys.has(tag));
    });
    // the stem and the exit stub only open the outline
    G.edges.forEach((e, k) => { e.k0 = k; });
    const kept = G.edges.filter((e, k) => keep[k]);
    G.dropped = G.edges.length - kept.length;
    G.droppedBy = {}; G.edges.forEach((e, k) => { if (!keep[k]) G.droppedBy[e.kind] = (G.droppedBy[e.kind] || 0) + 1; });
    return kept;
  }
  const perim = S => { let s = 0; for (let i = 0; i < S.length; i++) { const a = S[i], b = S[(i + 1) % S.length]; s += hyp(b[0] - a[0], b[1] - a[1]); } return s; };

  /* ---------- the maze: a spanning tree of the candidate graph ---------- */
  function carve(G, seed) {
    const rand = rng(seed), adj = G.nodes.map(() => []);
    // the curved corridors are arcs, not closed rings: block each ring in ~4 seeded places (always on both sides of
    // the outer ring between the stem and the exit, so no route can just run around the edge)
    const blocked = new Set(), e1 = G.nodes[G.entry].i, x1 = G.nodes[G.exit].i;
    for (const R of G.ring) {
      const n = R.S.length, b = 3 + (R.k === 1 ? 1 : Math.floor(rand() * 2)), off = rand() * n;
      const at = []; for (let j = 0; j < b; j++) at.push(Math.floor(off + (j + .25 + rand() * .5) * n / b) % n);
      if (R.k === 1) {                                   // one block on each arc between entry and exit
        const arc = (from, to) => { const a = []; for (let i = from; i !== to; i = (i + 1) % n) a.push(i); return a; };
        for (const A of [arc(e1, x1), arc(x1, e1)]) if (A.length > 4 && !A.slice(2, -2).some(i => at.includes(i))) at.push(A[Math.floor(A.length * (.3 + rand() * .4))]);
      }
      at.forEach(i => blocked.add(R.k + ':' + i));
    }
    G.edges.forEach((e, k) => { if (e.kind === 'along' && blocked.has(e.ring + ':' + e.i)) return; adj[e.a].push([e.b, k]); adj[e.b].push([e.a, k]); });
    const on = new Set(), seen = new Set([G.entry]), st = [G.entry];
    while (st.length) {
      const cur = st[st.length - 1], nb = adj[cur].filter(([n]) => !seen.has(n));
      if (!nb.length) { st.pop(); continue; }
      const wt = ([, k]) => ({ along: 4, grid: 2, link: 1.2, radial: .8 }[G.edges[k].kind] || 1);
      let r = rand() * nb.reduce((s, x) => s + wt(x), 0), pickI = 0; for (; pickI < nb.length - 1; pickI++) { r -= wt(nb[pickI]); if (r <= 0) break; }
      const [n, k] = nb[pickI];
      on.add(k); seen.add(n); st.push(n);
    }
    const tree = G.nodes.map(() => []); on.forEach(k => { const e = G.edges[k]; tree[e.a].push([e.b, k]); tree[e.b].push([e.a, k]); });
    return { on, tree };
  }
  function bfs(T, a) { const prev = new Map([[a, null]]), q = [a]; while (q.length) { const x = q.shift(); for (const [n, k] of T.tree[x]) if (!prev.has(n)) { prev.set(n, [x, k]); q.push(n); } } return prev; }
  function pathTo(prev, b) { const ns = [], ks = []; for (let x = b; prev.get(x); x = prev.get(x)[0]) { ns.unshift(x); ks.unshift(prev.get(x)[1]); } if (prev.has(b)) ns.unshift([...prev.keys()][0]); return { ns, ks }; }
  // the deepest dead end of the subtree hanging off path node `at` (not along the path)
  function branch(T, onPath, at) {
    let best = null;
    for (const [n, k] of T.tree[at]) {
      if (onPath.has(n)) continue;
      const prev = new Map([[n, [at, k]]]), q = [n], dep = new Map([[n, 1]]); let far = n;
      while (q.length) { const x = q.shift(); for (const [m, kk] of T.tree[x]) if (m !== at && !prev.has(m)) { prev.set(m, [x, kk]); dep.set(m, dep.get(x) + 1); q.push(m); if (dep.get(m) > dep.get(far)) far = m; } }
      const ns = [], ks = []; for (let x = far; x !== at; x = prev.get(x)[0]) { ns.unshift(x); ks.unshift(prev.get(x)[1]); }
      if (!best || ns.length > best.ns.length) best = { ns, ks };
    }
    return best;
  }
  // node/edge sequence → polyline (edge paths oriented in walking order)
  function walk(G, start, ks) {
    let cur = start; const pts = [[G.nodes[start].x, G.nodes[start].y]];
    for (const k of ks) { const e = G.edges[k], fwd = e.a === cur, p = fwd ? e.path : [...e.path].reverse(); for (let i = 1; i < p.length; i++) pts.push(p[i]); cur = fwd ? e.b : e.a; }
    return pts;
  }

  function hemiRoutes(G, T, side) {
    const prev = bfs(T, G.entry), main = pathTo(prev, G.exit), onPath = new Set(main.ns);
    const brs = main.ns.map((n, i) => ({ i, at: n, b: branch(T, onPath, n) })).filter(x => x.b && x.b.ns.length >= 3);
    const L = main.ns.length;
    const seq = (parts) => { const ks = []; parts.forEach(p => ks.push(...p)); return ks; };
    const toPts = (ks, withOut) => [...G.stem.slice(0, -1), ...walk(G, G.entry, ks), ...(withOut ? G.out.slice(1) : [])];
    const pos = n => [G.nodes[n].x, G.nodes[n].y];
    const len = pts => { let s = 0; for (let i = 1; i < pts.length; i++) s += hyp(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return s; };
    const along = (pts, f) => { const tot = len(pts) * f; let s = 0; for (let i = 1; i < pts.length; i++) { const d = hyp(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (s + d >= tot) { const t = (tot - s) / d; return [lerp(pts[i - 1][0], pts[i][0], t), lerp(pts[i - 1][1], pts[i][1], t)]; } s += d; } return pts[pts.length - 1]; };
    const res = { main, brs, score: 0 };
    const gridShare = main.ns.filter(n => G.nodes[n].gi !== undefined).length / L;
    res.score = Math.abs(gridShare - .5) * 2 + (brs.length < 4 ? 2 : 0);
    if (side < 0) {
      const withPts = toPts(main.ks, true);
      const skip = G.stem.length - 1;
      res.with = { routes: [withPts], gates: [['Discovery', .2], ['Validation', .4], ['Economics', .6], ['Plan', .8]].map(([t, f]) => ({ t, p: along(withPts.slice(skip), f) })),
        ends: [{ t: 'Build-ready venture', p: withPts[withPts.length - 1], exit: true }] };
      const det = brs.filter(x => x.i > L * .2 && x.i < L * .85 && x.b.ns.length >= 4).sort((a, b) => b.b.ns.length - a.b.ns.length).slice(0, 2).sort((a, b) => a.i - b.i);
      let ks = [], from = 0, rework = null;
      det.forEach(x => { ks.push(...main.ks.slice(from, x.i), ...x.b.ks, ...[...x.b.ks].reverse()); from = x.i; if (!rework || x.b.ns.length > rework.n) rework = { n: x.b.ns.length, at: x.b.ns[x.b.ns.length - 1] }; });
      ks.push(...main.ks.slice(from));
      const wo = toPts(ks, true);
      res.without = { routes: [wo], gates: [], ends: [...(rework ? [{ t: 'Rework', p: pos(rework.at), dead: true }] : []), { t: 'Build-ready venture', p: wo[wo.length - 1], exit: true, faint: true }] };
      res.ok = det.length === 2;
      res.score += det.length < 2 ? 5 : 0;
    } else {
      const early = brs.filter(x => x.i > L * .12 && x.i < L * .55 && x.b.ns.length >= 3 && x.b.ns.length <= 14).sort((a, b) => a.i - b.i);
      const e1 = early[0], e2 = early.find(x => e1 && x.i - e1.i >= 3) || early[1];
      const mainPts = toPts(main.ks, true);
      const deadPts = x => toPts([...main.ks.slice(0, x.i), ...x.b.ks], false);
      res.with = e1 && e2 ? { routes: [mainPts, deadPts(e1), deadPts(e2)], gates: [],
        ends: [{ t: 'Portfolio', p: mainPts[mainPts.length - 1], exit: true }, { t: 'Stop', p: pos(e1.b.ns[e1.b.ns.length - 1]), dead: true }, { t: 'Pause', p: pos(e2.b.ns[e2.b.ns.length - 1]), dead: true }] } : null;
      // without: all three crawl on towards the top; nobody is stopped early
      const late = brs.filter(x => x.i > L * .5 && x.b.ns.length >= 3).sort((a, b) => G.nodes[a.b.ns[a.b.ns.length - 1]].y - G.nodes[b.b.ns[b.b.ns.length - 1]].y);
      const [l1, l2] = late;
      const crawl = (detours, end) => { let ks = [], f = 0; for (const x of detours) { ks.push(...main.ks.slice(f, x.i), ...x.b.ks, ...[...x.b.ks].reverse()); f = x.i; }
        if (end) { ks.push(...main.ks.slice(f, end.i), ...end.b.ks); return toPts(ks, false); } ks.push(...main.ks.slice(f)); return toPts(ks, true); };
      res.without = l1 && l2 && e1 && e2 ? { routes: [crawl([e1], null), crawl([e2], l1), crawl([], l2)], gates: [],
        ends: [{ t: 'Portfolio', p: mainPts[mainPts.length - 1], exit: true, faint: true }, { t: '', p: pos(l1.b.ns[l1.b.ns.length - 1]), dead: true }, { t: '', p: pos(l2.b.ns[l2.b.ns.length - 1]), dead: true }] } : null;   // still crawling: no label
      res.ok = !!(res.with && res.without);
      res.score += res.ok ? 0 : 5;
    }
    return res;
  }

  /* ---------- walls that are drawn (with openings cut into them) ---------- */
  function drawnWalls(G, T, o) {
    const c = G.c, out = [];
    // openings: every wall point closer than HOLE to a passage that crosses that wall (tree edges, the stem, the exit)
    const holes = G.walls.map(() => []);
    T.on.forEach(k => { const e = G.edges[k]; e.cross.forEach(h => holes[h.wall].push(resample(e.path, 2, false))); });
    holes[0].push(resample(G.stem, 2, false), resample(G.out, 2, false));
    G.walls.forEach((W, w) => {
      const keep = W.map(p => !holes[w].some(path => polyDist(path, p[0], p[1], false) < HOLE));
      // split the closed loop at the holes into open polylines
      let startI = keep.indexOf(false); if (startI < 0) { out.push({ pts: W, closed: true, outline: w === 0 }); return; }
      let run = [];
      for (let s = 1; s <= W.length; s++) { const i = (startI + s) % W.length; if (keep[i]) run.push(W[i]); else if (run.length) { if (run.length > 1) out.push({ pts: run, outline: w === 0 }); run = []; } }
      if (run.length > 1) out.push({ pts: run, outline: w === 0 });
    });
    // cross walls in corridors where the ring is NOT passable between two nodes
    G.edges.forEach((e, k) => {
      if (e.kind !== 'along' || T.on.has(k)) return;
      out.push({ pts: cutOf(G, e) });
    });
    // grid walls: every cell edge without a passage, clipped to the inside of the innermost wall
    const passGrid = new Set(), opened = new Set();
    T.on.forEach(k => { const e = G.edges[k]; if (e.cellEdge) passGrid.add(e.cellEdge.join(',')); if (e.cellOut) opened.add(e.cellOut.join(',')); });
    const segs = [], ck = (i, j) => `g${i}_${j}`;
    for (const [, id] of G.cells) {
      const { gi, gj, x, y } = G.nodes[id], h = c / 2;
      const E = [[1, 0, [x + h, y - h], [x + h, y + h]], [0, 1, [x - h, y + h], [x + h, y + h]], [-1, 0, [x - h, y - h], [x - h, y + h]], [0, -1, [x - h, y - h], [x + h, y - h]]];
      for (const [di, dj, a, b] of E) {
        const nb = G.cells.has(ck(gi + di, gj + dj));
        if (nb && (di < 0 || dj < 0)) continue;                                // shared edges once
        if (nb && passGrid.has([gi, gj, di, dj].join(','))) continue;
        if (!nb && opened.has([gi, gj, di, dj].join(','))) continue;
        segs.push(clipInner(G, a, b));
      }
    }
    const pieces = segs.flat().filter(s => hyp(s[1][0] - s[0][0], s[1][1] - s[0][1]) > .5);
    // remove isolated stubs shorter than half a cell
    const ends = pieces.flatMap(s => s), innerW = G.walls[G.N];
    const touches = (p, self) => ends.some(q => q !== self[0] && q !== self[1] && hyp(q[0] - p[0], q[1] - p[1]) < 1) || polyDist(innerW, p[0], p[1]) < 2;
    pieces.forEach(s => { const L = hyp(s[1][0] - s[0][0], s[1][1] - s[0][1]); if (L < c / 2 && (!touches(s[0], s) || !touches(s[1], s))) return; out.push({ pts: s }); });
    return out;
  }
  // keep the parts of segment a–b that lie inside the innermost wall
  function clipInner(G, a, b) {
    const n = 24, res = []; let s0 = null;
    for (let i = 0; i <= n; i++) { const t = i / n, p = [lerp(a[0], b[0], t), lerp(a[1], b[1], t)], ins = G.F.exact(p[0], p[1]) > G.inner;
      if (ins && !s0) s0 = p; if ((!ins || i === n) && s0) { const e = ins ? p : [lerp(a[0], b[0], (i - .5) / n), lerp(a[1], b[1], (i - .5) / n)]; res.push([s0, e]); s0 = null; } }
    return res;
  }

  /* ---------- build ---------- */
  /* ---------- looping route stories (Home #maze v4) ----------
     Same maze, same tree. Every story is an edge sequence on the tree, so it follows corridor centres and never
     crosses a wall. "With" stories ride the direct tree path; "Without" stories add detours (dead ends walked in and
     back out) until they are at least 1/0.58 ≈ 1.72× as long, so "With" is ≥ 40% shorter.
     Output per story: pts (corridor-centre polyline incl. the stem, rounded 8px), and every event as a fraction of
     the drawn length: gates (in route order), marks (REWORK / ITERATE tips), end (stop / exit / iterate). */
  function storyRoutes(G, T, side) {
    const prev = bfs(T, G.entry), main = pathTo(prev, G.exit), onPath = new Set(main.ns), n = main.ns.length;
    const brs = main.ns.map((nd, i) => ({ i, b: branch(T, onPath, nd) })).filter(x => x.b && x.b.ns.length >= 2);
    const P = nd => [G.nodes[nd].x, G.nodes[nd].y];
    // edge list → polyline with the arc length at every node visit
    function route(ks, toExit) {
      const pts = G.stem.slice(0, -1).map(q => [q[0], q[1]]); let cur = G.entry, L = 0;
      const push = q => { const a = pts[pts.length - 1]; if (a) L += hyp(q[0] - a[0], q[1] - a[1]); pts.push([q[0], q[1]]); };
      pts.length = 0; G.stem.slice(0, -1).forEach(push); push(P(cur));
      const visits = [{ node: cur, L }];
      for (const k of ks) { const e = G.edges[k], fwd = e.a === cur, path = fwd ? e.path : [...e.path].reverse(); for (let i = 1; i < path.length; i++) push(path[i]); cur = fwd ? e.b : e.a; visits.push({ node: cur, L }); }
      if (toExit) G.out.slice(1).forEach(push);
      return { pts, visits, total: L };
    }
    const mainLen = route(main.ks, true).total, LONG = 1 / .58;
    // detours: dead ends hanging off the main path, walked in and back out
    const pool = brs.filter(x => x.b.ns.length >= 3).sort((a, b) => b.b.ns.length - a.b.ns.length);
    function withDetours(endI, picks, startPick = 0, need = mainLen * LONG, minCount = 0) {
      const chosen = []; let extra = 0;
      const est = () => chosen.reduce((s, d) => s + 2 * d.b.ns.length * G.c, 0);
      for (let j = 0; j < pool.length; j++) {
        const d = pool[(j + startPick) % pool.length];
        if (d.i >= endI || chosen.some(c => Math.abs(c.i - d.i) < 2)) continue;
        if (picks && !picks(d)) continue;
        chosen.push(d); extra = est();
        if (chosen.length >= minCount && mainLen * (endI / Math.max(1, n - 1)) + extra >= need) break;
      }
      return chosen.sort((a, b) => a.i - b.i);
    }
    // assemble: main path up to endI with detours on the way, then optionally a tail (a branch, or a walk back)
    function assemble(detours, endI, tail, toExit) {
      const ks = [], marks = []; let f = 0, visit = 0;
      for (const d of detours) {
        ks.push(...main.ks.slice(f, d.i)); visit += d.i - f;
        ks.push(...d.b.ks); visit += d.b.ks.length; marks.push({ kind: 'rework', v: visit, node: d.b.ns[d.b.ns.length - 1] });
        ks.push(...[...d.b.ks].reverse()); visit += d.b.ks.length; f = d.i;
      }
      ks.push(...main.ks.slice(f, endI)); visit += endI - f;
      const at = { main: visit };
      if (tail) { ks.push(...tail); visit += tail.length; }
      const R = route(ks, toExit);
      return { R, marks: marks.map(m => ({ ...m, L: R.visits[m.v].L })), at };
    }
    const out = { with: [], without: [] };
    const idx = f => Math.max(1, Math.min(n - 1, Math.round(f * (n - 1))));
    const fin = (R, extra) => ({ R, ...extra });
    if (side < 0) {
      // ---- Venture WITH: direct path, one small loop at DISCOVERY, gates in order, exit
      const gi = [.2, .4, .6, .8].map(idx), iD = gi[0];
      const near = brs.filter(x => Math.abs(x.i - iD) <= 2).sort((a, b) => Math.abs(a.i - iD) - Math.abs(b.i - iD))[0];
      const at = near ? near.i : iD, loop = near ? near.b.ks.slice(0, 2) : [...main.ks.slice(Math.max(0, iD - 2), iD)].reverse();
      if (at < gi[1]) gi[0] = at;                                     // DISCOVERY is where the loop happens: gate first, then ITERATE
      const ks = [...main.ks.slice(0, at), ...loop, ...[...loop].reverse(), ...main.ks.slice(at)];
      const R = route(ks, true), shift = j => (j >= at ? j + 2 * loop.length : j);
      out.with.push(fin(R, { gates: gi.map(j => ({ L: R.visits[shift(j)].L, node: main.ns[j] })), marks: [{ kind: 'iterate', L: R.visits[at + loop.length].L, node: R.visits[at + loop.length].node }], end: { kind: 'exit' } }));
      // ---- Venture WITHOUT: long, two REWORK dead ends (and more detours if needed), fails late near the top
      const late = brs.filter(x => x.i > n * .55 && x.b.ns.length >= 2).sort((a, b) => G.nodes[a.b.ns[a.b.ns.length - 1]].y - G.nodes[b.b.ns[b.b.ns.length - 1]].y)[0];
      const endI = late ? late.i : n - 2;
      const det = withDetours(endI, null, 0, mainLen * LONG, 2);
      const A = assemble(det, endI, late ? late.b.ks : null, !late);
      out.without.push(fin(A.R, { marks: A.marks.slice(0, 2), end: { kind: late ? 'stop' : 'exit' } }));
    } else {
      // ---- Studio WITH: three ventures; gates on the direct path; A stops at gate 1, B at gate 2, C exits
      const gi = [.3, .55, .8].map(idx), Rm = route(main.ks, true);
      const gates = R => gi.map(j => ({ L: R.visits[j] ? R.visits[j].L : null, node: main.ns[j] })).filter(g => g.L !== null);
      [gi[0], gi[1]].forEach(j => { const R = route(main.ks.slice(0, j), false); out.with.push(fin(R, { gates: gates(R), marks: [], end: { kind: 'stop' } })); });
      out.with.push(fin(Rm, { gates: gates(Rm), marks: [], end: { kind: 'exit' } }));
      // ---- Studio WITHOUT: three long attempts — A fails late, B gets to the portfolio, C loops back (iterate)
      const late = brs.filter(x => x.i > n * .6 && x.b.ns.length >= 2).sort((a, b) => b.i - a.i)[0];
      const aEnd = late ? late.i : n - 3;
      const dA = withDetours(aEnd, null, 0, mainLen * LONG, 1);
      const A = assemble(dA, aEnd, late ? late.b.ks : null, false);
      out.without.push(fin(A.R, { marks: [], end: { kind: 'stop' } }));
      const dB = withDetours(n - 1, null, 1, mainLen * LONG, 1);
      const B = assemble(dB, n - 1, null, true);
      out.without.push(fin(B.R, { marks: [], end: { kind: 'exit' } }));
      const k2 = idx(.8), k1 = idx(.45);
      const dC = withDetours(k2, null, 2, mainLen * LONG - (k2 - k1) * G.c, 1);
      const C = assemble(dC, k2, [...main.ks.slice(k1, k2)].reverse(), false);
      out.without.push(fin(C.R, { marks: [], end: { kind: 'iterate' } }));
    }
    // final shape: rounded polyline + every event as a fraction of the drawn length
    const shape = st => {
      const pts = roundPts(st.R.pts, 8), tot = plen(pts);
      const F = L => +(Math.min(1, L / st.R.total)).toFixed(4);
      return { pts: simplify(pts, .2).map(q => [+q[0].toFixed(1), +q[1].toFixed(1)]), len: +tot.toFixed(1),
        gates: (st.gates || []).map(g => ({ f: F(g.L), p: P(g.node).map(v => +v.toFixed(1)) })),
        marks: (st.marks || []).map(m => ({ kind: m.kind, f: F(m.L), p: P(m.node).map(v => +v.toFixed(1)) })),
        end: { ...st.end, p: st.R.pts[st.R.pts.length - 1].map(v => +v.toFixed(1)) } };
    };
    return { with: out.with.map(shape), without: out.without.map(shape) };
  }
  const plen = P => { let s = 0; for (let i = 1; i < P.length; i++) s += hyp(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return s; };
  // round the corners of a polyline (r), as points (for the 3D ribbon and the 2D path alike)
  function roundPts(P, r = 8) {
    const S = simplify(P.filter((q, i) => !i || hyp(q[0] - P[i - 1][0], q[1] - P[i - 1][1]) > .3), .25), out = [S[0]];
    for (let i = 1; i < S.length - 1; i++) {
      const a = S[i - 1], p = S[i], b = S[i + 1], l1 = hyp(p[0] - a[0], p[1] - a[1]), l2 = hyp(b[0] - p[0], b[1] - p[1]);
      const u1 = [(p[0] - a[0]) / l1, (p[1] - a[1]) / l1], u2 = [(b[0] - p[0]) / l2, (b[1] - p[1]) / l2], ang = Math.acos(Math.max(-1, Math.min(1, u1[0] * u2[0] + u1[1] * u2[1])));
      if (ang > .26 && l1 > 6 && l2 > 6) { const k = Math.min(r, l1 / 2, l2 / 2), A = [p[0] - u1[0] * k, p[1] - u1[1] * k], B = [p[0] + u2[0] * k, p[1] + u2[1] * k];
        for (let t = 0; t <= 1.0001; t += 1 / 6) { const u = 1 - t; out.push([u * u * A[0] + 2 * u * t * p[0] + t * t * B[0], u * u * A[1] + 2 * u * t * p[1] + t * t * B[1]]); } }
      else out.push(p);
    }
    out.push(S[S.length - 1]);
    return out;
  }
  // everything the Home renderers need, as plain data
  function geo(model) {
    const walls = side => model[side].walls.map(w => ({ o: w.outline ? 1 : 0, c: w.closed ? 1 : 0, p: simplify(w.closed ? [...w.pts, w.pts[0]] : w.pts, .3).map(q => [+q[0].toFixed(1), +q[1].toFixed(1)]) }));
    const sv = storyRoutes(model.L.G, model.L.T, -1), ss = storyRoutes(model.R.G, model.R.T, 1);
    // label points: beside each node, clear of that story's own route (placeLabels, 17-unit labels)
    const lab = (stories, sideName) => stories.forEach(st => {
      const items = [...st.gates.map((g, i) => ({ t: 'GATE ' + (i + 1) + ' XXXXX', p: g.p, side: sideName, ref: g })),
        ...st.marks.map(m => ({ t: m.kind + ' XX', p: m.p, side: sideName, ref: m })),
        { t: 'PORTFOLIO · MONTH 9', p: st.end.p, side: sideName, exit: st.end.kind === 'exit', ref: st.end }];
      placeLabels(items, [st.pts], null, [-96, -66, BW + 96, BH + 46], 15);
      items.forEach(it => { it.ref.lp = [+it.at.cx.toFixed(1), +it.at.cy.toFixed(1)]; });
    });
    ['with', 'without'].forEach(k => { lab(sv[k], 'venture'); lab(ss[k], 'studio'); });
    return { W: BW, H: BH, corridor: model.o.corridor, seed: model.o.seed,
      walls: { venture: walls('L'), studio: walls('R') },
      exits: { venture: model.L.G.out[1].map(v => +v.toFixed(1)), studio: model.R.G.out[1].map(v => +v.toFixed(1)) },
      stories: { venture: sv, studio: ss } };
  }

  const GEO = new Map();
  function build(opts = {}) {
    const o = { ...DEF, ...opts };
    const key = `${o.corridor}|${o.contours}`;
    if (!GEO.has(key)) GEO.set(key, [hemiGeometry(-1, o), hemiGeometry(1, o)]);
    const [GL, GR] = GEO.get(key);
    const TL = carve(GL, o.seed), TR = carve(GR, o.seed * 7 + 3);
    const RL = hemiRoutes(GL, TL, -1), RR = hemiRoutes(GR, TR, 1);
    return { o, W: BW, H: BH, L: { G: GL, T: TL, R: RL, walls: drawnWalls(GL, TL, o) }, R: { G: GR, T: TR, R: RR, walls: drawnWalls(GR, TR, o) },
      ok: RL.ok && RR.ok, score: RL.score + RR.score };
  }
  // pick a good fixed seed (lab helper): short search over seeds
  function bestSeed(opts = {}, from = 1, to = 80) { let b = null; for (let s = from; s <= to; s++) { const m = build({ ...opts, seed: s }); if (m.ok && (!b || m.score < b.score)) b = { seed: s, score: m.score }; } return b; }

  /* ---------- rendering ---------- */
  // rounded corners (r) on a polyline: corners sharper than 15° between segments long enough
  function roundD(P, r = 8) {
    const S0 = [P[0]]; for (let i = 1; i < P.length; i++) if (hyp(P[i][0] - S0[S0.length - 1][0], P[i][1] - S0[S0.length - 1][1]) > .3) S0.push(P[i]);
    const S = simplify(S0, .25);
    let d = `M${S[0][0].toFixed(1)} ${S[0][1].toFixed(1)}`;
    for (let i = 1; i < S.length; i++) {
      const p = S[i];
      if (i < S.length - 1) {
        const a = S[i - 1], b = S[i + 1], l1 = hyp(p[0] - a[0], p[1] - a[1]), l2 = hyp(b[0] - p[0], b[1] - p[1]);
        const u1 = [(p[0] - a[0]) / l1, (p[1] - a[1]) / l1], u2 = [(b[0] - p[0]) / l2, (b[1] - p[1]) / l2], ang = Math.acos(Math.max(-1, Math.min(1, u1[0] * u2[0] + u1[1] * u2[1])));
        if (ang > .26 && l1 > 6 && l2 > 6) { const k = Math.min(r, l1 / 2, l2 / 2); d += `L${(p[0] - u1[0] * k).toFixed(1)} ${(p[1] - u1[1] * k).toFixed(1)}Q${p[0].toFixed(1)} ${p[1].toFixed(1)} ${(p[0] + u2[0] * k).toFixed(1)} ${(p[1] + u2[1] * k).toFixed(1)}`; continue; }
      }
      d += `L${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
    }
    return d;
  }
  // Douglas–Peucker: drop points within tol of the line (the 2px corridor runs → a few points per curve)
  function simplify(P, tol = .3) {
    if (P.length < 3) return P;
    const keep = new Uint8Array(P.length); keep[0] = keep[P.length - 1] = 1; const st = [[0, P.length - 1]];
    while (st.length) { const [a, b] = st.pop(); let m = -1, mi = -1;
      for (let i = a + 1; i < b; i++) { const d = segDist(P[i][0], P[i][1], P[a][0], P[a][1], P[b][0], P[b][1]); if (d > m) { m = d; mi = i; } }
      if (m > tol) { keep[mi] = 1; st.push([a, mi], [mi, b]); } }
    return P.filter((_, i) => keep[i]);
  }
  const wallD = W => W.map(w => { const P = w.closed ? [...w.pts, w.pts[0]] : w.pts, S = simplify(P); return 'M' + S.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L') + (w.closed ? 'Z' : ''); }).join('');
  const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  // a small Liquid Dots cluster: 3–5 overlapping dots that read as one merged blob
  const blob = (p, col, n = 4, r = 3.6) => { let s = ''; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + .6, d = i ? r * .75 : 0; s += `<circle cx="${(p[0] + Math.cos(a) * d).toFixed(1)}" cy="${(p[1] + Math.sin(a) * d).toFixed(1)}" r="${(i ? r * .8 : r * 1.15).toFixed(2)}" fill="${col}"/>`; } return s; };

  function placeLabels(items, routes, walls0, box, size = 11.5) {
    const placed = [], pts = routes.flatMap(R => resample(R, 4, false)), k = size / 11.5;
    for (const it of items) {
      const w = it.t.length * 7.3 * k + 8, h = 14 * k, outward = it.side === 'venture' ? -1 : 1;
      // nearest free spot first: outward, then above/below, then the inner side; further out if all are taken
      const dirs = it.exit ? [[0, -1.6], [outward, -1], [outward, 0], [-outward, -1]] : [[outward, 0], [outward, -.9], [outward, .9], [0, -1.3], [0, 1.3], [-outward, 0], [-outward, -.9], [-outward, .9]];
      const cand = [1, 1.7, 2.4].flatMap(m => dirs.map(([dx, dy]) => [dx * m, dy * m]));
      let best = null;
      for (const [dx, dy] of cand) {
        const cx = it.p[0] + Math.sign(dx) * (14 * k * Math.abs(dx) + w / 2), cy = it.p[1] + dy * 16 * k, r = { x: cx - w / 2, y: cy - h / 2, w, h };
        let bad = 0; for (const q of pts) if (q[0] > r.x - 4 && q[0] < r.x + w + 4 && q[1] > r.y - 4 && q[1] < r.y + h + 4) bad++;
        for (const o of placed) if (r.x < o.x + o.w + 4 && r.x + w + 4 > o.x && r.y < o.y + o.h + 3 && r.y + h + 3 > o.y) bad += 40;
        if (r.x < box[0] || r.x + w > box[2] || r.y < box[1] || r.y + h > box[3]) bad += 60;
        if (!best || bad < best.bad) best = { ...r, bad, cx, cy };
        if (!bad) break;
      }
      placed.push(best); it.at = best; it.bad = best.bad;
    }
    return items;
  }

  function svg(model, state = 'with', o = {}) {
    const id = o.id || 'bm', sw = model.o.wall, VB = [-96, -70, BW + 192, BH + 120];
    const side = (H, name) => ({ ...H.R[state], name });
    const V = side(model.L, 'venture'), S = side(model.R, 'studio');
    let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${VB.join(' ')}" class="bmaze" data-state="${state}" role="img" aria-label="${esc(o.label || 'Brain maze')}" overflow="visible">`;
    s += `<defs><filter id="${id}-glow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3"/></filter></defs>`;
    // walls (45%) and the outline (70%)
    for (const H of [model.L, model.R]) {
      s += `<path class="bmaze__walls" d="${wallD(H.walls.filter(w => !w.outline))}" fill="none" stroke="rgba(252,250,253,.45)" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`;
      s += `<path class="bmaze__outline" d="${wallD(H.walls.filter(w => w.outline))}" fill="none" stroke="rgba(252,250,253,.7)" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`;
    }
    // routes: glow under a 3px line
    const items = [];
    for (const R of [V, S]) {
      if (!R || !R.routes) continue;
      const col = COL[R.name];
      R.routes.forEach((P, i) => { const d = roundD(P, 8);
        s += `<path class="bmaze__glow" d="${d}" fill="none" stroke="${col}" stroke-opacity=".35" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" filter="url(#${id}-glow)"/>`;
        s += `<path class="bmaze__route" data-side="${R.name}" data-i="${i}" d="${d}" fill="none" stroke="${col}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`; });
      R.gates.forEach(g => { s += `<g class="bmaze__node">${blob(g.p, col, 5, 4.2)}<circle cx="${g.p[0].toFixed(1)}" cy="${g.p[1].toFixed(1)}" r="1.8" fill="#0d0f1d"/></g>`; items.push({ ...g, side: R.name }); });
      R.ends.forEach(e => { s += `<g class="bmaze__node">${blob(e.p, col, e.exit ? 5 : 3, e.exit ? 4.4 : 3.6)}</g>`; if (e.t) items.push({ ...e, side: R.name }); });
    }
    placeLabels(items, [...(V.routes || []), ...(S.routes || [])], null, [VB[0] + 4, VB[1] + 4, VB[0] + VB[2] - 4, VB[1] + VB[3] - 4]);
    s += items.map(it => `<text x="${it.at.cx.toFixed(1)}" y="${(it.at.cy + 4).toFixed(1)}" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="11.5" font-weight="500" letter-spacing=".9"
      fill="${it.exit ? COL[it.side] : 'rgba(252,250,253,.9)'}" fill-opacity="${it.faint ? .55 : 1}" paint-order="stroke" stroke="#0d0f1d" stroke-width="5" stroke-linejoin="round">${esc(it.t.toUpperCase())}</text>`).join('');
    return s + '</svg>';
  }

  /* Home: ONE svg with the walls (revealed through a radial mask) and a route layer per toggle state.
     Every route/glow carries data-side + data-i; nodes and labels carry data-side, data-i (their route) and
     data-f (how far along that route they sit, 0–1) so js/maze-home.js can draw them in step. */
  function fracOn(routes, p) {
    let best = [0, 1, 1e9];
    routes.forEach((P, ri) => { let tot = 0; const L = [0]; for (let i = 1; i < P.length; i++) L.push(tot += hyp(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
      for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], d = segDist(p[0], p[1], a[0], a[1], b[0], b[1]); if (d < best[2] - .01 || (Math.abs(d - best[2]) < .01 && ri > best[0])) {
        const seg = hyp(b[0] - a[0], b[1] - a[1]) || 1, t = Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / (seg * seg))); best = [ri, (L[i - 1] + t * seg) / (tot || 1), d]; } } });
    return best;
  }
  function layers(model, o = {}) {
    const id = o.id || 'bmh', sw = model.o.wall, VB = [-96, -70, BW + 192, BH + 120];
    let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${VB.join(' ')}" class="bmaze" role="img" aria-labelledby="${id}-t" overflow="visible" preserveAspectRatio="xMidYMid meet">`;
    s += `<title id="${id}-t">${esc(o.label || 'A brain-shaped maze: Venture on the left, Studio on the right')}</title>`;
    s += `<defs><filter id="${id}-glow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3"/></filter>`;
    s += `<radialGradient id="${id}-rg"><stop offset=".78" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>`;
    s += `<mask id="${id}-reveal" maskUnits="userSpaceOnUse" x="${VB[0]}" y="${VB[1]}" width="${VB[2]}" height="${VB[3]}"><circle data-reveal cx="${MID}" cy="${BH / 2}" r="900" fill="url(#${id}-rg)"/></mask></defs>`;
    s += `<g class="bmaze__walls-g" mask="url(#${id}-reveal)">`;
    for (const [name, H] of [['venture', model.L], ['studio', model.R]]) {
      s += `<path class="bmaze__walls" data-side="${name}" d="${wallD(H.walls.filter(w => !w.outline))}" fill="none" stroke="rgba(252,250,253,.45)" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`;
      s += `<path class="bmaze__outline" data-side="${name}" d="${wallD(H.walls.filter(w => w.outline))}" fill="none" stroke="rgba(252,250,253,.7)" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`;
    }
    s += `</g>`;
    for (const state of ['without', 'with']) {
      const V = { ...model.L.R[state], name: 'venture' }, S = { ...model.R.R[state], name: 'studio' }, items = [];
      s += `<g class="bmaze__state" data-state="${state}">`;
      for (const R of [V, S]) {
        if (!R.routes) continue; const col = COL[R.name];
        R.routes.forEach((P, i) => { const d = roundD(P, 8);
          s += `<path class="bmaze__glow" data-side="${R.name}" data-i="${i}" d="${d}" fill="none" stroke="${col}" stroke-opacity=".35" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" filter="url(#${id}-glow)"/>`;
          s += `<path class="bmaze__route" data-side="${R.name}" data-i="${i}" d="${d}" fill="none" stroke="${col}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`; });
        const node = (p, inner, n, r) => { const [ri, f] = fracOn(R.routes, p); return `<g class="bmaze__node" data-side="${R.name}" data-i="${ri}" data-f="${f.toFixed(3)}">${blob(p, col, n, r)}${inner ? `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="1.8" fill="#0d0f1d"/>` : ''}</g>`; };
        R.gates.forEach(g => { s += node(g.p, true, 5, 4.2); items.push({ ...g, side: R.name, fr: fracOn(R.routes, g.p) }); });
        R.ends.forEach(e => { s += node(e.p, false, e.exit ? 5 : 3, e.exit ? 4.4 : 3.6); if (e.t) items.push({ ...e, side: R.name, fr: fracOn(R.routes, e.p) }); });
      }
      const LS = o.labelSize || 11.5;
      placeLabels(items, [...(V.routes || []), ...(S.routes || [])], null, [VB[0] + 4, VB[1] + 4, VB[0] + VB[2] - 4, VB[1] + VB[3] - 4], LS);
      (o.report || (o.report = {}))[state] = items.map(it => [it.t, it.bad]);
      s += items.map(it => `<text class="bmaze__label" data-side="${it.side}" data-i="${it.fr[0]}" data-f="${it.fr[1].toFixed(3)}" x="${it.at.cx.toFixed(1)}" y="${(it.at.cy + 4).toFixed(1)}" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="${LS}" font-weight="500" letter-spacing="${(LS * .08).toFixed(2)}" fill="${it.exit ? COL[it.side] : 'rgba(252,250,253,.9)'}" fill-opacity="${it.faint ? .55 : 1}" paint-order="stroke" stroke="#0d0f1d" stroke-width="${(LS * .45).toFixed(1)}" stroke-linejoin="round">${esc(it.t.toUpperCase())}</text>`).join('');
      s += `</g>`;
    }
    return s + '</svg>';
  }

  // minimum distance from every route (centre line, rounded) to every drawn wall — must stay ≥ 12.5 (3px line + 10px free + wall/2)
  function clearance(model, state = 'with') {
    const out = {};
    for (const [name, H] of [['venture', model.L], ['studio', model.R]]) {
      const R = H.R[state]; if (!R) continue;
      const segs = H.walls.flatMap(w => { const a = []; for (let i = 1; i < w.pts.length; i++) a.push([w.pts[i - 1], w.pts[i]]); if (w.closed) a.push([w.pts[w.pts.length - 1], w.pts[0]]); return a; });
      let m = 1e9, where = null;
      R.routes.forEach(P => {
        const inside = P.filter(p => p[1] < BH - 2 && H.G.F.exact(p[0], p[1]) > -1);      // the stem and exit stubs outside the outline are not in a corridor
        resample(inside, 2, false).forEach(p => { for (const [a, b] of segs) { const d = segDist(p[0], p[1], a[0], a[1], b[0], b[1]); if (d < m) { m = d; where = p; } } });
      });
      out[name] = { min: +m.toFixed(2), at: where && where.map(v => +v.toFixed(1)) };
    }
    return out;
  }

  window.SullisBrainMaze = { build, svg, layers, geo, clearance, bestSeed, DEF, COL, CLEAR };
})();
