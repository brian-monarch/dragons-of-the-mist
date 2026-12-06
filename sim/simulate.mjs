// Headless simulator: our "Ultracode overnight play-test". Plays every built scenario thousands of times
// with the family bot, across every hero pairing, and reports win rates against the targets.
//   node sim/simulate.mjs                 all scenarios, 2000 games each
//   node sim/simulate.mjs --s 1 --n 5000  one scenario
//   node sim/simulate.mjs --mistake 0.2   sloppier players
import { createGame, apply, chooseAction, SCENARIO_LIST, SCENARIOS, typicalCampaign } from '../src/engine/index.js';

const args = Object.fromEntries(process.argv.slice(2).reduce((acc, a, i, arr) => {
  if (a.startsWith('--')) acc.push([a.slice(2), arr[i + 1] && !arr[i + 1].startsWith('--') ? arr[i + 1] : true]);
  return acc;
}, []));
const N = +(args.n || 2000);
const MISTAKE = +(args.mistake ?? 0.12);
const only = args.s ? [SCENARIOS[+args.s]] : SCENARIO_LIST;
import { KID_HEROES, GROWN_HEROES } from '../src/engine/index.js';
// every young hero with every grown-up (16 pairs)
const PAIRS = KID_HEROES.flatMap(k => GROWN_HEROES.map(g => [k, g]));

export function playOne(sc, pair, seed, campaign = null, mistake = MISTAKE, style = null) {
  campaign = campaign || typicalCampaign(sc.id);
  const state = createGame({ scenario: sc, heroes: [{ id: pair[0] }, { id: pair[1] }], seed, campaign });
  const bot = { s: (seed * 7919) & 0x7fffffff };
  let guard = 0;
  while (state.phase !== 'over' && guard++ < 2000) {
    const a = chooseAction(state, { bot, mistake, style });
    if (!a) throw new Error('bot had no action in phase ' + state.phase);
    const before = JSON.stringify([state.phase, state.active, state.round, state.heroes.map(h => [h.x, h.y, h.acted, h.moved, h.stage, h.hearts])]);
    const evs = apply(state, a);
    const after = JSON.stringify([state.phase, state.active, state.round, state.heroes.map(h => [h.x, h.y, h.acted, h.moved, h.stage, h.hearts])]);
    if (before === after && !evs.length && a.t !== 'highfive' && a.t !== 'card' && a.t !== 'quest' && a.t !== 'choose') {
      // illegal or no-op move from the bot: end the turn so the sim can't stall
      apply(state, { t: 'end' });
    }
  }
  if (state.phase !== 'over') throw new Error('game did not finish: ' + sc.name);
  return state;
}

export function runScenario(sc, n = N, campaign = null, mistake = MISTAKE) {
  campaign = campaign || typicalCampaign(sc.id);
  const res = { full: 0, misty: 0, retreat: 0, rounds: 0, courage: 0, tired: 0, teamups: 0, byPair: {} };
  for (const pair of PAIRS) res.byPair[pair.join('+')] = { win: 0, n: 0 };
  for (let i = 0; i < n; i++) {
    const pair = PAIRS[i % PAIRS.length];
    const st = playOne(sc, pair, 1000 + i, campaign, mistake);
    const r = st.outcome.result;
    res[r]++;
    res.rounds += st.round;
    res.courage += st.outcome.hearts / st.outcome.maxHearts;
    res.tired += st.stats.tired;
    res.teamups += st.stats.strong / Math.max(1, st.stats.attacks);
    const bp = res.byPair[pair.join('+')];
    bp.n++; if (r !== 'retreat') bp.win++;
  }
  res.win = (res.full + res.misty) / n;
  res.fullRate = res.full / n;
  res.avgRounds = res.rounds / n;
  res.avgCourage = res.courage / n;
  res.avgTired = res.tired / n;
  res.avgTeamups = res.teamups / n;
  return res;
}

const pct = x => (x * 100).toFixed(1).padStart(5) + '%';
if (import.meta.url === `file://${process.argv[1]}`) {
  console.log(`Simulating ${N} games per scenario, mistake rate ${MISTAKE}`);
  console.log('#  Scenario                        target   win    full   rounds  tired  strong  by hero (' + [...KID_HEROES, ...GROWN_HEROES].map(h => h.slice(0, 3)).join(' ') + ')');
  let ok = true;
  for (const sc of only) {
    const t0 = Date.now();
    const r = runScenario(sc);
    const within = sc.target >= 0.95 ? r.win >= 0.95 : Math.abs(r.win - sc.target) <= 0.05;
    if (!within) ok = false;
    // win rate of every pairing a hero is in
    const pairs = [...KID_HEROES, ...GROWN_HEROES].map(h => {
      const bs = Object.entries(r.byPair).filter(([k]) => k.split('+').includes(h)).map(([, b]) => b);
      return pct(bs.reduce((a, b) => a + b.win, 0) / Math.max(1, bs.reduce((a, b) => a + b.n, 0)));
    }).join(' ');
    console.log(`${String(sc.id).padEnd(2)} ${sc.name.padEnd(31)} ${pct(sc.target)} ${pct(r.win)} ${pct(r.fullRate)}  ${r.avgRounds.toFixed(1).padStart(5)}  ${r.avgTired.toFixed(2)}  ${r.avgTeamups.toFixed(2).padStart(6)}   ${pairs} ${within ? 'OK' : 'TUNE'}  (${Date.now() - t0}ms)`);
  }
  process.exitCode = ok ? 0 : 1;
}
