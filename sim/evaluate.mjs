// End-to-end evaluation: plays every built scenario many times with the family bot and measures the things
// that make the game fun, not just win rates. node sim/evaluate.mjs [--n 1500] [--json out.json]
import { SCENARIO_LIST, apply, chooseAction, createGame, typicalCampaign, previewFoes } from '../src/engine/index.js';
import { writeFileSync } from 'node:fs';

const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, arr) => { if (x.startsWith('--')) a.push([x.slice(2), arr[i + 1]]); return a; }, []));
const N = +(args.n || 1500);
const PAIRS = [['rory', 'hamish'], ['rory', 'morag'], ['isla', 'hamish'], ['isla', 'morag']];

function play(sc, pair, seed) {
  const state = createGame({ scenario: sc, heroes: [{ id: pair[0] }, { id: pair[1] }], seed, campaign: typicalCampaign(sc.id) });
  const bot = { s: (seed * 7919) & 0x7fffffff };
  const m = { decisions: 0, attackChoices: 0, closeCalls: 0, rolls: [], foeTurns: 0, previewHits: 0, previewChecks: 0, bigMoments: 0 };
  let guard = 0;
  while (state.phase !== 'over' && guard++ < 2000) {
    const a = chooseAction(state, { bot, mistake: 0.12 });
    if (!a) break;
    // does the preview match what the foes really do? (checked at the end of each hero's turn)
    let pv = null;
    if (a.t === 'end' || a.t === 'roll' || a.t === 'rest' || a.t === 'use' || a.t === 'power') pv = previewFoes(state);
    const evs = apply(state, a);
    if (a.t !== 'roll') m.decisions++;
    for (const e of evs) {
      if (e.e === 'roll' && (e.kind === 'attack' || e.kind === 'caber')) {
        m.rolls.push(e);
        if (e.burst || (e.hpBefore && e.stars >= e.hpBefore)) m.bigMoments++;
      }
      if (e.e === 'treasure' || e.e === 'secret') m.bigMoments++;
      if (e.e === 'foeattack' && pv) {
        m.previewChecks++;
        const p = pv.find(x => x.uid === e.uid);
        if (p && p.target === e.hero) m.previewHits++;
      }
    }
    if (!evs.length && !['highfive', 'card', 'quest', 'choose'].includes(a.t)) apply(state, { t: 'end' });
  }
  return { state, m };
}

const rows = [];
for (const sc of SCENARIO_LIST) {
  const t0 = Date.now();
  const r = { id: sc.id, name: sc.name, target: sc.target, n: N, win: 0, full: 0, rounds: 0, attacks: 0, strong: 0, weak: 0, mixes: 0, bursts: 0,
    pops: 0, misses: 0, elementsUsed: 0, chests: 0, chestGames: 0, tired: 0, bigMoments: 0, previewHits: 0, previewChecks: 0, decisions: 0, lowCourage: 0, closeGames: 0 };
  for (let i = 0; i < N; i++) {
    const { state: st, m } = play(sc, PAIRS[i % 4], 20000 + i);
    const s = st.stats;
    if (st.outcome.result !== 'retreat') r.win++;
    if (st.outcome.result === 'full') r.full++;
    r.rounds += st.round; r.attacks += s.attacks; r.strong += s.strong; r.weak += s.weak; r.mixes += s.mixes || 0; r.bursts += s.bursts || 0;
    r.misses += s.misses; r.tired += s.tired; r.elementsUsed += Object.keys(s.els || {}).length;
    r.pops += m.rolls.filter(e => e.hpBefore && e.stars >= e.hpBefore).length;
    if (st.objects.some(o => o.type === 'treasure')) { r.chestGames++; if (st.found.length) r.chests++; }
    r.bigMoments += m.bigMoments; r.previewHits += m.previewHits; r.previewChecks += m.previewChecks; r.decisions += m.decisions;
    // a "close" game: won with the Mist Clock at 6+ or lost at the last step, i.e. tension right to the end
    if ((st.outcome.result === 'misty') || (st.outcome.result === 'retreat' && st.round >= 6)) r.closeGames++;
  }
  const k = x => x / N;
  rows.push({ id: r.id, name: r.name, target: r.target, win: k(r.win), full: k(r.full), rounds: k(r.rounds), attacks: k(r.attacks),
    strongShare: r.strong / Math.max(1, r.attacks), weakShare: r.weak / Math.max(1, r.attacks), mixShare: r.mixes / Math.max(1, r.attacks),
    burstsPerGame: k(r.bursts), popsPerGame: k(r.pops), missShare: r.misses / Math.max(1, r.attacks), elementsPerGame: k(r.elementsUsed),
    chestRate: r.chestGames ? r.chests / r.chestGames : null, tired: k(r.tired), bigMomentsPerGame: k(r.bigMoments),
    previewAccuracy: r.previewChecks ? r.previewHits / r.previewChecks : null, decisionsPerGame: k(r.decisions), closeShare: k(r.closeGames), ms: Date.now() - t0 });
}
const pct = x => x == null ? '   -  ' : (x * 100).toFixed(0).padStart(4) + '%';
const num = x => x.toFixed(1).padStart(5);
console.log(`End-to-end evaluation, ${N} games per scenario (family bot, 12% mistakes)\n`);
console.log('#  scenario                         win  target  full rounds atk/g strong  weak   mix burst/g pop/g miss  els/g chest  tired  wow/g preview close');
for (const r of rows) console.log(`${String(r.id).padEnd(2)} ${r.name.slice(0, 30).padEnd(30)} ${pct(r.win)} ${pct(r.target)} ${pct(r.full)} ${num(r.rounds)} ${num(r.attacks)} ${pct(r.strongShare)} ${pct(r.weakShare)} ${pct(r.mixShare)} ${num(r.burstsPerGame)} ${num(r.popsPerGame)} ${pct(r.missShare)} ${num(r.elementsPerGame)} ${pct(r.chestRate)} ${num(r.tired)} ${num(r.bigMomentsPerGame)} ${pct(r.previewAccuracy)} ${pct(r.closeShare)}`);
if (args.json) writeFileSync(args.json, JSON.stringify(rows, null, 1));
