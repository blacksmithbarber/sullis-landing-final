/* Sullis landing — interactions */
(() => {
  // safe on every page: a missing root just yields nothing
  const $ = (s, r = document) => (r ? r.querySelector(s) : null);
  const $$ = (s, r = document) => (r ? [...r.querySelectorAll(s)] : []);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile = () => innerWidth <= 900;

  /* ---------- smooth scroll (sybiosme-style, Lenis) ---------- */
  let lenis = null;
  if (window.Lenis && !reduce) {
    lenis = new Lenis({ lerp: .08, wheelMultiplier: .8, smoothWheel: true });   // slow, scrubbed (sybiosme-like)
    window.SullisLenis = lenis;                                          // shared with js/snap.js
    const raf = t => { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
  }
  const scrollToEl = (el) => {
    if (!el) return;
    if (lenis) lenis.scrollTo(el, { offset: -20 });
    else el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  };
  // "#id" links, and "/#id" links when we are already on the home page, scroll in place
  const onHome = /^\/(index\.html)?$/.test(location.pathname);
  $$('a[href^="#"], a[href^="/#"]').forEach(a => a.addEventListener('click', e => {
    if (a.matches('[data-open-contact], [data-close-contact], [data-focus-chat]')) return;
    let id = a.getAttribute('href');
    if (id.startsWith('/#')) { if (!onHome) return; id = id.slice(1); }
    if (id.length < 2) { e.preventDefault(); return; }
    const t = $(id);
    if (!t) return;
    e.preventDefault();
    closeMenu();
    scrollToEl(t);
  }));

  /* ---------- nav ---------- */
  const nav = $('#nav');
  const brand = $('#brand');
  // the logo sits outside the nav; mirror the nav's scroll/theme state onto it
  if (brand) new MutationObserver(() => ['is-scrolled', 'on-light'].forEach(c => brand.classList.toggle(c, nav.classList.contains(c)))).observe(nav, { attributes: true, attributeFilter: ['class'] });
  const scrim = $('[data-scrim]');
  let openPop = null;
  $$('.hdr-pop__link').forEach((a, i) => a.style.setProperty('--i', i));
  function closeMenu() {
    if (!openPop) return;
    $(`[data-pop-panel="${openPop}"]`).classList.remove('is-open');
    $(`[data-pop="${openPop}"]`).setAttribute('aria-expanded', 'false');
    scrim.classList.remove('is-on');
    openPop = null;
  }
  function openMenu(name) {
    closeMenu();
    openPop = name;
    $(`[data-pop-panel="${name}"]`).classList.add('is-open');
    $(`[data-pop="${name}"]`).setAttribute('aria-expanded', 'true');
    scrim.classList.add('is-on');
    nav.classList.remove('is-hidden');
    const first = $(`[data-pop-panel="${name}"] a`); first && first.focus({ preventScroll: true });
  }
  $$('[data-pop]').forEach(b => b.addEventListener('click', e => {
    e.stopPropagation();
    openPop === b.dataset.pop ? closeMenu() : openMenu(b.dataset.pop);
  }));
  $$('[data-pop-close]').forEach(b => b.addEventListener('click', closeMenu));
  scrim.addEventListener('click', closeMenu);

  /* modals: contact (book a demo) + story film */
  let openModal = null, lastFocus = null;
  function showModal(id) {
    closeMenu();
    const m = $('#' + id); lastFocus = document.activeElement;
    m.hidden = false; document.body.classList.add('has-modal'); if (lenis) lenis.stop();
    requestAnimationFrame(() => m.classList.add('is-open'));
    openModal = m;
    setTimeout(() => { const f = $('input, button.modal__x', m); f && f.focus({ preventScroll: true }); }, 60);
  }
  function hideModal() {
    if (!openModal) return;
    const m = openModal; openModal = null;
    m.classList.remove('is-open'); document.body.classList.remove('has-modal'); if (lenis) lenis.start();
    setTimeout(() => { m.hidden = true; }, 350);
    lastFocus && lastFocus.focus({ preventScroll: true });
  }
  $$('[data-open-contact]').forEach(b => b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); showModal('contact'); }));
  $$('[data-open-story]').forEach(b => b.addEventListener('click', () => showModal('story')));
  $$('[data-close-contact], [data-close-story]').forEach(b => b.addEventListener('click', e => {
    const href = b.getAttribute('href'); hideModal();
    if (href && href.startsWith('#')) { e.preventDefault(); setTimeout(() => scrollToEl($(href)), 380); }
  }));
  $$('.modal').forEach(m => m.addEventListener('click', e => { if (e.target === m) hideModal(); }));
  addEventListener('keydown', e => {
    if (e.key === 'Escape') { openModal ? hideModal() : closeMenu(); }
    if (e.key === 'Tab' && openModal) { // keep focus inside the dialog
      const f = $$('a[href], button:not([disabled]), input, select, textarea', openModal).filter(x => x.offsetParent);
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  });
  // demo form — no backend wired yet: validate, then show the confirmation state
  const demo = $('[data-demo-form]');
  if (demo) {
    const ta = $('textarea', demo), count = $('[data-count]', demo), err = $('[data-form-err]', demo);
    ta.addEventListener('input', () => { count.textContent = `${ta.value.length.toLocaleString('en')} / 4,000`; });
    demo.addEventListener('submit', e => {
      e.preventDefault();
      let ok = true;
      $$('input[required], textarea[required]', demo).forEach(i => {
        const bad = !i.checkValidity() || (i.tagName === 'TEXTAREA' && i.value.trim().length < 10);
        i.closest('.field').classList.toggle('is-bad', bad); if (bad) ok = false;
      });
      err.hidden = ok;
      if (ok) $('[data-form-done]', demo).hidden = false;
    });
  }

  // current-section highlight in the menu
  const menuLinks = $$('.hdr-pop__link');
  const spy = new IntersectionObserver(es => es.forEach(en => {
    if (!en.isIntersecting) return;
    menuLinks.forEach(l => l.classList.toggle('is-current', l.getAttribute('href').replace(/^\//, '') === '#' + en.target.id));
  }), { rootMargin: '-45% 0px -50% 0px' });
  menuLinks.forEach(l => {
    const h = l.getAttribute('href'), id = h.startsWith('/#') ? (onHome ? h.slice(1) : '') : h;
    const s = id.startsWith('#') && id.length > 1 ? $(id) : null; s && spy.observe(s);
  });
  let lastY = scrollY;
  const lightSections = $$('.section--light, .footer');
  // navbar theme = the colour actually under it: the [data-nav-theme] element at the navbar's height wins
  // (pinned scenes update their own data-nav-theme as their background changes), else the light-section fallback
  function navTheme(probe = 50) {
    let theme = null;
    document.querySelectorAll('[data-nav-theme]').forEach(el => { const r = el.getBoundingClientRect(); if (r.top < probe && r.bottom > probe) theme = el.dataset.navTheme; });
    if (theme === null) theme = lightSections.some(s => { const r = s.getBoundingClientRect(); return r.top < probe && r.bottom > probe; }) ? 'light' : 'dark';
    nav.classList.toggle('on-light', theme === 'light');
  }
  window.SullisNav = { update: () => navTheme() };
  // every section declares the colour under the navbar; sections that don't get it from their own background
  function autoThemes() {
    const lum = c => { const m = String(c).match(/[\d.]+/g); if (!m || (m[3] !== undefined && +m[3] < .5)) return null; return (0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]) / 255; };
    document.querySelectorAll('main section, body > section, footer').forEach(sec => {
      if (sec.hasAttribute('data-nav-theme') || (sec.parentElement && sec.parentElement.closest('section'))) return;
      const l = lum(getComputedStyle(sec).backgroundColor);
      sec.dataset.navTheme = l !== null && l > .6 ? 'light' : 'dark';
    });
    navTheme();
  }
  // the navbar-safe offset for every pinned / sticky block: navbar bottom + 24px
  function navSafe() { const b = nav ? nav.getBoundingClientRect().bottom : 76; document.documentElement.style.setProperty('--nav-safe', `${Math.round(b + 24)}px`); }
  navSafe(); autoThemes();
  addEventListener('resize', navSafe);
  if (document.fonts) document.fonts.ready.then(autoThemes);

  /* ---------- split headings ---------- */
  $$('[data-split]').forEach(h => {
    const inner = h.innerHTML;
    h.innerHTML = `<span class="split-line"><span>${inner}</span></span>`;
    h.classList.add('reveal-split');
  });

  /* ---------- reveal on enter ---------- */
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      const el = en.target;
      el.classList.add('is-in');
      if (el.classList.contains('reveal-split')) el.querySelector('.split-line').classList.add('is-in');
      if (el.hasAttribute('data-type-on-enter')) typeCard(el);
      if (el.hasAttribute('data-timeline')) el.classList.add('is-in');
      io.unobserve(el);
    });
  }, { threshold: .18, rootMargin: '0px 0px -6% 0px' });
  $$('.reveal, .reveal-split, [data-timeline], .rule').forEach(el => io.observe(el));
  // hero copy reveals right away
  requestAnimationFrame(() => setTimeout(() => {
    $$('#hero .reveal').forEach(el => el.classList.add('is-in'));
    $$('#hero .split-line').forEach(el => el.classList.add('is-in'));
  }, 120));

  /* ---------- S03 typed bubbles ---------- */
  function typeCard(card) {
    const items = $$('.typed', card);
    let delay = 500;
    items.forEach(p => {
      const text = p.dataset.text;
      if (reduce) { p.textContent = text; return; }
      setTimeout(() => {
        let i = 0;
        const caret = document.createElement('span'); caret.className = 'caret';
        p.textContent = ''; p.appendChild(caret);
        const tick = () => {
          i++;
          p.textContent = text.slice(0, i); p.appendChild(caret);
          if (i < text.length) setTimeout(tick, 18 + Math.random() * 30);
          else setTimeout(() => caret.remove(), 700);
        };
        tick();
      }, delay);
      delay += text.length * 32 + 450;
    });
  }
  // fill text for no-JS / prerender fallback
  $$('.typed').forEach(p => { p.setAttribute('aria-label', p.dataset.text); });

  /* ---------- Proof: vertical scroll moves the testimonials sideways ---------- */
  const hs = $('[data-hscroll]'), htrack = $('[data-htrack]');
  const hbar = $('[data-hbar]'), hcount = $('[data-hcount]');
  let hDist = 0;
  let hSafe = 0;
  const hSmall = () => innerWidth < 768;                               // phones: a normal swipe carousel, no pin
  function hLayout() {
    if (!hs) return;
    hs.classList.remove('proof-h--fit', 'proof-h--static', 'proof-h--tight');
    if (hSmall()) { hs.style.height = ''; hDist = 0; htrack.style.transform = ''; return; }
    // the pinned block starts below the navbar (navbar bottom + 24px) and always fits: the heading steps down,
    // and a card taller than the space left scrolls inside itself, never the page
    hSafe = Math.round(((nav && nav.getBoundingClientRect().bottom) || 76) + 24);
    hs.style.setProperty('--nav-safe', hSafe + 'px');
    const pin = hs.querySelector('.proof-h__pin'), vp = hs.querySelector('.proof-h__viewport');
    const tallest = () => Math.max(...[...htrack.children].map(c => c.scrollHeight));
    if (tallest() > vp.clientHeight) hs.classList.add('proof-h--fit');
    if (tallest() > vp.clientHeight) hs.classList.add('proof-h--tight');
    hDist = Math.max(0, htrack.scrollWidth - innerWidth);
    hs.style.height = (pin.offsetHeight + hDist) + 'px';
    hScrollable();
    hUpdate();
  }
  // a card that is taller than the row scrolls inside itself (Lenis lets the wheel through only then)
  function hScrollable() { $$('.quote', htrack).forEach(q => q.toggleAttribute('data-lenis-prevent', q.scrollHeight > q.clientHeight + 1)); }
  function hUpdate() {
    if (!hs || !hDist) return;
    const p = clamp((hSafe - hs.getBoundingClientRect().top) / hDist, 0, 1);
    htrack.style.transform = `translate3d(${(-p * hDist).toFixed(1)}px,0,0)`;
    if (hbar) hbar.style.setProperty('--hp', p.toFixed(3));
    if (hcount) {
      const cards = htrack.children.length;
      const n = String(Math.min(cards, 1 + Math.round(p * (cards - 1)))).padStart(2, '0');
      if (hcount.textContent !== n) hcount.textContent = n;
    }
  }
  // horizontal input (trackpad swipe, drag) moves the same pinned scroll: 1px sideways = 1px down
  const hScrollBy = dy => {
    const L2 = window.SullisLenis;
    if (L2) L2.scrollTo((L2.targetScroll ?? scrollY) + dy, { lerp: .12, force: true }); else scrollBy(0, dy);
  };
  if (hs) {
    hLayout();
    addEventListener('resize', hLayout);
    if (document.fonts) document.fonts.ready.then(hLayout);
    const vp = hs.querySelector('.proof-h__viewport');
    vp.addEventListener('wheel', e => {
      if (hSmall() || !hDist || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      const r = hs.getBoundingClientRect(), p = clamp((hSafe - r.top) / hDist, 0, 1);
      if ((p <= 0 && e.deltaX < 0) || (p >= 1 && e.deltaX > 0)) return;
      e.preventDefault(); hScrollBy(e.deltaX);
    }, { passive: false });
    let drag = null;
    vp.addEventListener('pointerdown', e => {
      if (hSmall() || !hDist || e.button !== 0 || e.pointerType === 'touch' || e.target.closest('button, a, .quote__more')) return;
      drag = { x: e.clientX, moved: 0, id: e.pointerId };
    });
    addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x; drag.x = e.clientX; drag.moved += Math.abs(dx);
      if (drag.moved > 4) { vp.classList.add('is-dragging'); hScrollBy(-dx); }
    });
    const end = () => { if (!drag) return; const moved = drag.moved; drag = null; vp.classList.remove('is-dragging');
      if (moved > 4) vp.addEventListener('click', ev => { ev.preventDefault(); ev.stopPropagation(); }, { capture: true, once: true }); };
    addEventListener('pointerup', end); addEventListener('pointercancel', end);
    // testimonials accordion: one open at a time; the others keep their own height
    const setOpen = (box, open) => {
      const btn = box.querySelector('.quote__toggle'), panel = box.querySelector('.quote__more');
      box.classList.toggle('is-open', open); btn.setAttribute('aria-expanded', String(open));
      if (open) panel.removeAttribute('inert'); else panel.setAttribute('inert', '');
    };
    $$('.quote__toggle', htrack).forEach(btn => btn.addEventListener('click', () => {
      const box = btn.closest('.quote__full'), open = btn.getAttribute('aria-expanded') !== 'true';
      $$('.quote__full.is-open', htrack).forEach(b => { if (b !== box) setOpen(b, false); });
      setOpen(box, open);
      setTimeout(hScrollable, 360);                                      // after the 320ms open/close
    }));
  }

  /* ---------- S03 compare slider ---------- */
  const tc = $('[data-compare]');
  if (tc) {
    const range = $('.tc__range', tc);
    let touched = false, anim = 0;
    const setPos = v => tc.style.setProperty('--pos', v + '%');
    range.addEventListener('input', () => { touched = true; cancelAnimationFrame(anim); setPos(range.value); });
    // a gentle hint the first time it comes into view
    new IntersectionObserver((es, o) => {
      if (!es[0].isIntersecting || reduce) return; o.disconnect();
      const keys = [[0, 50], [900, 68], [1900, 32], [2700, 50]], t0 = performance.now() + 900;
      const ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
      const step = now => {
        if (touched) return;
        const t = now - t0; if (t < 0) { anim = requestAnimationFrame(step); return; }
        let i = keys.findIndex(k => k[0] > t); if (i < 0) { setPos(50); range.value = 50; return; }
        const [ta, va] = keys[i - 1], [tb, vb] = keys[i], v = va + (vb - va) * ease((t - ta) / (tb - ta));
        setPos(v.toFixed(2)); range.value = v; anim = requestAnimationFrame(step);
      };
      anim = requestAnimationFrame(step);
    }, { threshold: .5 }).observe(tc);
  }

  /* ---------- S03b toggle ---------- */
  const seg = $('[data-seg]');
  const timeline = $('[data-timeline]');
  function setSeg(val) {
    seg.dataset.state = val; timeline.dataset.state = val;
    $$('button', seg).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.val === val)));
    const btn = $(`button[data-val="${val}"]`, seg);
    const thumb = $('.seg__thumb', seg);
    thumb.style.left = btn.offsetLeft + 'px'; thumb.style.width = btn.offsetWidth + 'px';
    $$('[data-takeaway]').forEach(t => t.classList.toggle('is-active', t.dataset.takeaway === val));
  }
  if (seg) {
    $$('button', seg).forEach(b => b.addEventListener('click', () => setSeg(b.dataset.val)));
    document.fonts && document.fonts.ready.then(() => setSeg(seg.dataset.state));
    setSeg('with');
    addEventListener('resize', () => setSeg(seg.dataset.state));
  }

  /* ---------- S04 chat demo ---------- */
  const chat = $('[data-chat]');
  const log = $('[data-chat-log]');
  const doing = $$('.doing__item');
  const script = [
    { cls: 'msg--you', label: 'You', html: 'A booking app for small clinics. Every clinic needs this.' },
    { cls: 'msg--ask', label: 'Copilot asks', html: 'Every clinic? That is a guess until a clinic tells you so. Which clinic manager have you spoken to, and what do they do about no-shows today?', step: 1 },
    { cls: 'msg--step', label: 'Your first step', html: 'Talk to 5 clinic managers this week. Here are the 4 questions to ask, and the answer that would prove you wrong.<div class="chips"><span class="chip">Interview plan</span><span class="chip">Rule: 3 of 5</span></div>', step: 3 },
  ];
  const wizSteps = $('.wizard__steps');
  function setDoing(n) {
    doing.forEach((d, i) => { d.classList.toggle('is-done', i < n); d.classList.toggle('is-active', i === n); });
    if (wizSteps) wizSteps.style.setProperty('--wiz', Math.min(1, n / (doing.length - 1)).toFixed(3));
    const gate = $('.wizard__gate'); if (gate) gate.classList.toggle('is-ready', n >= doing.length);
  }
  function addMsg(m, user) {
    const el = document.createElement('div');
    el.className = `msg ${m.cls}${user ? ' is-user' : ''}`;
    el.innerHTML = `<span class="label">${m.label}</span><div>${m.html}</div>`;
    log.appendChild(el);
    log.scrollTo({ top: log.scrollHeight, behavior: reduce ? 'auto' : 'smooth' });
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('is-shown')));
    return el;
  }
  function typingBubble() {
    const el = document.createElement('div');
    el.className = 'msg msg--ask is-shown';
    el.innerHTML = '<span class="label">Copilot</span><span class="typing"><i></i><i></i><i></i></span>';
    log.appendChild(el); log.scrollTo({ top: log.scrollHeight, behavior: 'smooth' }); return el;
  }
  const wait = ms => new Promise(r => setTimeout(r, reduce ? 0 : ms));
  let chatPlayed = false;
  async function playChat() {
    if (chatPlayed) return; chatPlayed = true;
    lockChat(true);
    setDoing(0);
    addMsg(script[0]); await wait(700); setDoing(1);
    let t = typingBubble(); await wait(1300); t.remove();
    addMsg(script[1]); setDoing(2); await wait(1600);
    t = typingBubble(); await wait(1200); t.remove();
    addMsg(script[2]); setDoing(3);
    lockChat(false);
  }
  function lockChat(on) {
    const i = $('#chat-input'), b = $('[data-chat-form] button');
    if (!i) return;
    i.disabled = on; b.disabled = on;
    i.placeholder = on ? 'Sullis is thinking…' : 'Answer the copilot, or describe your idea…';
  }
  if (chat) {
    new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { playChat(); o.disconnect(); } }, { threshold: .35 }).observe(chat);
    // the demo takes exactly one reply, then hands over to the product
    const form = $('[data-chat-form]'), done = $('[data-chat-done]');
    let used = false;
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const input = $('#chat-input'); const v = input.value.trim();
      if (!v || used) return;
      used = true;
      input.value = ''; input.disabled = true; $('button', form).disabled = true;
      const safe = v.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
      addMsg({ cls: 'msg--you', label: 'You', html: safe }, true);
      const t = typingBubble(); await wait(1100); t.remove();
      addMsg({ cls: 'msg--step', label: 'Saved to your gate', html: 'Noted as evidence to test, not a fact yet. Your success rule stays: <b>3 of 5</b> clinic managers name no-shows as a top cost.' });
      setDoing(4);
      await wait(500);
      form.hidden = true; done.hidden = false;
    });
    $('[data-focus-chat]').addEventListener('click', e => { e.preventDefault(); scrollToEl(chat); setTimeout(() => $('#chat-input').focus({ preventScroll: true }), 700); });
  }

  /* door liquid dots: now <sullis-pattern preset="liquid"> (js/pattern.js) */
  let px = 0, py = 0, cx = 0, cy = 0;                                  // pointer, for [data-follow] parallax
  addEventListener('pointermove', e => { px = e.clientX / innerWidth - .5; py = e.clientY / innerHeight - .5; }, { passive: true });
  const followers = $$('[data-follow]');
  $$('.pill').forEach(p => p.addEventListener('pointermove', e => {
    const r = p.getBoundingClientRect();
    p.style.setProperty('--mx', `${e.clientX - r.left}px`); p.style.setProperty('--my', `${e.clientY - r.top}px`);
  }));

  /* ---------- main loop ---------- */
  const parallax = $$('[data-parallax]');
  const closePhoto = $('[data-parallax-bg]');
  const closeSec = $('#close');

  function onScroll() {
    const y = scrollY;
    // nav hide/show + light theme
    lastY = y;
    const probe = 50;
    navTheme(probe);
    nav.classList.toggle('is-scrolled', y > 40);

    hUpdate();
    // hero parallax
    if (y < innerHeight * 1.2) parallax.forEach(el => { el.style.transform = `translate3d(0, ${y * parseFloat(el.dataset.parallax) * -1}px, 0)`; });
    // close photo parallax
    if (closeSec) {
      const r = closeSec.getBoundingClientRect();
      if (r.bottom > 0 && r.top < innerHeight) {
        const p = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
        closePhoto.style.transform = `translate3d(0, ${p * 70}px, 0) scale(1.02)`;
      }
    }
  }
  if (lenis) lenis.on('scroll', onScroll); else addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);

  function frame(time) {
    cx += (px - cx) * .04; cy += (py - cy) * .04;
    if (!reduce) followers.forEach(el => { const k = parseFloat(el.dataset.follow) * 1000; el.style.transform = `translate3d(${cx * k}px, ${cy * k}px, 0)`; });
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  onScroll();
})();

