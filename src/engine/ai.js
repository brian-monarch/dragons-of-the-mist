// "Reasonable family" bot. Used by the headless simulator and by the in-game Hint button.
// It plays sensibly but makes kid-style mistakes at a configurable rate.
import { options, activeHero, partnerOf, scenarioDef, teamUpStatus, aliveFoes, canHighFive } from './game.js';
import { dist, key, ORTHO, DIRS, lineTiles, foeAt, inBounds, canEnterTerrain, heroAt, distanceField, terrainAt } from './grid.js';
import { EMBER } from './data.js';
import { rand, pick } from './rng.js';

// RNG for the bot is separate from game RNG so hints never change the game's dice.
function botRand(bot) { bot.s = (bot.s * 1103515245 + 12345) & 0x7fffffff; return bot.s / 0x7fffffff; }

export function chooseAction(state, cfg = {}) {
  const bot = cfg.bot || (cfg.bot = { s: (cfg.seed || 7) & 0x7fffffff });
  const mistake = cfg.mistake ?? 0.12;
  const sc = scenarioDef(state);

  if (state.phase === 'quest') {
    const q = state.quest;
    const a = q.answer[q.progress || 0];
    return { t: 'quest', x: a[0], y: a[1] };
  }
  if (state.phase === 'choice') {
    const c = state.choice;
    if (sc.aiChoice) { const o = sc.aiChoice(state, c, botRand(bot)); if (o) return { t: 'choose', option: o }; }
    const opt = c.options[Math.floor(botRand(bot) * c.options.length)];
    return { t: 'choose', option: opt.id };
  }
  if (state.phase !== 'hero') return null;

  const h = activeHero(state);
  const p = partnerOf(state, h);
  const o = options(state);
  const targets = sc.aiTargets ? sc.aiTargets(state, h) : null;
  const goalField = targets ? fieldTo(state, h, targets) : null;
  const distGoal = (x, y) => goalField ? goalField[key(x, y)] : 0;

  // free stuff first
  const card = pickCard(state, h, o);
  if (card) return { t: 'card', id: card };

  if (!h.acted) {
    // Team-Up
    const tu = teamUpStatus(state);
    if (tu.ok) {
      const plan = planTeamUp(state, tu.t, targets, distGoal);
      if (plan && botRand(bot) > mistake) return plan;
    }

    // Movement (once per turn)
    if (!h.moved && o.moves.length) {
      if (botRand(bot) < mistake * 0.5) {
        const m = o.moves[Math.floor(botRand(bot) * o.moves.length)];
        return { t: 'move', x: m.x, y: m.y };
      }
      let best = null, bestS = scoreTile(state, h, p, h.x, h.y, targets, distGoal);
      for (const m of o.moves) {
        const s = scoreTile(state, h, p, m.x, m.y, targets, distGoal) - m.cost * 0.01;
        if (s > bestS + 0.001) { bestS = s; best = m; }
      }
      if (best) return { t: 'move', x: best.x, y: best.y };
    }

    // Action at current position
    if (canHighFive(state) && state.courage < state.maxCourage) return { t: 'highfive' };
    const act = pickAction(state, h, o, targets, distGoal, bot, mistake);
    if (act) return act;
  }
  if (canHighFive(state) && state.courage < state.maxCourage) return { t: 'highfive' };
  return { t: 'end' };
}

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
  if (adj.length) s += 1.5 + adj.reduce((m, f) => Math.max(m, f.hp <= h.attack ? 1.5 : 0.5), 0);
  // danger: foes that could reach me next foe phase
  let threat = 0;
  for (const f of foes) if (!f.asleep && dist(f.x, f.y, x, y) <= (f.move || 0) + 1) threat += f.hit;
  s -= threat * 0.35;
  // stay near partner (Isla alone gets hit harder, Ember gets sleepy)
  const pd = dist(p.x, p.y, x, y);
  if (pd === 1) s += 0.8;
  else if (pd <= 2) s += 0.4;
  if (h.id === 'isla' && pd > 2) s -= 0.6;
  return s;
}

