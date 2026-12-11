// The practice game (Dec 11 2026): a tiny two-round board that teaches a 6-year-old the turn, step by step.
// Not part of the campaign (it is not in SCENARIO_LIST, so the sim, medals and the Living Map never see it).
// The UI coach (src/ui/coach.js) points at each tap; here the board is laid out and every throw is set ahead of
// time (state.rig), so the first bonk always works and the whole thing plays the same way every time:
//   round 1: young hero walks up and bonks Mistwalker 1 · grown-up opens the chest · Mistwalker 2 walks up and bumps
//   round 2: young hero plays Ember's Warm Puff and bonks Mistwalker 2 · grown-up walks onto the gold square. Win!
import { addFoe, addObject, placeHero } from '../game.js';

export const PRACTICE = {
  kidStart: [2, 1], grownStart: [4, 1],
  walkTo: [2, 3],       // the young hero's first move: next to Mistwalker 1
  foe1: [2, 4], foe2: [3, 5],
  chest: [5, 2],
  finish: [5, 5],
};

export default {
  id: 0,
  key: 'practice',
  name: 'Practice Game',
  place: 'The Practice Meadow',
  act: 0,
  target: 1,
  weather: 'clear',
  practice: true,
  map: [
    't.....t',
    '.......',
    '.......',
    '.......',
    '.......',
    '.......',
    '.......',
    '.......',
    't.....t',
  ],
  arrive: 'Practice time!',
  goalIcon: 'star',

  setup(state) {
    const P = PRACTICE;
    placeHero(state, 0, ...P.kidStart);
    placeHero(state, 1, ...P.grownStart);
    for (const [x, y] of [P.foe1, P.foe2]) {
      const f = addFoe(state, 'mistwalker', x, y, { elite: false });
      f.hp = f.maxHp = 2;
    }
    state.foes[1].hp = state.foes[1].maxHp = 3;
    state.practiceFoes = state.foes.map(f => f.uid); // the coach points at them by these
    addObject(state, { type: 'treasure', x: P.chest[0], y: P.chest[1], item: 'shell', secret: false, hidden: false, block: false });
    addObject(state, { type: 'exit', x: P.finish[0], y: P.finish[1] });
    // creatures go last both rounds (no Dash question); each throw has a double star up front, so one die is enough
    state.rig = { mistRoll: [2, 2, 2, 2], dice: [[2, 1, 0, 1, 0, 0], [2, 1, 1, 0, 2, 0]], mist: [[1, 0, 0]] };
    state.flags.home = false;
  },

  onEnter(state, hero) {
    const [x, y] = PRACTICE.finish;
    if (hero.x === x && hero.y === y && !state.foes.some(f => f.hp > 0)) state.flags.home = true;
  },

  checkWin(state) { return !!state.flags.home; },

  finishSay: 'Walk onto the gold square to win!',
  finishSquares(state) { return state.foes.some(f => f.hp > 0) ? null : [PRACTICE.finish]; },

  goal(state) {
    const left = state.foes.filter(f => f.hp > 0).length;
    return [
      { icon: 'bonk', text: left ? `Bonk the Mistwalkers ${2 - left}/2` : 'Mistwalkers popped!', done: !left },
      { icon: 'star', text: state.flags.home ? 'You did it!' : 'Walk onto the gold square', done: !!state.flags.home },
    ];
  },
};
