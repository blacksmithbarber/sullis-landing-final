// Sullis home v3. Dependency-free enhancements. Content stays readable without JS.
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const NS = 'http://www.w3.org/2000/svg';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const store = {
  get(k) { try { return sessionStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { sessionStorage.setItem(k, v); } catch {} },
};

/* ---------- Data (counts are never hard-coded in copy) ---------- */
const EVIDENCE = ['Opinion', 'Stated intent', 'Observed behavior', 'Commitment', 'Transaction', 'Repeated value', 'Scalable economics'];
const OUTCOMES = [
  { id: 'GO', icon: '<path d="M5 12l4 4 10-10"/>' },
  { id: 'ITERATE', icon: '<path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5"/>' },
  { id: 'PIVOT', icon: '<path d="M6 20V10a4 4 0 0 1 4-4h9M15 2l4 4-4 4"/>' },
  { id: 'PAUSE', icon: '<path d="M9 5v14M15 5v14"/>' },
  { id: 'STOP', icon: '<rect x="6" y="6" width="12" height="12" rx="1"/>' },
];
const LUMEN_EVIDENCE = { // fictional venture, illustrative
  'Stated intent': { week: 'Week 1', note: '7 of 10 interviews name rebooking as a weekly pain.' },
  'Observed behavior': { week: 'Week 2', note: '4 clinics already track it by hand.' },
  'Commitment': { week: 'Week 3', note: '2 clinics agree to a 4-week pilot.' },
};
const PEOPLE = [ // TODO(confirm): replace only with approved people and portraits.
  { role: 'Founder' }, { role: 'Product' }, { role: 'Engineering' },
];
const icon = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const I = {
  mic: '<path d="M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5 11a7 7 0 0 0 14 0M12 18v3"/>',
  chart: '<path d="M4 20V4M4 20h16M8 16l4-5 3 3 5-6"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  page: '<path d="M6 3h9l4 4v14H6zM14 3v5h5M9 13h6M9 17h6"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
  tag: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.5"/>',
  lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
};
const STEPS = [
  {
    id: 'sense', label: 'Sense', title: 'Read the signals around your idea.',
    body: 'Sullis gathers interviews, market moves and competitor changes, and keeps every signal tied to its source.',
    who: 'Agents gather',
    view: () => `
      <div class="view-h"><p>New signals</p><span class="agent-chip">Signal scout · scanning</span></div>
      <ul class="rows">
        <li><span class="ico">${icon(I.mic)}</span><span><b>“We lose hours a week to rebooking.”</b><small>Clinic manager, interview 7</small></span><span class="src new">new</span></li>
        <li><span class="ico">${icon(I.chart)}</span><span><b>Search interest in clinic scheduling is steady</b><small>Market source, last 12 months</small></span><span class="src">source ↗</span></li>
        <li><span class="ico">${icon(I.eye)}</span><span><b>A competitor removed its free plan</b><small>Pricing page change, detected Tuesday</small></span><span class="src">source ↗</span></li>
        <li><span class="ico">${icon(I.page)}</span><span><b>3 of 10 clinics use paper diaries</b><small>Field notes, discovery week</small></span><span class="src">source ↗</span></li>
      </ul>`,
  },
  {
    id: 'decide', label: 'Decide', title: 'Put the next commitment in human hands.',
    body: 'At every gate Sullis compiles the evidence and a scorecard. Scores advise. A named person chooses the outcome.',
    who: 'A person decides',
    view: () => `
      <div class="view-h"><p>Gate pack · Discovery to Prototype</p><span class="tag tag--dark">Ready for review</span></div>
      <div class="score">
        ${[['Desirability', .78], ['Feasibility', .64], ['Business viability', .41], ['Go-to-market', .36], ['Team readiness', .7]]
          .map(([k, v]) => `<div><span>${k}</span><i style="--v:${v}"></i><em>${Math.round(v * 10)}/10</em></div>`).join('')}
      </div>
      <div class="decide">
        <p>Decided by <b>Maya R.</b>, venture lead</p>
        <ul class="outcomes">${OUTCOMES.map((o) => `<li class="${o.id === 'ITERATE' ? 'pick' : ''}">${icon(o.icon)}${o.id}</li>`).join('')}</ul>
      </div>`,
  },
  {
    id: 'build', label: 'Build', title: 'Give agents bounded work.',
    body: 'Agents draft tests, run outreach and summarise results inside clear limits. Anything consequential waits for you.',
    who: 'Agents do the work',
    view: () => `
      <div class="view-h"><p>This week’s tasks</p><span class="agent-chip">3 agents working</span></div>
      <ul class="rows">
        <li><span class="ico">${icon(I.page)}</span><span><b>Draft a priced pre-order page</b><small>Landing test agent</small></span><span class="scope scope--in">In scope</span></li>
        <li><span class="ico">${icon(I.mail)}</span><span><b>Invite 20 waitlist clinics to interviews</b><small>Outreach agent · sends after you approve</small></span><span class="scope scope--ask">Confirm first</span></li>
        <li><span class="ico">${icon(I.tag)}</span><span><b>Change the pilot price</b><small>Needs the venture lead</small></span><span class="scope scope--person">A person decides</span></li>
      </ul>`,
  },
  {
    id: 'learn', label: 'Learn', title: 'Carry every result forward.',
    body: 'Results land in the venture record, private by default, and sharpen the next decision.',
    who: 'Memory, private by default',
    view: () => {
      const n = EVIDENCE.length; const now = EVIDENCE.indexOf('Commitment');
      return `
      <div class="view-h"><p>Evidence level</p><span class="tag tag--dark">Updated today</span></div>
      <div class="mini-ladder" style="--n:${n}">${EVIDENCE.map((e, i) => `<i class="${i < now ? 'hit' : i === now ? 'now' : ''}" style="--h:${Math.round(24 + (i / (n - 1)) * 120)}px" title="${e}"></i>`).join('')}</div>
      <div class="mini-names" style="--n:${n}">${EVIDENCE.map((e) => `<span>${e}</span>`).join('')}</div>
      <div class="memo">${icon(I.lock)}<span>Pilot result saved to <b>private venture memory</b>. Shared learning stays off until you allow it.</span></div>`;
    },
  },
];

/* ---------- Announcement + nav ---------- */
const announce = $('#announce');
if (store.get('sullis-announce') === 'off') announce.hidden = true;
$('.announce-close')?.addEventListener('click', () => { announce.hidden = true; store.set('sullis-announce', 'off'); });

const nav = $('#nav'); const menuBtn = $('.nav-menu'); const links = $('#nav-links');
const setMenu = (open) => { menuBtn.setAttribute('aria-expanded', open); links.classList.toggle('is-open', open); };
menuBtn.addEventListener('click', () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
links.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && menuBtn.getAttribute('aria-expanded') === 'true') { setMenu(false); menuBtn.focus(); } });