/* product switch: the clicked item takes the selected state at once, before the next page loads */
(() => {
  const sw = document.querySelector('[data-nav-switch]');
  if (!sw) return;
  sw.addEventListener('click', e => {
    const a = e.target.closest('.nav-switch__item');
    if (!a) return;
    sw.querySelectorAll('.nav-switch__item').forEach(x => x.removeAttribute('aria-current'));
    a.setAttribute('aria-current', 'page');
  });
  // back/forward cache: restore the state that matches this page
  addEventListener('pageshow', e => {
    if (!e.persisted) return;
    sw.querySelectorAll('.nav-switch__item').forEach(x => {
      const on = new URL(x.href).pathname === location.pathname;
      on ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current');
    });
  });
})();

/* trap chart: a dark pill sized to each praise label */
(() => {
  const texts = document.querySelectorAll('.trap-chart .tc-pt text');
  if (!texts.length) return;
  const NS = 'http://www.w3.org/2000/svg';
  const fit = () => texts.forEach(t => {
    let r = t.previousElementSibling;
    if (!r || !r.classList.contains('tc-pill')) { r = document.createElementNS(NS, 'rect'); r.setAttribute('class', 'tc-pill'); t.before(r); }
    const b = t.getBBox(), px = 10, py = 5, h = b.height + py * 2;
    r.setAttribute('x', b.x - px); r.setAttribute('y', b.y - py);
    r.setAttribute('width', b.width + px * 2); r.setAttribute('height', h); r.setAttribute('rx', h / 2);
  });
  fit();
  if (document.fonts) document.fonts.ready.then(fit);
})();

