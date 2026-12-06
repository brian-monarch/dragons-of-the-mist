// Turn-order check: the Mist Die + Dash (the game's rule) against the old fixed order and different Dash habits.
//   node sim/initiative.mjs [--n 1000]
import { createGame, apply, chooseAction, SCENARIO_LIST, typicalCampaign } from '../src/engine/index.js';

const args = Object.fromEntries(process.argv.slice(2).reduce((acc, a, i, arr) => {
  if (a.startsWith('--')) acc.push([a.slice(2), arr[i + 1] && !arr[i + 1].startsWith('--') ? arr[i + 1] : true]);
  return acc;
}, []));
const N = +(args.n || 1000);
const PAIRS = [['rory', 'hamish'], ['rory', 'morag'], ['isla', 'hamish'], ['isla', 'morag']];
const sig = st => JSON.stringify([st.phase, st.active, st.round, st.picks, st.heroes.map(h => [h.x, h.y, h.acted, h.moved, h.stage, h.hearts])]);

function playOne(sc, pair, seed, init, policy) {
  const state = createGame({ scenario: sc, heroes: [{ id: pair[0] }, { id: pair[1] }], seed, campaign: typicalCampaign(sc.id), initiative: init });
  const bot = { s: (seed * 7919) & 0x7fffffff };
  let guard = 0;
  while (state.phase !== 'over' && guard++ < 3000) {
    const a = chooseAction(state, { bot, mistake: 0.12, dashPolicy: policy });
    const before = sig(state), evs = apply(state, a);
    if (before === sig(state) && !evs.length && !['highfive', 'card', 'quest', 'choose'].includes(a.t)) apply(state, { t: 'end' });
  }
  return state;
}

const combos = [['fixed', null, 'smart'], ['mistdie', 'mistdie', 'smart'], ['mistdie', 'mistdie', 'kid'], ['mistdie', 'mistdie', 'never'], ['mistdie', 'mistdie', 'always']];
for (const [name, init, pol] of combos) {
  const rows = SCENARIO_LIST.map(sc => {
    let win = 0, rounds = 0, dashes = 0;
    for (let i = 0; i < N; i++) { const st = playOne(sc, PAIRS[i % 4], 1000 + i, init, pol); if (st.outcome.result !== 'retreat') win++; rounds += st.round; dashes += st.stats.dashes || 0; }
    return { win: win / N, rounds: rounds / N, dashes: dashes / N };
  });
  const avg = k => rows.reduce((s, r) => s + r[k], 0) / rows.length;
  console.log(`${(name + '/' + pol).padEnd(16)} ${rows.map(r => (r.win * 100).toFixed(0).padStart(3)).join(' ')} | avg ${(avg('win') * 100).toFixed(1)}%  rounds ${avg('rounds').toFixed(2)}  dashes ${avg('dashes').toFixed(1)}`);
}
