/* Sullis Studio page — renders every section from window.StudioPage and wires interactions.
   Studio never shows a price; every CTA is "Book a call" (#book). */
(() => {
  const D = window.StudioPage, K = window.PageKit, main = document.querySelector('[data-page="studio"]');
  if (!D || !K || !main) return;
  const { esc } = K;

  const B = D.hero.board;
  const hero = `
  <section class="pg-hero" id="board-hero">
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
        ${K.win(B.title, B.caption, `
          <div class="board__cols">${B.columns.map((col, ci) => `<div class="board__col"><span class="pg-caption">${esc(col)}</span>
            ${B.tiles.filter(t => t.col === ci).map(t => `<div class="tile${t.pulse ? ' is-pulse' : ''}"><strong>${esc(t.name)}</strong>
              <span class="tile__dots" aria-label="Evidence ${t.dots} of 5">${[0, 1, 2, 3, 4].map(k => `<i class="${k < t.dots ? 'on' : ''}"></i>`).join('')}</span>
              <span class="pg-chip">${esc(t.status)}</span></div>`).join('')}</div>`).join('')}</div>
          <p class="board__pool"><span class="pg-caption">${esc(B.pool[0])}</span>${esc(B.pool[1])}</p>`, 'board', 'data-mask')}
      </div>
    </div>
  </section>`;

  const W = D.who;
  const who = `
  <section class="pg-sec pg-sec--light" id="who">
    <div class="pg-wrap">
      ${K.head(W)}
      <div class="pg-body cards-3x" data-stagger>
        ${W.cards.map(c => `<article class="pg-card" data-mask><div class="ht-tile ht-tile--violet"><canvas data-halftone="${esc(c.scene)}" aria-hidden="true"></canvas></div><span class="pg-tag" style="color:var(--violet)">${esc(c.tag)}</span><h3>${esc(c.title)}</h3><p>${esc(c.text)}</p></article>`).join('')}
      </div>
    </div>
  </section>`;

  const RP = D.replaces;
  const replaces = `
  <section class="pg-sec" id="replaces">
    <div class="pg-wrap pg-grid">
      <figure class="replaces__photo reveal" style="margin:0"><img src="${esc(RP.photo.src)}" alt="${esc(RP.photo.alt)}" loading="lazy" width="1280" height="960"></figure>
      <div class="replaces__copy">
        ${K.head(RP)}
        <table class="ba reveal" data-mask>
          <thead><tr><th scope="col">${esc(RP.cols[0])}</th><th scope="col">${esc(RP.cols[1])}</th></tr></thead>
          <tbody>${RP.rows.map(([a, b]) => `<tr><td>${esc(a)}</td><td>${esc(b)}</td></tr>`).join('')}</tbody>
        </table>
      </div>
    </div>
  </section>`;

  const PL = D.pipeline;
  const pipeline = `
  <section class="pg-sec" id="pipeline">
    <div class="pg-wrap">
      ${K.head(PL)}
      <div class="pg-body pg-grid" data-stagger>
        ${K.win(PL.window, PL.caption, `
          <div class="funnel__body"><div class="funnel__names">${PL.stages.map(([n]) => `<span>${esc(n)}</span>`).join('')}</div>
            <div class="funnel__canvas"><canvas data-halftone="funnel" aria-hidden="true"></canvas></div></div>
          <p class="pg-caption funnel__cap">${esc(PL.captionLine)}</p>`, 'funnel', 'data-mask')}
        <article class="pg-card pool-card" data-mask><span class="pg-tag">${esc(PL.card.tag)}</span><h3>${esc(PL.card.title)}</h3><p>${esc(PL.card.text)}</p></article>
      </div>
    </div>
  </section>`;

  const GP = D.gate;
  const gate = `
  <section class="pg-sec pg-sec--light" id="gate">
    <div class="pg-wrap">
      ${K.head(GP)}
      <div class="pg-body pg-grid" data-stagger>
        ${K.win(GP.window, GP.caption, `
          <div class="gatepack__body">
            <div class="pg-chips" role="tablist" aria-label="Venture">${GP.ventures.map((v, i) => `<button type="button" role="tab" aria-selected="${i === 0}" data-venture="${i}">${esc(v.name)}</button>`).join('')}</div>
            <div data-score aria-live="polite"></div>
          </div>`, 'gatepack', 'data-mask')}
        <article class="pg-card capital" data-mask>
          <span class="pg-tag">${esc(GP.capital.tag)}</span><h3>${esc(GP.capital.title)}</h3>
          <dl>${GP.capital.rows.map(([t, d]) => `<div><dt>${esc(t)}</dt><dd>${esc(d)}</dd></div>`).join('')}</dl>
          <p class="pg-caption">${esc(GP.capital.foot)}</p>
        </article>
      </div>
    </div>
  </section>`;

  const band = `
  <section class="pg-band" aria-label="Book a call">
    <div class="pg-wrap"><div class="pg-band__inner reveal" data-mask><p>${esc(D.band.text)}</p>${K.pill(D.band.cta.label, D.band.cta.href)}</div></div>
  </section>`;

  const JR = D.journeys;
  const journeys = `
  <section class="pg-sec" id="journeys">
    <div class="pg-wrap">
      ${K.head(JR)}
      <div class="pg-body lanes-wrap reveal" data-mask>
        <table class="lanes">
          <thead><tr>${JR.head.map(h => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead>
          <tbody>${JR.lanes.map(l => `<tr data-tone="${esc(l.tone)}" class="${l.shared ? 'is-shared' : ''}"><td>${esc(l.label)}</td>${l.cells.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody>
        </table>
      </div>
    </div>
  </section>`;

  const AG = D.agents;
  const agents = `
  <section class="pg-sec" id="agents">
    <div class="pg-wrap">
      ${K.head(AG)}
      <div class="pg-body">
        <div class="checks4" data-stagger>
          ${AG.checkpoints.map((c, i) => `<article class="pg-card check4" data-mask><span class="check4__bar" aria-hidden="true">${[0, 1, 2, 3].map(k => `<i class="${k <= i ? 'on' : ''}"></i>`).join('')}</span><span class="pg-tag">${esc(c.tag)}</span><h3>${esc(c.title)}</h3><p>${esc(c.text)}</p></article>`).join('')}
        </div>
        <p class="scope-line reveal"><span><b>${esc(AG.scope.can.split(':')[0])}:</b>${esc(AG.scope.can.slice(AG.scope.can.indexOf(':') + 1))}</span><span><b>${esc(AG.scope.never.split(':')[0])}:</b>${esc(AG.scope.never.slice(AG.scope.never.indexOf(':') + 1))}</span></p>
      </div>
    </div>
  </section>`;

  const ME = D.method;
  const method = `
  <section class="pg-sec pg-sec--light" id="method">
    <div class="pg-wrap pg-grid">
      <div class="stm-copy">${K.head(ME)}<p class="reveal">${K.link(ME.link.label, ME.link.href)}</p></div>
      <div class="stm-table reveal">
        ${K.win(ME.table.title, ME.table.caption, ME.table.rows.map(([n, w, tag, yours]) => `<div class="mrow${yours ? ' is-yours' : ''}"><strong>${esc(n)}</strong><span class="mrow__bar"><i style="width:${w * 3}%"></i></span><em>WEIGHT ${w}%</em><span class="pg-chip">${esc(tag)}</span></div>`).join(''), '', 'data-mask')}
      </div>
    </div>
  </section>`;

  const PR = D.proof, sec = PR.security.filter(s => s.show && s.text);
  const proof = `
  <section class="pg-sec" id="proof">
    <div class="pg-wrap">
      <div class="partner-block">${K.head(PR)}<div class="reveal">${K.pill(PR.cta.label, PR.cta.href, 'pill--accent')}</div></div>
      ${sec.length ? `<div class="sec-row" data-stagger>${sec.map(s => `<div data-mask><span class="pg-tag">${esc(s.tag)}</span><p>${esc(s.text)}</p></div>`).join('')}</div>` : ''}
    </div>
  </section>`;

  const BK = D.book, CD = BK.card;
  const book = `
  <section class="pg-sec pg-sec--light" id="book">
    <div class="pg-wrap pg-grid">
      <div class="book__copy">${K.head(BK)}
        <ul class="book__list reveal" data-mask>${BK.included.map(i => `<li>${K.check}<span>${esc(i)}</span></li>`).join('')}</ul>
      </div>
      <form class="pg-card book__card reveal" style="--d:.06s" data-book novalidate data-mask>
        <span class="pg-tag">${esc(CD.tag)}</span>
        <h3>${esc(CD.title[0])} <span>${esc(CD.title[1])}</span></h3>
        <div class="slots" role="radiogroup" aria-label="Time slot">${CD.slots.map((s, i) => `<button type="button" role="radio" aria-checked="${i === CD.defaultSlot}" data-slot="${esc(s)}">${esc(s)}</button>`).join('')}</div>
        <div class="book__fields">${CD.fields.map(f => `<label class="field"><span>${esc(f.label)}${f.required ? ' *' : ''}</span><input name="${esc(f.name)}" type="${esc(f.type)}" placeholder="${esc(f.placeholder)}" ${f.required ? 'required' : ''} ${f.auto ? `autocomplete="${esc(f.auto)}"` : ''}></label>`).join('')}</div>
        <div class="book__foot">
          <button class="pill pill--accent" type="submit"><span class="pill__circle"><svg><use href="#i-arrow"/></svg></span><span class="pill__text"><span class="pill__label" data-confirm>${esc(CD.submitPrefix)} ${esc(CD.slots[CD.defaultSlot])}</span></span></button>
          <p>${esc(CD.note)}</p>
        </div>
      </form>
    </div>
  </section>`;

  const faq = D.faq.show ? '' /* hidden: no confirmed answers yet (see js/data/studio-page.js) */ : '';

  const C = D.cta;
  const final = `
  <section class="pg-sec pg-final" id="start">
    <div class="pg-wrap">
      <div class="hero__badge glass glass--pill reveal"><span class="dot"></span>${esc(C.eyebrow)}</div>
      <h2 class="h-display" data-split data-mask>${esc(C.title)}</h2>
      <div class="reveal">${K.cta({ ...C.button, kind: 'accent' })}</div>
      <p class="reveal">${K.link(C.link.label, C.link.href)}</p>
    </div>
  </section>`;

  main.innerHTML = hero + who + replaces + pipeline + gate + band + journeys + agents + method + proof + book + faq + final;
  K.stagger(main);
  setTimeout(() => main.querySelectorAll('.pg-hero .split-line').forEach(e => e.classList.add('is-in')), 120);
  K.wireChat('book');

  // funnel shares come from data
  const fs = window.SullisHalftone && window.SullisHalftone.scenes.funnel;
  if (fs) fs.state.shares = PL.stages.map(s => s[1]);

  /* ---------------- S5 venture switcher ---------------- */
  const score = main.querySelector('[data-score]'), vbtns = [...main.querySelectorAll('[data-venture]')];
  function showVenture(i) {
    vbtns.forEach((b, k) => b.setAttribute('aria-selected', String(k === i)));
    const v = GP.ventures[i];
    score.innerHTML = v.rows.slice(0, 6).map(([n, s, e]) => `<div class="score"><strong>${esc(n)}</strong><span class="score__dots" aria-label="${s} of 5">${[0, 1, 2, 3, 4].map(k => `<i class="${k < s ? 'on' : ''}"></i>`).join('')}</span><em>${esc(e)}</em></div>`).join('')
      + `<div class="gatepack__decision"><span class="pg-chip">${esc(v.decision)}</span>${esc(GP.decidedBy)}</div>`;
  }
  vbtns.forEach((b, i) => b.addEventListener('click', () => showVenture(i)));
  showVenture(0);

  /* ---------------- S10 booking (no scheduler yet) ---------------- */
  const form = main.querySelector('[data-book]'), slots = [...form.querySelectorAll('[data-slot]')], confirm = form.querySelector('[data-confirm]');
  let slot = CD.slots[CD.defaultSlot];
  slots.forEach(b => b.addEventListener('click', () => {
    slot = b.dataset.slot; slots.forEach(x => x.setAttribute('aria-checked', String(x === b)));
    confirm.textContent = `${CD.submitPrefix} ${slot}`;
  }));
  form.addEventListener('submit', e => {
    e.preventDefault();
    let ok = true;
    form.querySelectorAll('input[required]').forEach(i => { const bad = !i.checkValidity() || !i.value.trim(); i.closest('.field').classList.toggle('is-bad', bad); if (bad) ok = false; });
    if (!ok) { form.querySelector('.is-bad input').focus(); return; }
    // TODO(connect scheduler, e.g. Cal.com embed): until then, open the call page with what we can prefill
    const q = new URLSearchParams({ slot });
    form.querySelectorAll('input').forEach(i => { if (i.value.trim()) q.set(i.name, i.value.trim()); });
    location.href = `${D.callUrl}?${q.toString()}`;
  });
})();