/* product switch glass: SVG refraction for Chromium (others keep the blur fallback) + pointer specular */
(() => {
  const sw = document.querySelector('[data-nav-switch]');
  if (!sw) return;
  const brands = (navigator.userAgentData && navigator.userAgentData.brands) || [];
  const chromium = brands.some(b => /Chromium|Google Chrome|Microsoft Edge/.test(b.brand));
  if (chromium && CSS.supports('backdrop-filter', 'blur(1px)')) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('width', '0'); svg.setAttribute('height', '0'); svg.setAttribute('aria-hidden', 'true');
    svg.style.position = 'absolute';
    svg.innerHTML = '<filter id="nav-glass" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">'
      + '<feTurbulence type="fractalNoise" baseFrequency="0.008 0.03" numOctaves="2" seed="7" result="n"/>'
      + '<feGaussianBlur in="n" stdDeviation="1.5" result="nb"/>'
      + '<feDisplacementMap in="SourceGraphic" in2="nb" scale="12" xChannelSelector="R" yChannelSelector="G"/></filter>';
    document.body.appendChild(svg);
    document.documentElement.classList.add('glass-refract');
  }
  sw.addEventListener('pointermove', e => {
    const r = sw.getBoundingClientRect();
    sw.style.setProperty('--mx', `${e.clientX - r.left}px`); sw.style.setProperty('--my', `${e.clientY - r.top}px`);
  });
})();

/* trap chart: replay the draw-in (reset every step instantly, then run it again) */
(() => {
  const fig = document.querySelector('[data-trap]'), btn = fig && fig.querySelector('[data-trap-replay]');
  if (!btn) return;
  btn.addEventListener('click', () => {
    fig.classList.add('was-in', 'is-replaying'); fig.classList.remove('is-in');
    void fig.offsetWidth;                                             // commit the reset frame
    requestAnimationFrame(() => { fig.classList.remove('is-replaying'); fig.classList.add('is-in'); });
  });
})();
