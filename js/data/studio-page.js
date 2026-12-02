/* Sullis Studio page — all copy and flags. Layout code never holds text.
   Source: Figma "03 Studio / Desktop 1440" (1732:772). Studio never shows a price.
   Anything marked TODO(confirm) is drafted or unconfirmed: confirm before launch. */
(() => {
  const CALL = (window.SullisPricing && window.SullisPricing.urls.studioCall) || 'https://sullis.ai/contact-sales'; // TODO(confirm call-booking URL)
  window.StudioPage = {
    accent: 'violet',
    login: 'https://sullis.ai/auth/signin?platform=studio&redirect=%2Fstudio',
    callUrl: CALL,

    hero: {
      eyebrow: ['Sullis Studio', 'for venture studios'],
      title: ['From pipeline', 'to portfolio.'],
      lead: 'Run every venture on one evidence method. See which ones earned the next gate, and why, before capital moves.',
      ctas: [
        { label: 'Book a call', href: '#book', kind: 'accent' },
        { label: 'See the gate pack', href: '#gate', kind: 'outline' },
      ],
      board: {
        title: 'portfolio-board', caption: 'Illustrative',
        columns: ['Discovery', 'Prototype', 'MVP pilot', 'Traction'],
        // TODO(confirm): statuses are illustrative
        tiles: [
          { name: 'Venture A', col: 0, dots: 3, status: 'ITERATE' },
          { name: 'Venture B', col: 0, dots: 4, status: 'GO' },
          { name: 'Venture C', col: 1, dots: 2, status: 'PIVOT' },
          { name: 'Venture D', col: 1, dots: 4, status: 'Gate ready', pulse: true },
          { name: 'Venture E', col: 2, dots: 2, status: 'PAUSE' },
          { name: 'Venture F', col: 3, dots: 5, status: 'GO' },
        ],
        pool: ['Learning pool', 'Venture C’s pricing lesson now informs Venture E’s pilot.'],
      },
    },

    who: {
      eyebrow: 'Who it’s for', num: '02',
      title: ['Built for teams', 'that run many bets at once.'],
      cards: [
        { tag: '01 · Venture studios', title: 'Build several companies from one bench.', text: 'Shared method, shared talent, one view of which ventures earned the next gate.', scene: 's-bench' },
        { tag: '02 · Corporate venturing', title: 'Prove a new line of business before the budget cycle.', text: 'Evidence the board can read, without a consultant deck per idea.', scene: 's-corporate' },
        { tag: '03 · Accelerators & universities', title: 'Run a cohort on the same evidence route.', text: 'Coaches see the gaps; founders keep their own record when the program ends.', scene: 's-cohort' },
      ],
    },

    replaces: {
      eyebrow: 'What it replaces', num: '03',
      title: ['Six spreadsheets', 'and a Friday gut call.'],
      lead: 'Every venture lead keeps evidence in their own format, so gate reviews go to whoever tells the best story.',
      photo: { src: '../assets/img/p5-studio-review.webp', alt: 'A studio team reviewing ventures on a large screen' }, // TODO(real photo)
      rows: [
        ['Evidence in decks, docs and chats', 'One record per venture, every claim with its source'],
        ['Each lead scores their own way', 'One method, your criteria, same scorecard for all'],
        ['Funding follows the loudest pitch', 'Capital follows evidence, gate by gate'],
        ['Lessons leave with the venture', 'A learning pool the next venture starts from'],
      ],
      cols: ['Before', 'With Sullis'],
    },

    pipeline: {
      eyebrow: 'Your pipeline', num: '04',
      title: ['Every venture', 'on the same route.'],
      lead: 'Stages come from your method. Each gate ends in one of five outcomes, decided by a named person.',
      window: 'pipeline · all ventures', caption: 'Illustrative',
      // share of ventures that reached each stage — TODO(confirm): illustrative values
      stages: [['Thesis', 1], ['Discovery', .82], ['Prototype', .64], ['MVP pilot', .5], ['Traction', .38], ['Formation', .28], ['Scale-up', .2], ['Renewal', .12]],
      captionLine: 'Bar = share of ventures that reached the stage · Gate outcomes: GO · ITERATE · PIVOT · PAUSE · STOP',
      card: { tag: 'Learning pool', title: 'A stopped venture still pays.', text: 'Lessons are shared as lessons, never as raw interviews. The founder decides what leaves their record. STOP is a result, not a failure.' },
    },

    gate: {
      eyebrow: 'The gate pack', num: '05',
      title: ['Decide with evidence', 'on the table.'],
      window: 'gate-pack · discovery', caption: 'Illustrative',
      // TODO(confirm): scorecards are illustrative
      ventures: [
        { name: 'Venture A', decision: 'ITERATE', rows: [['Problem is real and frequent', 4, '6 interviews'], ['Buyer is reachable', 3, '2 channels tested'], ['Willingness to pay', 2, '1 pricing test'], ['Team can build the next step', 4, 'Lead review'], ['Unknowns named and owned', 3, '2 open']] },
        { name: 'Venture B', decision: 'GO', rows: [['Problem is real and frequent', 5, '9 interviews'], ['Buyer is reachable', 4, '3 channels tested'], ['Willingness to pay', 4, '2 paid pilots'], ['Team can build the next step', 4, 'Lead review'], ['Unknowns named and owned', 4, '1 open']] },
        { name: 'Venture C', decision: 'PAUSE', rows: [['Problem is real and frequent', 2, '4 interviews'], ['Buyer is reachable', 2, '1 channel tested'], ['Willingness to pay', 1, 'No test yet'], ['Team can build the next step', 3, 'Lead review'], ['Unknowns named and owned', 2, '4 open']] },
      ],
      decidedBy: 'Decided by a named partner · reason recorded',
      capital: {
        tag: 'Capital follows evidence',
        title: 'Release money in tranches tied to gates, not calendars.',
        rows: [['Gate passed', 'Next tranche unlocks for review'], ['ITERATE or PIVOT', 'Budget stays, scope changes'], ['PAUSE or STOP', 'Remaining capital returns to the pool']],
        foot: 'Sullis records the decision. People make it.',
      },
    },

    band: { text: 'See your own pipeline as evidence in 30 minutes.', cta: { label: 'Book a call', href: '#book' } },

    journeys: {
      eyebrow: 'Founders and studio, same record', num: '06',
      title: ['Two journeys.', 'One record.'],
      lead: 'Founders work in Sullis Venture. Your team sees the same evidence, at the depth the founder shares.',
      head: ['Stage', 'Discovery', 'Prototype', 'MVP pilot', 'Traction'],
      lanes: [
        { label: 'Founder · Venture', tone: 'ember', cells: ['Runs interviews, sorts claims', 'Tests the smallest build', 'Runs a paid pilot', 'Tracks repeat use'] },
        { label: 'Shared record', tone: 'snow', shared: true, cells: ['Evidence cards with sources', 'Assumption map, versioned', 'Pilot results + method', 'Gate packs + decisions'] },
        { label: 'Studio · Portfolio', tone: 'violet', cells: ['Reviews the gate pack', 'Assigns a builder', 'Releases a tranche', 'Decides formation'] },
      ],
    },

    agents: {
      eyebrow: 'Agents, on a leash you set', num: '07',
      title: ['Agents do the work.', 'Inside your rules.'],
      lead: 'Every agent action has a scope, a budget and a checkpoint. The bigger the consequence, the more people it waits for.',
      checkpoints: [
        { tag: '01 · Runs alone', title: 'Summaries, tagging, drafts', text: 'Reversible, inside scope' },
        { tag: '02 · Notifies', title: 'Outreach drafts, survey setup', text: 'Founder can undo for 24h' },
        { tag: '03 · Founder confirms', title: 'Spend, send, publish', text: 'Budget cap per action' },
        { tag: '04 · Studio confirms', title: 'Share to pool, gate pack, tranche', text: 'Named approver, reason logged' },
      ],
      scope: { can: 'Can: read the record it was invited to, draft guides and summaries, flag missing evidence.', never: 'Never: make a gate decision, move money, share founder data outside the record.' },
    },

    method: {
      eyebrow: 'Your method', num: '08',
      title: ['Bring your thesis.', 'Keep your lens.'],
      lead: 'Load your own stage criteria, scorecards and gate questions. Sullis runs them the same way for every venture.',
      link: { label: 'No method yet? Start from the Sullis route', href: '/venture/#route' },
      table: { title: 'Method · discovery gate', caption: 'Illustrative',
        rows: [['Problem is real and frequent', 30, 'Sullis default'], ['Buyer is reachable', 25, 'Sullis default'], ['Fits our thesis: B2B in regulated markets', 25, 'Your criterion', true], ['Unknowns named and owned', 20, 'Sullis default']] },
    },

    proof: {
      eyebrow: 'Proof and security', num: '09',
      title: ['Design partners first.', 'Claims later.'],
      lead: 'We are onboarding a small group of studios. Their results will appear here with method and date, not before.',
      cta: { label: 'Apply to be a design partner', href: '#book' },
      security: [
        { tag: 'Data ownership', text: 'Founders own their record. Studios see what is shared.', show: true },
        { tag: 'Access', text: 'Role-based, per venture, revocable.', show: true },
        { tag: 'Audit', text: 'Every agent action and gate decision is logged.', show: true },
        { tag: 'Hosting', text: null, show: false }, // TODO(confirm region + certifications)
      ],
    },

    book: {
      eyebrow: 'Pricing', num: '10',
      title: ['Priced per program.', 'Talk to us first.'],
      included: ['Every founder gets Sullis Venture', 'Portfolio board, gate packs, learning pool', 'Your method, scorecards and approvers', 'Agent scopes and audit log'],
      card: {
        tag: 'Book a call · 30 min',
        title: ['Bring one real venture.', 'We’ll run it through a gate together.'],
        // TODO(connect scheduler, e.g. Cal.com embed): slots are illustrative until a scheduler exists
        slots: ['Tue 10:00', 'Tue 14:30', 'Wed 11:00', 'Thu 09:30', 'Thu 16:00'], defaultSlot: 2,
        fields: [
          { name: 'name', label: 'Name', placeholder: 'Your name', required: true, type: 'text', auto: 'name' },
          { name: 'email', label: 'Work email', placeholder: 'you@studio.com', required: true, type: 'email', auto: 'email' },
          { name: 'organization', label: 'Organization', placeholder: 'Studio or company', required: true, type: 'text', auto: 'organization' },
          { name: 'ventures', label: 'Ventures in pipeline', placeholder: 'Rough number', required: false, type: 'text' },
        ],
        submitPrefix: 'Confirm',
        note: '30-minute video call. We reply by email.',
      },
    },

    // Studio FAQ from Figma. Hidden: no answer is confirmed yet.
    faq: {
      show: false,
      items: [
        { q: 'Who owns a venture’s data when it joins the studio?', a: null }, // TODO(confirm): founder keeps the record… + legal wording
        { q: 'Can we use our own stage-gate method?', a: null }, // TODO(confirm)
        { q: 'Do agents ever make gate or funding decisions?', a: null }, // TODO(confirm)
        { q: 'How do we bring existing ventures in?', a: null }, // TODO(confirm)
        { q: 'Does it replace our CRM or data room?', a: null }, // TODO(confirm)
      ],
    },

    cta: {
      eyebrow: 'Sullis Studio · for portfolios',
      title: 'Let evidence move the portfolio.',
      button: { label: 'Book a call', href: '#book' },
      link: { label: 'Founder? Start with Sullis Venture', href: '/venture/' },
    },
  };
})();
