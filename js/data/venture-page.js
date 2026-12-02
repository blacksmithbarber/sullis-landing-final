/* Sullis Venture page — all copy and flags. Layout code never holds text.
   Source: Figma "02 Venture / Desktop 1440" (1729:674). Prices live in js/data/pricing.js.
   Anything marked TODO(confirm) is drafted or unconfirmed: confirm before launch. */
(() => {
  const START = 'https://sullis.ai/auth/signin?platform=venture&redirect=%2Fhome';
  window.VenturePage = {
    accent: 'ember',
    login: 'https://sullis.ai/auth/signin?platform=venture&redirect=%2Fhome',
    startUrl: START,

    hero: {
      eyebrow: ['Sullis Venture', 'for founders'],
      title: ['From idea', 'to evidence.'],
      lead: 'Answer the Copilot’s questions, run the tests it plans with you, and pass each evidence gate. You finish with a build-ready brief.',
      ctas: [
        { label: 'Start with your idea', href: START, kind: 'accent' },
        { label: 'See a sample record', href: '#record', kind: 'outline' },
      ],
      // TODO(confirm): "FREE TO START · EMAIL ONLY WHEN YOU SAVE" — removed from screen until confirmed
    },

    ask: {
      title: 'Ask Sullis',
      caption: 'Illustrative · no AI call',
      placeholder: 'Describe your idea in one line…',
      steps: ['Copilot asks', 'Evidence you have', 'Next move', 'Your gate'],
      ladder: ['Opinion', 'Signal', 'Behavior', 'Commitment', 'Money'],
      examples: [
        { chip: 'Booking app for clinics', idea: 'A booking app for small clinics',
          asks: 'Who books today, and who pays? Front desks call patients by hand, but the budget may sit with the clinic owner.',
          have: 0, next: 'Interview 5 front-desk staff and 2 owners about the last missed appointment. Rule: 3 of 5 describe the pain unprompted.',
          gate: ['00 Thesis', 'Is the pain real?'] },
        // TODO(confirm): examples 2 and 3 are drafted (only the chip labels come from Figma)
        { chip: 'Lab equipment marketplace', idea: 'A marketplace for used lab equipment',
          asks: 'Who sells today, and why would they list with you? Labs often retire instruments through procurement rules, not price.',
          have: 1, next: 'Call 6 lab managers about the last instrument they retired. Rule: 3 of 6 describe a resale attempt in the past year.',
          gate: ['00 Thesis', 'Is the pain real?'] },
        { chip: 'AI tutor for nursing', idea: 'An AI tutor for nursing students',
          asks: 'Where do students get stuck, and who would pay to fix it: the student, the school or the hospital?',
          have: 0, next: 'Sit in on 4 study groups before an exam and ask 3 program leads about pass-rate pressure. Rule: 2 of 3 leads name a budget line.',
          gate: ['00 Thesis', 'Is the pain real?'] },
      ],
      // used when someone types their own idea (no AI call, so the reply is a template)
      custom: {
        asks: 'Who has this problem today, and how do they solve it now? Until someone shows you, it is a guess.',
        have: 0, next: 'Find 5 people who have the problem and ask about the last time it happened. Rule: 3 of 5 describe it unprompted.',
        gate: ['00 Thesis', 'Is the pain real?'],
      },
    },

    moments: {
      eyebrow: 'One venture, four moments', num: '02',
      title: ['Move fast.', 'Keep the evidence honest. Decide yourself.'],
      photo: { src: '../assets/img/p4-founder-at-work.webp', alt: 'A founder working late at a desk with a laptop and notebook' }, // TODO(real photo)
      cards: [
        { n: '01', title: 'The question', text: 'Six sources, one question: “What should I do next?”' },
        { n: '02', title: 'The work behind Copilot', text: 'Agents scan every source; two are flagged as opinion, not evidence.' },
        { n: '03', title: 'A filled output', text: 'A success rule is locked before the test: 5 of 8 interviews + 3 follow-ups.' },
        { n: '04', title: 'The decision and next step', text: 'ITERATE. One more focused sprint. Decided by: you.' },
      ],
    },

    route: {
      eyebrow: 'The evidence route', num: '03',
      title: ['Evidence climbs.', 'Every gate is your decision.'],
      lead: 'Praise sits at the bottom, money and repeat use at the top. A gate opens only when the evidence is strong enough for you to decide.',
      // TODO(confirm): test / watch / needs for every stage except 01 Discovery are drafted
      stages: [
        { n: '00', name: 'Thesis', q: 'Worth exploring?', test: 'Assumption map', watch: 'Ideas you love', needs: 'Riskiest assumption named' },
        { n: '01', name: 'Discovery', q: 'Is the pain real?', test: 'Mom Test interviews', watch: 'Polite interest', needs: 'Observed behavior' },
        { n: '02', name: 'Prototype', q: 'Can it work?', test: 'Prototype with target users', watch: 'Feature requests', needs: 'Task done unaided' },
        { n: '03', name: 'MVP, pilot', q: 'Real outcomes?', test: 'Paid pilot', watch: 'Free pilots', needs: 'Outcome measured' },
        { n: '04', name: 'Traction', q: 'Repeatable value?', test: 'Cohort retention', watch: 'Launch spikes', needs: 'Repeat use' },
        { n: '05', name: 'Formation', q: 'Economic engine?', test: 'Unit economics', watch: 'Vanity growth', needs: 'Margin per customer' },
        { n: '06', name: 'Scale-up', q: 'Survives stress?', test: 'Channel stress test', watch: 'One-channel growth', needs: 'A second channel' },
        { n: '07', name: 'Renewal', q: 'Renew or exit?', test: 'Portfolio review', watch: 'Sunk cost', needs: 'A decision with reasons' },
      ],
      sort: {
        title: 'Sort the claims',
        prompt: 'Which claim is observed behavior?',
        claims: [
          { text: '“My friends love it.”', verdict: 'Opinion. Kind, but not evidence.' },
          { text: '“40 joined the waitlist.”', verdict: 'Signal. Interest, no behavior yet.' },
          { text: '“Staff call every patient.”', verdict: 'Observed behavior → enough for the Thesis gate.', correct: true },
          { text: '“One clinic paid.”', verdict: 'Money, but one is not a pattern yet.' },
        ],
      },
      outcomes: { label: 'At every gate, you choose', chips: ['GO', 'ITERATE', 'PIVOT', 'PAUSE', 'STOP'], line: 'Sullis prepares the evidence and options. You choose; the reason is recorded.' },
    },

    record: {
      eyebrow: 'Useful work, not just answers', num: '04',
      title: ['Leave every session', 'with something you can use.'],
      window: 'DeskFlow · venture record', caption: 'Illustrative · fictional venture',
      footnote: 'Every output is saved to your venture record, with its sources.',
      // TODO(confirm): contents of outputs 2–7 are drafted for the fictional venture
      // Illustrative visuals for the fictional venture (DeskFlow). Numbers are illustrative or [bracketed placeholders].
      outputs: [
        { name: 'Assumption map', stage: '00 Thesis', view: 'map',
          axes: ['High importance', 'Strong evidence →'],
          points: [   // n = how many pieces of evidence back it (dot size)
            { t: 'Owners pay', x: .24, y: .2, n: 1, risk: true }, { t: 'Front desk feels pain', x: .72, y: .25, n: 6 },
            { t: 'No-shows cost revenue', x: .62, y: .4, n: 4 }, { t: 'Clinics want apps', x: .2, y: .74, n: 2 }, { t: 'Reminders by phone', x: .78, y: .78, n: 5 },
          ],
          note: 'Riskiest assumption ringed: test it first.' },
        { name: 'Customer interview script', stage: '01 Discovery', view: 'flow',
          items: ['The last missed appointment', 'What you did about it', 'What it costs each week', 'Who decides on tools'],
          rule: { done: 3, of: 5, label: 'Rule: 3 of 5' },
          note: 'Past behavior only. No pitching, no “would you use…”.' },
        { name: 'Competitor and alternative scan', stage: '01 Discovery', view: 'position',
          axes: ['Cost to the clinic →', 'Effort for the front desk →'],
          points: [{ t: 'Phone reminders', x: .12, y: .88 }, { t: 'SMS add-on', x: .55, y: .45 }, { t: 'Paper lists', x: .08, y: .7 }, { t: 'DeskFlow', x: .42, y: .14, us: true }],
          rows: [['Phone reminders', 'Status quo · about 2 hours a day'], ['SMS add-on in practice software', 'Bundled · low use'], ['Paper call lists', 'Status quo · error-prone']],
          note: 'The real competitor is the habit, not another app.' },
        { name: 'Test plan with a success rule', stage: '01 Discovery', view: 'slots',
          slots: 8, filled: [1, 1, 0, 1, 1, 0], threshold: 5, rule: 'Success: 5 of 8 describe the pain unprompted',
          kv: [['Hypothesis', 'Missed appointments cost front desks hours each week'], ['Stop if', 'Fewer than 2 mention it at all']],
          note: 'The rule is locked before the first interview. Illustrative results.' },
        { name: 'Unit economics draft', stage: '03 MVP, pilot', view: 'waterfall',
          steps: [['Price', '[price] / clinic / month', 1], ['Cost to serve', '[cost]', -.24], ['Margin', '[margin]', .76]],
          note: 'Draft. Values stay in [brackets] until pilot evidence arrives.' },
        { name: 'Gate pack', stage: 'Every gate', view: 'score',
          criteria: [['Problem is real and frequent', 4, '6 interviews'], ['Buyer is reachable', 4, '2 channels tested'], ['Willingness to pay', 2, '1 pricing test'], ['Team can build the next step', 3, 'Lead review'], ['Unknowns named and owned', 3, '2 open']],
          outcomes: ['GO', 'ITERATE', 'PIVOT', 'PAUSE', 'STOP'], outcome: 'ITERATE',
          note: 'What a gate decision needs, with sources, in one place.' },
        { name: 'Build-ready product brief', stage: '02 Prototype', view: 'doc',
          title: 'DeskFlow · reminders MVP', blocks: ['Problem', 'First user', 'Build now / not now'], sources: 12,
          note: 'Built only from evidence that passed its gate.' },
      ],
    },

    keys: {
      eyebrow: 'You stay in control', num: '05',
      title: ['Sullis does the work.', 'You hold the keys.'],
      lead: 'The bigger the consequence, the more it waits for you. Your data stays yours unless you choose to share it.',
      activityTitle: 'Agent activity',
      activity: [
        { tag: 'In scope', state: 'done', text: 'Summarized interview 4 and added 2 quotes to your evidence.' },
        { tag: 'Confirm first', state: 'wait', text: 'Run a 50-person pricing survey? Budget: up to 40 tokens. Expires in 7 days.' },
        { tag: 'You decide', state: 'you', text: 'Pass the Discovery gate? Gate pack ready: 6 of 8 interviews valid, 2 unknowns.' },
      ],
      dataTitle: 'Your data',
      data: [
        { name: 'Original evidence', text: 'Keeps its source and version.', locked: true, on: true },
        { name: 'Private memory', text: 'Only you and people you invite.', locked: true, on: true },
        { name: 'Shared learning', text: 'Share a lesson, never your interviews. Withdraw any time.', on: false },
      ],
    },

    join: {
      eyebrow: 'Working with a studio?', num: '06',
      title: ['Join a studio.', 'Keep your venture.'],
      steps: [
        { tag: '01 · The application', title: 'You share only the pack you choose.', text: 'Nothing else in your record leaves your hands.', scene: 'v-application' },
        { tag: '02 · Intake', title: 'Evidence is separated from claims.', text: 'The Copilot reads your pack the way a gate would.', scene: 'v-intake' },
        { tag: '03 · Admission', title: 'A named person at the studio admits.', text: 'You accept the terms and keep the venture.', scene: 'v-admission' },
        { tag: '04 · After', title: 'Same route, now with support.', text: 'Admission is not a GO: demand still needs proof.', scene: 'v-after' },
      ],
      strip: 'A studio adds support, never ownership or proof.',
      link: { label: 'Explore studio programs', href: '/studio/#who' },   // point to a programs page once it exists
    },


    plans: {
      eyebrow: 'Plans', num: '07',
      link: { label: 'Running a portfolio? See Sullis Studio', href: '/studio/' },
    },

    // Founder FAQ from Figma. Hidden: no answer is confirmed yet (one carries "[Confirm legal wording]", four have none).
    faq: {
      show: false,
      items: [
        { q: 'Who owns my idea, answers and evidence?', a: null }, // TODO(confirm): "You do. Your venture memory is private by default and shared only with people you invite." + legal wording
        { q: 'How does the Copilot avoid making things up?', a: null }, // TODO(confirm)
        { q: 'Can I bring research I already have?', a: null }, // TODO(confirm)
        { q: 'What happens when the market changes?', a: null }, // TODO(confirm)
        { q: 'What do I have at the end?', a: null }, // TODO(confirm)
      ],
    },

    cta: {
      eyebrow: 'Sullis Venture · for founders',
      title: 'Start with the first question.',
      button: { label: 'Start with your idea', href: START },
    },
  };
})();
