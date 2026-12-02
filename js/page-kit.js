/* Shared helpers for the product pages (Venture / Studio): markup builders and the nav chat action. */
(() => {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const arrow = '<span class="pill__circle"><svg><use href="#i-arrow"/></svg></span>';
  const K = (window.PageKit = {
    esc,
    pill(label, href, cls = '', attrs = '') {
      return `<a class="pill ${cls}" href="${esc(href)}" ${attrs}>${arrow}<span class="pill__text"><span class="pill__label">${esc(label)}</span></span></a>`;
    },
    // kind: accent (page accent) | outline (dark) | line (light)
    cta(c, extra = '') {
      const cls = c.kind === 'outline' ? 'pill--outline' : c.kind === 'line' ? 'pill--line' : 'pill--accent';
      return K.pill(c.label, c.href, cls, extra);
    },
    link(label, href) { return `<a class="link-arrow" href="${esc(href)}">${esc(label)} <svg><use href="#i-arrow-long"/></svg></a>`; },
    check: '<svg class="pg-check" viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    // section header: eyebrow (dot + label + number), H2 with a muted second sentence, optional lead
    head(h, extra = '') {
      return `<header class="pg-head" data-mask ${extra}>
        <p class="eyebrow reveal"><span class="dot"></span>${esc(h.eyebrow)}${h.num ? ` <span class="num">${esc(h.num)}</span>` : ''}</p>
        <h2 class="h-display h2" data-split>${esc(h.title[0])} <span class="mute">${esc(h.title[1] || '')}</span></h2>
        ${h.lead ? `<p class="lede reveal" style="--d:.06s">${esc(h.lead)}</p>` : ''}
      </header>`;
    },
    win(title, caption, body, cls = '', attrs = '') {
      return `<div class="pg-win ${cls}" ${attrs}><div class="pg-win__bar"><i></i><i></i><i></i><strong>${esc(title)}</strong>${caption ? `<span class="pg-caption">${esc(caption)}</span>` : ''}</div>${body}</div>`;
    },
    // stagger children of [data-stagger] by 60ms (they carry .reveal)
    stagger(root = document) {
      root.querySelectorAll('[data-stagger]').forEach(g => [...g.children].forEach((c, i) => { c.classList.add('reveal'); c.style.setProperty('--d', (i * .06).toFixed(2) + 's'); }));
    },
    // nav chat button: per page action
    wireChat(action) {
      const btn = document.querySelector('[data-chat-action]');
      if (!btn) return;
      btn.addEventListener('click', e => {
        e.preventDefault();
        if (action === 'ask') {
          const input = document.getElementById('ask-input'); if (!input) return;
          const r = input.getBoundingClientRect();
          const visible = r.top > 80 && r.bottom < innerHeight;
          if (!visible) input.closest('section').scrollIntoView({ behavior: 'smooth', block: 'start' });
          setTimeout(() => input.focus({ preventScroll: true }), visible ? 0 : 650);
        } else {
          const t = document.getElementById(action); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    },
    onVisible(el, fn, threshold = .35) {
      const io = new IntersectionObserver(es => es.forEach(e => fn(e.isIntersecting)), { threshold });
      io.observe(el); return io;
    },
  });
})();
