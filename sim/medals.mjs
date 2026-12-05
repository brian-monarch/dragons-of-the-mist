// Sets the Record Book's par rounds and medal scores from simulated wins (default pack, typical campaign).
//   node sim/medals.mjs [--n 1000]   prints PAR and MEDAL_AT to paste into src/engine/record.js
// Par = the median winning game's rounds. Silver = the median winning score, gold = the top 15%.
import { SCENARIO_LIST, PAR, scoreFor } from '../src/engine/index.js';
import { playOne } from './simulate.mjs';
const n = +((process.argv.indexOf('--n') > 0 && process.argv[process.argv.indexOf('--n') + 1]) || 1000);
const PAIRS = [['rory', 'hamish'], ['rory', 'morag'], ['isla', 'hamish'], ['isla', 'morag']];
const q = (a, f) => a.slice().sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * f))];
const par = {}, medals = {};
for (const sc of SCENARIO_LIST) {
  const wins = [];
  for (let i = 0; i < n; i++) { const s = playOne(sc, PAIRS[i % 4], 5000 + i); if (s.outcome.result !== 'retreat') wins.push(s); }
  par[sc.id] = q(wins.map(s => s.round), 0.5);
  PAR[sc.id] = par[sc.id];
  const scores = wins.map(s => scoreFor(s).total);
  medals[sc.id] = [Math.round(q(scores, 0.5) / 10) * 10, Math.round(q(scores, 0.85) / 10) * 10];
}
console.log('export const PAR = ' + JSON.stringify(par).replace(/"/g, '').replace(/,/g, ', ').replace(/:/g, ': ') + ';');
console.log('export const MEDAL_AT = ' + JSON.stringify(medals).replace(/"/g, '').replace(/,(?=\d+:)/g, ', ').replace(/:/g, ': ') + ';');
