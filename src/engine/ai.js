// "Reasonable family" bot. Used by the headless simulator and by the in-game Hint button.
// It plays sensibly but makes kid-style mistakes at a configurable rate.
import { options, activeHero, partnerOf, scenarioDef, aliveFoes, canHighFive, bestElement, glideTiles,
  adjacentFoes, skimTargets, snareTargets, tuneTiles, BURST_STEPS } from './game.js';
import { dist, key, ORTHO, lineTiles, foeAt, inBounds, canEnterTerrain, distanceField, reachable } from './grid.js';
import { EMBER } from './data.js';

// RNG for the bot is separate from game RNG so hints never change the game's dice.
function botRand(bot) { bot.s = (bot.s * 1103515245 + 12345) & 0x7fffffff; return bot.s / 0x7fffffff; }

export function chooseAction(state, cfg = {}) {
  const bot = cfg.bot || (cfg.bot = { s: (cfg.seed || 7) & 0x7fffffff });
  const mistake = cfg.mistake ?? 0.12;
  const sc = scenarioDef(state);

  if (state.phase === 'quest') {
    const q = state.quest;
    if (sc.aiQuest) { const [x, y] = sc.aiQuest(state, () => botRand(bot), mistake); return { t: 'quest', x, y }; }
    const a = q.answer[q.progress || 0];
    return { t: 'quest', x: a[0], y: a[1] };
  }
  if (state.phase === 'choice') {
    const c = state.choice;
    if (sc.aiChoice) { const o = sc.aiChoice(state, c, botRand(bot)); if (o) return { t: 'choose', option: o }; }
    const opt = c.options[Math.floor(botRand(bot) * c.options.length)];
    return { t: 'choose', option: opt.id };
  }
  if (state.phase === 'dash') {
    const slot = state.picks.findIndex(p => p === null);
    return { t: 'dash', slot, yes: wantsDash(state, slot, cfg.dashPolicy || 'smart', () => botRand(bot)) };
  }
  if (state.phase !== 'hero') return null;

  const h = activeHero(state);
  if (h.stage === 'roll') return { t: 'roll' };
  const p = partnerOf(state, h);
  let o = options(state);
  // sim styles: 'pacifist' never attacks (can the goal be reached without a fight?), 'rush' plays its best and skips chests
  if (cfg.style === 'pacifist') o = { ...o, attacks: [], roar: false, powers: o.powers.filter(x => !OFFENSIVE.includes(x.power)) };
  if (cfg.style === 'rush') bot.chest = bot.glint = false;
  const targets = sc.aiTargets ? sc.aiTargets(state, h) : null;
  const goalField = targets ? fieldTo(state, h, targets) : null;
  const distGoal = (x, y) => goalField ? goalField[key(x, y)] : 0;

  // free stuff first
  const card = pickCard(state, h, o);
  if (card) return { t: 'card', id: card };
  const hurt = state.heroes.some(x => x.hearts < x.maxHearts);
  if (canHighFive(state) && hurt) return { t: 'highfive' };

  if (!h.acted) {
    // 1. move (or stay)
    if (h.stage === 'move') {
      if (o.moves.length && botRand(bot) < mistake * 0.5) {
        const m = o.moves[Math.floor(botRand(bot) * o.moves.length)];
        return { t: 'move', x: m.x, y: m.y };
      }
      // a family that spots a treasure chest usually goes for it (decided once per game)
      if (bot.chest === undefined) { bot.chest = botRand(bot) < 0.6; bot.glint = botRand(bot) < 0.35; }
      // visible chests are tempting; a secret one only shows as a twinkle, and some families spot it
      const chest = state.objects.find(x => x.type === 'treasure' && !x.gone && (x.hidden ? bot.glint : bot.chest) && !state.fog[key(x.x, x.y)]);
      if (chest) { const m = o.moves.find(m => m.x === chest.x && m.y === chest.y); if (m) return { t: 'move', x: m.x, y: m.y }; }
      const chestField = chest ? fieldTo(state, h, [[chest.x, chest.y]]) : null;
      const pull = (x, y) => chestField ? -Math.min(8, chestField[key(x, y)]) * 0.25 : 0;
      const pickBest = moves => {
        let best = null, bestS = scoreTile(state, h, p, h.x, h.y, targets, distGoal) + pull(h.x, h.y);
        for (const m of moves) {
          const sc2 = scoreTile(state, h, p, m.x, m.y, targets, distGoal) - m.cost * 0.01 + pull(m.x, m.y);
          if (sc2 > bestS + 0.001) { bestS = sc2; best = m; }
        }
        return { best, bestS };
      };
      const { best, bestS } = pickBest(o.moves);
      // Burst of Speed (once per adventure): worth it when 2 more squares clearly help (a chest, or a big step
      // toward the goal or a foe to hit)
      if (o.burst && botRand(bot) > mistake) {
        const far = [...reachable(state, h, h.steps + BURST_STEPS).values()].filter(n => n.cost > 0);
        const onChest = chest && !o.moves.some(m => m.x === chest.x && m.y === chest.y) && far.some(m => m.x === chest.x && m.y === chest.y);
        if (onChest || pickBest(far).bestS >= bestS + 3) return { t: 'burst' };
      }
      if (best) return { t: 'move', x: best.x, y: best.y };
    }
    // 2. action
    let act = pickAction(state, h, o, targets, distGoal, bot, mistake);
    if (act && cfg.style === 'pacifist' && (act.t === 'attack' || act.t === 'roar' || (act.t === 'power' && OFFENSIVE.includes(act.power)))) act = null;
    if (act) return act;
    if (h.stage === 'move') return { t: 'stay' };
  }
  return { t: 'end' };
}

