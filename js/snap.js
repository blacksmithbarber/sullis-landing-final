/* Sullis scroll snapping — OPT-IN only (load it after main.js). Normal scrolling everywhere by default.
   · The one default: inside a pinned scene with data-snap-zones (Home #route), stopping in the middle of a
     short transition eases to its nearest end, so the story never rests half-way. Its entry/exit are free.
   · A section snaps only if it says data-snap="on": then it settles with its top just under the navbar.
   · Taller than the viewport: snap to its top on entry, then scroll freely inside it.
   · Pinned / scrubbed scenes: data-snap-points="0,.25,.5" (progress values) on the section or any
     element inside it; progress maps over the element's height − viewport, or over
     data-snap-span (in viewport heights) when the pin is shorter than the element.
   · Strips under 40% of the viewport are never targets.
   Snaps only after input and motion stop, direction-aware (15% rule), with Lenis (0.7s, easeOutCubic).
   Off with reduced motion; below 768px only section tops (no scene points). */
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const small = matchMedia('(max-width: 767px)');
  const IDLE = 180, STILL = 110, DUR = .7, SETTLE = .5;
  const easeOutCubic = t => 1 - Math.pow(1 - t, 3);
  const L = () => window.SullisLenis || null;
  const nav = document.querySelector('.nav');
  const cur = () => (L() ? L().scroll : scrollY);
  const offset = () => { if (!nav) return 88; const r = nav.getBoundingClientRect(); return Math.max(0, r.bottom) + 16; };

  /* ---------- points ---------- */
  function build() {
    const vh = innerHeight, sy = scrollY, off = offset();
    const maxY = Math.max(0, document.documentElement.scrollHeight - vh);
    const pts = [], zones = [], settles = [];
    const sections = [...document.querySelectorAll('section')].filter(s => !s.parentElement.closest('section') && (s.dataset.snap === 'on' || s.dataset.snapZones) && s.offsetHeight > vh * .4);   // opt-in only
    for (const sec of sections) {
      const r = sec.getBoundingClientRect(), top = r.top + sy, bottom = r.bottom + sy;
      if (sec.dataset.snapZones && !small.matches) {                            // pinned scene: free scroll, settle only out of transitions
        const span = Math.max(0, sec.offsetHeight - vh);
        zones.push([top, bottom - vh]);                                        // no entry / exit points: scroll in and out freely
        sec.dataset.snapZones.split(',').forEach(z => { const [a, b] = z.split('-').map(parseFloat); if (!isNaN(a) && !isNaN(b)) settles.push([top + a * span, top + b * span]); });
        continue;
      }
      const scenes = small.matches ? [] : [sec, ...sec.querySelectorAll('[data-snap-points]')].filter(e => e.dataset.snapPoints);
      if (scenes.length) {
        let last = top;
        if (!scenes.includes(sec) || sec.offsetHeight < vh * 1.3) pts.push(Math.max(0, top < 4 ? 0 : top - off));   // entry
        for (const el of scenes) {
          const er = el.getBoundingClientRect(), et = er.top + sy;
          const span = el.dataset.snapSpan ? parseFloat(el.dataset.snapSpan) * vh : Math.max(0, er.height - vh);
          if (span < vh * .25) continue;                                      // pin is off at this size: no scene points
          el.dataset.snapPoints.split(',').map(parseFloat).filter(v => !isNaN(v)).forEach(v => { const y = et + v * span; pts.push(y); last = Math.max(last, y); });
        }
        if (bottom - vh > last + 8) { zones.push([last, bottom - vh]); pts.push(bottom - vh); }   // free after the scene
      } else {
        const entry = top < 4 ? 0 : top - off;
        pts.push(Math.max(0, entry));
        if (bottom - vh > entry + 8) { zones.push([entry, bottom - vh]); pts.push(bottom - vh); }  // tall: free inside
      }
    }
    const list = pts.map(y => Math.min(maxY, Math.max(0, y))).sort((a, b) => a - b).filter((y, i, a) => !i || y - a[i - 1] > 8);
    return { pts: list, zones, settles };
  }
  const inZone = (y, zones) => zones.some(([a, b]) => y > a + 2 && y < b - 2);

  function pick(y, dir, mode) {
    const { pts, zones } = build();
    if (!pts.length || inZone(y, zones)) return null;
    let prev = null, next = null;
    for (const p of pts) { if (p <= y + 1) prev = p; else { next = p; break; } }
    if (prev !== null && Math.abs(y - prev) < 2) return null;              // already on a point
    if (next === null) return null;                                        // past the last point (footer): free
    if (prev === null) return next;
    const f = (y - prev) / (next - prev);
    if (mode === 'nearest' || !dir) return f < .5 ? prev : next;
    return dir > 0 ? (f > .15 ? next : prev) : (f < .85 ? prev : next);
  }

  /* ---------- guards ---------- */
  let dragging = false;
  function blocked() {
    if (dragging) return true;
    if (document.body.classList.contains('has-modal')) return true;
    if (document.querySelector('.hdr [aria-expanded="true"], [data-pop][aria-expanded="true"]')) return true;   // open menu / popover
    const a = document.activeElement;
    if (a && (a.matches('input, textarea, select, [contenteditable=""], [contenteditable="true"]'))) return true;
    const sel = getSelection && getSelection(); if (sel && String(sel).length) return true;
    const l = L(); if (l && l.isStopped) return true;
    return false;
  }
  const interactive = el => el && el.closest && el.closest('input, textarea, select, button, a, [contenteditable], [role="button"]');

  /* ---------- settle ---------- */
  let settling = false, lastInput = 0, lastMove = 0, dir = 0, lastY = scrollY, timer = 0, mode = 'dir';
  function settle(y, dur = DUR) {
    const l = L(); settling = true;
    if (l) l.scrollTo(y, { duration: dur, easing: easeOutCubic, onComplete: () => { settling = false; } });
    else { scrollTo({ top: y, behavior: 'smooth' }); setTimeout(() => { settling = false; }, dur * 1000 + 100); }
  }
  // inside a pinned scene: never rest mid-transition, never jump over content
  function settleTarget(y) {
    for (const [a, b] of build().settles) if (y > a + 2 && y < b - 2) return (y - a < b - y) ? a : b;
    return null;
  }
  function check() {
    timer = 0;
    const now = performance.now();
    if (now - lastInput < IDLE || now - lastMove < STILL) { timer = setTimeout(check, 60); return; }   // wait for input + inertia to end
    if (settling || blocked()) { log.push(['skip', settling, Math.round(cur())]); return; }
    const y = cur(), s0 = settleTarget(y);
    if (s0 !== null) { mode = 'dir'; if (Math.abs(s0 - y) >= 2) settle(s0, SETTLE); return; }
    const t = pick(y, dir, mode);
    log.push(['check', Math.round(y), dir, t === null ? null : Math.round(t)]); if (log.length > 40) log.shift();
    mode = 'dir';
    if (t === null || Math.abs(t - y) < 2) return;
    settle(t);
  }
  function input(d, m) {
    lastInput = performance.now();
    if (settling) { settling = false; }                                    // new input cancels a running settle (Lenis takes the new target)
    if (d) dir = d; if (m) mode = m;
    clearTimeout(timer); timer = setTimeout(check, IDLE);
  }

  addEventListener('wheel', e => input(Math.sign(e.deltaY)), { passive: true });
  addEventListener('touchstart', () => input(0), { passive: true });
  addEventListener('touchmove', () => input(0), { passive: true });
  addEventListener('touchend', () => input(0), { passive: true });
  addEventListener('scroll', () => {
    const y = scrollY; lastMove = performance.now();
    if (!settling && Math.abs(y - lastY) > .5) dir = Math.sign(y - lastY);
    lastY = y;
  }, { passive: true });
  // scrollbar drag: no snapping until released
  addEventListener('pointerdown', e => { if (e.clientX >= document.documentElement.clientWidth) dragging = true; });
  addEventListener('pointerup', () => { if (dragging) { dragging = false; input(0); } });
  // anchor links, nav items, the product switch: land on the matching snap point
  document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[href*="#"]'); if (a) input(0, 'nearest'); }, true);
  // keyboard: PageDown / Space / PageUp jump between points; arrows scroll, then settle
  addEventListener('keydown', e => {
    if (blocked()) return;
    const k = e.key, down = k === 'PageDown' || (k === ' ' && !e.shiftKey), up = k === 'PageUp' || (k === ' ' && e.shiftKey);
    if ((down || up) && !(k === ' ' && interactive(e.target))) {
      const y = cur(), { pts, zones } = build();
      if (inZone(y, zones)) return;                                        // inside a long section: normal paging
      const t = down ? pts.find(p => p > y + 2) : [...pts].reverse().find(p => p < y - 2);
      if (t !== undefined && Math.abs(t - y) <= innerHeight * 1.6) { e.preventDefault(); input(down ? 1 : -1); clearTimeout(timer); settle(t); }
      return;
    }
    if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(k)) input(k === 'ArrowUp' || k === 'Home' ? -1 : 1);
  });
  const log = [];
  window.SullisSnap = { points: () => build().pts, zones: () => build().zones, pick: (y, d) => pick(y, d, 'dir'), log };
})();