/* ---------- Photo grade layers ---------- */
$$('.photo').forEach((f) => {
  const g = document.createElement('span'); g.className = 'grade'; f.append(g);
  if (f.querySelector('figcaption')) { const s = document.createElement('span'); s.className = 'shade'; f.append(s); }
});

/* ---------- Hero signal field (vertical dash streams) ---------- */
function signalField(canvas) {
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0, dpr = 1, running = false, t0 = performance.now(), raf = 0;
  const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
  function size() {
    dpr = Math.min(devicePixelRatio || 1, 1.5);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = W * dpr; canvas.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function draw(now) {
    const t = (now - t0) / 1000;
    ctx.clearRect(0, 0, W, H);
    const step = W < 700 ? 22 : 16, gap = 30, len = 9;
    const cols = Math.ceil(W / step) + 1;
    const narrow = W < 1100;
    for (let i = 0; i < cols; i++) {
      const x = i * step + 4;
      const speed = 12 + 7 * Math.sin(i * 0.37);
      const wave = 60 * Math.sin(x / 140) + 30 * Math.sin(x / 61);
      const travel = wave + t * speed;
      const phase = ((travel % gap) + gap) % gap;
      const shift = Math.floor(travel / gap);
      // fade behind the copy column so the words stay quiet
      const xr = x / W;
      let colA = narrow ? 0.55 : (xr < 0.5 ? 0.18 + xr * 0.5 : 0.85);
      for (let y = phase - gap, j = -1; y < H + gap; y += gap, j++) {
        const id = j - shift;
        const yf = clamp(1 - Math.abs(y / H - 0.42) * 1.25, 0, 1);
        const a = colA * (0.25 + yf * 0.75);
        const h = hash(i, id);
        if (h < 0.012) { ctx.fillStyle = `rgba(161,147,255,${0.9 * yf + 0.1})`; ctx.fillRect(x, y, 1.5, len + 6); }
        else if (h < 0.017) { ctx.fillStyle = `rgba(249,77,0,${0.9 * yf + 0.1})`; ctx.fillRect(x, y, 1.5, len + 6); }
        else { ctx.fillStyle = `rgba(92,96,140,${a * 0.75})`; ctx.fillRect(x, y, 1.25, len); }
      }
    }
  }
  const loop = (now) => { draw(now); if (running) raf = requestAnimationFrame(loop); };
  size(); draw(performance.now());
  new ResizeObserver(() => { size(); draw(performance.now()); }).observe(canvas);
  if (reduce) return;
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !document.hidden) { if (!running) { running = true; raf = requestAnimationFrame(loop); } }
    else { running = false; cancelAnimationFrame(raf); }
  }).observe(canvas);
}
signalField($('.hero-field'));

