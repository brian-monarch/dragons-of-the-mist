// Which 3 dragons help most in a scenario? Plays every 3-dragon pack (items auto-packed).
//   node sim/packs.mjs --s 10 --n 200
import { SCENARIOS, typicalProgress, campaignFor, autoPack } from '../src/engine/index.js';
import { runScenario } from './simulate.mjs';
const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, arr) => { if (x.startsWith('--')) a.push([x.slice(2), arr[i + 1]]); return a; }, []));
const id = +(args.s || 10), n = +(args.n || 200);
const p = typicalProgress(id);
const ds = p.cards;
const rows = [];
for (let a = 0; a < ds.length; a++) for (let b = a + 1; b < ds.length; b++) for (let c = b + 1; c < ds.length; c++) {
  const pack = autoPack(p, [null, null], { dragons: [ds[a], ds[b], ds[c]] });
  const r = runScenario(SCENARIOS[id], n, campaignFor(p, id, { pack }));
  rows.push([r.win, pack.dragons.join('+')]);
}
rows.sort((x, y) => y[0] - x[0]);
const avg = rows.reduce((s, r) => s + r[0], 0) / rows.length;
console.log(`S${id}: ${rows.length} packs, average win ${(avg * 100).toFixed(1)}%`);
for (const r of rows.slice(0, 8)) console.log('best ', (r[0] * 100).toFixed(1), r[1]);
for (const r of rows.slice(-5)) console.log('worst', (r[0] * 100).toFixed(1), r[1]);
