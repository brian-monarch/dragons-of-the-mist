// Badge check: how much each badge pick changes win rates (after Acts 1-3 every hero picks one badge).
//   node sim/badges.mjs [--n 800]
import { SCENARIO_LIST, typicalCampaign, HEROES } from '../src/engine/index.js';
import { runScenario } from './simulate.mjs';

const i = process.argv.indexOf('--n');
const N = i > 0 ? +process.argv[i + 1] : 800;
const PICKS = { none: null, golden: 'attack', move: 'move', power: 'power', mixed: 'mixed' };
const ORDER = ['attack', 'move', 'power'];
const pct = x => (x * 100).toFixed(1).padStart(6) + '%';
console.log(`Badge check, ${N} games each. Columns: badge every hero picked after each act.`);
console.log('#  ' + 'Scenario'.padEnd(32) + Object.keys(PICKS).map(k => k.padStart(8)).join(''));
for (const sc of SCENARIO_LIST) {
  const row = [];
  for (const [, pick] of Object.entries(PICKS)) {
    const camp = typicalCampaign(sc.id);
    const acts = Object.values(camp.upgrades || {})[0]?.attack || 0;
    for (const h of Object.keys(HEROES)) {
      if (!acts || pick === null) { camp.upgrades[h] = {}; continue; }
      const u = {};
      for (let a = 0; a < acts; a++) { const id = pick === 'mixed' ? ORDER[a % 3] : pick; u[id] = (u[id] || 0) + 1; }
      camp.upgrades[h] = u;
    }
    row.push(runScenario(sc, N, camp).win);
  }
  console.log(String(sc.id).padEnd(3) + sc.name.padEnd(32) + row.map(pct).join(''));
}
