/* Home #products entrance (pinned for ~150vh, scrubbed by scroll, 0.1 lerp). ONE title block, no copies.
   #route ends on a plain Snow screen (its closing line has moved up and faded out). The section sits right under
   that screen (CSS .products--pin), so the sequence is strictly one thing at a time:
     0 → .07   a short empty beat
     .07 → .27 the title block (eyebrow, heading, lead) rises in from 40px below, centred in the viewport
     .30 → .58 the SAME block moves up and scales into its place above the cards (FLIP: first/last rects → transform)
     .45 → .90 the cards rise, Venture first
   Reduced motion and below 768px: normal stacked layout, no pin. */
(() => {
  const sec = document.getElementById('products');
  if (!sec) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = matchMedia('(max-width: 767px)');
  const wrap = sec.querySelector(':scope > .wrap'), head = wrap && wrap.querySelector('.head');
  const doors = wrap ? [...wrap.querySelectorAll('.door')] : [];
  if (!head || doors.length < 2) return;
  const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const easeOut = t => 1 - Math.pow(1 - t, 3);
  const spacer = document.createElement('div'); spacer.className = 'products__spacer'; spacer.setAttribute('aria-hidden', 'true');
  let on = false, raf = 0, sp = -1, last = null;                     // last = the head's final rect inside the sticky wrap

  function measure() {                                              // FLIP "last": the natural place above the cards
    head.style.transform = 'none';
    last = { top: head.offsetTop, h: head.offsetHeight };
    head.style.transform = '';
  }
  function set(v) {
    if (v === on) return; on = v;
    sec.classList.toggle('products--pin', v);
    if (v) {
      sec.appendChild(spacer);
      doors.forEach(d => { d.classList.add('is-in'); d.style.transition = 'none'; });
      head.querySelectorAll('.reveal, .reveal-split, .split-line').forEach(e => e.classList.add('is-in'));
      measure();
    } else {
      spacer.remove(); head.style.transform = ''; head.style.opacity = '';
      doors.forEach(d => { d.style.removeProperty('--rise'); d.style.opacity = ''; d.style.transition = ''; });
    }
  }
  function frame() {
    raf = 0; if (!on) return;
    const r = sec.getBoundingClientRect();
    const target = clamp(-r.top / (1.5 * innerHeight));
    sp = sp < 0 ? target : sp + (target - sp) * .1;
    if (Math.abs(target - sp) < .0004) sp = target;
    const p = sp;
    const k = easeOut(clamp((p - .07) / .2));                        // rise in
    const m = ease(clamp((p - .3) / .28));                           // move up into place
    // FLIP "first": centred in the viewport (the sticky wrap's top is the viewport top while pinned), a little larger
    const first = innerHeight / 2 - (last.top + last.h / 2);
    const s = lerp(1.18, 1, m);
    head.style.opacity = k.toFixed(3);
    head.style.transform = `translateY(${(first * (1 - m) + 40 * (1 - k)).toFixed(1)}px) scale(${s.toFixed(4)})`;
    doors.forEach((d, i) => {
      const c = ease(clamp((p - .45 - i * .06) / .38));
      d.style.setProperty('--rise', `${((1 - c) * 120).toFixed(1)}px`); d.style.opacity = c.toFixed(3);   // composes with the hover tilt
    });
    if (sp !== target) raf = requestAnimationFrame(frame);
  }
  const kick = () => { if (!raf && on) raf = requestAnimationFrame(frame); };
  function update() { set(!reduce && !small.matches); if (on) { measure(); sp = -1; } kick(); }
  addEventListener('scroll', kick, { passive: true });
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(update, 150); });
  small.addEventListener && small.addEventListener('change', update);
  if (document.fonts) document.fonts.ready.then(() => on && (measure(), kick()));
  update();
})();