/* ---------- The Instrument (the Split as a matte object) ---------- */
function instrument(host) {
  const VW = 600, VH = 470, cx = 300, cy = 190, R = 250, k = 0.4, h = 60;
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${VW} ${VH}`); svg.setAttribute('aria-hidden', 'true');
  // seeded random
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  // maze in flat coordinates (y = toward the viewer)
  const rings = []; for (let r = 38; r < R - 14; r += 25) rings.push(r);
  let maze = '';
  const pt = (r, a) => [r * Math.cos(a), r * Math.sin(a)];
  rings.forEach((r, ri) => {
    const segs = Math.max(6, Math.round((2 * Math.PI * r) / 46));
    for (let s = 0; s < segs; s++) {
      if (rnd() < 0.24) continue;
      const a0 = (s / segs) * 2 * Math.PI, a1 = ((s + 1) / segs) * 2 * Math.PI;
      const [x0, y0] = pt(r, a0), [x1, y1] = pt(r, a1);
      maze += `M${x0.toFixed(1)} ${y0.toFixed(1)}A${r} ${r} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`;
      if (ri < rings.length - 1 && rnd() < 0.42) { const [xa, ya] = pt(r, a1), [xb, yb] = pt(rings[ri + 1], a1); maze += `M${xa.toFixed(1)} ${ya.toFixed(1)}L${xb.toFixed(1)} ${yb.toFixed(1)}`; }
    }
  });
  // routes: one ember route on the Venture half, several violet routes on the Studio half
  const route = (startDeg, moves) => {
    let ri = rings.length - 1, a = (startDeg * Math.PI) / 180; let [x, y] = pt(rings[ri] + 12, a); let d = `M${x.toFixed(1)} ${y.toFixed(1)}`;
    [x, y] = pt(rings[ri], a); d += `L${x.toFixed(1)} ${y.toFixed(1)}`;
    for (const m of moves) {
      if (m === 'in') { ri--; if (ri < 0) break; [x, y] = pt(rings[ri], a); d += `L${x.toFixed(1)} ${y.toFixed(1)}`; }
      else { const na = a + (m * Math.PI) / 180; const [nx, ny] = pt(rings[ri], na); d += `A${rings[ri]} ${rings[ri]} 0 0 ${m > 0 ? 1 : 0} ${nx.toFixed(1)} ${ny.toFixed(1)}`; a = na; }
    }
    return d;
  };
  const emberRoute = route(200, ['in', 18, 'in', -26, 'in', 'in', 22, 'in', -14, 'in', 'in']);
  const violetRoutes = [
    { d: route(-20, ['in', -16, 'in', 'in', 20, 'in', 'in', 'in']), o: 0.95, dash: '' },
    { d: route(30, ['in', 14, 'in', 'in', -24]), o: 0.7, dash: '' },
    { d: route(-55, ['in', 18, 'in']), o: 0.5, dash: '4 5' },
    { d: route(62, ['in', -12, 'in', 'in', 10, 'in']), o: 0.75, dash: '' },
  ];
  const halfDisc = (side) => side === 'L'
    ? `M0 ${-R} A${R} ${R} 0 0 0 0 ${R} Z`
    : `M0 ${-R} A${R} ${R} 0 0 1 0 ${R} Z`;

  svg.innerHTML = `
  <defs>
    <radialGradient id="i-topL" cx="15%" cy="55%" r="95%"><stop offset="0" stop-color="#2A1A20"/><stop offset=".45" stop-color="#151729"/><stop offset="1" stop-color="#0E101E"/></radialGradient>
    <radialGradient id="i-topR" cx="85%" cy="55%" r="95%"><stop offset="0" stop-color="#1D1846"/><stop offset=".45" stop-color="#14162C"/><stop offset="1" stop-color="#0E101E"/></radialGradient>
    <linearGradient id="i-bandL" x1="0" x2="1"><stop offset="0" stop-color="#7A2A0A"/><stop offset=".12" stop-color="#2A1414"/><stop offset=".6" stop-color="#0E0F1B"/><stop offset="1" stop-color="#090A13"/></linearGradient>
    <linearGradient id="i-bandR" x1="0" x2="1"><stop offset="0" stop-color="#090A13"/><stop offset=".4" stop-color="#0E0F1D"/><stop offset=".88" stop-color="#1B1650"/><stop offset="1" stop-color="#3A22C8"/></linearGradient>
    <linearGradient id="i-shade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></linearGradient>
    <linearGradient id="i-cut" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1A1C36"/><stop offset="1" stop-color="#0A0B14"/></linearGradient>
    <clipPath id="i-clipL" clipPathUnits="userSpaceOnUse"><path d="${halfDisc('L')}"/></clipPath>
    <clipPath id="i-clipR" clipPathUnits="userSpaceOnUse"><path d="${halfDisc('R')}"/></clipPath>
    <filter id="i-blur" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="7"/></filter>
    <filter id="i-blur2" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="22"/></filter>
  </defs>
  <ellipse cx="${cx}" cy="${cy + h + 70}" rx="${R * 0.95}" ry="${R * k * 0.55}" fill="#000" opacity=".55" filter="url(#i-blur2)"/>
  <ellipse cx="${cx - R * 0.55}" cy="${cy + h + 46}" rx="${R * 0.45}" ry="18" fill="#F94D00" opacity=".16" filter="url(#i-blur2)"/>
  <ellipse cx="${cx + R * 0.55}" cy="${cy + h + 46}" rx="${R * 0.45}" ry="18" fill="#4A2BFF" opacity=".22" filter="url(#i-blur2)"/>
  <g data-half="L"></g><g data-half="R"></g>`;
  host.append(svg);

  const build = (side) => {
    const g = $(`[data-half="${side}"]`, svg);
    const rim = side === 'L' ? '#F94D00' : '#A193FF';
    g.innerHTML = `
      <path class="band" fill="url(#i-band${side})"/>
      <path class="band-shade" fill="url(#i-shade)"/>
      <path class="band-edge" fill="none" stroke="${rim}" stroke-width="1.2" opacity=".55"/>
      <path class="cut" fill="url(#i-cut)" stroke="rgba(252,250,253,.06)"/>
      <path class="cut-glow" fill="none" stroke="${side === 'L' ? '#FF8A4C' : '#A193FF'}" stroke-width="1.2" opacity=".0"/>
      <path class="top" fill="url(#i-top${side})"/>
      <g class="surface">
        <g class="rot">
          <g clip-path="url(#i-clip${side})">
            <path d="${maze}" fill="none" stroke="#000" stroke-opacity=".55" stroke-width="2.2" transform="translate(0 1.4)"/>
            <path d="${maze}" fill="none" stroke="#2F335E" stroke-width="1.15" stroke-linecap="round"/>
            ${side === 'L'
              ? `<path class="route" d="${emberRoute}" fill="none" stroke="#F94D00" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
                 <path d="${emberRoute}" fill="none" stroke="#F94D00" stroke-width="7" opacity=".25" filter="url(#i-blur)"/>
                 <circle class="pulse" r="5" fill="#FFB38A"/>`
              : violetRoutes.map((v) => `<path d="${v.d}" fill="none" stroke="#A193FF" stroke-opacity="${v.o}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${v.dash ? `stroke-dasharray="${v.dash}"` : ''}/>`).join('')}
          </g>
        </g>
      </g>
      <path class="rim-glow" fill="none" stroke="${rim}" stroke-width="5" opacity=".55" filter="url(#i-blur)"/>
      <path class="rim" fill="none" stroke="${rim}" stroke-width="1.5" stroke-linecap="round"/>
      <path class="top-edge" fill="none" stroke="rgba(252,250,253,.10)" stroke-width="1"/>`;
    $$('path,circle', g).forEach((p) => p.setAttribute('vector-effect', 'non-scaling-stroke'));
    return g;
  };
  const halves = { L: build('L'), R: build('R') };
  const routeEl = $('.route', halves.L), pulse = $('.pulse', halves.L);
  const routeLen = routeEl.getTotalLength();

  const S = (x, y, dz = 0) => [cx + x, cy + k * y + dz];
  const f = (p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
  function render(phiDeg, gap, time) {
    const phi = (phiDeg * Math.PI) / 180;
    const d = (a) => (a * Math.PI) / 180;
    const parts = {
      L: { a0: 90 + phiDeg, a1: 270 + phiDeg, off: [-Math.cos(phi) * gap, -Math.sin(phi) * gap] },
      R: { a0: -90 + phiDeg, a1: 90 + phiDeg, off: [Math.cos(phi) * gap, Math.sin(phi) * gap] },
    };
    for (const side of ['L', 'R']) {
      const P = parts[side], g = halves[side]; const [ox, oy] = P.off;
      const arc = (from, to, dz = 0, n = 48) => { const pts = []; for (let i = 0; i <= n; i++) { const a = d(from + ((to - from) * i) / n); pts.push(S(ox + R * Math.cos(a), oy + R * Math.sin(a), dz)); } return pts; };
      const top = arc(P.a0, P.a1);
      $('.top', g).setAttribute('d', `M${top.map(f).join('L')}Z`);
      $('.top-edge', g).setAttribute('d', `M${top.map(f).join('L')}Z`);
      // visible rim: front half (sin a > 0)
      const lo = Math.max(P.a0, side === 'L' ? 90 + phiDeg : 0), hi = Math.min(P.a1, 180);
      const lo2 = side === 'L' ? Math.max(P.a0, 0) : Math.max(P.a0, 0);
      const from = side === 'L' ? lo : lo2, to = side === 'L' ? hi : Math.min(P.a1, 180);
      if (to > from) {
        const upper = arc(from, to), lower = arc(from, to, h).reverse();
        const band = `M${upper.map(f).join('L')}L${lower.map(f).join('L')}Z`;
        $('.band', g).setAttribute('d', band); $('.band-shade', g).setAttribute('d', band);
        $('.band-edge', g).setAttribute('d', `M${arc(from, to, h).map(f).join('L')}`);
      }
      // rim light on the outer arc, strongest on the outer side
      const rimFrom = side === 'L' ? 120 + phiDeg : -60 + phiDeg, rimTo = side === 'L' ? 235 + phiDeg : 60 + phiDeg;
      const rimPts = arc(rimFrom, rimTo);
      $('.rim', g).setAttribute('d', `M${rimPts.map(f).join('L')}`);
      $('.rim-glow', g).setAttribute('d', `M${rimPts.map(f).join('L')}`);
      // cut face toward the gap, visible when it faces the viewer
      const e1 = S(ox + R * Math.cos(d(P.a0)), oy + R * Math.sin(d(P.a0))), e2 = S(ox + R * Math.cos(d(P.a1)), oy + R * Math.sin(d(P.a1)));
      const facing = side === 'L' ? Math.sin(phi) > 0.01 : Math.sin(phi) < -0.01;
      const cut = facing ? `M${f(e1)}L${f(e2)}L${f([e2[0], e2[1] + h])}L${f([e1[0], e1[1] + h])}Z` : '';
      $('.cut', g).setAttribute('d', cut);
      $('.cut-glow', g).setAttribute('d', facing ? `M${f(e1)}L${f(e2)}` : '');
      $('.cut-glow', g).setAttribute('opacity', facing ? '.7' : '0');
      $('.surface', g).setAttribute('transform', `matrix(1 0 0 ${k} ${cx + ox} ${cy + k * oy})`);
      $('.rot', g).setAttribute('transform', `rotate(${phiDeg})`);
    }
    // painter's order: the half further back first
    const back = Math.sin(phi) > 0 ? 'L' : 'R';
    const front = halves[back === 'L' ? 'R' : 'L'];
    if (svg.lastElementChild !== front) { svg.append(halves[back]); svg.append(front); }
    if (pulse) { const p = routeEl.getPointAtLength(((time * 0.06) % 1) * routeLen); pulse.setAttribute('cx', p.x); pulse.setAttribute('cy', p.y); }
  }

  let progress = 0, running = false, raf = 0; const t0 = performance.now();
  const hero = host.closest('.hero');
  const frame = (now) => {
    const t = (now - t0) / 1000;
    const drift = reduce ? 0 : Math.sin(t * 0.25) * 2.5;
    render(-4 + progress * 18 + drift, 6 + progress * 14, reduce ? 0.35 : t);
    if (running) raf = requestAnimationFrame(frame);
  };
  addEventListener('scroll', () => {
    const r = hero.getBoundingClientRect();
    progress = clamp(-r.top / Math.max(1, r.height), 0, 1);
    if (reduce || !running) frame(performance.now());
  }, { passive: true });
  frame(performance.now());
  if (!reduce) new IntersectionObserver(([e]) => {
    if (e.isIntersecting) { if (!running) { running = true; raf = requestAnimationFrame(frame); } } else { running = false; cancelAnimationFrame(raf); }
  }).observe(host);
}
instrument($('[data-instrument]'));

/* ---------- Ask Sullis (scripted, illustrative) ---------- */
const REPLIES = {
  idea: {
    q: 'Is my idea worth building?',
    steps: ['Reading your idea', 'Placing it at the Thesis stage', 'Checking what evidence exists', 'Choosing the cheapest strong test'],
    title: 'Not proven yet. Here is how to find out fast.',
    source: 'Your description. No customer evidence yet.',
    meaning: 'The case rests on opinion, the weakest level of evidence.',
    next: 'Run 8 to 10 problem interviews with people who would pay. Listen for a pain they already spend time or money on.',
    confidence: 'Confidence · low · illustrative', cta: ['Continue in Sullis Venture ↗', 'https://venture.sullis.ai/'],
  },
  test: {
    q: 'What should I test first?',
    steps: ['Listing your assumptions', 'Ranking them by risk', 'Matching each to a test', 'Estimating cost and time'],
    title: 'Test the assumption that hurts most if it is wrong.',
    source: 'Sample assumption list for an early venture.',
    meaning: 'Willingness to pay is untested, and the rest of the plan depends on it.',
    next: 'Put a priced pre-order page in front of 50 target customers this week. Count sign-ups, not compliments.',
    confidence: 'Confidence · moderate · illustrative', cta: ['Continue in Sullis Venture ↗', 'https://venture.sullis.ai/'],
  },
  pipeline: {
    q: 'Which ventures should we back?',
    steps: ['Reading the pipeline', 'Comparing evidence across ventures', 'Flagging stalled ventures', 'Preparing gate packs'],
    title: 'Back the ventures whose evidence is climbing.',
    source: 'A sample pipeline of 12 fictional ventures.',
    meaning: '3 ventures moved from stated intent to observed behavior this month. 2 have stayed at opinion for six weeks.',
    next: 'Prepare gate packs for the 3 climbing ventures. Ask the 2 stalled teams for one behavioral signal, or pause.',
    confidence: 'Sample data · illustrative', cta: ['Book a Studio walkthrough ↗', 'https://sullis.ai/contact-sales'],
  },
};
(function ask() {
  const form = $('#ask'), input = $('#ask-input'), reply = $('#reply');
  const stepsEl = $('.reply-steps', reply), answer = $('.reply-answer', reply);
  let run = 0, lastTrigger = null;
  const wait = (ms) => new Promise((r) => setTimeout(r, reduce ? 0 : ms));
  async function start(key, text, trigger) {
    const id = ++run; const R = REPLIES[key]; lastTrigger = trigger;
    $$('.chip', form).forEach((c) => c.setAttribute('aria-pressed', c.dataset.q === key && !text ? 'true' : 'false'));
    reply.hidden = false; reply.classList.remove('is-answered'); answer.hidden = true;
    $('.reply-q', reply).textContent = text || R.q;
    stepsEl.innerHTML = R.steps.map((s) => `<li>${s}</li>`).join('');
    requestAnimationFrame(() => reply.classList.add('is-in'));
    const lis = $$('li', stepsEl);
    for (const li of lis) { if (id !== run) return; li.classList.add('is-active'); await wait(620); li.classList.remove('is-active'); li.classList.add('is-done'); }
    await wait(200); if (id !== run) return;
    $('.reply-title', reply).textContent = text ? `${R.title}` : R.title;
    for (const k of ['source', 'meaning', 'next', 'confidence']) $(`[data-k="${k}"]`, reply).textContent = R[k];
    const cta = $('.reply-cta', reply); cta.textContent = R.cta[0]; cta.href = R.cta[1];
    reply.classList.add('is-answered'); answer.hidden = false;
  }
  function close() {
    run++; reply.classList.remove('is-in');
    setTimeout(() => { if (!reply.classList.contains('is-in')) reply.hidden = true; }, reduce ? 0 : 400);
    $$('.chip', form).forEach((c) => c.setAttribute('aria-pressed', 'false'));
    lastTrigger?.focus?.();
  }
  $$('.chip', form).forEach((c) => c.addEventListener('click', () => start(c.dataset.q, '', c)));
  form.addEventListener('submit', (e) => {
    e.preventDefault(); const v = input.value.trim();
    if (!v) { input.focus(); input.placeholder = 'Try: a booking tool for small clinics'; return; }
    const key = /pipeline|portfolio|studio|ventures|cohort|accelerator|fund/i.test(v) ? 'pipeline' : /test|first|validate|assum/i.test(v) ? 'test' : 'idea';
    start(key, v, input);
  });
  $('.reply-close', reply).addEventListener('click', close);
  reply.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
})();

/* ---------- Statement reveal (word by word, once) ---------- */
$$('[data-words]').forEach((el) => {
  const wrapWords = (node) => {
    [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((w) => {
          if (!w) return; if (/^\s+$/.test(w)) { frag.append(w); return; }
          const s = document.createElement('span'); s.className = 'w'; s.textContent = w; frag.append(s);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) wrapWords(n);
    });
  };
  el.setAttribute('aria-label', el.textContent.trim());
  wrapWords(el);
  $$('.w', el).forEach((w) => w.setAttribute('aria-hidden', 'true'));
  if (reduce) { $$('.w', el).forEach((w) => w.classList.add('on')); return; }
  new IntersectionObserver(([e], o) => {
    if (!e.isIntersecting) return; o.disconnect();
    $$('.w', el).forEach((w, i) => setTimeout(() => w.classList.add('on'), i * 70));
  }, { rootMargin: '0px 0px -30% 0px' }).observe(el);
});

/* ---------- Reveal on enter ---------- */
const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
$$('.reveal').forEach((el) => (reduce ? el.classList.add('in') : io.observe(el)));

/* ---------- With vs without ---------- */
(function versus() {
  const ladder = $('[data-ladder]'); const n = EVIDENCE.length;
  ladder.style.setProperty('--n', n);
  ladder.innerHTML = EVIDENCE.map((e, i) => {
    const hit = LUMEN_EVIDENCE[e];
    return `<div class="rung ${hit ? 'hit' : ''}" style="--i:${i}">${hit ? `<p class="rung-note"><span class="rung-week">${hit.week}</span>${hit.note}</p>` : ''}<div class="rung-bar" style="--h:${Math.round(36 + (i / (n - 1)) * 170)}px;--w:${Math.round(30 + (i / (n - 1)) * 70)}%"></div><span class="rung-name">${e}</span></div>`;
  }).join('');
  $('[data-outcomes]').innerHTML = OUTCOMES.map((o) => `<li>${icon(o.icon)}${o.id}</li>`).join('');
  const toggle = $('.toggle'), tabs = $$('[role=tab]', toggle);
  const select = (tab, focus) => {
    tabs.forEach((t) => { const on = t === tab; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; $('#' + t.getAttribute('aria-controls')).hidden = !on; });
    toggle.dataset.state = tab.id === 'tab-with' ? 'with' : 'without'; if (focus) tab.focus();
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => select(t));
    t.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); select(tabs[(i + 1) % tabs.length], true); } });
  });
  select($('#tab-with'));
})();

/* ---------- How Sullis works: sticky split panel ---------- */
(function hiw() {
  const section = $('#how'), track = $('[data-hiw]');
  const tabsEl = $('[data-tabs]'), textsEl = $('[data-texts]'), pillsEl = $('[data-pills]'), viewsEl = $('[data-views]');
  track.style.setProperty('--steps', STEPS.length);
  tabsEl.innerHTML = STEPS.map((s, i) => `<button class="hiw-tab" role="tab" id="hiw-tab-${s.id}" aria-controls="hiw-text-${s.id}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}">${s.label}</button>`).join('');
  textsEl.innerHTML = STEPS.map((s, i) => `<div class="hiw-text ${i === 0 ? 'on' : ''}" role="tabpanel" id="hiw-text-${s.id}" aria-labelledby="hiw-tab-${s.id}"><h3>${s.title}</h3><p>${s.body}</p><span class="who">${s.who}</span></div>`).join('');
  pillsEl.innerHTML = STEPS.map((_, i) => `<span class="${i === 0 ? 'on' : ''}"></span>`).join('');
  viewsEl.innerHTML = STEPS.map((s, i) => `<div class="view ${i === 0 ? 'on' : ''}" aria-hidden="${i !== 0}">${s.view()}</div>`).join('');
  const tabs = $$('.hiw-tab', tabsEl), texts = $$('.hiw-text', textsEl), pills = $$('span', pillsEl), views = $$('.view', viewsEl);
  let current = 0;
  const show = (i) => {
    if (i === current) return; current = i;
    tabs.forEach((t, j) => { t.setAttribute('aria-selected', j === i); t.tabIndex = j === i ? 0 : -1; });
    texts.forEach((t, j) => t.classList.toggle('on', j === i));
    pills.forEach((p, j) => p.classList.toggle('on', j <= i && j === i));
    views.forEach((v, j) => { v.classList.toggle('on', j === i); v.setAttribute('aria-hidden', j !== i); });
  };
  let pinned = false;
  const mode = () => { pinned = !reduce && innerWidth >= 1100 && innerHeight >= 660; section.classList.toggle('is-static', !pinned); };
  const range = () => { const top = track.getBoundingClientRect().top + scrollY - 96; return { top, len: track.offsetHeight - (innerHeight - 24) }; };
  addEventListener('scroll', () => {
    if (!pinned) return; const { top, len } = range();
    const p = clamp((scrollY - top) / Math.max(1, len), 0, 0.9999);
    show(Math.floor(p * STEPS.length));
  }, { passive: true });
  addEventListener('resize', mode); mode();
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => {
      if (pinned) { const { top, len } = range(); scrollTo({ top: top + ((i + 0.5) / STEPS.length) * len, behavior: reduce ? 'auto' : 'smooth' }); }
      show(i);
    });
    t.addEventListener('keydown', (e) => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return;
      e.preventDefault(); const n = (i + d + tabs.length) % tabs.length; tabs[n].focus(); tabs[n].click();
    });
  });
})();

/* ---------- Memory layers (isometric) ---------- */
(function layers() {
  const svg = $('[data-layers]'); if (!svg) return;
  const W = 170, t = 14, cx = 170, base = 286, c30 = Math.cos(Math.PI / 6);
  const P = (x, y, z) => [cx + (x - y) * c30, base + (x + y) * 0.5 - z];
  const f = (p) => p.map((v) => v.toFixed(1)).join(' ');
  const poly = (pts, attrs) => `<path d="M${pts.map(f).join('L')}Z" ${attrs}/>`;
  const plate = (z, top, left, right, stroke, extra = '') => `
    ${poly([P(0, W, z), P(W, W, z), P(W, W, z - t), P(0, W, z - t)], `fill="${left}" stroke="${stroke}" stroke-width="1"`)}
    ${poly([P(W, 0, z), P(W, W, z), P(W, W, z - t), P(W, 0, z - t)], `fill="${right}" stroke="${stroke}" stroke-width="1"`)}
    ${poly([P(0, 0, z), P(W, 0, z), P(W, W, z), P(0, W, z)], `fill="${top}" stroke="${stroke}" stroke-width="1"`)}${extra}`;
  // details on plate tops
  const dots = (z) => { let s = ''; for (let i = 1; i < 6; i++) for (let j = 1; j < 6; j++) { const p = P(i * W / 6, j * W / 6, z); s += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="2.2" fill="#0D0F1D" opacity="${(i * j) % 3 ? .25 : .7}"/>`; } return s; };
  const route = (z) => { const pts = [[18, 30], [70, 30], [70, 90], [130, 90], [130, 150]].map(([x, y]) => P(x, y, z)); return `<path d="M${pts.map(f).join('L')}" fill="none" stroke="#F94D00" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`; };
  const zs = [0, 118, 250], bz = 186;
  const boundary = `<path d="M${[P(-14, -14, bz), P(W + 14, -14, bz), P(W + 14, W + 14, bz), P(-14, W + 14, bz)].map(f).join('L')}Z" fill="none" stroke="#4A2BFF" stroke-width="1.5" stroke-dasharray="6 6"/>`;
  const lockAt = P(W + 14, W + 14, bz);
  const lock = `<g transform="translate(${(lockAt[0] - 14).toFixed(1)} ${(lockAt[1] - 18).toFixed(1)})"><rect width="28" height="28" rx="8" fill="#0D0F1D"/><g transform="translate(5 4) scale(.75)" fill="none" stroke="#FCFAFD" stroke-width="2" stroke-linecap="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></g></g>`;
  const label = (z, title, sub, y0) => {
    const a = P(W, W / 2, z); const lx = 372;
    return `<g class="lbl"><path d="M${f(a)}L${lx - 8} ${y0}" stroke="#9C98AC" stroke-width="1" fill="none"/><circle cx="${a[0].toFixed(1)}" cy="${a[1].toFixed(1)}" r="3" fill="#0D0F1D"/></g>
      <g class="lbl"><text x="${lx}" y="${y0 - 4}" font-family="Space Grotesk" font-weight="600" font-size="15" fill="#0D0F1D">${title}</text>
      <text x="${lx}" y="${y0 + 14}" font-family="Inter" font-size="12.5" fill="#555870">${sub}</text></g>`;
  };
  svg.innerHTML = `
    ${plate(zs[0], '#ECE9F3', '#D9D5E3', '#C9C4D6', '#B9B4C8', dots(zs[0]))}
    ${plate(zs[1], '#FFFFFF', '#E3E0EC', '#D2CDE0', '#B9B4C8', route(zs[1]))}
    ${boundary}
    ${plate(zs[2], '#4A2BFF', '#2F17C9', '#2410A8', '#2410A8', `<path d="M${[P(30, 30, zs[2]), P(W - 30, 30, zs[2]), P(W - 30, W - 30, zs[2]), P(30, W - 30, zs[2])].map(f).join('L')}Z" fill="none" stroke="#A193FF" stroke-width="1" stroke-dasharray="3 5"/>`)}
    ${lock}
    ${label(zs[2], 'Governed shared learning', 'Only with permission', 96)}
    ${label(bz, 'Permission boundary', 'Withdrawable at any time', 196)}
    ${label(zs[1], 'Private venture memory', 'Private by default', 262)}
    ${label(zs[0], 'Original evidence', 'Every source, kept', 392)}`;
  const mq = matchMedia('(max-width: 767px)');
  const fit = () => svg.setAttribute('viewBox', mq.matches ? '10 0 340 470' : '0 0 560 470');
  mq.addEventListener('change', fit); fit();
})();

