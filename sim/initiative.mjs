// Turn-order experiment: plays every scenario under different turn-order rules and token-picking styles.
//   node sim/initiative.mjs [--n 1000] [--only tokens]
import { createGame, apply, chooseAction, SCENARIO_LIST, typicalCampaign } from '../src/engine/index.js';

const args = Object.fromEntries(process.argv.slice(2).reduce((acc, a, i, arr) => {
  if (a.startsWith('--')) acc.push([a.slice(2), arr[i + 1] && !arr[i + 1].startsWith('--') ? arr[i + 1] : true]);
  return acc;
}, []));
const N = +(args.n || 1000);
const PAIRS = [['rory', 'hamish'], ['rory', 'morag'], ['isla', 'hamish'], ['isla', 'morag']];

export const VARIANTS = {
  fixed: null,
  tokens: { mode: 'tokens', foes: 'each' },                 // Brian's idea: pools by hero Speed, every foe rolls
  tokensGroup: { mode: 'tokens', foes: 'group' },           // same, but the foes roll one speed together
  tokensRole: { mode: 'tokens', foes: 'each', byRole: true }, // young hero always 5/3/2, grown-up 2/3/5
  heroesOnly: { mode: 'tokens', foes: 'last' },             // tokens only reorder the heroes; foes still go last
  random: { mode: 'random', foes: 'each' },
  // simpler idea: the foes roll one Mist die (fast / medium / slow); heroes are medium unless they spend a Dash token
  dash: { mode: 'tokens', foes: 'group', byRole: true, pools: { fast: [3, 99, 0], slow: [2, 99, 0] } },
  mistdie: { mode: 'mistdie', byRole: true, pools: { fast: [3, 99, 0], slow: [2, 99, 0] } },
  mistdieNoDash: { mode: 'mistdie', byRole: true, pools: { fast: [0, 99, 0], slow: [0, 99, 0] } },
  dashEach: { mode: 'tokens', foes: 'each', byRole: true, pools: { fast: [3, 99, 0], slow: [2, 99, 0] } },                 // no choices: everyone rolls a speed each round
};

function playOne(sc, pair, seed, init, policy) {
  const state = createGame({ scenario: sc, heroes: [{ id: pair[0] }, { id: pair[1] }], seed, campaign: typicalCampaign(sc.id), initiative: init });
  const bot = { s: (seed * 7919) & 0x7fffffff };
  let guard = 0;
  while (state.phase !== 'over' && guard++ < 3000) {
    const a = chooseAction(state, { bot, mistake: 0.12, speedPolicy: policy });
    if (!a) throw new Error('no action in ' + state.phase);
    const before = JSON.stringify([state.phase, state.active, state.round, state.picks, state.heroes.map(h => [h.x, h.y, h.acted, h.moved, h.stage, h.hearts])]);
    const evs = apply(state, a);
    const after = JSON.stringify([state.phase, state.active, state.round, state.picks, state.heroes.map(h => [h.x, h.y, h.acted, h.moved, h.stage, h.hearts])]);
    if (before === after && !evs.length && !['highfive', 'card', 'quest', 'choose'].includes(a.t)) apply(state, { t: 'end' });
  }
  if (state.phase !== 'over') throw new Error('stuck ' + sc.name);
  return state;
}

export function run(init, policy, n = N) {
  const rows = [];
  for (const sc of SCENARIO_LIST) {
    let win = 0, rounds = 0, tired = 0, ff = 0, hurt = 0;
    for (let i = 0; i < n; i++) {
      const st = playOne(sc, PAIRS[i % 4], 1000 + i, init, policy);
      if (st.outcome.result !== 'retreat') win++;
      rounds += st.round; tired += st.stats.tired; hurt += st.stats.hurt; ff += (st.stats.foesFirst || 0) / st.round;
    }
    rows.push({ id: sc.id, target: sc.target, win: win / n, rounds: rounds / n, tired: tired / n, hurt: hurt / n, foesFirst: ff / n });
  }
  return rows;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const combos = args.combos ? args.combos.split(',').map(c => c.split('/')) : [['fixed', 'smart'], ['tokens', 'smart'], ['tokens', 'kid'], ['tokens', 'random'], ['tokensGroup', 'smart'], ['tokensGroup', 'kid'],
    ['tokensRole', 'smart'], ['tokens', 'fastfirst'], ['tokens', 'slowfirst'], ['tokens', 'medfirst'], ['heroesOnly', 'smart'], ['random', 'smart']].filter(c => !args.only || c[0] === args.only);
  const out = {};
  for (const [v, pol] of combos) {
    const t0 = Date.now();
    const rows = run(VARIANTS[v], pol);
    out[`${v}/${pol}`] = rows;
    const avg = k => rows.reduce((s, r) => s + r[k], 0) / rows.length;
    console.log(`${(v + '/' + pol).padEnd(20)} ${rows.map(r => (r.win * 100).toFixed(0).padStart(3)).join(' ')} | avg ${(avg('win') * 100).toFixed(1)}%  rounds ${avg('rounds').toFixed(2)}  hurt ${avg('hurt').toFixed(1)}  foes-first ${(avg('foesFirst') * 100).toFixed(0)}%  (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
  }
  if (args.json) (await import('node:fs')).writeFileSync(args.json, JSON.stringify(out, null, 1));
}
