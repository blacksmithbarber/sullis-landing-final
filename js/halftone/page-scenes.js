/* Halftone scenes for the Venture and Studio pages (same engine as home section 09:
   6px pitch, quantised sizes). Each loops seamlessly: every period divides `loop`. */
(() => {
  const H = (window.SullisHalftone = window.SullisHalftone || {});
  H.scenes = H.scenes || {};
  const fract = x => x - Math.floor(x);
  const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
  const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
  const ease = x => (x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const hash = n => fract(Math.sin(n * 127.1 + 311.7) * 43758.5453);
  const G = { d: 0, tone: 'snow' };
  const S = d => ({ d, tone: 'snow' });

  /* ---------- Venture V3: evidence ladder (8 stages, thesis at the bottom) ---------- */
  H.scenes['route-ladder'] = {
    loop: 6, stillTime: 1, state: { active: 1 },
    sample(u, v, t, g) {
      const n = 8, rows = Math.round(1 / g.dv) + 1, per = rows / n;
      const rr = Math.round(v / g.dv), top = Math.min(n - 1, Math.floor(rr / per));
      const band = n - 1 - top;                                          // thesis (0) at the bottom
      const mid = Math.floor(top * per + per / 2);
      if (Math.abs(rr - mid) > 1) return G;                             // 3-row bar per stage
      const len = .46 + .07 * band;                                      // evidence climbs: wider higher up
      const a = this.state.active;
      if (u > len) return G;
      if (band < a) return S(.62 + .1 * hash(band * 13 + Math.floor(u * 30)));
      if (band === a) {
        const sweep = fract(t / 6);                                     // light travels along the bar
        const near = Math.abs(u / len - sweep);
        return { d: near < .08 ? 1 : .78, tone: 'ember' };
      }
      return S(.18);
    },
  };

  /* ---------- Studio S4: funnel (share of ventures that reached each stage) ---------- */
  H.scenes.funnel = {
    loop: 8, stillTime: 2, state: { shares: [1, .82, .64, .5, .38, .28, .2, .12] },
    sample(u, v, t, g) {
      const sh = this.state.shares, n = sh.length, rows = Math.round(1 / g.dv) + 1, per = rows / n;
      const rr = Math.round(v / g.dv), i = Math.min(n - 1, Math.floor(rr / per));
      const mid = Math.floor(i * per + per / 2);
      if (Math.abs(rr - mid) > 1) return G;                             // 3-row bar per stage
      if (u > sh[i]) return S(.12);
      const sweep = fract(t / 8 + i * .07);
      return { d: Math.abs(u - sweep * sh[i]) < .06 ? 1 : .74, tone: 'violet' };
    },
  };

  /* ---------- Venture V6 tiles (dark) ---------- */
  // 01 · The application: a record of rows; only the chosen pack (ember) slides out to the right
  H.scenes['v-application'] = {
    loop: 6, stillTime: 2.2,
    sample(u, v, t, g) {
      const c = t % 6, s = ease(smooth(.6, 2.6, c)) * (1 - smooth(4.6, 5.8, c));
      const rowH = 3 * g.dv, r = Math.floor((v - .18) / rowH);
      if (v < .18 || v > .82 || r % 2) return G;
      const lineLen = .38 + .16 * hash(r);
      const packRow = r === 2 || r === 4;
      if (packRow) {
        const x0 = .08 + s * .5;
        if (u > x0 && u < x0 + lineLen * .8) return { d: .95, tone: 'ember' };
        if (u > .08 && u < .08 + lineLen && s > .05) return S(.2);
        return G;
      }
      return u > .08 && u < .08 + lineLen ? S(.62) : G;
    },
  };
  // 02 · Intake: a stream splits — evidence rises to a bright lane, claims fade to a dim one
  H.scenes['v-intake'] = {
    loop: 4, stillTime: 1.4,
    sample(u, v, t, g) {
      const k = fract(u * 6 - t / 4 * 3 + .2);        // 3 dashes pass per loop
      if (k > .4) return G;
      const split = smooth(.42, .62, u);
      const lanes = [.5 - .22 * split, .5 + .22 * split];
      for (let i = 0; i < 2; i++) {
        if (Math.abs(v - lanes[i]) < g.dv * 1.1) {
          if (u < .42 && i === 1) return G;           // one stream before the split
          return i === 0 ? S(.92) : S(.3 + .3 * (1 - split));
        }
      }
      return G;
    },
  };
  // 03 · Admission: an ember gate; a person opens it and one packet passes
  H.scenes['v-admission'] = {
    loop: 4, stillTime: 2,
    sample(u, v, t, g) {
      const c = t % 4, gateU = .5;
      const open = smooth(.8, 1.1, c) * (1 - smooth(2.2, 2.5, c));
      if (Math.abs(u - gateU) < g.du * 1.1 && v > .14 && v < .86) {
        if (open > .1 && Math.abs(v - .5) < .16 * open) return G;
        return { d: 1, tone: 'ember' };
      }
      const px = .18 + .62 * ease(smooth(.9, 2.6, c));
      if (Math.abs(u - px) < 2.5 * g.du && Math.abs(v - .5) < 1.6 * g.dv) return S(1 - smooth(3.4, 3.9, c));
      return G;
    },
  };
  // 04 · After: the same stepped route, now with a violet support band under it
  H.scenes['v-after'] = {
    loop: 5, stillTime: 2.5,
    sample(u, v, t, g) {
      const steps = 4, sx = Math.min(steps - 1, Math.floor(u * steps)), stairV = .76 - sx * .16;
      const onTread = Math.abs(v - stairV) < g.dv * .9;
      const onRiser = Math.abs(u - sx / steps) < g.du * .9 && sx > 0 && v < .76 - (sx - 1) * .16 && v > stairV;
      const pos = (t % 5) / 5, tipU = pos;
      if (onTread || onRiser) {
        if (Math.abs(u - tipU) < 2 * g.du && onTread) return { d: 1, tone: 'ember' };
        return S(u < tipU ? .78 : .34);
      }
      if (Math.abs(v - (stairV + .1)) < g.dv * .9 && u < tipU) return { d: .5, tone: 'violet' };
      return G;
    },
  };

  /* ---------- Studio S2 tiles (snow dots on violet) ---------- */
  // 01 · Venture studios: several companies on one bench
  H.scenes['s-bench'] = {
    loop: 6, stillTime: 1,
    sample(u, v, t, g) {
      const a = g.aspect, X = u * a;
      if (Math.abs(v - .82) < g.dv * .9 && u > .1 && u < .9) return S(.6);
      const cs = [.24, .5, .76];
      for (let i = 0; i < 3; i++) {
        const r = .15 + .05 * Math.sin(2 * Math.PI * (t / 6) + i * 2.1);
        const d = Math.hypot(X - cs[i] * a, v - .45);
        if (d < r) return S(.95 - .4 * (d / r));
      }
      return G;
    },
  };
  // 02 · Corporate venturing: a new line grows beside the core business
  H.scenes['s-corporate'] = {
    loop: 6, stillTime: 4,
    sample(u, v, t, g) {
      if (u > .1 && u < .46 && v > .22 && v < .8) return S(.55);
      const grow = Math.floor(ease(clamp((t % 6) / 4.5)) * 4) / 4;
      const top = .8 - .58 * (.25 + .75 * grow);
      if (u > .56 && u < .88 && v < .8 && v > top) return S(.95);
      return G;
    },
  };
  // 03 · Accelerators: a cohort moves along one route
  H.scenes['s-cohort'] = {
    loop: 6, stillTime: 2,
    sample(u, v, t, g) {
      const lane = .55 + .12 * Math.sin(u * Math.PI * 2);
      if (Math.abs(v - lane) < g.dv * .7) {
        for (let i = 0; i < 6; i++) {
          const p = fract(t / 6 + i / 6);
          if (Math.abs(u - p) < 2 * g.du) return S(1);
        }
        return S(.32);
      }
      return G;
    },
  };
})();