function pickAction(state, h, o, targets, distGoal, bot, mistake) {
  const foes = aliveFoes(state);
  const sloppy = botRand(bot) < mistake;
  // scenario objects
  if (o.uses.length && !sloppy) return { t: 'use', id: o.uses[0] };
  const powers = Object.fromEntries(o.powers.map(x => [x.power, x]));
  // heal when low
  if (powers.rune && powers.rune.ok && state.courage <= 6) return { t: 'power', power: 'rune' };
  // fire puff: best line
  if (powers.firepuff && powers.firepuff.ok) {
    const len = EMBER[state.ember].puffLen + h.powerUp;
    let bestDir = null, bestN = 0;
    for (const d of ORTHO) {
      const n = lineTiles(state, h.x, h.y, d, len).filter(([x, y]) => { const f = foeAt(state, x, y); return f && !f.untargetable; }).length;
      if (n > bestN) { bestN = n; bestDir = d; }
    }
    if (bestN >= 2 || (bestN === 1 && !o.attacks.length)) return { t: 'power', power: 'firepuff', dir: bestDir };
  }
  if (powers.caber && powers.caber.ok && o.attacks.length) {
    const f = weakest(state, o.attacks);
    return { t: 'power', power: 'caber', uid: f.uid };
  }
  if (o.attacks.length) {
    const f = sloppy ? state.foes.find(x => x.uid === o.attacks[0]) : weakest(state, o.attacks);
    return { t: 'attack', uid: f.uid };
  }
  // compass to rush toward goal
  if (powers.compass && powers.compass.ok && targets) {
    const here = distGoal(h.x, h.y);
    if (here > 2) {
      let bestDir = null, bestGain = 1;
      for (const d of ORTHO) {
        const [dx, dy] = DIRS[d];
        let x = h.x, y = h.y;
        for (let i = 0; i < 2; i++) { const nx = x + dx, ny = y + dy; if (!inBounds(nx, ny) || !canEnterTerrain(state, nx, ny, h) || foeAt(state, nx, ny)) break; x = nx; y = ny; }
        const gain = here - distGoal(x, y);
        if (gain > bestGain) { bestGain = gain; bestDir = d; }
      }
      if (bestDir) return { t: 'power', power: 'compass', dir: bestDir };
    }
  }
  if (powers.rune && powers.rune.ok && state.courage <= 8) return { t: 'power', power: 'rune' };
  if (state.courage <= 7) return { t: 'huddle' };
  return null;
}

function weakest(state, uids) {
  return uids.map(u => state.foes.find(f => f.uid === u)).sort((a, b) => a.hp - b.hp)[0];
}

function planTeamUp(state, t, targets, distGoal) {
  const by = id => state.heroes.find(h => h.id === id);
  const foes = aliveFoes(state);
  switch (t.id) {
    case 'caber_flame': {
      const ham = by('hamish');
      let best = null, bestV = 0;
      for (const d of ORTHO) {
        const v = lineTiles(state, ham.x, ham.y, d, 5).reduce((s, [x, y]) => { const f = foeAt(state, x, y); return s + (f && !f.untargetable ? (f.hp <= 3 ? 2 : 1.5) : 0); }, 0);
        if (v > bestV) { bestV = v; best = d; }
      }
      return bestV >= 3 ? { t: 'teamup', dir: best } : null;
    }
    case 'dragon_shield': {
      let adj = 0;
      for (const h of state.heroes) adj += foes.filter(f => dist(f.x, f.y, h.x, h.y) === 1).length;
      return (adj >= 2 || (state.mist >= 5 && adj >= 1)) ? { t: 'teamup' } : null;
    }
    case 'star_path': {
      if (!targets) return null;
      const mor = by('morag');
      const here = distGoal(mor.x, mor.y);
      if (here < 6) return null;
      let best = null, bestD = here;
      for (let x = 0; x < 7; x++) for (let y = 0; y < 9; y++) {
        if (dist(mor.x, mor.y, x, y) > 6 || !canEnterTerrain(state, x, y, mor) || foeAt(state, x, y) || state.fog[key(x, y)]) continue;
        const d = distGoal(x, y);
        if (d < bestD) { bestD = d; best = [x, y]; }
      }
      return best && here - bestD >= 4 ? { t: 'teamup', x: best[0], y: best[1] } : null;
    }
    case 'trailblazer': {
      const ham = by('hamish');
      let best = null, bestV = 0;
      for (const d of ORTHO) {
        let v = 0;
        for (let i = 1; i <= 3; i++) {
          const x = ham.x + DIRS[d][0] * i, y = ham.y + DIRS[d][1] * i;
          if (!inBounds(x, y)) break;
          const f = foeAt(state, x, y); if (f) v += 1.5;
          const tt = terrainAt(state, x, y); if ((tt === 'wall' || tt === 'crag') && targets) v += 0.5;
        }
        if (targets) { const [dx, dy] = DIRS[d]; v += (distGoal(ham.x, ham.y) - distGoal(Math.max(0, Math.min(6, ham.x + dx * 3)), Math.max(0, Math.min(8, ham.y + dy * 3)))) * 0.5; }
        if (v > bestV) { bestV = v; best = d; }
      }
      return bestV >= 3 ? { t: 'teamup', dir: best } : null;
    }
  }
  return null;
}

function pickCard(state, h, o) {
  if (!o.cards.length) return null;
  const foes = aliveFoes(state);
  for (const id of o.cards) {
    if (id === 'ember' && state.mist >= 5) return id;
    if (id === 'ailsa' && (state.courage <= 4 || state.mist >= 6)) return id;
    if ((id === 'frost' || id === 'granite' || id === 'corrie') && state.heroes.some(x => foes.filter(f => dist(f.x, f.y, x.x, x.y) <= 2).length >= 3)) return id;
    if (id === 'thistle' && foes.filter(f => state.heroes.some(x => dist(f.x, f.y, x.x, x.y) <= 2)).length >= 3) return id;
    if (id === 'selkie' && state.courage <= 5) return id;
    if (id === 'stonewing' && state.mist >= 5) return id;
    if ((id === 'bramble' || id === 'puffer') && foes.filter(f => state.heroes.some(x => dist(f.x, f.y, x.x, x.y) === 1)).length >= 2) return id;
  }
  return null;
}
