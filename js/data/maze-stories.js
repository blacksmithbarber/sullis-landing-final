/* Home #maze — the looping route stories. Copy, durations and counters live here (edit freely);
   the route geometry is generated into js/data/brain-maze-geo.js (stories[side][state][route]).
   Each story: draw (ms, the line draws from the stem), then hold (result shown), then fade; the next story starts
   only after the previous one has gone, so Studio shows its three ventures strictly one after another, forever.
   counter: the running time under the side's figure (unit + count up to `to` while the line draws).
   Illustrative: a fictional venture and a three-venture studio pipeline. */
window.SullisMazeStories = {
  hold: 1500,          // result on screen after the line arrives
  fade: 500,           // line + labels fade out before the next story
  switchFade: 300,     // toggle: current loops fade out, the other state starts from its beginning
  states: {
    without: {
      figures: {
        venture: { value: 5, unit: 'months', note: 'Built first, asked later. Two dead ends, rework, and it still stops late.' },
        studio: { value: 9, unit: 'months', note: 'Three ventures backed on the pitch, one after another. Months each, and the evidence comes last.' },
      },
      venture: [
        { route: 0, draw: 8000, unit: 'Month', to: 5, result: 'Stop · Month 5', outcome: 'fail',
          marks: { rework: { text: 'Rework', hold: 1000 } } },
      ],
      studio: [
        { route: 0, name: 'Venture A', draw: 5000, unit: 'Month', to: 6, result: 'Stop · Month 6', outcome: 'fail' },
        { route: 1, name: 'Venture B', draw: 5000, unit: 'Month', to: 9, result: 'Portfolio · Month 9', outcome: 'exit' },
        { route: 2, name: 'Venture C', draw: 5000, unit: 'Month', to: 7, result: 'Iterate · Month 7', outcome: 'iterate' },
      ],
    },
    with: {
      figures: {
        venture: { value: 6, unit: 'weeks', note: 'Gate by gate: discovery, validation, economics, plan. One quick iteration, then build-ready.' },
        studio: { value: 7, unit: 'weeks', note: 'Three ventures through the same gates: two stopped early, the one with evidence goes to the portfolio.' },
      },
      venture: [
        { route: 0, draw: 2600, unit: 'Week', to: 6, result: 'Build-ready · Week 6', outcome: 'exit',
          gates: ['Discovery', 'Validation', 'Economics', 'Plan'],
          marks: { iterate: { text: 'Iterate', hold: 800 } } },
      ],
      studio: [
        { route: 0, name: 'Venture A', draw: 1200, unit: 'Week', to: 2, result: 'Stop · Week 2', outcome: 'fail', gates: ['Gate 1'] },
        { route: 1, name: 'Venture B', draw: 1300, unit: 'Week', to: 4, result: 'Stop · Week 4', outcome: 'fail', gates: ['Gate 1', 'Gate 2'] },
        { route: 2, name: 'Venture C', draw: 1600, unit: 'Week', to: 7, result: 'Portfolio · Week 7', outcome: 'exit', gates: ['Gate 1', 'Gate 2', 'Gate 3'] },
      ],
    },
  },
};
