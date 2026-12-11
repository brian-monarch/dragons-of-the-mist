// Upgrade check: how the order of upgrade picks changes win rates (after Acts 1-3 every hero picks an upgrade,
// each one only once).
//   node sim/badges.mjs [--n 800]
import { SCENARIO_LIST, typicalCampaign, HEROES, ACT_END } from '../src/engine/index.js';
import { runScenario } from './simulate.mjs';

const i = process.argv.indexOf('--n');
const N = i > 0 ? +process.argv[i + 1] : 800;
// each column: the order every hero picks in (Act 1 first)
const PICKS = { none: [], golden: ['attack', 'move', 'power'], burst: ['move', 'attack', 'power'], power: ['power', 'attack', 'move'] };
const pct = x => (x * 100).toFixed(1).padStart(6) + '%';
console.log(`Upgrade check, ${N} games each. Columns: the upgrade every hero picked first.`);
console.log('#  ' + 'Scenario'.padEnd(32) + Object.keys(PICKS).map(k => k.padStart(8)).join(''));
for (const sc of SCENARIO_LIST) {
  const acts = Object.keys(ACT_END).filter(a => +a < sc.id).length;
  const row = [];
  for (const order of Object.values(PICKS)) {
    const camp = typicalCampaign(sc.id);
    for (const h of Object.keys(HEROES)) camp.upgrades[h] = Object.fromEntries(order.slice(0, acts).map(u => [u, 1]));
    row.push(runScenario(sc, N, camp).win);
  }
  console.log(String(sc.id).padEnd(3) + sc.name.padEnd(32) + row.map(pct).join(''));
}
