/* Sullis Venture page — renders every section from window.VenturePage and wires interactions.
   Plans (#plans) are rendered by js/pricing.js from js/data/pricing.js. */
(() => {
  const D = window.VenturePage, K = window.PageKit, main = document.querySelector('[data-page="venture"]');
  if (!D || !K || !main) return;
  const { esc } = K;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------- markup ---------------- */
  const hero = `
  <section class="pg-hero" id="ask-hero">
    <div class="pg-wrap pg-grid">
      <div class="pg-hero__copy" data-mask>
        <p class="eyebrow reveal"><span class="dot"></span>${esc(D.hero.eyebrow[0])} <span class="num-lite">${esc(D.hero.eyebrow[1])}</span></p>
        <h1 class="h-display">
          <span class="split-line"><span style="--d:.1s">${esc(D.hero.title[0])}</span></span>
          <span class="split-line"><span class="mute" style="--d:.18s">${esc(D.hero.title[1])}</span></span>
        </h1>
        <p class="lede reveal" style="--d:.3s">${esc(D.hero.lead)}</p>
        <div class="pg-hero__ctas reveal" style="--d:.38s">${D.hero.ctas.map(c => K.cta(c)).join('')}</div>
      </div>
      <div class="pg-hero__aside reveal" style="--d:.24s">
        <div class="pg-win ask" id="ask" data-mask>
          <div class="ask__head"><span class="dot"></span><strong>${esc(D.ask.title)}</strong><span class="pg-caption">${esc(D.ask.caption)}</span></div>
          <div class="ask__inner">
            <form class="ask__form" data-ask-form>
              <label class="sr-only" for="ask-input">Describe your idea</label>
              <input id="ask-input" type="text" autocomplete="off" maxlength="140" placeholder="${esc(D.ask.placeholder)}">
              <button type="submit">Ask</button>
            </form>
            <div class="pg-chips ask__chips">${D.ask.examples.map((e, i) => `<button type="button" aria-pressed="false" data-ex="${i}">${esc(e.chip)}</button>`).join('')}</div>
            <div class="ask__reply" aria-live="polite">
              <div class="ask__steps" role="group" aria-label="Reply steps">${D.ask.steps.map((t, i) => `<button type="button" class="ask__seg" data-step="${i}" aria-label="Step ${i + 1}: ${esc(t)}"><i></i></button>`).join('')}</div>
              <div data-ask-card></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>`;

  const M = D.moments;
  const moments = `
  <section class="pg-sec" id="moments">
    <div class="pg-wrap">
      ${K.head(M)}
      <div class="pg-body">
        <figure class="moments__photo reveal" style="margin:0"><img src="${esc(M.photo.src)}" alt="${esc(M.photo.alt)}" loading="lazy" width="1280" height="960"></figure>
        <div class="moments__cards" data-stagger data-moments>
          ${M.cards.map((c, i) => `<article class="pg-card moment${i === 0 ? ' is-on' : ''}" data-mask><span class="pg-tag">${esc(c.n)}</span><h3>${esc(c.title)}</h3><p>${esc(c.text)}</p><span class="moment__bar"><i></i></span></article>`).join('')}
        </div>
      </div>
    </div>
  </section>`;

  const R = D.route;
  const route = `
  <section class="pg-sec" id="route" style="padding-bottom:120px">
    <div class="pg-wrap">${K.head(R)}</div>
    <div class="route__pin" data-route-pin data-snap-points="0.06,0.5,0.94">
      <div class="route__sticky">
        <div class="pg-wrap pg-grid route__grid">
          <div class="route__ladder">
            <ul class="route__labels">${R.stages.map((s, i) => `<li data-stage="${i}"><span><b>${esc(s.n)}</b>${esc(s.name)}</span><span>${esc(s.q)}</span></li>`).join('')}</ul>
            <canvas data-halftone="route-ladder" aria-hidden="true"></canvas>
          </div>
          <article class="pg-card route__detail" data-mask aria-live="polite"><div data-route-detail></div></article>
        </div>
      </div>
    </div>
    <div class="pg-wrap route__after">
      <div class="pg-card sort reveal" data-mask>
        <span class="pg-tag" style="color:var(--snow-50)">${esc(R.sort.title)}</span>
        <p class="sort__q">${esc(R.sort.prompt)}</p>
        <div class="pg-chips">${R.sort.claims.map((c, i) => `<button type="button" data-claim="${i}">${esc(c.text)}</button>`).join('')}</div>
        <p class="sort__verdict" data-verdict aria-live="polite"></p>
      </div>
      <div class="outcomes reveal" style="--d:.06s" data-mask>
        <p class="pg-caption">${esc(R.outcomes.label)}</p>
        <div class="pg-chips">${R.outcomes.chips.map(c => `<span class="pg-chip">${esc(c)}</span>`).join('')}</div>
        <p>${esc(R.outcomes.line)}</p>
      </div>
    </div>
  </section>`;

  const RC = D.record;
  const record = `
  <section class="pg-sec pg-sec--light" id="record">
    <div class="pg-wrap">
      ${K.head(RC)}
      <div class="pg-body reveal">
        ${K.win(RC.window, RC.caption, `
          <div class="record__rail" role="tablist" aria-label="Outputs">${RC.outputs.map((o, i) => `<button type="button" role="tab" aria-selected="${i === 0}" data-out="${i}"><strong>${esc(o.name)}</strong><em>${esc(o.stage)}</em></button>`).join('')}</div>
          <div class="record__main" role="tabpanel" data-record-main></div>`, 'record', 'data-mask')}
      </div>
    </div>
  </section>`;

  const KY = D.keys;
  const keys = `
  <section class="pg-sec" id="keys">
    <div class="pg-wrap">
      ${K.head(KY)}
      <div class="pg-body pg-grid keys" data-stagger>
        <div class="pg-card keys__act" data-mask>
          <h3>${esc(KY.activityTitle)}</h3>
          ${KY.activity.map(a => `<div class="krow" data-state="${esc(a.state)}"><span class="pg-tag">${esc(a.tag)}</span><p>${esc(a.text)}</p></div>`).join('')}
        </div>
        <div class="pg-card keys__data" data-mask>
          <h3>${esc(KY.dataTitle)}</h3>
          ${KY.data.map((x, i) => `<div class="kdata${x.locked ? '' : ' kdata--share'}"><div><strong>${esc(x.name)}</strong><span>${esc(x.text)}</span></div>${x.locked ? '<span class="kdata__lock">Locked</span>' : `<div class="kshare"><span class="kshare__hint" aria-hidden="true">Try it</span><span class="kshare__ring" aria-hidden="true">${Array.from({ length: 14 }, (_, k) => `<i style="--a:${(k / 14 * 360).toFixed(1)}deg"></i>`).join('')}</span><button type="button" class="ktoggle" role="switch" aria-checked="false" aria-label="${esc(x.name)}" data-toggle="${i}"></button></div><p class="kshare__chip" aria-live="polite"><span class="dot"></span>1 lesson shared · withdraw any time</p>`}</div>`).join('')}
        </div>
      </div>
    </div>
  </section>`;

  const J = D.join;
  const join = `
  <section class="pg-sec" id="join">
    <div class="pg-wrap">
      ${K.head(J)}
      <div class="pg-body">
        <div class="cards-4" data-stagger>
          ${J.steps.map(s => `<article class="pg-card" data-mask><div class="ht-tile"><canvas data-halftone="${esc(s.scene)}" aria-hidden="true"></canvas></div><span class="pg-tag">${esc(s.tag)}</span><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p></article>`).join('')}
        </div>
        <div class="studio-band reveal" data-mask>
          <sullis-pattern class="studio-band__dots" preset="liquid" color="snow" opacity=".22" speed=".03" interactive pointer-target=".studio-band" aria-hidden="true"></sullis-pattern>
          <p>${esc(J.strip)}</p>
          <a class="studio-band__btn" href="${esc(J.link.href)}">${esc(J.link.label)} <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></a>
        </div>
      </div>
    </div>
  </section>`;

  const P = D.plans;
  const plans = `
  <section class="vp" id="plans">
    <div class="wrap" data-venture-plans data-num="${esc(P.num)}" data-studio-link='${esc(JSON.stringify(P.link))}'></div>
  </section>`;

  const faq = D.faq.show ? '' /* hidden: no confirmed answers yet (see js/data/venture-page.js) */ : '';

  const C = D.cta;
  const final = `
  <section class="pg-sec pg-final" id="start">
    <div class="pg-wrap">
      <div class="hero__badge glass glass--pill reveal"><span class="dot"></span>${esc(C.eyebrow)}</div>
      <h2 class="h-display" data-split data-mask>${esc(C.title)}</h2>
      <div class="reveal">${K.cta({ ...C.button, kind: 'accent' })}</div>
    </div>
  </section>`;

  main.innerHTML = hero + moments + route + record + keys + join + plans + faq + final;
  K.stagger(main);
  setTimeout(() => main.querySelectorAll('.pg-hero .split-line').forEach(e => e.classList.add('is-in')), 120);

  /* ---------------- V1 Ask Sullis ---------------- */
  const card = main.querySelector('[data-ask-card]'), segs = [...main.querySelectorAll('.ask__seg')];
  const stepsBox = main.querySelector('.ask__steps'), askWin = main.querySelector('#ask');
  const chips = [...main.querySelectorAll('[data-ex]')], input = main.querySelector('#ask-input');
  let ex = D.ask.examples[0], step = 0, timer = 0, startedAt = 0, dur = 0, left = 0, paused = false, hold = 0, played = false;
  const words = t => String(t).trim().split(/\s+/).filter(Boolean).length;
  function bodyOf(e, i) {
    if (i === 0) return `<p>${esc(e.asks)}</p>`;
    if (i === 1) return `<div class="ask__ladder">${D.ask.ladder.map((l, k) => `<span class="${k === e.have ? 'is-on' : k < e.have ? 'is-past' : ''}">${esc(l)}</span>`).join('')}</div>`;
    if (i === 2) return `<p>${esc(e.next)}</p>`;
    return `<div class="ask__gate"><b>${esc(e.gate[0])}</b><strong>“${esc(e.gate[1])}”</strong></div>`;
  }
  const textOf = (e, i) => [D.ask.steps[i], i === 0 ? e.asks : i === 1 ? D.ask.ladder.join(' ') : i === 2 ? e.next : e.gate.join(' ')].join(' ');
  const timeOf = (e, i) => Math.max(4000, 1200 + 55 * words(textOf(e, i)));       // reading time per step
  function render(i) {
    segs.forEach((b, k) => { b.classList.toggle('is-done', k < i); b.classList.toggle('is-on', k === i); b.setAttribute('aria-current', k === i ? 'step' : 'false'); });
    card.innerHTML = `<div class="ask__card"><span class="pg-tag">${esc(D.ask.steps[i])}</span>${bodyOf(ex, i)}</div>`;
  }
  function schedule(ms) { clearTimeout(timer); startedAt = performance.now(); left = ms; timer = setTimeout(advance, ms); }
  function go(i) {
    step = i; render(i); dur = timeOf(ex, i);
    stepsBox.style.setProperty('--dur', `${dur}ms`);
    segs[i].querySelector('i').style.animation = 'none'; void segs[i].offsetWidth; segs[i].querySelector('i').style.animation = '';
    if (!paused) schedule(dur); else left = dur;
  }
  function advance() {
    if (step < 3) return go(step + 1);
    segs[3].classList.add('is-done');                                              // after the last step: hold 2s, then loop
    timer = setTimeout(() => go(0), 2000);
  }
  function pause(on) {
    if (reduce || on === paused) return; paused = on; stepsBox.classList.toggle('is-paused', on);
    if (on) { clearTimeout(timer); left = Math.max(0, left - (performance.now() - startedAt)); }
    else if (played) schedule(left || dur);
  }
  function play(e) { ex = e; played = true; clearTimeout(hold); if (reduce) return renderAll(); go(0); }
  function renderAll() {                                                           // reduced motion: all four steps, stacked
    segs.forEach(b => b.classList.add('is-done'));
    card.innerHTML = D.ask.steps.map((t, i) => `<div class="ask__card ask__card--stack"><span class="pg-tag">${esc(t)}</span>${bodyOf(ex, i)}</div>`).join('');
  }
  segs.forEach((b, i) => b.addEventListener('click', () => {                        // jump, then pause autoplay for 10s
    if (reduce) return; played = true; pause(true); go(i);
    clearTimeout(hold); hold = setTimeout(() => pause(false), 10000);
  }));
  askWin.addEventListener('pointerenter', () => pause(true)); askWin.addEventListener('pointerleave', () => pause(false));
  askWin.addEventListener('focusin', () => pause(true)); askWin.addEventListener('focusout', e => { if (!askWin.contains(e.relatedTarget)) pause(false); });
  document.addEventListener('visibilitychange', () => pause(document.hidden));
  function pick(idx) {
    chips.forEach((c, k) => c.setAttribute('aria-pressed', String(k === idx)));
    input.value = D.ask.examples[idx].idea;
    play(D.ask.examples[idx]);
  }
  chips.forEach((c, i) => c.addEventListener('click', () => pick(i)));
  main.querySelector('[data-ask-form]').addEventListener('submit', e => {
    e.preventDefault();
    const v = input.value.trim(); if (!v) { input.focus(); return; }
    const hit = D.ask.examples.findIndex(x => x.idea.toLowerCase() === v.toLowerCase());
    if (hit >= 0) return pick(hit);
    chips.forEach(c => c.setAttribute('aria-pressed', 'false'));
    play(D.ask.custom);
  });
  input.value = ex.idea; chips[0].setAttribute('aria-pressed', 'true');
  if (reduce) renderAll(); else { render(0); setTimeout(() => { if (!played) play(ex); }, 1200); }
  K.wireChat('ask');

  /* ---------------- V2 moments: one active card, 6s each ---------------- */
  const mCards = [...main.querySelectorAll('.moment')];
  let mi = 0, mt = 0;
  const mStep = () => { mCards.forEach((c, k) => c.classList.toggle('is-on', k === mi)); mi = (mi + 1) % mCards.length; mt = setTimeout(mStep, 6000); };
  if (!reduce) K.onVisible(main.querySelector('[data-moments]'), on => { clearTimeout(mt); if (on) mStep(); });

  /* ---------------- V3 route: pinned, scroll picks the stage ---------------- */
  const pin = main.querySelector('[data-route-pin]'), labels = [...main.querySelectorAll('.route__labels li')];
  const detail = main.querySelector('[data-route-detail]');
  const ladderScene = window.SullisHalftone && window.SullisHalftone.scenes['route-ladder'];
  let active = -1;
  function setStage(i) {
    if (i === active) return; active = i;
    labels.forEach((l, k) => { l.classList.toggle('is-on', k === i); l.classList.toggle('is-past', k < i); });
    if (ladderScene) ladderScene.state.active = i;
    const s = R.stages[i];
    detail.innerHTML = `<div data-swap><span class="pg-tag">Stage ${esc(s.n)} · ${esc(s.name)}</span><h3>${esc(s.q)}</h3>
      <dl class="route__kv"><div><dt>Suggested test</dt><dd>${esc(s.test)}</dd></div><div><dt>Watch for</dt><dd>${esc(s.watch)}</dd></div><div><dt>Gate needs</dt><dd>${esc(s.needs)}</dd></div></dl></div>`;
  }
  setStage(1);
  // pin only when the block fits below the navbar; otherwise it scrolls normally
  const sticky = pin.querySelector('.route__sticky');
  const fitPin = () => {
    pin.classList.remove('is-static');
    const safe = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nav-safe')) || 100;
    const inner = sticky.firstElementChild;
    if (innerWidth <= 1080 || inner.offsetHeight > innerHeight - safe - 8) pin.classList.add('is-static');
  };
  fitPin(); addEventListener('resize', fitPin);
  const routeScroll = () => {
    if (innerWidth <= 1080 || pin.classList.contains('is-static')) return;
    const safe = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nav-safe')) || 100;
    const r = pin.getBoundingClientRect(), total = r.height - (innerHeight - safe);
    const p = Math.min(1, Math.max(0, (safe - r.top) / Math.max(1, total)));
    setStage(Math.min(R.stages.length - 1, Math.floor(p * R.stages.length)));
  };
  addEventListener('scroll', routeScroll, { passive: true });
  // on narrow screens (no pin) the labels are tappable
  labels.forEach((l, k) => l.addEventListener('click', () => setStage(k)));

  // sort the claims
  const verdict = main.querySelector('[data-verdict]');
  main.querySelectorAll('[data-claim]').forEach(b => b.addEventListener('click', () => {
    const c = R.sort.claims[+b.dataset.claim];
    main.querySelectorAll('[data-claim]').forEach(x => x.classList.remove('is-picked'));
    b.classList.add('is-picked');
    if (c.correct) b.classList.add('is-correct');
    verdict.textContent = c.verdict; verdict.classList.toggle('is-correct', !!c.correct);
  }));

  /* ---------------- V4 record ---------------- */
  const rMain = main.querySelector('[data-record-main]'), tabs = [...main.querySelectorAll('[data-out]')];
  const dotMeter = (v, max = 5) => `<span class="dmeter" aria-label="${v} of ${max}">${Array.from({ length: max }, (_, k) => `<i class="${k < v ? 'is-on' : ''}"></i>`).join('')}</span>`;
  function view(o) {
    if (o.view === 'map') return `<div class="rmap"><span class="rmap__ax" style="left:calc(50% + 10px);top:14px">${esc(o.axes[0])}</span><span class="rmap__ax" style="right:18px;top:calc(50% + 10px)">${esc(o.axes[1])}</span>
      ${o.points.map(p => `<span class="rmap__pt${p.risk ? ' is-risk' : ''}" style="left:${p.x * 100}%;top:${p.y * 100}%;--s:${(8 + p.n * 3)}px"><i></i>${esc(p.t)}<em>${p.n} evidence</em></span>`).join('')}</div>`;
    if (o.view === 'flow') {
      const C = 2 * Math.PI * 26, f = o.rule.done / o.rule.of;
      return `<div class="rflow"><ol class="rflow__steps">${o.items.map((x, i) => `<li><span class="rflow__n">${i + 1}</span><span>${esc(x)}</span></li>`).join('')}</ol>
        <figure class="rflow__ring"><svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="26" class="bg"/><circle cx="32" cy="32" r="26" class="fg" style="stroke-dasharray:${C.toFixed(1)};--off:${(C * (1 - f)).toFixed(1)}"/></svg>
        <figcaption><b>${o.rule.done} of ${o.rule.of}</b><span>${esc(o.rule.label)}</span></figcaption></figure></div>`;
    }
    if (o.view === 'position') return `<div class="rpos"><div class="rpos__chart"><span class="rpos__ax rpos__ax--x">${esc(o.axes[0])}</span><span class="rpos__ax rpos__ax--y">${esc(o.axes[1])}</span>
        ${o.points.map(p => `<span class="rpos__pt${p.us ? ' is-us' : ''}" style="left:calc(6% + ${(p.x * 70).toFixed(1)}%);bottom:calc(10% + ${(p.y * 68).toFixed(1)}%)"><i></i>${esc(p.t)}</span>`).join('')}</div>
        <table class="rrows rrows--compact"><tbody>${o.rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    if (o.view === 'slots') return `<div class="rslots"><p class="rslots__rule">${esc(o.rule)}</p>
        <div class="rslots__bar" style="--n:${o.slots}">${Array.from({ length: o.slots }, (_, k) => `<i class="${k < o.filled.length ? (o.filled[k] ? 'is-yes' : 'is-no') : ''}" style="--k:${k}"></i>`).join('')}
        <span class="rslots__line" style="left:calc(${(o.threshold / o.slots) * 100}% - 1px)"><em>Threshold ${o.threshold}</em></span></div>
        <p class="rslots__legend"><span><i class="is-yes"></i>Described the pain</span><span><i class="is-no"></i>Did not</span><span><i></i>Not yet</span></p>
        <dl class="rkv rkv--compact">${o.kv.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl></div>`;
    if (o.view === 'waterfall') {                                                   // price → cost to serve (floating) → margin
      let level = 0;
      return `<div class="rfall">${o.steps.map(([k, v, h], i) => {
        let bottom = 0, height = h;
        if (i === 0) level = h; else if (h < 0) { bottom = level + h; height = -h; level += h; }
        return `<div class="rfall__col"><div class="rfall__track"><span class="rfall__bar${h < 0 ? ' is-cost' : ''}" style="bottom:${(bottom * 100).toFixed(1)}%;height:${(height * 100).toFixed(1)}%;--k:${i}"></span></div><b>${esc(k)}</b><span>${esc(v)}</span></div>`;
      }).join('')}</div>`;
    }
    if (o.view === 'score') return `<div class="rscore"><table class="rscore__t"><tbody>${o.criteria.map(([t, v, src]) => `<tr><td>${esc(t)}</td><td>${dotMeter(v)}</td><td>${esc(src)}</td></tr>`).join('')}</tbody></table>
        <div class="pg-chips rscore__out">${o.outcomes.map(c => `<span class="pg-chip${c === o.outcome ? ' is-on' : ''}">${esc(c)}</span>`).join('')}</div></div>`;
    if (o.view === 'doc') return `<div class="rdoc"><div class="rdoc__page"><p class="rdoc__title">${esc(o.title)}</p>${o.blocks.map((h, i) => `<div class="rdoc__block" style="--k:${i}"><b>${esc(h)}</b><i style="width:92%"></i><i style="width:78%"></i><i style="width:${60 + i * 9}%"></i></div>`).join('')}
        <span class="rdoc__badge">Sources: ${o.sources}</span></div></div>`;
    return '';
  }
  function showOutput(i) {
    tabs.forEach((t, k) => t.setAttribute('aria-selected', String(k === i)));
    const o = RC.outputs[i];
    rMain.innerHTML = `<div class="record__title"><h3>${esc(o.name)}</h3><span class="pg-caption">${esc(o.stage)} · Illustrative</span></div>
      <div class="record__view">${view(o)}</div><p class="record__note">${esc(o.note)} ${esc(RC.footnote)}</p>`;
  }
  tabs.forEach((t, i) => t.addEventListener('click', () => showOutput(i)));
  showOutput(0);

  /* ---------------- V5 data toggles ---------------- */
  main.querySelectorAll('.kdata--share').forEach(row => {
    const sw = row.querySelector('.ktoggle'), chip = row.querySelector('.kshare__chip');
    let touched = false;
    const flow = on => {                                                            // a few Ember dots travel between switch and chip
      if (reduce) return;
      const a = sw.getBoundingClientRect(), b = chip.getBoundingClientRect(), r = row.getBoundingClientRect();
      for (let k = 0; k < 5; k++) {
        const d = document.createElement('i'); d.className = 'kshare__fly'; row.appendChild(d);
        const from = on ? [a.left + a.width / 2 - r.left, a.top + a.height / 2 - r.top] : [b.left + 14 - r.left, b.top + b.height / 2 - r.top];
        const to = on ? [b.left + 14 - r.left, b.top + b.height / 2 - r.top] : [a.left + a.width / 2 - r.left, a.top + a.height / 2 - r.top];
        d.animate([{ transform: `translate(${from[0]}px,${from[1]}px) scale(.6)`, opacity: 0 }, { opacity: 1, offset: .2 },
          { transform: `translate(${(from[0] + to[0]) / 2 + 30}px,${(from[1] + to[1]) / 2 - 18}px) scale(1)` }, { transform: `translate(${to[0]}px,${to[1]}px) scale(.5)`, opacity: 0 }],
          { duration: 700, delay: k * 70, easing: 'cubic-bezier(.4,0,.2,1)' }).onfinish = () => d.remove();
      }
    };
    sw.addEventListener('click', () => {
      const on = sw.getAttribute('aria-checked') !== 'true';
      sw.setAttribute('aria-checked', String(on));
      if (!touched) { touched = true; row.classList.add('is-touched'); }
      flow(on);
      setTimeout(() => row.classList.toggle('is-shared', on), on && !reduce ? 450 : 0);
    });
    // noticed once per visit: a ring of Liquid Dots expands twice and the knob nudges
    let seen = false; try { seen = sessionStorage.getItem('sullis-share-hint') === '1'; } catch (e) {}
    if (!seen && !reduce) K.onVisible(row, vis => {
      if (!vis || seen) return; seen = true; try { sessionStorage.setItem('sullis-share-hint', '1'); } catch (e) {}
      row.classList.add('is-hinting'); setTimeout(() => row.classList.remove('is-hinting'), 2600);
    });
  });
})();
