/* Home #route — "The evidence ruler". All copy and the fictional venture's signals live here.
   Illustrative only: DeskFlow is a fictional clinic booking app; none of these are real customers or results. */
window.SullisRoute = {
  num: '03',
  eyebrow: 'The evidence ruler',
  venture: 'DeskFlow',
  note: 'Illustrative · fictional venture',
  intro: { title: 'Every idea makes noise.', mute: 'Sullis turns it into a route.' },
  steps: [
    { eyebrow: 'Step 01', title: 'Sullis reads the signals.', body: 'Interviews, market data and your own notes. Nothing ignored, nothing taken on faith.' },
    { eyebrow: 'Step 02', title: 'Sullis weighs the evidence.', body: 'What was observed counts. What was only said doesn’t.' },
    { eyebrow: 'Step 03', title: 'You decide what’s next.', body: 'Sullis prepares the evidence and the options. A named person makes the call.' },
  ],
  // type: opinion (only said), observed (seen happen), money (someone paid or budgeted)
  signals: [
    { label: 'My friends love it', type: 'opinion', strength: .2, source: 'Friend' },
    { label: '40 joined the waitlist', type: 'opinion', strength: .35, source: 'Waitlist' },
    { label: 'Staff call each patient by hand', type: 'observed', strength: .7, source: 'Clinic visit 1' },
    { label: 'A post says clinics love apps', type: 'opinion', strength: .15, source: 'Social post' },
    { label: '3 of 8 named reminder calls', type: 'observed', strength: .8, source: 'Interview 4' },
    { label: 'A chatbot called it great', type: 'opinion', strength: .1, source: 'Chatbot' },
    { label: 'Front desk calls every patient', type: 'observed', strength: .65, source: 'Interview 5' },
    { label: 'An investor liked the deck', type: 'opinion', strength: .25, source: 'Meeting' },
    { label: 'No-shows marked on calendar', type: 'observed', strength: .6, source: 'Calendar export' },
    { label: 'Reviews cite missed reminders', type: 'observed', strength: .5, source: 'Market data' },
    { label: 'Owner said “we’d pay”', type: 'opinion', strength: .3, source: 'Interview 6' },
    { label: 'One clinic paid for a pilot', type: 'money', strength: .95, source: 'Pilot' },
    { label: 'A mentor says timing is right', type: 'opinion', strength: .2, source: 'Mentor' },
    { label: 'Staff asked for a trial login', type: 'observed', strength: .6, source: 'Interview 7' },
    { label: 'Lots of likes on launch', type: 'opinion', strength: .15, source: 'Social post' },
    { label: '2 clinics pay for an SMS tool', type: 'money', strength: .7, source: 'Market data' },
    { label: 'Survey says “apps are useful”', type: 'opinion', strength: .2, source: 'Survey' },
    { label: 'Pilot cut reminder calls', type: 'observed', strength: .85, source: 'Pilot week 2' },
    { label: 'Co-founder is excited', type: 'opinion', strength: .1, source: 'Notes' },
    { label: 'An owner set a budget line', type: 'money', strength: .8, source: 'Interview 8' },
    { label: 'A forum praises booking apps', type: 'opinion', strength: .15, source: 'Forum' },
    { label: 'Patients replied to reminders', type: 'observed', strength: .7, source: 'Pilot week 3' },
    { label: 'An advisor says “big market”', type: 'opinion', strength: .2, source: 'Advisor' },
    { label: 'A 2nd clinic asked for pricing', type: 'observed', strength: .6, source: 'Email' },
  ],
  gate: { stage: 'Discovery', question: 'Is the pain real?', outcome: 'ITERATE', decidedBy: 'You', outcomes: ['GO', 'ITERATE', 'PIVOT', 'PAUSE', 'STOP'] },
  stages: ['Thesis', 'Discovery', 'Prototype', 'MVP pilot', 'Traction', 'Formation', 'Scale-up', 'Renewal'],
  // Scroll timeline of the pinned section, in vh of scroll. kind: hold (reading time, free), scrub (free, the
  // content changes continuously), move (a short transition: if the user stops inside it, js/snap.js eases to
  // its nearest end). Total ≈ 980vh of pinned scroll.
  zones: [
    ['calm', 'hold', 60],       // beat 0: the ruler alone, centred, already jittering like a level meter (no text)
    ['noise', 'scrub', 80],     // beat 1: it slides to its column, the noise peaks; "Every idea makes noise" fades in
    ['signals', 'scrub', 168],  // Step 01: 24 signals arrive one by one (~7vh each)
    ['s1', 'hold', 50],
    ['weigh', 'move', 50],      // Step 02: opinions fade, evidence swells
    ['s2', 'hold', 50],
    ['decide', 'move', 50],     // Step 03: strong rows pull into the gate
    ['s3', 'hold', 50],
    ['settle', 'move', 25],     // chips and labels fade; the ruler settles into even rows
    ['gate1', 'move', 35],      // #1 top view: the bright row is the Discovery gate (an arch seen from above)
    ['g1', 'hold', 35],
    ['gates', 'move', 45],      // #2 top view: the other rows brighten into the other gates
    ['g2', 'hold', 40],
    ['tilt', 'move', 80],       // #3 the camera tilts down to a low view: rows rise into arches
    ['fly', 'scrub', 130],      // #4 through the arches, one by one
    ['white', 'move', 40],      // Renewal's opening grows to fill the screen with Snow
    ['close', 'hold', 60],      // the closing line on Snow
    ['handover', 'move', 30],   // the line moves up 60px and fades out on Snow; then #products' title rises in
  ],
  close: { text: 'A decision is just one gate. The route keeps going to the', accent: 'next one.' },
};
