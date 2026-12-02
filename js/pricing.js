/* Sullis pricing UI — renders from window.SullisPricing (js/data/pricing.js).
   [data-pricing-home]   → home #pricing: the recommended Venture plan + the Studio call card
   [data-venture-plans]  → /venture/#plans: all plans, billing toggle, tokens, Studio band, FAQ */
(() => {
  const P = window.SullisPricing;
  if (!P) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fmt = n => P.symbol + Number(n).toLocaleString('en-US');
  const perMonth = (plan, billing) => (billing === 'annual' ? Math.round(plan.annual / 12) : plan.monthly);
  const tokens = plan => `${Number(plan.tokens).toLocaleString('en-US')} tokens / month`;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const recommended = () => P.plans.find(p => p.recommended) || P.plans[P.plans.length - 1];
  function note(plan, billing) {
    if (!plan.monthly && !plan.annual) return 'Free plan';
    return billing === 'annual' ? `billed ${fmt(plan.annual)} yearly` : 'billed monthly';
  }

  const check = '<svg class="pr-check" viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const arrow = '<span class="pill__circle"><svg><use href="#i-arrow"/></svg></span>';
  const pill = (cls, label, href) => `<a class="pill ${cls}" href="${esc(href)}">${arrow}<span class="pill__text"><span class="pill__label">${esc(label)}</span></span></a>`;
  const list = items => `<ul class="pr-list">${items.map(i => `<li>${check}<span>${esc(i)}</span></li>`).join('')}</ul>`;

  /* billing switch: role=radiogroup, arrow keys, announces through the price aria-live region */
  function billSwitch(id, value) {
    return `<div class="bill" role="radiogroup" aria-label="Billing period" data-bill="${id}">
      <span class="bill__thumb" aria-hidden="true"></span>
      <button type="button" role="radio" aria-checked="${value === 'monthly'}" tabindex="${value === 'monthly' ? 0 : -1}" data-val="monthly">Monthly</button>
      <button type="button" role="radio" aria-checked="${value === 'annual'}" tabindex="${value === 'annual' ? 0 : -1}" data-val="annual">Annual <em class="bill__save">${esc(P.annualChip)}</em></button>
    </div>`;
  }
  function wireSwitch(el, onChange) {
    const btns = [...el.querySelectorAll('button')], thumb = el.querySelector('.bill__thumb');
    const place = () => { const b = btns.find(x => x.getAttribute('aria-checked') === 'true'); thumb.style.left = b.offsetLeft + 'px'; thumb.style.width = b.offsetWidth + 'px'; };
    const set = (val, focus) => {
      btns.forEach(b => { const on = b.dataset.val === val; b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; if (on && focus) b.focus(); });
      place(); onChange(val);
    };
    btns.forEach((b, i) => {
      b.addEventListener('click', () => set(b.dataset.val));
      b.addEventListener('keydown', e => {
        if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
        e.preventDefault(); set(btns[(i + 1) % btns.length].dataset.val, true);
      });
    });
    place(); addEventListener('resize', place);
    if (document.fonts) document.fonts.ready.then(place);
  }

  /* number count, 400ms on the site's ease (cubic-bezier(.22,1,.36,1) ≈ ease-out-quint) */
  function countTo(el, to) {
    const from = Number(el.dataset.n || 0); el.dataset.n = to;
    if (reduce || from === to) { el.textContent = Number(to).toLocaleString('en-US'); return; }
    const t0 = performance.now(), ease = x => 1 - Math.pow(1 - x, 5);
    const step = now => {
      const k = Math.min(1, (now - t0) / 400);
      el.textContent = Math.round(from + (to - from) * ease(k)).toLocaleString('en-US');
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  const priceBlock = (plan, billing) => `
    <div class="pr-price" aria-live="polite">
      <p class="pr-price__amt h-display"><span class="pr-price__cur">${esc(P.symbol)}</span><b data-num data-n="${perMonth(plan, billing)}">${perMonth(plan, billing).toLocaleString('en-US')}</b><span class="pr-price__per">/ month</span></p>
      <p class="pr-price__note" data-note>${esc(note(plan, billing))}</p>
    </div>`;
  function updatePrice(scope, plan, billing) {
    countTo(scope.querySelector('[data-num]'), perMonth(plan, billing));
    const n = scope.querySelector('[data-note]'); n.textContent = note(plan, billing);
    n.classList.remove('swap'); void n.offsetWidth; n.classList.add('swap');
  }

  /* ---------- A) home #pricing ---------- */
  const home = document.querySelector('[data-pricing-home]');
  if (home) {
    const plan = recommended(), free = P.plans.find(p => !p.monthly && !p.annual);
    const others = P.plans.filter(p => p !== plan);
    const from = Math.min(...others.map(p => p.monthly));
    const S = P.studio;
    home.innerHTML = `
      <article class="pr-card pr-card--venture reveal">
        <div class="pr-card__top"><p class="label">Sullis Venture · for founders</p><span class="chip chip--ember">Most chosen</span></div>
        <h3 class="pr-card__name h-display">${esc(plan.name)}</h3>
        <p class="pr-card__desc">${esc(plan.description)}</p>
        <div class="pr-card__pricing">${priceBlock(plan, 'annual')}${billSwitch('home', 'annual')}</div>
        <p class="pr-tokens">${esc(tokens(plan))}</p>
        ${list(plan.includes)}
        <span class="grow"></span>
        <div class="pr-card__ctas">${pill('', plan.cta.label, plan.cta.href)}${free ? pill('pill--line', 'Start free', free.cta.href) : ''}</div>
        <p class="pr-card__more"><a class="link-arrow" href="${esc(P.urls.venturePlans)}">See all Venture plans <svg><use href="#i-arrow-long"/></svg></a><span>${esc(others.map(p => p.name).join(' and '))} plans from ${esc(fmt(from))}</span></p>
      </article>
      <article class="pr-card pr-card--studio reveal" style="--d:.1s">
        <div class="pr-card__top"><p class="label">${esc(S.eyebrow)}</p></div>
        <h3 class="pr-card__name h-display">${esc(S.title)}</h3>
        <p class="pr-card__desc">${esc(S.sub)}</p>
        ${list(S.includes)}
        <span class="grow"></span>
        <div class="pr-card__ctas">${pill('pill--studio', S.cta.label, S.cta.href)}</div>
        <p class="pr-card__note">${esc(S.note)}</p>
      </article>`;
    const card = home.querySelector('.pr-card--venture');
    wireSwitch(card.querySelector('[data-bill]'), val => updatePrice(card, plan, val));
  }

  /* ---------- B) Venture plans block: a configurator (plan rows + add-ons) with a sticky summary ---------- */
  const block = document.querySelector('[data-venture-plans]');
  if (block) {
    const S = P.studio;
    let studioLink = null; try { studioLink = block.dataset.studioLink ? JSON.parse(block.dataset.studioLink) : null; } catch (e) {}
    const state = { plan: (recommended() || P.plans[0]).id, annual: false, promo: '' };
    const planOf = id => P.plans.find(x => x.id === id);
    const tone = ['vpc-g--free', 'vpc-g--basic', 'vpc-g--pro'];
    block.innerHTML = `
      <div class="vp-head" data-mask>
        <p class="eyebrow"><span class="dot"></span>Plans${block.dataset.num ? ` <span class="num">${esc(block.dataset.num)}</span>` : ''}</p>
        <h2 class="h-display h2">Pay for research, <span class="mute">not seats.</span></h2>
        <p class="lede">Pick a plan, add what you need, and see the total before you sign in.</p>
      </div>
      <div class="vpc">
        <div class="vpc__list">
          <div class="vpc__plans" role="radiogroup" aria-label="Plan">
            ${P.plans.map((p, i) => `
            <article class="vpc-plan" data-plan="${esc(p.id)}">
              <div class="vpc-plan__panel ${tone[i] || tone[2]}">
                <div><h3 class="h-display">${esc(p.name)}</h3><p>${esc(p.description)}</p></div>
                <p class="vpc-plan__price"><span class="h-display">${esc(fmt(p.monthly))}</span><em>/ month</em></p>
                <span class="vpc-plan__tokens">${esc(tokens(p))}</span>
              </div>
              <div class="vpc-plan__body">
                ${list(p.includes)}
                <button type="button" class="vpc-switch" role="radio" aria-checked="false" data-pick="${esc(p.id)}"><span class="vpc-switch__track"><i></i></span><span>Select ${esc(p.name)}</span></button>
              </div>
            </article>`).join('')}
          </div>
          <div class="vpc-extra">
            <h3 class="h-display">How tokens work</h3>
            <div class="vpc-extra__cols">${P.tokens.map(t => `<div><p class="vpc-extra__t">${esc(t.title)}</p><p>${esc(t.text)}</p></div>`).join('')}</div>
          </div>
          <div class="vpc-extra">
            <h3 class="h-display">Add-ons</h3>
            <div class="vpc-addon">
              <div><p class="vpc-extra__t">Annual billing <em class="bill__save">${esc(P.annualChip)}</em></p><p>Billed once a year. Same plan, lower monthly cost.</p></div>
              <button type="button" class="vpc-toggle" role="switch" aria-checked="false" aria-label="Annual billing" data-annual></button>
            </div>
            <div class="vpc-addon is-off" aria-disabled="true">
              <!-- TODO(confirm): top-up pack size and price; enable the counter once confirmed -->
              <div><p class="vpc-extra__t">Token top-up packs</p><p>Extra tokens on top of your allowance. Price to confirm.</p></div>
              <div class="vpc-count" aria-label="Top-up packs (coming soon)"><button type="button" disabled>−</button><b>0</b><button type="button" disabled>+</button></div>
            </div>
          </div>
          ${studioLink ? `<p class="vp-pagelink"><a class="link-arrow" href="${esc(studioLink.href)}">${esc(studioLink.label)} <svg><use href="#i-arrow-long"/></svg></a></p>` : ''}
        </div>
        <aside class="vpc-sum" aria-label="Summary">
          <button type="button" class="vpc-sum__bar" aria-expanded="false" data-sum-toggle><span>Total</span><b data-sum-bar>—</b><span class="vpc-sum__chev" aria-hidden="true"></span></button>
          <div class="vpc-sum__in">
            <p class="vpc-sum__title">Summary</p>
            <div class="vpc-sum__tile" data-sum-tile></div>
            <ul class="vpc-sum__lines" data-sum-lines></ul>
            <div class="vpc-sum__promo"><button type="button" class="vpc-sum__link" data-promo-open>Add a promo code</button>
              <form class="vpc-sum__promoform" data-promo-form hidden><label class="sr-only" for="vpc-promo">Promo code</label><input id="vpc-promo" type="text" autocomplete="off" placeholder="Promo code"><button type="submit">Apply</button></form>
              <p class="vpc-sum__promomsg" data-promo-msg aria-live="polite"></p></div>
            <div class="vpc-sum__total" aria-live="polite"><span>Total</span><p class="h-display"><span>${esc(P.symbol)}</span><b data-num data-n="0">0</b><em>/ month</em></p><small data-sum-note></small></div>
            <a class="pill pill--ink vpc-sum__cta" data-sum-cta href="#"><span class="pill__circle"><svg><use href="#i-arrow"/></svg></span><span class="pill__text"><span class="pill__label" data-sum-cta-label></span></span></a>
            <!-- TODO(confirm): "Export any time" -->
            <ul class="vpc-sum__trust"><li>${check}Your data stays yours</li><li>${check}Export any time</li><li>${check}Cancel any time</li></ul>
          </div>
        </aside>
      </div>
      <p class="vp-manage">Already have an account? <a href="${esc(P.urls.manage)}">Manage plans in settings.</a></p>
      <div class="vp-faq">
        <h3 class="h-display">Questions</h3>
        ${P.faq.map(f => `<details class="vp-faq__item"><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('')}
      </div>`;
    const $b = sel => block.querySelector(sel);
    function update() {
      const plan = planOf(state.plan), paid = !!(plan.monthly || plan.annual), annual = state.annual && paid;
      block.querySelectorAll('.vpc-plan').forEach(el => { const on = el.dataset.plan === state.plan; el.classList.toggle('is-on', on); el.querySelector('[data-pick]').setAttribute('aria-checked', String(on)); });
      $b('[data-annual]').setAttribute('aria-checked', String(state.annual));
      const i = P.plans.indexOf(plan);
      $b('[data-sum-tile]').innerHTML = `<span class="vpc-g ${tone[i] || tone[2]}"><b>${esc(plan.name)}</b><em>${esc(plan.forLabel)}</em></span>`;
      $b('[data-sum-lines]').innerHTML = [
        `<li><span>${esc(plan.name)} plan</span><b>${paid ? esc(fmt(perMonth(plan, annual ? 'annual' : 'monthly'))) + ' / mo' : 'Free'}</b></li>`,
        `<li><span>${esc(tokens(plan))}</span><b>Included</b></li>`,
        `<li><span>${esc(plan.includes.slice(1).join(' · '))}</span><b>Included</b></li>`,
        `<li><span>Billing</span><b>${state.annual ? (paid ? `Annual · ${esc(P.annualChip)}` : 'Annual · n/a on Free') : 'Monthly'}</b></li>`,
        state.promo ? `<li><span>Promo ${esc(state.promo)}</span><b>Applied at checkout</b></li>` : '',
      ].join('');
      const total = perMonth(plan, annual ? 'annual' : 'monthly');
      countTo($b('[data-num]'), total);
      $b('[data-sum-bar]').textContent = `${fmt(total)} / mo`;
      $b('[data-sum-note]').textContent = note(plan, annual ? 'annual' : 'monthly');
      $b('[data-sum-cta]').setAttribute('href', plan.cta.href);
      $b('[data-sum-cta-label]').textContent = paid ? `Subscribe to ${plan.name}` : 'Start free';
    }
    block.querySelectorAll('[data-pick]').forEach(btn => btn.addEventListener('click', () => { state.plan = btn.dataset.pick; update(); }));
    block.querySelectorAll('.vpc-plan__panel').forEach(panel => panel.addEventListener('click', () => { state.plan = panel.closest('.vpc-plan').dataset.plan; update(); }));
    const rg = $b('.vpc__plans');
    rg.addEventListener('keydown', e => {
      if (!['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return; e.preventDefault();
      const ids = P.plans.map(x => x.id), k = ids.indexOf(state.plan) + (e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : -1);
      state.plan = ids[(k + ids.length) % ids.length]; update(); block.querySelector(`[data-pick="${state.plan}"]`).focus();
    });
    $b('[data-annual]').addEventListener('click', () => { state.annual = !state.annual; update(); });
    $b('[data-promo-open]').addEventListener('click', e => { e.currentTarget.hidden = true; const f = $b('[data-promo-form]'); f.hidden = false; f.querySelector('input').focus(); });
    $b('[data-promo-form]').addEventListener('submit', e => { e.preventDefault(); const v = e.currentTarget.querySelector('input').value.trim().toUpperCase(); state.promo = v; $b('[data-promo-msg]').textContent = v ? 'Saved. It is checked when you sign in.' : ''; update(); });
    const sum = $b('.vpc-sum'), sumBtn = $b('[data-sum-toggle]');
    // pin the summary only when it fits below the navbar; otherwise it scrolls with the page
    const fitSum = () => {
      sum.classList.remove('is-static');
      if (innerWidth < 1024) return;
      const safe = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nav-safe')) || 100;
      if (sum.offsetHeight > innerHeight - safe - 16) sum.classList.add('is-static');
    };
    fitSum(); addEventListener('resize', fitSum); if (document.fonts) document.fonts.ready.then(fitSum);
    // below 1024px the summary is a bottom bar, shown only while the plans block is on screen
    if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => sum.classList.toggle('is-live', e.isIntersecting), { rootMargin: '0px 0px -30% 0px' }).observe($b('.vpc'));
    sumBtn.addEventListener('click', () => { const open = !sum.classList.contains('is-open'); sum.classList.toggle('is-open', open); sumBtn.setAttribute('aria-expanded', String(open)); });
    update();

    // SEO: Product / Offer structured data for the Venture plans, from the same data
    const ld = {
      '@context': 'https://schema.org', '@type': 'Product', name: 'Sullis Venture',
      description: 'Venture research platform: sourced evidence and a monthly token allowance across venture apps.',
      brand: { '@type': 'Brand', name: 'Sullis' },
      offers: P.plans.map(p => ({
        '@type': 'Offer', name: `Sullis Venture ${p.name}`, price: String(p.monthly), priceCurrency: P.currency,
        url: p.cta.href, description: `${p.description} ${tokens(p)}.`,
        ...(p.monthly ? { priceSpecification: [
          { '@type': 'UnitPriceSpecification', price: p.monthly, priceCurrency: P.currency, billingDuration: 'P1M', unitText: 'MONTH' },
          { '@type': 'UnitPriceSpecification', price: p.annual, priceCurrency: P.currency, billingDuration: 'P1Y', unitText: 'YEAR' },
        ] } : {}),
      })),
    };
    const s = document.createElement('script'); s.type = 'application/ld+json'; s.textContent = JSON.stringify(ld);
    document.head.appendChild(s);

    // /venture/#plans opens on the plans
    if (location.hash === '#plans') requestAnimationFrame(() => block.scrollIntoView({ block: 'start' }));
  }
})();
