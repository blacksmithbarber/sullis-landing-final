/* Scenes for the "Rules you can check" cards.
   Each scene: { sample(u, v, t, grid) -> { d, tone }, stillTime, loop }.
   Every motion's period divides `loop`, so t and t + loop render identically (seamless). */
(() => {
  const H = (window.SullisHalftone = window.SullisHalftone || {});
  H.scenes = H.scenes || {};
  const fract = x => x - Math.floor(x);
  const hash = n => fract(Math.sin(n * 127.1 + 311.7) * 43758.5453);
  const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
  const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
  const ease = x => (x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const lerp = (a, b, k) => a + (b - a) * k;
  const GHOST = { d: 0, tone: 'snow' };
  const snow = d => ({ d, tone: 'snow' });

  /* ------------------------------------------------------------------
     1 · People decide — agent streams pile up at an ember gate; every 4s
     a person reviews and releases one packet: GO → ITERATE → STOP.
     ------------------------------------------------------------------ */
  {
    const GATE = .62, CYCLE = 4, LOOP = 12, F = 6;
    const LANES = [.2, .31, .42, .53, .64, .75];
    const M = [6, 7, 8, 9, 7, 8];                 // lane speed = M / (F * LOOP) → whole dash periods per loop
    const DECIDE_V = .5;
    H.scenes.people = {
      loop: LOOP, stillTime: 1.7,
      sample(u, v, t, g) {
        const col = Math.round(u / g.du), row = Math.round(v / g.dv);
        const gateCol = Math.round(GATE / g.du);
        const c = t % CYCLE, k = Math.floor((t % LOOP) / CYCLE);   // 0 GO · 1 ITERATE · 2 STOP

        // the gate: 2 cells wide, full height; dims while the person reviews
        if (col === gateCol || col === gateCol + 1) {
          const review = smooth(0, .1, c) * (1 - smooth(.5, .6, c));
          return { d: 1 - .65 * review, tone: 'ember' };
        }

        // the released packet (6 × 3 cells)
        if (c >= .6) {
          let px, py, pd = 1;
          if (k === 0) {                                          // GO: travels right, settles into the decide lane
            const s = ease(clamp((c - .6) / 1.7));
            px = lerp(GATE + 6 * g.du, .86, s); py = DECIDE_V;
            pd = 1 - .7 * smooth(2.5, 3.5, c);
            if (c > 3.5) pd = 0;
          } else if (k === 1) {                                   // ITERATE: arcs back to the agents
            const s = clamp((c - .6) / 2.1), e = ease(s);
            px = lerp(GATE + 6 * g.du, .34, e); py = DECIDE_V - .34 * Math.sin(Math.PI * e);
            pd = 1 - smooth(.82, 1, s);
          } else {                                                // STOP: dissolves at the gate
            px = GATE + 6 * g.du; py = DECIDE_V;
            pd = 1 - smooth(.9, 2.3, c);
          }
          if (pd > .02 && Math.abs(u - px) < 3 * g.du && Math.abs(v - py) < 1.5 * g.dv) return snow(.95 * pd + .05);
        }

        // right side: one calm "you decide" lane, otherwise quiet
        if (u > GATE + 2 * g.du) {
          if (row === Math.round(DECIDE_V / g.dv) && u > GATE + 5 * g.du && col % 3 === 0) return snow(.4);
          return GHOST;
        }

        // left side: agent work streams flowing right, denser toward the gate
        if (u < .6) {
          for (let i = 0; i < LANES.length; i++) {
            if (row !== Math.round(LANES[i] / g.dv)) continue;
            const phase = fract(F * (u - (M[i] / (F * LOOP)) * t) + hash(i));
            const duty = .28 + .52 * smooth(0, .6, u);
            if (phase < duty) return snow((.62 + .38 * hash(i * 7 + Math.floor(phase * 4))) * smooth(0, .08, u));
            return GHOST;
          }
        }
        return GHOST;
      },
    };
  }

  /* ------------------------------------------------------------------
     2 · Your data stays yours — a living vault ring; with permission a
     violet lesson leaves for the shared cluster; every 3rd cycle one is
     withdrawn and comes back in.
     ------------------------------------------------------------------ */
  {
    const CYCLE = 5, LOOP = 15, R = .32, BAND = .045, CORE = .13;
    const W = 2 * Math.PI / 22.5;                   // 3-fold pattern → repeats every 7.5s → seamless in 15s
    const OPEN = -Math.PI / 4;                      // upper right
    const angDist = (a, b) => { let d = Math.abs(a - b) % (2 * Math.PI); return d > Math.PI ? 2 * Math.PI - d : d; };
    function sharedSize(t) {                        // steps: 1 → 2 → 3 → 2 → (eases back) 1
      const k = Math.floor(t / CYCLE), c = t % CYCLE;
      if (k === 0) return 1 + smooth(2.4, 2.8, c);
      if (k === 1) return 2 + smooth(2.4, 2.8, c);
      return 3 - smooth(.45, .8, c) - smooth(3.8, 4.9, c);
    }
    H.scenes.data = {
      loop: LOOP, stillTime: 1.35,
      sample(u, v, t, g) {
        const a = g.aspect, X = u * a, Y = v;
        const cx = .35 * a, cy = .5, sx = .86 * a, sy = .25;
        const dx = X - cx, dy = Y - cy, dist = Math.hypot(dx, dy), ang = Math.atan2(dy, dx);
        const k = Math.floor(t / CYCLE), c = t % CYCLE, back = k === 2;
        const ox = cx + R * Math.cos(OPEN), oy = cy + R * Math.sin(OPEN);
        const ctl = [cx + 1.6 * R * Math.cos(OPEN), cy + 1.6 * R * Math.sin(OPEN) - .05];

        // the travelling lesson (quadratic curve core → opening → shared cluster)
        const tr = back ? clamp((c - .55) / 2.0) : clamp((c - .5) / 2.0);
        if (tr > 0 && tr < 1) {
          const s = ease(back ? 1 - tr : tr), q = 1 - s;
          const px = q * q * cx + 2 * q * s * ctl[0] + s * s * sx, py = q * q * cy + 2 * q * s * ctl[1] + s * s * sy;
          const pr = .045, pdist = Math.hypot(X - px, Y - py);
          if (pdist < pr) return { d: 1 - .3 * (pdist / pr), tone: dist > R + BAND ? 'violet' : 'snow' };
        }

        // shared lesson cluster (violet, outside the ring)
        const rs = .03 + .022 * sharedSize(t), sd = Math.hypot(X - sx, Y - sy);
        if (sd < rs) return { d: 1 - .45 * (sd / rs) * (sd / rs), tone: 'violet' };

        // the vault ring: a slowly turning density pattern; opens briefly at the upper right
        if (Math.abs(dist - R) < BAND) {
          const open = back ? smooth(1.15, 1.4, c) * (1 - smooth(2.1, 2.4, c)) : smooth(.35, .6, c) * (1 - smooth(1.2, 1.5, c));
          if (open > .01 && angDist(ang, OPEN) < .42 * open) return GHOST;
          return snow(.62 + .38 * (.5 + .5 * Math.cos(3 * (ang - W * t))));
        }
        // the private core
        if (dist < CORE) return snow(.88 - .3 * (dist / CORE) + .06 * Math.sin(t * 2 * Math.PI / 5));
        return GHOST;
      },
    };
  }

  /* ------------------------------------------------------------------
     3 · Security — an audit log types a line every 1.2s and scrolls;
     a three-ring seal sweeps slowly and pulses when a line completes.
     ------------------------------------------------------------------ */
  {
    const LINE = 1.2, N = 7, LOOP = LINE * N, GAP = .105, BOTTOM = .8, LOG_W = .54, LOG_X = .045;
    H.scenes.security = {
      loop: LOOP, stillTime: .75,
      sample(u, v, t, g) {
        const c = t % LINE, n = Math.floor(t / LINE);

        // --- audit log (left 58%) ---
        if (u < .6) {
          const s = ease(clamp(c / .28));
          const age = Math.round((BOTTOM - v) / GAP + 1 - s);
          if (age >= 0 && age <= 7) {
            const yRow = BOTTOM - (age - 1 + s) * GAP;
            if (Math.abs(v - yRow) < g.dv * .5 && yRow > .06 && yRow < .86) {
              const id = ((n - age) % N + N) % N;
              const len = .32 + .62 * hash(id * 3.1 + 1);
              const x = (u - LOG_X) / LOG_W;
              if (x < 0) return GHOST;
              const col = Math.round(u / g.du);
              let typedTo = len;
              if (age === 0) typedTo = len * clamp((c - .12) / .85);
              // blinking ember cursor right after the text on the line being written
              if (age === 0 && Math.abs(x - typedTo - .018) < g.du / LOG_W * .55 && (c < .97 || fract(t / .6) < .5)) return { d: 1, tone: 'ember' };
              if (x > typedTo) return GHOST;
              if (col % 6 === 5 && hash(id * 11 + Math.floor(col / 6)) > .45) return GHOST;   // word breaks
              let d = .66 + .34 * hash(id * 5 + Math.floor(col / 3) * .37);
              if (age === 7) d *= 1 - s;                                                       // oldest fades as it leaves
              return snow(d);
            }
          }
          return GHOST;
        }

        // --- seal (right 38%) ---
        const a = g.aspect, X = u * a, Y = v, cx = .79 * a, cy = .47;
        const dist = Math.hypot(X - cx, Y - cy), ang = Math.atan2(Y - cy, X - cx);
        let d = 0;
        for (const Rr of [.12, .22, .32]) if (Math.abs(dist - Rr) < .028) d = .45;
        if (dist < .05) d = .62;
        if (d > 0) {
          const sweep = (2 * Math.PI * t) / LOOP;                                     // one turn per loop
          let da = Math.abs(((ang - sweep) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI);
          if (da < (20 * Math.PI) / 180) d += .3;                                     // 40° wedge, +1 step
        }
        // soft pulse outward each time a log line completes (at c ≈ 1.0)
        const since = ((c - .97) % LINE + LINE) % LINE, rp = since * .42;
        if (rp < .38 && Math.abs(dist - rp) < .03) d = Math.max(d + .28 * (1 - rp / .38) * (d > 0 ? 1 : 0), .32 * (1 - rp / .38));
        return d > 0 ? snow(Math.min(1, d)) : GHOST;
      },
    };
  }
})();
