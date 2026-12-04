// Design audit: plays every built scenario with an asymmetric table, the way the game is really played.
//   Player 2 (the grown-up) plays near-optimally (the family bot with no mistakes).
//   Player 1 (the 6-year-old) plays one of three styles:
//     family     – the normal family bot (12% kid-style mistakes)          ← the charter's target style
//     random     – semi-random: half of all choices are random
//     aggressive – charges any foe within 3 squares and attacks with their main element (never the smart
//                  element); otherwise follows the grown-up's "this way!" with 25% mistakes
// Reports win rate, rounds, estimated minutes, kid "dead turns", kid share of damage and where losses stall.
//   node sim/audit.mjs [--n 400] [--s 2] [--json]
import { createGame, apply, chooseAction, options, activeHero, aliveFoes, goalOf, SCENARIO_LIST, SCENARIOS, typicalCampaign, EMBER } from '../src/engine/index.js';
import { dist, ORTHO, lineTiles, foeAt } from '../src/engine/grid.js';

const args = Object.fromEntries(process.argv.slice(2).reduce((acc, a, i, arr) => {
  if (a.startsWith('--')) acc.push([a.slice(2), arr[i + 1] && !arr[i + 1].startsWith('--') ? arr[i + 1] : true]);
  return acc;
}, []));
const N = +(args.n || 400);
const only = args.s ? [SCENARIOS[+args.s]] : SCENARIO_LIST;
const PAIRS = [['rory', 'hamish'], ['rory', 'morag'], ['isla', 'hamish'], ['isla', 'morag']];
const STYLES = (args.styles || 'family,random,aggressive').split(',');

function rnd(bot) { bot.s = (bot.s * 1103515245 + 12345) & 0x7fffffff; return bot.s / 0x7fffffff; }

// the charging 6-year-old: hit the nearest thing, with my favourite element
function aggressive(state, bot) {
  const h = activeHero(state);
  if (state.phase !== 'hero') return null;
  if (h.stage === 'roll') return { t: 'roll' };
  const o = options(state);
  if (h.acted) return { t: 'end' };
  const foes = aliveFoes(state).filter(f => !f.untargetable);
  // charges anything within 3 squares; otherwise listens when the grown-up says "this way!"
  const near = foes.filter(f => dist(f.x, f.y, h.x, h.y) <= 3);
  if (!near.length && !o.attacks.length) return null;
  if (h.stage === 'move' && o.moves.length && near.length && !o.attacks.length) {
    let best = null, bd = Infinity;
    for (const m of o.moves) { const d = Math.min(...near.map(f => dist(f.x, f.y, m.x, m.y))); if (d < bd || (d === bd && rnd(bot) < 0.5)) { bd = d; best = m; } }
    if (best) return { t: 'move', x: best.x, y: best.y };
  }
  const fp = o.powers.find(p => p.power === 'firepuff' && p.ok);
  if (fp) {
    const len = EMBER[state.ember].puffLen + h.powerUp;
    for (const d of ORTHO) if (lineTiles(state, h.x, h.y, d, len).some(([x, y]) => foeAt(state, x, y))) return { t: 'power', power: 'firepuff', dir: d };
  }
  if (o.attacks.length) return { t: 'attack', uid: o.attacks[Math.floor(rnd(bot) * o.attacks.length)], el: h.main };
  if (o.uses.length && rnd(bot) < 0.5) return { t: 'use', id: o.uses[0] };
  if (h.stage === 'move') return { t: 'stay' };
  return { t: 'end' };
}

function kidAction(state, style, bot) {
  if (style === 'family') return chooseAction(state, { bot, mistake: 0.12 });
  if (style === 'random') return chooseAction(state, { bot, mistake: 0.5 });
  return aggressive(state, bot) || chooseAction(state, { bot, mistake: 0.25 });
}

const snap = s => JSON.stringify([s.phase, s.active, s.round, s.heroes.map(h => [h.x, h.y, h.acted, h.moved, h.stage, h.hearts])]);

