// Pacing check: in which round is each scenario won? Brian's rules (Dec 2026): never won by round 3,
// round 4 only with perfect play and luck, ~90% of wins in rounds 5-8; fighting needed except in sneaking levels.
//   node sim/pacing.mjs [--s 2] [--n 1600]
import { SCENARIO_LIST, SCENARIOS, KID_HEROES, GROWN_HEROES } from '../src/engine/index.js';
import { playOne } from './simulate.mjs';

const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, arr) => { if (x.startsWith('--')) a.push([x.slice(2), arr[i + 1]]); return a; }, []));
const N = +(args.n || 1600);
const only = args.s ? String(args.s).split(',').map(s => SCENARIOS[+s]) : SCENARIO_LIST;
const PAIRS = KID_HEROES.flatMap(k => GROWN_HEROES.map(g => [k, g]));

export function pacing(sc, n = N, mistake = 0.12, style = null) {
  const hist = {}; let wins = 0, noFight = 0, attacks = 0, beaten = 0;
  for (let i = 0; i < n; i++) {
    const st = playOne(sc, PAIRS[i % PAIRS.length], 5000 + i, null, mistake, style);
    if (st.outcome.result === 'retreat') continue;
    wins++;
    const r = st.outcome.round;
    hist[r] = (hist[r] || 0) + 1;
    attacks += st.stats.attacks; beaten += st.stats.defeated + st.stats.bosses;
    if (!st.stats.attacks && !(st.stats.roars) && !(st.stats.powers)) noFight++;
  }
  const share = f => Object.entries(hist).filter(([r]) => f(+r)).reduce((s, [, c]) => s + c, 0) / Math.max(1, wins);
  return { win: wins / n, hist, le3: share(r => r <= 3), r4: share(r => r === 4), mid: share(r => r >= 5 && r <= 8), over8: share(r => r > 8),
    fastest: Math.min(...Object.keys(hist).map(Number)), noFight: noFight / Math.max(1, wins), atk: attacks / Math.max(1, wins), beaten: beaten / Math.max(1, wins) };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const pct = x => (x * 100).toFixed(0).padStart(4) + '%';
  console.log(`Pacing, ${N} games each (wins only). Rule: none by round 3, ~90% in rounds 5-8.`);
  console.log('#  scenario                        win  <=r3   r4  r5-8   >8 fastest  nofight atk/win beaten/win  rounds histogram');
  for (const sc of only) {
    const p = pacing(sc);
    const rush = pacing(sc, Math.round(N / 2), 0, 'rush'), calm = pacing(sc, Math.round(N / 2), 0.12, 'pacifist');
    const h = Object.entries(p.hist).map(([r, c]) => `${r}:${Math.round(c * 100 / (p.win * N))}`).join(' ');
    const flag = p.le3 > 0 || p.mid < 0.85 ? '  <-- pace' : '';
    console.log(`${String(sc.id).padEnd(2)} ${sc.name.slice(0, 30).padEnd(30)} ${pct(p.win)} ${pct(p.le3)} ${pct(p.r4)} ${pct(p.mid)} ${pct(p.over8)}   ${String(p.fastest).padStart(3)}   ${pct(p.noFight)}  ${p.atk.toFixed(1).padStart(5)}  ${p.beaten.toFixed(1).padStart(6)}    ${h}${flag}`);
    console.log(`   best play: win ${pct(rush.win)}, fastest r${rush.fastest}, <=r4 ${pct(rush.le3 + rush.r4)}   |   never fighting: win ${pct(calm.win)}${calm.win > 0.25 ? '  <-- peaceful win' : ''}`);
  }
}
