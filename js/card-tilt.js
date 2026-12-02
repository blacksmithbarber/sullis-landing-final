/* 3D hover tilt for cards marked [data-tilt] (Home #products). The idea (a perspective tilt that follows the
   pointer) is inspired by the Uiverse card "cowardly-eagle-56" by 00Kubi; no code is copied from it.
   Pointer position in the card (−1..1) → rotateX/rotateY ±3°, smoothed (lerp .1, ~500ms back to rest), eases back on leave.
   Depth: the photo and the panel shift with the tilt (parallax), plus a soft glare that follows the pointer.
   Press: scale .98. Reduced motion or touch: no tilt (the links still work). */
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || matchMedia('(hover: none)').matches) return;
  document.querySelectorAll('[data-tilt]').forEach(card => {
    let tx = 0, ty = 0, x = 0, y = 0, raf = 0;
    const step = () => {
      x += (tx - x) * .1; y += (ty - y) * .1;
      card.style.setProperty('--tx', x.toFixed(4)); card.style.setProperty('--ty', y.toFixed(4));
      raf = Math.abs(tx - x) > .001 || Math.abs(ty - y) > .001 ? requestAnimationFrame(step) : 0;
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(step); };
    card.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      const r = card.getBoundingClientRect();
      tx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
      ty = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
      card.style.setProperty('--gx', `${e.clientX - r.left}px`); card.style.setProperty('--gy', `${e.clientY - r.top}px`);
      card.classList.add('is-tilting'); kick();
    });
    card.addEventListener('pointerleave', () => { tx = 0; ty = 0; card.classList.remove('is-tilting', 'is-pressed'); kick(); });
    card.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch') card.classList.add('is-pressed'); });
    addEventListener('pointerup', () => card.classList.remove('is-pressed'));
  });
})();