const OFFENSIVE = ['firepuff', 'smash', 'caber', 'skim'];

function fieldTo(state, h, targets) {
  const pass = (x, y) => canEnterTerrain(state, x, y, h);
  let goals = targets.filter(([x, y]) => inBounds(x, y) && pass(x, y));
  if (!goals.length) goals = targets.filter(([x, y]) => inBounds(x, y));
  return distanceField(goals, (x, y) => pass(x, y) || goals.some(g => g[0] === x && g[1] === y));
}

function scoreTile(state, h, p, x, y, targets, distGoal) {
  let s = 0;
  const foes = aliveFoes(state);
  if (targets) {
    const d = distGoal(x, y);
    s -= (d === Infinity ? 30 : d) * 2;
    if (d === 0) s += 2;
  } else if (foes.length) {
    const nd = Math.min(...foes.map(f => dist(f.x, f.y, x, y)));
    s -= nd * 1.2;
  }
  // attack opportunity from here
  const adj = foes.filter(f => !f.untargetable && dist(f.x, f.y, x, y) === 1);
  if (adj.length) s += 1.5 + adj.reduce((m, f) => Math.max(m, f.hp <= 2 ? 1.5 : 0.5), 0);
  // danger: foes that could reach me next foe phase
  let threat = 0;
  for (const f of foes) if (!f.asleep && !f.lurk && dist(f.x, f.y, x, y) <= (f.move || 0) + 1) threat += (f.dice || 2) * 0.5;
  s -= threat * (h.hearts <= 3 ? 0.7 : 0.35);
  // something is about to land here (a snowball, a tail sweep): step off it
  if (state.danger && state.danger.some(([dx, dy]) => dx === x && dy === y)) s -= 4;
  // stay near partner (Isla alone gets hit harder, Ember gets sleepy)
  const pd = dist(p.x, p.y, x, y);
  if (pd === 1) s += 0.8;
  else if (pd <= 2) s += 0.4;
  if (h.id === 'isla' && pd > 2) s -= 0.6;
  return s;
}

