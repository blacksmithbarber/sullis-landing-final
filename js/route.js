/* Home #route — "The evidence ruler". White on Ink only; importance = opacity, size, merging.
   One pinned canvas, scrubbed by scroll (smoothed with a 0.1 lerp, no time-based motion):
   .00 intro dial · .10 Sense · .35 Weigh · .60 Decide · .72 hold · .78 tilt (pivot on the gate row)
   · .86 gates light near → far down the road · .94 closing statement · .98 white fill → #products.
   Below 768px, or with reduced motion, the same renderer draws still frames instead. */
(() => {
  const D = window.SullisRoute, sec = document.getElementById('route');
  if (!D || !sec) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = matchMedia('(max-width: 767px)');
  const SIG = D.signals, NSIG = SIG.length;
  const strong = s => s.type !== 'opinion';
  const STRONG = SIG.filter(strong).length;
  const WHITE = '252,250,253';
  const next = document.getElementById('products');
  // the Snow the route opens into = #products' colour; a transparent section (the sulci page background paints it) → Paper
  const FILL = (() => { const m = next && getComputedStyle(next).backgroundColor.match(/[\d.]+/g); return m && (m[3] === undefined || +m[3] > .5) ? m.slice(0, 3).join(',') : '239,238,243'; })();
  const mixFill = t => { const w = WHITE.split(',').map(Number), f = FILL.split(',').map(Number); return w.map((v, i) => Math.round(v + (f[i] - v) * t)).join(','); };
  const MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const ease = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  // level-meter noise for the intro dial rows: smooth, each row its own rhythm (≈2–4 changes a second)
  const meter = (i, t) => .55 * Math.sin(t * 6.283 * (1 + .9 * hash(i + 41)) + 6.3 * hash(i + 7)) + .3 * Math.sin(t * 6.283 * (1.7 + hash(i + 77)) + 2 * hash(i)) + .15 * Math.sin(t * 6.283 * .45 + i);
  const LF = SIG.map((s, i) => .42 + .36 * hash(i + 3) + (strong(s) ? .1 * s.strength : 0));   // row length (fraction of the ruler)
  const gateOrder = SIG.map((s, i) => [i, Math.abs(i - 11.5)]).filter(([i]) => strong(SIG[i])).sort((a, b) => a[1] - b[1]).map(([i], k) => [i, k]);
  const ORDER = new Map(gateOrder);
  // scroll timeline: named zones (vh of scroll) from the data file → progress ranges
  const ZONES = (() => { let acc = 0; const total = D.zones.reduce((t, z) => t + z[2], 0), m = { _total: total };
    D.zones.forEach(([id, kind, vh]) => { m[id] = { a: acc / total, b: (acc + vh) / total, kind }; acc += vh; }); return m; })();
  const Z = (p, id) => clamp((p - ZONES[id].a) / (ZONES[id].b - ZONES[id].a));
  const Zat = (id, f) => ZONES[id].a + (ZONES[id].b - ZONES[id].a) * f;
  sec.dataset.snapZones = D.zones.filter(z => z[1] === 'move').map(([id]) => `${ZONES[id].a.toFixed(5)}-${ZONES[id].b.toFixed(5)}`).join(',');
  const GATES = 7, GATE_EVERY = 20;                                  // Discovery … Renewal: a gate every 20 road rows (even passes while travelling)

  /* ---------------- markup ---------------- */
  const pin = sec.querySelector('[data-route-pin]');
  const stat = sec.querySelector('[data-route-static]');
  const stepHTML = (s, i) => `<div class="route__step" data-step="${i + 1}">
      <p class="eyebrow"><span class="dot"></span>${esc(s.eyebrow)}</p>
      <h3 class="h-display route__h">${esc(s.title)}</h3>
      <p class="route__body">${esc(s.body)}</p></div>`;
  const chipsHTML = `<div class="route__chips">${D.gate.outcomes.map(o => `<span class="route__chip${o === D.gate.outcome ? ' is-on' : ''}">${esc(o)}</span>`).join('')}</div>`;
  const closeWords = [...D.close.text.split(' ').map(w => [w, 0]), ...D.close.accent.split(' ').map(w => [w, 1])];
  const closeHTML = closeWords.map(([w, a], i) => `<span class="route__w${a ? ' is-accent' : ''}" style="--i:${i}">${esc(w)}</span>`).join(' ');
  pin.querySelector('[data-route-text]').innerHTML = `
    <div class="route__step" data-step="0"><h2 class="h-display route__h route__h--intro" id="route-title">${esc(D.intro.title)} <span class="mute">${esc(D.intro.mute)}</span></h2></div>
    ${D.steps.map(stepHTML).join('')}
    <div class="route__prog" data-route-prog><i></i><i></i><i></i></div>`;
  pin.querySelector('[data-route-gate]').innerHTML = chipsHTML;
  const closeEl = pin.querySelector('[data-route-close]');
  closeEl.innerHTML = `<span class="route__close-txt">${closeHTML}</span><span class="route__close-txt route__close-txt--ink" aria-hidden="true">${closeHTML}</span>`;
  sec.querySelector('[data-route-eyebrow]').innerHTML = `<span class="dot"></span>${esc(D.eyebrow)} <span class="num">${esc(D.num)}</span>`;
  pin.querySelector('[data-route-note]').textContent = D.note;
  stat.innerHTML = `
    <p class="eyebrow route__eyebrow--still"><span class="dot"></span>${esc(D.eyebrow)} <span class="num">${esc(D.num)}</span></p>
    <h2 class="h-display route__h route__h--intro">${esc(D.intro.title)} <span class="mute">${esc(D.intro.mute)}</span></h2>
    ${D.steps.map((s, i) => `<figure class="route__frame"><canvas data-route-still="${[Zat('signals', .55), Zat('s2', .5), Zat('s3', .5)][i]}" aria-hidden="true"></canvas>${i === 2 ? chipsHTML : ''}<figcaption>${stepHTML(s, i)}</figcaption></figure>`).join('')}
    ${[Zat('g1', .5), Zat('g2', .5), Zat('tilt', .7), Zat('fly', .3)].map(v => `<figure class="route__frame route__frame--road"><canvas data-route-still="${v}" aria-hidden="true"></canvas></figure>`).join('')}
    <div class="route__close-still"><p class="h-display">${closeHTML}</p></div>
    <p class="placeholder-note">${esc(D.note)}</p>`;
  sec.querySelector('[data-route-sr]').textContent =
    `${D.intro.title} ${D.intro.mute} ${D.steps.map(s => `${s.eyebrow}: ${s.title} ${s.body}`).join(' ')} Example gate: ${D.gate.stage}, “${D.gate.question}”, outcome ${D.gate.outcome}, decided by ${D.gate.decidedBy}. The same decision repeats at every gate: ${D.stages.slice(1).join(', ')}. ${D.close.text} ${D.close.accent}`;

  /* ---------------- drawing helpers ---------------- */
  let B = new Map(), dotCount = 0;
  const bucket = (rgb, a) => { a = Math.round(clamp(a) * 20) / 20; if (a <= 0) return null; const k = rgb + '|' + a; let p = B.get(k); if (!p) { p = new Path2D(); B.set(k, p); } return p; };
  const dot = (path, x, y, r) => { path.moveTo(x + r, y); path.arc(x, y, r, 0, 6.2832); dotCount++; };
  const LINE_OFF = [0, 5, -5, 10];
  // a ruler row: `lines` dot lines (fractional = the last line fades in), `liquid` = dots swell unevenly
  function row(x0, y, len, lines, r, a, liquid, seed) {
    const n = Math.max(1, Math.floor(len / 7) + 1), full = Math.floor(lines), frac = lines - full;
    for (let l = 0; l < Math.min(4, Math.ceil(lines)); l++) {
      const path = bucket(WHITE, l < full ? a : a * frac); if (!path) continue;
      for (let j = 0; j < n; j++) {
        const v = liquid ? 1 + liquid * (.3 * Math.sin(j * .7 + seed * 2.1) + .2 * Math.sin(j * .23 - seed)) : 1;
        dot(path, x0 + j * 7, y + LINE_OFF[l], Math.max(.6, r * v));
      }
    }
  }
  function label(ctx, s, x, y, a, align = 'right', size = 12, weight = 500, rgb = WHITE) {
    if (a <= .01) return;
    ctx.font = `${weight} ${size}px ${MONO}`;
    if ('letterSpacing' in ctx) ctx.letterSpacing = '.08em';
    ctx.textAlign = align; ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round'; ctx.lineWidth = 4; ctx.strokeStyle = `rgba(13,15,29,${(.85 * a).toFixed(3)})`; ctx.strokeText(s.toUpperCase(), x, y);   // ink halo keeps labels readable over dots
    ctx.fillStyle = `rgba(${rgb},${a.toFixed(3)})`; ctx.fillText(s.toUpperCase(), x, y);
  }
  // wrap into at most two lines inside maxW, ellipsis if it still does not fit
  function wrap2(ctx, s, maxW, size) {
    ctx.font = `500 ${size}px ${MONO}`; if ('letterSpacing' in ctx) ctx.letterSpacing = '.08em';
    const words = s.toUpperCase().split(' '), lines = [''];
    for (const w of words) {
      const t = lines[lines.length - 1] ? lines[lines.length - 1] + ' ' + w : w;
      if (ctx.measureText(t).width <= maxW) lines[lines.length - 1] = t;
      else if (lines.length < 2) lines.push(w);
      else { lines[1] += ' ' + w; }
    }
    if (ctx.measureText(lines[lines.length - 1]).width > maxW) {
      let t = lines[lines.length - 1]; while (t.length > 1 && ctx.measureText(t + '…').width > maxW) t = t.slice(0, -1);
      lines[lines.length - 1] = t.trim() + '…';
    }
    return lines;
  }

  /* ---------------- the scene ---------------- */
  // L: { W, H, x0, wr, mid, half, S, labelX, sigX, sigW, sigAbove, tag, still }
  function render(ctx, L, p) {
    B = new Map(); dotCount = 0;
    const { W, H, x0, wr, mid, half, S } = L;
    const pi = Z(p, 'noise'), ps = Z(p, 'signals'), pw = Z(p, 'weigh'), pd = Z(p, 'decide'), ph = Z(p, 'settle'),
      pt = p > ZONES.gate1.a ? 1 : 0, pg = 0, pv = 0, pc = 0, pa = 0, pf = 0;
    const ew = ease(pw), ed = ease(pd), eh = ease(ph), et = ease(pt), eg = ease(pg), ef = ease(pf);
    const eo = t => 1 - Math.pow(1 - t, 3);                              // ease-out (arrival)
    const c = lerp(-24, -21, ease(pi)) + 32.5 * ps;                  // ruler cursor: linear, so every signal gets the same reading time
    const top = mid - half, bot = mid + half;
    const labels = [];                                                // drawn after the dots
    // beat 0 → 1: the ruler starts centred and calm, slides to its column while the rows jitter (the noise)
    const en = ease(pi), ni = L.still ? 0 : (.6 + .4 * en) * (1 - ease(clamp(ps / .14)));   // the meter is already moving on the first frame
    const DX = L.still ? 0 : lerp(W / 2 - wr / 2 - x0, 0, en), now = (L.time || 0) / 1000;

    if (pt <= 0) {
      /* ---- the ruler ---- */
      const sp = SIG.map(s => lerp(S, strong(s) ? S + 4 + s.strength * 10 : 12.5, ew));
      let total = sp.reduce((a, b) => a + b, 0);
      const fit = Math.min(1, (2 * half - 56) / total);
      if (fit < 1) { for (let k = 0; k < sp.length; k++) sp[k] *= fit; total *= fit; }
      let acc = 0; const yW = sp.map(v => { const y = mid + acc + v / 2 - total / 2; acc += v; return y; });
      // dial rows before/after the signals (quiet: 30%)
      for (let i = Math.floor(c - half / S) - 1; i <= Math.ceil(c + half / S) + 1; i++) {
        if (i >= 0 && i < NSIG) continue;
        const y = mid + (i - c) * S; if (y < top || y > bot) continue;
        const edge = Math.min(1, (y - top) / 40, (bot - y) / 40);
        const base = wr * lerp(.62, .55 + .12 * Math.sin(i * 1.7), L.still ? 1 : clamp(ps * 4)), jit = 1 + .4 * ni * meter(i, now);
        row(x0 + DX, y, base * jit, 1, 1.25, (L.still ? .3 : .3 + .14 * ni) * edge * (1 - ew), 0, i);
      }
      // hold: the ruler settles into even quiet rows around the gate (they become the road)
      if (eh > 0) for (let j = -Math.ceil(half / S); j <= Math.ceil(half / S); j++) {
        if (!j) continue; const y = mid + j * S; if (y < top || y > bot) continue;
        const edge = Math.min(1, (y - top) / 40, (bot - y) / 40);
        row(x0 + DX, y, wr, 1, 1.25, .3 * eh * edge, 0, j);
      }
      let nowI = -1, nowD = 1e9;
      SIG.forEach((s, i) => {
        let y = lerp(mid + (i - c) * S, yW[i], ew);
        if (pw <= 0 && (y < top - S || y > bot + S)) return;
        const st = strong(s);
        const arrive = clamp((bot + 8 - y) / 26);
        const near = clamp(1 - Math.abs(y - mid) / (S * 1.2)) * (1 - ew);
        if (Math.abs(y - mid) < nowD && ps > 0 && pw < 1) { nowD = Math.abs(y - mid); nowI = i; }
        let len = wr * LF[i] * (1 + .1 * near), lines = 1, r = 1.4, a = (.45 + .5 * near) * arrive, liquid = 0;
        if (st) { len *= lerp(1, 1 + .2 * s.strength, ew); lines = lerp(1, 2 + s.strength * 2, ew); r = 1.4 + ew * (1 + 1.3 * s.strength); a = lerp(a, .7, ew); liquid = ew * .9; }
        else { len *= lerp(1, .55, ew); r = lerp(1.4, 1.15, ew); a = lerp(a, .2, ew); }
        if (pd > 0) {
          if (st) {                                                   // strong rows pull into the gate: 100%, merged
            const k = ease(clamp(pd * 1.7 - ORDER.get(i) * .055));
            y = lerp(y, mid, k); len = lerp(len, wr, k); lines = lerp(lines, 3, k); r = lerp(r, 3.7, k); a = lerp(a, 1, k); liquid *= 1 - k;
          } else a = lerp(a, .1, ed) * (1 - eh);
        }
        row(x0 + DX, y, Math.min(len, wr), lines, r, a, liquid, i);
        if (pw > 0 && pd < 1) {
          const out = 1 - clamp(pd * 2.5), ta = (s.type === 'money' ? 1 : st ? .8 : .45) * clamp(pw * 3) * out;
          labels.push([st ? (s.type === 'money' ? 'Paid' : 'Observed') : 'Opinion', L.labelX, y, ta, 'right', st ? L.tag : L.tag - 2]);
          if (!st) labels.push(['__leader', x0 + DX - 3, y - .5, .38 * ew * out, x0 + DX + Math.min(len, wr) + 3]);   // a thin strike through the dots
        }
      });
      // the "now" row: source + counter on the left, the signal in a fixed column on the right
      if (nowI >= 0) {
        const y = mid + (nowI - c) * S, a = clamp(ps * 6) * (1 - clamp(pw * 4));
        labels.push([SIG[nowI].source, L.labelX, y - 8, .6 * a, 'right', L.tag]);
        labels.push([`Signals ${clamp(Math.floor(c) + 1, 0, NSIG)}`, L.labelX, y + 9, .5 * a, 'right', L.tag]);
        if (a > .01) {
          const lines = wrap2(ctx, SIG[nowI].label, L.sigAbove ? wr : L.sigW, L.tag);
          if (L.sigAbove) labels.push([lines.join(' '), x0, y - 16, .85 * a, 'left', L.tag]);
          else {
            const lh = L.tag * 1.3, y0 = y - (lines.length - 1) * lh / 2;
            lines.forEach((t, k) => labels.push([t, L.sigX, y0 + k * lh, .85 * a, 'left', L.tag]));
            const end = x0 + Math.min(wr, wr * LF[nowI] * 1.1) + 6;    // 1px leader from the row end
            if (L.sigX - 6 - end > 14) labels.push(['__leader', end, y, .4 * a, L.sigX - 6]);
          }
        }
      }
      if (pw > 0 && pd < .6) labels.push([`Evidence ${STRONG} / ${NSIG}`, L.narrow ? x0 : L.labelX, mid - acc / 2 - 22, .7 * clamp(pw * 3) * (1 - clamp(pd * 2.5)), L.narrow ? 'left' : 'right', L.tag]);
      if (pd > .45) {
        const a = clamp((pd - .45) / .3) * (1 - eh);
        if (L.narrow) { labels.push([`Gate · ${D.gate.stage}`, x0, mid - 34, .95 * a, 'left', L.tag, 600]); labels.push([`Decided by ${D.gate.decidedBy}`, x0, mid - 18, .6 * a, 'left', L.tag]); }
        else { labels.push([`Gate · ${D.gate.stage}`, L.labelX, mid - 9, .95 * a, 'right', L.tag, 600]); labels.push([`Decided by ${D.gate.decidedBy}`, L.labelX, mid + 10, .6 * a, 'right', L.tag]); }
      }
    } else {
      /* ---- the gate journey (sketch #1–#4): one perspective camera over one 3D scene ----
         Each gate is a semicircular ARCH of dots standing across the route (radius 300, every 700 on z).
         Seen from straight above with a long lens, an arch is a straight row: the ruler rows ARE the gates.
         #1 top view, the bright row is Discovery · #2 zoom out, the other rows brighten into the other gates ·
         #3 the camera tilts down to a low view, so the rows rise into arches · #4 fly through them · white:
         Renewal's opening (Snow light behind it) grows until it fills the screen. Nothing morphs or swaps. */
      const z1 = Z(p, 'gate1'), z2 = Z(p, 'gates'), zt = Z(p, 'tilt'), zf = Z(p, 'fly'), zw = Z(p, 'white');
      const e1 = ease(z1), e2 = ease(z2), et = ease(zt);
      const N = D.stages.length, RA = 300, GAP = 700, gz = k => (k - 1) * GAP;   // Thesis −700, Discovery 0 … Renewal 4200
      const zA = gz(0), zB = gz(N - 1);
      const k1 = wr / (2 * RA);                                           // #1: an arch is as wide as a ruler row
      const k2 = Math.min((H * .62) / (zB - zA), k1);                     // #2: the whole route fits
      const topK = Math.exp(lerp(Math.log(k1), Math.log(k2), e2));
      const DT = 40000;                                                   // far away + long lens ≈ orthographic
      // camera: pitch 90° (straight down) → 8°, distance DT → 1000, focal topK·DT → 900, all interpolated together
      const pitch = (90 - 82 * et) * Math.PI / 180, fy = -Math.sin(pitch), fz = Math.cos(pitch), uy = Math.cos(pitch), uz = Math.sin(pitch);
      const Dist = Math.exp(lerp(Math.log(DT), Math.log(1000), et));
      const F = Math.exp(lerp(Math.log(topK * DT), Math.log(900), et));
      const flyZ0 = zA - 900, flyEnd = zB - 380, passZ = zB + 60;
      const travel = (flyEnd - flyZ0) * zf + (passZ - flyEnd) * ease(zw);
      const b8 = 8 * Math.PI / 180;
      const Tz = lerp(lerp(0, (zA + zB) / 2, e2), flyZ0 + 1000 * Math.cos(b8), et) + travel;
      const Ty = lerp(0, 120 - 1000 * Math.sin(b8), et);
      const Cy = Ty - fy * Dist, Cz = Tz - fz * Dist;                     // camera = target − forward·distance (height 120 at the end)
      const ox = lerp(lerp(x0 + wr / 2 - W / 2, -W * (L.narrow ? .2 : .06), e2), 0, et);
      const PJ = [0, 0, 0];
      const proj = (x, y, z) => { const dy = y - Cy, dz = z - Cz, dep = dy * fy + dz * fz; if (dep < 20) return false;
        const k = F / dep; PJ[0] = W / 2 + ox + x * k; PJ[1] = H / 2 - (dy * uy + dz * uz) * k; PJ[2] = k; return true; };
      const closeIn = clamp(Z(p, 'close') / .35) + (p >= ZONES.handover.a ? 1 : 0);   // only after the white fill is complete
      const flush = () => { for (const [kk, path] of B) { const [rgb, al] = kk.split('|'); ctx.fillStyle = `rgba(${rgb},${al})`; ctx.fill(path); } B = new Map(); };

      /* the floor: the ruler rows, now lying on the route (z = −j·rowSpacing) */
      const RS = S / k1, FP = 7 / k1, RD = 1.25 / k1, fz0 = zA - 1800, rowsN = Math.floor((zB - fz0) / RS);
      let lastSy = -1e9;
      for (let m = 0; m <= rowsN; m++) {
        const z = fz0 + m * RS; if (!proj(0, 0, z)) continue;
        const sy = PJ[1], k = PJ[2]; if (sy < -10 || sy > H + 20) continue;
        if (Math.abs(sy - lastSy) < 2.2) continue; lastSy = sy;
        const sy0 = mid - z * k1, edge0 = Math.min(1, (sy0 - top) / 40, (bot - sy0) / 40);
        const a = .3 * lerp(clamp(edge0), 1, e1) * lerp(1, .8, et) * clamp((FP * k - 1.2) / 2.5) * (sy < L.closeB ? lerp(1, .25, closeIn) : 1);
        const path = bucket(WHITE, a); if (!path) continue;
        const pp = FP * k, st = pp < 3 ? 4 : pp < 6 ? 2 : 1, r = Math.min(3.2, Math.max(.6, RD * k));
        for (let x = -RA; x <= RA + .01; x += FP * st) { const sx = W / 2 + ox + x * k; if (sx < -8 || sx > W + 8) continue; dot(path, sx, sy, r); }
      }
      // the Step 03 row itself (uniform dots), handing over to Discovery's arch in #1
      const rowA = 1 - clamp(z1 * 2.5);
      if (rowA > 0) {
        const path = bucket(WHITE, rowA);
        for (const off of [0, 5, -5]) for (let x = -RA; x <= RA + .01; x += FP) if (proj(x, 0, -off / k1)) dot(path, PJ[0], PJ[1], Math.max(.6, (3.7 / k1) * PJ[2]));
      }
      flush();

      /* the light behind Renewal: its opening, filled with Snow (never a layer over the screen) */
      const wa = zw > 0 ? 1 : ease(clamp((zf - .5) / .5));             // the light appears as Renewal comes into view
      let poly = null, full = Cz > zB - 30;
      if (!full && wa > 0) {
        const pts = []; let ok = true;
        for (let i = 0; i <= 24; i++) { const th = Math.PI * i / 24; if (!proj((RA - 14) * Math.cos(th), (RA - 14) * Math.sin(th), zB - 14)) { ok = false; break; } pts.push([PJ[0], PJ[1]]); }
        if (!ok) full = true;
        else {
          poly = pts;
          const cx2 = (pts[0][0] + pts[24][0]) / 2, cy2 = pts[12][1] * .5 + pts[0][1] * .5, rr = Math.abs(pts[0][0] - pts[24][0]);
          const gl = ctx.createRadialGradient(cx2, cy2, 0, cx2, cy2, rr * 1.1); gl.addColorStop(0, `rgba(${FILL},${(.1 * wa).toFixed(3)})`); gl.addColorStop(1, `rgba(${FILL},0)`);
          ctx.fillStyle = gl; ctx.fillRect(0, 0, W, H);                   // soft spill of light around the opening
          ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath();
          ctx.fillStyle = `rgba(${FILL},${wa.toFixed(3)})`; ctx.fill();
        }
      }

      /* the arches, far → near: 3 dot lines (along z), merged dots */
      const gl2 = [];
      for (let k = N - 1; k >= 0; k--) {
        const zg = gz(k);
        let a = k === 1 ? clamp(z1 * 2.5) : lerp(.3, .85, clamp((z2 - .08 - Math.abs(k - 1) * .07) / .4));
        if (!proj(0, RA * .5, zg)) continue;
        const kk = PJ[2];
        const r = Math.max(.6, Math.min(5, 3 * Math.pow(kk, .75)));       // grows slowly with depth, never a solid tube
        const dth = (2.2 * r / kk) / RA;                                   // ≈ 2.2 radii between dots at every depth
        const depthA = lerp(.45, .9, clamp((kk - .12) / .75));             // far 45% → near 90%
        a *= lerp(1, depthA, et);
        const path = bucket(WHITE, a); if (!path) continue;
        for (const off of [-12, 0, 12]) for (let th = 0; th <= Math.PI + 1e-4; th += dth) {
          if (!proj(RA * Math.cos(th), RA * Math.sin(th), zg + off)) continue;
          if (PJ[0] < -20 || PJ[0] > W + 20 || PJ[1] < -20 || PJ[1] > H + 20) continue;
          dot(path, PJ[0], PJ[1], r);
        }
        // #1/#2 labels at the right end of each row, with a thin tick (like the sketch)
        const la = (k === 1 ? e1 : clamp((z2 - .2 - Math.abs(k - 1) * .07) / .35)) * (1 - clamp(zt * 3));
        if (la > .01 && proj(RA + 12 / topK, 0, zg)) gl2.push([k === 1 ? `${D.stages[k]} gate` : D.stages[k], PJ[0], PJ[1], la, k === 1]);
      }
      flush();
      // gate labels in the scene: 40 units left of the left leg, on the floor; grow and pass like real objects
      const nextK = Math.min(N - 1, Math.max(0, Math.floor((Cz - zA) / GAP) + 1));
      const show3d = clamp((zt - .55) * 3) * (full ? 0 : 1);
      if (show3d > 0) for (let k = N - 1; k >= 0; k--) {
        const zg = gz(k);
        if (!proj(-RA - 40, 0, zg)) continue;
        const k3 = PJ[2], raw = 14 * k3, size = clamp(raw, 10, 28);
        const lx = PJ[0], ly = PJ[1] - 6;
        const dep = F / k3;
        let la = show3d * clamp((raw - 10) / 3) * clamp((dep - 60) / 140) * (lx > 16 ? 1 : 0) * (ly > 40 && ly < H - 10 ? 1 : 0);
        if (la <= .01) continue;
        ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic';
        ctx.font = `600 ${size.toFixed(1)}px Inter, system-ui, sans-serif`; if ('letterSpacing' in ctx) ctx.letterSpacing = '.06em';
        { const OUTW = Math.max(ctx.measureText(D.stages[k].toUpperCase()).width, size * 9.5);   // the name or the outcome row, whichever is wider
          la *= clamp((lx - OUTW - 24) / 80); if (la <= .01) continue; }                       // fade out before the screen edge, never clip
        ctx.fillStyle = `rgba(${WHITE},${(.95 * la).toFixed(3)})`; ctx.fillText(D.stages[k].toUpperCase(), lx, ly - size * .95);
        // the decisions under it; the example outcome is lit on the gate you are about to pass
        const OUT = ['GO', 'ITERATE', 'PIVOT', 'PAUSE', 'STOP'], hi = k === nextK ? (k === 1 ? 'ITERATE' : 'GO') : null;
        const ms = Math.max(9, size * .5); ctx.font = `500 ${ms.toFixed(1)}px ${MONO}`; if ('letterSpacing' in ctx) ctx.letterSpacing = '.1em';
        const parts = OUT.flatMap((o, i) => (i ? [' · ', o] : [o]));
        let x = lx; for (let i = parts.length - 1; i >= 0; i--) {
          const t2 = parts[i], w = ctx.measureText(t2).width;
          ctx.fillStyle = `rgba(${WHITE},${((t2 === hi ? 1 : t2 === ' · ' ? .35 : (hi ? .45 : .6)) * la).toFixed(3)})`;
          ctx.fillText(t2, x, ly); x -= w;
        }
      }
      ctx.textAlign = 'left';
      ctx.lineWidth = 1;
      gl2.forEach(([name, x, y, la, isD]) => {
        ctx.strokeStyle = `rgba(${WHITE},${(.5 * la).toFixed(3)})`; ctx.beginPath(); ctx.moveTo(x - 4.5, y - 7); ctx.lineTo(x - 4.5, y + 7); ctx.stroke();
        label(ctx, name, x + 6, y, (isD ? 1 : .78) * la, 'left', isD ? 13 : 12, isD ? 600 : 500);
      });
      if (full) { ctx.fillStyle = `rgb(${FILL})`; ctx.fillRect(0, 0, W, H); }
      // which gate is next (for the left label + counter)
      const passed = Math.max(0, Math.min(N, Math.floor((Cz - zA) / GAP) + 1));
      const cur = Math.min(N - 1, passed);
      const g = passed === 0 ? 0 : Math.min(N - 1, passed - 1 + clamp((Cz - gz(passed - 1)) / 150));
      const inPoly = (x, y, P) => { let c2 = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c2 = !c2; } return c2; };
      const navLight = full || (poly && wa > .9 && inPoly(W / 2, 52, poly));
      return { pd, ph: 1, z1, z2, zt, zf, zw, g, cur, wa, poly, full, navLight, closeIn };
    }
    for (const [kk, path] of B) { const [rgb, al] = kk.split('|'); ctx.fillStyle = `rgba(${rgb},${al})`; ctx.fill(path); }
    ctx.lineWidth = 1;
    labels.forEach(l => {
      if (l[0] === '__leader') { ctx.strokeStyle = `rgba(${WHITE},${l[3].toFixed(3)})`; ctx.beginPath(); ctx.moveTo(l[1], l[2] + .5); ctx.lineTo(l[4], l[2] + .5); ctx.stroke(); return; }
      label(ctx, l[0], l[1], l[2], l[3], l[4], l[5], l[6]);
    });
    return { pd, ph, pt, pg, pc, pf, fillY: H + 1, jit: ni > .002, pn: pi };
  }

  /* ---------------- pinned (desktop) ---------------- */
  const canvas = pin.querySelector('[data-route-canvas]'), ctx = canvas.getContext('2d');
  const steps = [...pin.querySelectorAll('.route__step')], prog = [...pin.querySelectorAll('[data-route-prog] i')];
  const gateEl = pin.querySelector('[data-route-gate]'), textEl = pin.querySelector('[data-route-text]');
  const inkLayer = closeEl.querySelector('.route__close-txt--ink');
  const layers = [...closeEl.querySelectorAll('.route__close-txt')].map(l => [...l.querySelectorAll('.route__w')]);
  const words = layers[0].map((w, i) => ({ style: { set opacity(v) { layers.forEach(L2 => { L2[i].style.opacity = v; }); }, set transform(v) { layers.forEach(L2 => { L2[i].style.transform = v; }); } } }));
  const fade = [pin.querySelector('.route__eyebrow'), pin.querySelector('.route__note')];
  const curEl = document.createElement('div'); curEl.className = 'route__current'; curEl.setAttribute('aria-hidden', 'true');
  curEl.innerHTML = `<div class="route__current-box"><div class="route__current-list">${D.stages.map(n => `<span>${esc(n)}</span>`).join('')}</div></div><small>You decide</small>`;
  const cntEl = document.createElement('p'); cntEl.className = 'route__counter'; cntEl.setAttribute('aria-hidden', 'true');
  pin.querySelector('.route__wrap').append(curEl, cntEl);
  const curList = curEl.querySelector('.route__current-list');
  let L = null, dpr = 1, visible = false, raf = 0, sp = -1;
  const pinned = () => !reduce && !small.matches;
  function columns(W, cw, wx) {
    // ruler column ends at half the container; the step text starts 64px after it
    const colR = wx + cw * .5, lab = 150, x0 = wx + lab, avail = colR - x0;
    let wr = Math.max(220, avail - 216), sigX = x0 + wr + 16, sigW = colR - sigX;
    const sigAbove = sigW < 160; if (sigAbove) { wr = avail; sigX = x0; sigW = wr; }
    return { x0, wr, labelX: x0 - 16, sigX, sigW, sigAbove, colR };
  }
  function layout() {
    sec.style.height = pinned() ? `${ZONES._total + 100}vh` : '';
    const W = pin.clientWidth, H = pin.clientHeight;
    dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    const cw = Math.min(1200, W - 48), wx = (W - cw) / 2;
    L = { W, H, mid: H * .5, half: Math.min(H * .36, H / 2 - 150), S: 15, tag: 12, closeB: H + 1, ...columns(W, cw, wx) };
    requestAnimationFrame(() => { const v = closeEl.style.visibility; closeEl.style.visibility = 'hidden'; const r = closeEl.getBoundingClientRect(), pr = pin.getBoundingClientRect(); L.closeB = r.bottom - pr.top + 24; closeEl.style.visibility = v; });
    textEl.style.left = `${L.colR + 64 - wx}px`; textEl.style.width = `${cw - (L.colR + 64 - wx)}px`;
  }
  function progress() { const r = sec.getBoundingClientRect(); return clamp(-r.top / Math.max(1, r.height - innerHeight)); }
  function frame() {
    raf = 0; if (!visible || !pinned()) return;
    const target = progress();
    sp = sp < 0 ? target : sp + (target - sp) * .1;                   // smoothing: never jumps
    if (Math.abs(target - sp) < .0004) sp = target;
    const p = sp;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, L.W, L.H);
    L.time = performance.now();
    const t = render(ctx, L, p);
    const which = p < ZONES.signals.a ? 0 : p < Zat('weigh', .5) ? 1 : p < Zat('decide', .5) ? 2 : 3;
    steps.forEach((el, i) => el.classList.toggle('is-on', i === which));
    steps[0].style.opacity = which === 0 ? clamp(((t.pn || 0) - .15) / .5).toFixed(3) : '';   // beat 0 has no text; the line fades in with the noise
    textEl.style.opacity = (1 - t.ph).toFixed(3);
    prog.forEach((el, i) => el.classList.toggle('is-on', i === which - 1));
    textEl.querySelector('[data-route-prog]').style.opacity = which ? 1 : 0;
    gateEl.style.opacity = (clamp((t.pd - .55) / .3) * (1 - t.ph)).toFixed(3);
    gateEl.style.transform = `translate(${L.x0}px, ${L.mid + 22}px)`;
    // the closing line: appears on the approach to Renewal, stays through the white, then hands over to #products
    const cin = t.closeIn || 0, zh = Z(p, 'handover');
    words.forEach((w, i) => { const k = clamp((cin * 1.15 - i * .055) / .3); w.style.opacity = k.toFixed(3); w.style.transform = `translateY(${((1 - k) * 12).toFixed(1)}px)`; });
    closeEl.style.visibility = cin > 0 ? 'visible' : 'hidden';
    closeEl.style.transform = `translate(-50%, calc(-50% - ${(60 * ease(zh)).toFixed(1)}px))`;
    closeEl.style.opacity = (1 - ease(clamp(zh / .9))).toFixed(3);
    inkLayer.style.opacity = 0;
    pin.style.opacity = '';
    pin.classList.toggle('is-snow', !!t.full);                         // fully Snow to the very top, behind the navbar too
    pin.style.visibility = target >= .9995 ? 'hidden' : '';            // unpinned: no #route layer stays above #products
    // #4: the next gate on the left + the counter
    const inFly = (t.zf || 0) > 0 && !t.full;
    curEl.style.display = 'none';                                       // labels now live beside each arch
    curList.style.transform = `translateY(${(-(t.g || 0) * 22).toFixed(2)}px)`;
    cntEl.textContent = `Gate ${Math.min(D.stages.length, Math.round(t.g || 0) + 1)} of ${D.stages.length}`;
    cntEl.style.opacity = (inFly ? .6 * clamp(t.zf * 10) * (1 - clamp(cin * 2)) : 0).toFixed(3);
    // the navbar follows the colour actually under it
    const theme = t.navLight ? 'light' : 'dark';
    if (sec.dataset.navTheme !== theme) { sec.dataset.navTheme = theme; window.SullisNav && window.SullisNav.update(); }
    fade.forEach(el => el && (el.style.opacity = ((p < ZONES.signals.a ? clamp(((t.pn || 0) - .15) / .5) : 1) * (1 - clamp((t.zw || 0) * 2))).toFixed(3)));
    sec.dataset.dots = dotCount;
    if (sp !== target || t.jit) raf = requestAnimationFrame(frame);  // idle once settled (the noise meter keeps running while it is on screen)
  }
  const kick = () => { if (!raf && visible && pinned()) raf = requestAnimationFrame(frame); };

  /* ---------------- stills (small screens, reduced motion) ---------------- */
  function drawStills() {
    stat.querySelectorAll('[data-route-still]').forEach(cv => {
      const W = cv.clientWidth, H = cv.clientHeight; if (!W) return;
      const d = Math.min(devicePixelRatio || 1, 2); cv.width = Math.round(W * d); cv.height = Math.round(H * d);
      const c2 = cv.getContext('2d'); c2.setTransform(d, 0, 0, d, 0, 0); c2.clearRect(0, 0, W, H);
      const lab = W < 560 ? Math.min(100, W * .28) : 160, narrow = W < 560;
      const wr = narrow ? W - lab - 8 : Math.min(W - lab - 8, 420);
      render(c2, { W, H, closeB: -1, x0: lab, wr, mid: H * .5, half: H * .44, S: 12, labelX: lab - 10, tag: narrow ? 10 : 11, still: true, narrow,
        sigAbove: true, sigX: lab, sigW: wr }, parseFloat(cv.dataset.routeStill));
    });
  }

  new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) kick(); }, { rootMargin: '100px' }).observe(sec);
  addEventListener('scroll', kick, { passive: true });
  let rz;
  function onResize() { layout(); if (!pinned()) drawStills(); kick(); }
  addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(onResize, 120); });
  small.addEventListener && small.addEventListener('change', onResize);
  layout(); if (!pinned()) drawStills();
  if (document.fonts) document.fonts.ready.then(() => { if (!pinned()) drawStills(); });
  sec._bench = (p, n = 30) => { const t0 = performance.now(); for (let i = 0; i < n; i++) render(ctx, L, p); return { ms: (performance.now() - t0) / n, dots: dotCount }; };
  sec._L = () => L;
  sec._sp = () => sp;
  sec._probe = p => render(ctx, L, p);
})();