/* ---------- Team slots ---------- */
$('[data-people]').innerHTML = PEOPLE.map((p) => `
  <li class="person">
    <div class="portrait"><svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="18" r="8"/><path d="M8 44c1.5-9 8-14 16-14s14.5 5 16 14"/></svg><span>Portrait pending</span></div>
    <div><b>${p.role}</b><small>Name to be confirmed</small></div>
  </li>`).join('');

/* ---------- Closing light bars ---------- */
(function bars() {
  const groups = $$('.lb'); const heights = [100, 82, 64, 70, 48, 36, 42, 24, 18, 12];
  groups.forEach((g) => { g.innerHTML = heights.map((h) => `<span style="--h:${h}%"></span>`).join(''); });
  if (reduce) return;
  const sec = $('.close'); const spans = $$('.lb span');
  addEventListener('scroll', () => {
    const r = sec.getBoundingClientRect(); const p = clamp(1 - r.top / innerHeight, 0, 1.2);
    spans.forEach((s, i) => { s.style.transform = `scaleY(${clamp(p * (0.75 + ((i * 37) % 10) / 40), 0.05, 1)})`; });
  }, { passive: true });
})();

/* ---------- Nav state ---------- */
addEventListener('scroll', () => nav.classList.toggle('is-scrolled', scrollY > 40), { passive: true });