function pickAction(state, h, o, targets, distGoal, bot, mistake) {
  const sloppy = botRand(bot) < mistake;
  const sc = scenarioDef(state);
  if (sc.aiAction && !sloppy) { const a = sc.aiAction(state, h, o); if (a) return a; }
  if (o.uses.length && !sloppy) return { t: 'use', id: o.uses[0] };
  const powers = Object.fromEntries(o.powers.map(x => [x.power, x]));
  if (o.roar && !sloppy) {
    // Ember's Roar (the young hero's action): pop a foe near the heroes if it can, otherwise hit the biggest one
    const fs = aliveFoes(state).filter(f => !f.untargetable);
    const near = f => Math.min(...state.heroes.map(x => dist(f.x, f.y, x.x, x.y)));
    const pop = fs.filter(f => f.hp <= 3 && f.hp >= 2).sort((a, b) => near(a) - near(b))[0];
    const t = pop || fs.sort((a, b) => b.hp - a.hp)[0];
    if (t) return { t: 'roar', uid: t.uid };
  }
  const low = state.heroes.some(x => x.hearts <= x.maxHearts / 2);
  if (powers.rune && powers.rune.ok && low) return { t: 'power', power: 'rune' };
  if (powers.firepuff && powers.firepuff.ok) {
    const len = EMBER[state.ember].puffLen + h.powerUp;
    let bestDir = null, bestN = 0;
    for (const d of ORTHO) {
      // an ice foe counts double: the puff melts it
      const n = lineTiles(state, h.x, h.y, d, len).map(([x, y]) => foeAt(state, x, y)).filter(f => f && !f.untargetable).reduce((s, f) => s + (f.el === 'ice' ? 2 : 1), 0);
      if (n > bestN) { bestN = n; bestDir = d; }
    }
    if (bestN >= 2 || (bestN === 1 && !o.attacks.length)) return { t: 'power', power: 'firepuff', dir: bestDir };
  }
  // Effie: two or more foes next to her, swing the hammer at all of them
  if (powers.smash && powers.smash.ok && !sloppy && adjacentFoes(state, h).length >= 2) return { t: 'power', power: 'smash' };
  // Flora: hold a big foe that is about to bump someone
  if (powers.snare && powers.snare.ok && !sloppy) {
    const fs = snareTargets(state, h).map(u => state.foes.find(f => f.uid === u))
      .filter(f => !f.asleep && !f.lurk && Math.min(...state.heroes.map(x => dist(f.x, f.y, x.x, x.y))) <= (f.move || 0) + 1)
      .sort((a, b) => (b.dice - a.dice) || (b.hp - a.hp));
    if (fs.length && (!o.attacks.length || fs[0].dice >= 3)) return { t: 'power', power: 'snare', uid: fs[0].uid };
  }
  if (o.attacks.length) {
    const f = sloppy ? state.foes.find(x => x.uid === o.attacks[0]) : weakest(state, o.attacks);
    if (powers.caber && powers.caber.ok && !sloppy) return { t: 'power', power: 'caber', uid: f.uid };
    const el = sloppy ? h.main : bestElement(state, h, f);
    return { t: 'attack', uid: f.uid, el };
  }
  // Callum: nobody next to him, so skim a stone at the weakest foe in a line
  if (powers.skim && powers.skim.ok) {
    const f = weakest(state, skimTargets(state, h));
    if (f) return { t: 'power', power: 'skim', uid: f.uid, el: sloppy ? h.main : bestElement(state, h, f) };
  }
  // Angus: play a tune so his partner gets closer to the goal (or to a foe) and an extra die
  if (powers.tune && powers.tune.ok && !sloppy) {
    const p = partnerOf(state, h);
    const pf = targets ? fieldTo(state, p, targets) : null;
    const foes = aliveFoes(state).filter(f => !f.untargetable && !f.asleep);
    const val = (x, y) => pf ? -pf[key(x, y)] : foes.length ? -Math.min(...foes.map(f => Math.abs(dist(f.x, f.y, x, y) - 1))) : 0;
    let best = null, bv = val(p.x, p.y) + 0.5;
    for (const [x, y] of tuneTiles(state, h)) { const v = val(x, y); if (v > bv) { bv = v; best = [x, y]; } }
    if (best) return { t: 'power', power: 'tune', x: best[0], y: best[1] };
  }
  if (powers.glide && powers.glide.ok && targets) {
    const here = distGoal(h.x, h.y);
    let best = null, bd = here - 2;
    for (const [x, y] of glideTiles(state, h)) { const d = distGoal(x, y); if (d < bd) { bd = d; best = [x, y]; } }
    if (best) return { t: 'power', power: 'glide', x: best[0], y: best[1] };
  }
  if (powers.mapread && powers.mapread.ok && !sloppy && botRand(bot) < 0.5) return { t: 'power', power: 'mapread' };
  if (powers.rune && powers.rune.ok && state.heroes.some(x => x.hearts <= x.maxHearts - 3)) return { t: 'power', power: 'rune' };
  if (o.rest && h.hearts <= h.maxHearts - 3) return { t: 'rest' };
  return null;
}

function weakest(state, uids) {
  return uids.map(u => state.foes.find(f => f.uid === u)).sort((a, b) => a.hp - b.hp)[0];
}

function pickCard(state, h, o) {
  if (!o.cards.length) return null;
  const foes = aliveFoes(state);
  const near = r => foes.filter(f => state.heroes.some(x => dist(f.x, f.y, x.x, x.y) <= r)).length;
  const hurtMost = Math.max(...state.heroes.map(x => x.maxHearts - x.hearts));
  const low = state.heroes.some(x => x.hearts <= 3);
  for (const id of o.cards) {
    if (id === 'ember' && state.mist >= 5) return id;
    if (id === 'ailsa' && (low || state.mist >= 5 || hurtMost >= 5)) return id;
    if ((id === 'frost' || id === 'granite' || id === 'corrie') && state.heroes.some(x => foes.filter(f => dist(f.x, f.y, x.x, x.y) <= 2).length >= 3)) return id;
    if (id === 'thistle' && near(2) >= 3) return id;
    if (id === 'selkie' && (low || hurtMost >= 4)) return id;
    if (id === 'stonewing' && (state.mist >= 5 || state.heroes.every(x => Object.values(x.cd || {}).some(v => v > 1)))) return id;
    if ((id === 'bramble' || id === 'puffer') && near(1) >= 2) return id;
  }
  // a family doesn't take cards home unused: when the Mist is close to winning, play whatever is left
  if (state.mist >= 6) return o.cards[0];
  return null;
}

// The Mist Die put the creatures before this hero: Dash to the front?
//   smart: yes when a creature can bump you this round and you could hit it first (or you are hurt)
//   random: a coin flip (a 6-year-old deciding for fun); always / never: for the simulator
export function wantsDash(state, slot, policy, r) {
  if (policy === 'kid') policy = slot === 0 ? 'random' : 'smart';
  if (policy === 'random') return r() < 0.5;
  if (policy === 'always') return true;
  if (policy === 'never') return false;
  const h = state.heroes[slot];
  const foes = aliveFoes(state).filter(f => !f.asleep && !f.lurk && !f.untargetable);
  const threat = foes.some(f => dist(f.x, f.y, h.x, h.y) <= (f.move || 0) + 1 + (f.reach ? f.reach - 1 : 0));
  const canHit = foes.some(f => dist(f.x, f.y, h.x, h.y) <= h.move + 1);
  const low = h.hearts <= h.maxHearts / 2;
  return threat && (canHit || low);
}