function playOne(sc, pair, seed, style) {
  const state = createGame({ scenario: sc, heroes: [{ id: pair[0] }, { id: pair[1] }], seed, campaign: typicalCampaign(sc.id) });
  const bot = { s: (seed * 7919) & 0x7fffffff };
  const kid = { turns: 0, dead: 0, dmg: 0 }; let adultDmg = 0, curTurnDid = false, curTurnKey = '';
  let guard = 0;
  while (state.phase !== 'over' && guard++ < 3000) {
    // kid turn bookkeeping
    if (state.phase === 'hero') {
      const k = `${state.round}:${state.active}`;
      if (k !== curTurnKey) {
        if (curTurnKey.endsWith(':0')) { kid.turns++; if (!curTurnDid) kid.dead++; }
        curTurnKey = k; curTurnDid = false;
      }
    }
    // quests and choices: the kid taps the map puzzle (sometimes wrong), the team decides choices together
    let a;
    if (state.phase === 'quest' && rnd(bot) < 0.2) a = { t: 'quest', x: 0, y: 0 };
    else if (state.phase === 'hero' && state.active === 0) a = kidAction(state, style, bot);
    else a = chooseAction(state, { bot, mistake: 0 });
    if (!a) throw new Error('no action in ' + state.phase);
    const hpBefore = state.foes.reduce((s, f) => s + Math.max(0, f.hp), 0);
    const slot = state.active;
    const before = snap(state);
    const evs = apply(state, a);
    const hpAfter = state.foes.reduce((s, f) => s + Math.max(0, f.hp), 0);
    const dmg = Math.max(0, hpBefore - hpAfter);
    if (state.phase !== 'quest' && ['attack', 'roll', 'power', 'use', 'card'].includes(a.t)) {
      if (slot === 0) { kid.dmg += dmg; if (a.t !== 'roll') curTurnDid = true; } else adultDmg += dmg;
    }
    if (before === snap(state) && !evs.length && !['highfive', 'card', 'quest', 'choose'].includes(a.t)) apply(state, { t: 'end' });
  }
  if (state.phase !== 'over') throw new Error('stalled');
  if (process.env.DBG) console.error(JSON.stringify({ r: state.outcome.result, round: state.round, mist: state.mist, f: { noise: state.flags.noise, knots: state.flags.knots, lunch: state.flags.lunch }, ogresAwake: state.foes.filter(f => (f.type === 'mudge' || f.type === 'fudge') && !f.asleep && f.hp > 0).length, heroes: state.heroes.map(h => [h.id, h.x, h.y, h.hearts]) }));
  const steps = goalOf(state);
  const progress = steps.length ? steps.filter(s => s.done).length / steps.length : 0;
  return { state, kid, adultDmg, progress };
}

const pct = x => (x * 100).toFixed(1) + '%';
const out = [];
for (const sc of only) {
  for (const style of STYLES) {
    const r = { id: sc.id, name: sc.name, target: sc.target, style, n: N, win: 0, full: 0, roundsWin: 0, roundsLose: 0, tired: 0, dead: 0, kidTurns: 0, kidDmg: 0, allDmg: 0, lossProgress: 0, losses: 0, byPair: {} };
    for (const p of PAIRS) r.byPair[p.join('+')] = [0, 0];
    for (let i = 0; i < N; i++) {
      const pair = PAIRS[i % 4];
      const { state, kid, adultDmg, progress } = playOne(sc, pair, 50000 + i, style);
      const won = state.outcome.result !== 'retreat';
      r.byPair[pair.join('+')][1]++;
      if (won) { r.win++; r.byPair[pair.join('+')][0]++; r.roundsWin += state.round; if (state.outcome.result === 'full') r.full++; }
      else { r.losses++; r.roundsLose += state.round; r.lossProgress += progress; }
      r.tired += state.stats.tired; r.dead += kid.dead; r.kidTurns += kid.turns; r.kidDmg += kid.dmg; r.allDmg += kid.dmg + adultDmg;
    }
    const res = {
      id: sc.id, name: sc.name, style, target: sc.target, win: r.win / N, full: r.full / N,
      roundsWin: r.win ? r.roundsWin / r.win : 0, roundsLose: r.losses ? r.roundsLose / r.losses : 0,
      tired: r.tired / N, deadTurns: r.kidTurns ? r.dead / r.kidTurns : 0, kidShare: r.allDmg ? r.kidDmg / r.allDmg : 0,
      lossProgress: r.losses ? r.lossProgress / r.losses : null,
      pairs: Object.fromEntries(Object.entries(r.byPair).map(([k, [w, n]]) => [k, w / n])),
    };
    // playtime: ~3 min of story + setup, then ~1.8 min a round (two hero turns with dice, foe phase, narration)
    res.minutes = 3 + 1.8 * (res.win * res.roundsWin + (1 - res.win) * res.roundsLose);
    out.push(res);
  }
}
if (args.json) console.log(JSON.stringify(out, null, 1));
else {
  console.log(`Audit: ${N} games per scenario per kid style (grown-up plays optimally)`);
  console.log('#  scenario               kid style    target  win     full   rnds(win/lose) mins  tired  kid-dead-turns  kid-dmg-share  loss-goal%   R+H    R+M    I+H    I+M');
  for (const r of out) console.log(`${String(r.id).padEnd(2)} ${r.name.slice(0, 22).padEnd(22)} ${r.style.padEnd(11)} ${pct(r.target).padStart(6)} ${pct(r.win).padStart(6)} ${pct(r.full).padStart(6)}   ${r.roundsWin.toFixed(1)}/${r.roundsLose.toFixed(1)}      ${r.minutes.toFixed(0).padStart(3)}   ${r.tired.toFixed(2)}   ${pct(r.deadTurns).padStart(6)}          ${pct(r.kidShare).padStart(6)}         ${r.lossProgress == null ? '  -  ' : pct(r.lossProgress).padStart(6)}   ${Object.values(r.pairs).map(x => pct(x).padStart(6)).join(' ')}`);
}
