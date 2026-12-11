// Scenario 4 · Ogre Fog in Glencoe. Target 82%. First grid-square Map Quest, fog, lost villagers, Bogroot appears.
import { addFoe, addObject, placeHero, say, setChoice } from '../game.js';
import { dist, cheb, key, inBounds, canEnterTerrain, foeAt, heroAt, distanceField, isSolid, FRIENDLY, BLOCKING, ORTHO, DIRS, COLS, ROWS } from '../grid.js';

export const TUNE = { rest: true, stagHp: 9, lurkers: 3, grunts: 1, followSteps: 3, summon: false, spawns: [5, 6] };

const EXITS = [[5, 8], [6, 8]];
const VILLAGERS = [[1, 4], [6, 2], [2, 6]]; // B5, G3, C7 (Dec 8: G3 was E4, so 3-step villagers don't finish by round 4)
const FALLS = [[6, 6], [6, 7], [6, 8]];

export default {
  id: 4,
  key: 'glencoe',
  name: 'Ogre Fog in Glencoe',
  place: 'Glencoe',
  act: 1,
  target: 0.88,
  weather: 'clear',
  dragon: 'corrie',
  twistAt: 3,
  twistRound: 3, // Brian, Dec 11: the stag and the waterfall path always arrive by the end of round 3, even if the Mist was pushed back
  map: [
    'c...c.f',
    '..c...f',
    '.....cf',
    'c.c....',
    '...c...',
    '.c...c.',
    '...c...',
    '.c...c.',
    '.......',
  ],
  arrive: 'In Glencoe the mountains are so tall the fog gets stuck. Three paths lead through the valley. Only one is safe.',
  goalIcon: 'villager',

  setup(state) {
    placeHero(state, 0, 0, 0);
    placeHero(state, 1, 1, 0);
    for (let y = 2; y < ROWS; y++) for (let x = 0; x < COLS; x++) state.fog[key(x, y)] = true;
    VILLAGERS.forEach(([x, y], i) => addObject(state, { type: 'lost', x, y, found: false, saved: false, seed: i }));
    addObject(state, { type: 'exit', x: EXITS[0][0], y: EXITS[0][1] });
    // Corrie sleeps at the top of the waterfall (G9), clear of the secret path the villagers take behind it
    addObject(state, { type: 'sleepdragon', dragon: 'corrie', x: 6, y: 8, color: '#dfe6ee', hiddenUntil: 'falls' });
    const lurk = [[0, 6], [5, 4], [3, 7], [3, 5]];
    // the ogre at the narrow way out (E7) stands guard there: bonk it, or squeeze the villagers past by D8
    const post = () => ({});
    // Brian, Dec 7: two of Glencoe's Mistwalkers are Wisps now (the third lurker here, the step 5 drifter below)
    const lurkType = ['mistwalker', 'mistwalker', 'wisp', 'mistwalker'];
    for (let i = 0; i < TUNE.lurkers; i++) addFoe(state, lurkType[i], lurk[i][0], lurk[i][1], { lurk: true, asleep: true, ...post(...lurk[i]) });
    const grunts = [[4, 6], [1, 7]];
    for (let i = 0; i < TUNE.grunts; i++) addFoe(state, 'ogre', grunts[i][0], grunts[i][1], { lurk: true, asleep: true, ...post(...grunts[i]) });
    for (const [x, y] of [[2, 4]]) addFoe(state, 'cairnie', x, y, { lurk: true }); // a grumbly rock pile hiding in the fog
    state.flags.saved = 0;
    state.quest = {
      prompts: [
        'Grid squares! Letters go along the bottom, numbers up the side. The safe path starts at A1. Tap A1!',
        'Now find F6: go along to F, then up to 6. Tap F6!',
      ],
      answer: [[0, 0], [5, 5]],
      hint: 'Find the letter along the bottom first, then count up the side to the number.',
      progress: 0,
    };
  },

  onQuestSolved(state, ev) {
    // lift the fog along the safe path from A1 to F6
    const pass = (x, y) => canEnterTerrain(state, x, y, { kind: 'hero' }) && state.tiles[key(x, y)] !== 'bog';
    const field = distanceField([[5, 5]], pass);
    const path = [];
    let [x, y] = [0, 0];
    for (let i = 0; i < 40 && !(x === 5 && y === 5); i++) {
      let best = null, bd = field[key(x, y)];
      for (const d of ORTHO) { const nx = x + DIRS[d][0], ny = y + DIRS[d][1]; if (inBounds(nx, ny) && field[key(nx, ny)] < bd) { bd = field[key(nx, ny)]; best = [nx, ny]; } }
      if (!best) break;
      [x, y] = best; path.push(best);
    }
    const tiles = [];
    for (const [px, py] of path) if (state.fog[key(px, py)]) { state.fog[key(px, py)] = false; tiles.push([px, py]); }
    ev.push({ e: 'unfogmany', tiles, path: true });
    say(ev, 'The Living Map glows and the fog thins along the safe path! Find the 3 lost villagers: walk next to one, and at the end of every round they walk to the way out at F9.');
  },

  onChoice(state, id, opt, ev) {
    if (id !== 'split') return;
    if (opt === 'split') {
      state.flags.split = true;
      state.flags.moveBonus = 1;
      say(ev, 'You split up to search faster! Careful: when you are far apart, bumps hurt more.');
    } else {
      state.flags.together = true;
      for (const h of state.heroes) h.bonusDice++;
      state.stickers.push('s4.together');
      say(ev, 'Stronger together! Both heroes roll 1 extra die on every attack.');
    }
  },

  onEnter(state, hero, ev) { findVillagers(state, ev); },
  onReveal(state, ev) { findVillagers(state, ev); },

  onTurnEnd(state, hero, ev) { findVillagers(state, ev); },

  // At the end of every round, each found villager walks the same number of squares (3) toward the way out
  // (Brian, Dec 8: steady villagers who head somewhere sensible). The round they're found they catch their breath.
  onRoundEnd(state, ev) {
    for (const v of state.objects.filter(o => o.type === 'lost' && o.found && !o.saved)) {
      if (TUNE.rest && v.foundRound === state.round) continue; // just found: they catch their breath and set off next round
      // a Mist creature next to a villager scares them still, unless a hero is right beside them to be brave with
      const scary = state.foes.find(f => f.hp > 0 && !f.lurk && !f.heavy && dist(f.x, f.y, v.x, v.y) <= 1);
      const brave = state.heroes.some(h => dist(h.x, h.y, v.x, v.y) === 1);
      if (scary && !brave) { v.scared = true; backAway(state, v, scary, ev); }
      else { v.scared = false; followStep(state, v, ev); }
      if (isSafe(state, v.x, v.y)) {
        v.saved = true; v.gone = true; state.flags.saved++;
        ev.push({ e: 'saved', id: v.id, n: state.flags.saved });
        say(ev, state.flags.saved >= 3 ? 'All 3 villagers are safe! Hooray!' : `A villager is safe! ${3 - state.flags.saved} to go.`);
      }
    }
  },

  onUse() {},

  onMist(state, step, ev) {
    // Brian, Dec 2026: fewer Mistwalkers drift in (was one at every mist step 3-6), so Glencoe is gentler
    const spawn = { 3: [2, 8], 5: [6, 4], 6: [0, 7] }[step];
    if (!spawn || !TUNE.spawns.includes(step)) return;
    if (step === 5) { addFoe(state, 'wisp', spawn[0], spawn[1], {}, ev); say(ev, 'Flicker-flicker... a cold Wisp floats down the waterfall!', 'wisp'); }
    else { addFoe(state, 'mistwalker', spawn[0], spawn[1], {}, ev); say(ev, 'Mmmisty... a Mistwalker drifts down from the mountain!', 'mistwalker'); }
  },

  onTwist(state, ev) {
    addFoe(state, 'stag', 5, 7, { hp: TUNE.stagHp }, ev); // this scenario's boss
    for (const [x, y] of FALLS) { state.tiles[key(x, y)] = 'cobble'; state.fog[key(x, y)] = false; }
    ev.push({ e: 'terrain', tiles: FALLS, to: 'cobble' });
    ev.push({ e: 'unfogmany', tiles: FALLS });
    say(ev, 'Hrrraaough! A giant grey stag made of mist leaps down from the crags and blocks the way out! But look... a secret path behind the waterfall!', 'stag');
    setChoice(state, {
      id: 'split',
      prompt: 'Split up to cover two paths, or stay together?',
      options: [
        { id: 'split', label: 'Split up', help: 'Both heroes move 1 extra square. But apart, every bump hurts 1 more.' },
        { id: 'together', label: 'Stay together', help: 'Slower and safer. Both heroes roll 1 extra die on every attack!' },
      ],
    });
  },

  checkWin(state) { return state.flags.saved >= 3 && state.twisted; }, // never won before the stag and the waterfall path appear

  // gold square: the way out, once all 3 villagers are found and only the walk out is left
  finishSay: 'All the villagers are found! The gold square is the way out.',
  finishSquares(state) {
    const lost = state.objects.filter(o => o.type === 'lost');
    return lost.length && lost.every(o => o.found) && state.flags.saved < 3 ? [EXITS[0]] : null;
  },

  goal(state) {
    const found = state.objects.filter(o => o.type === 'lost' && o.found).length;
    const scared = state.objects.some(o => o.type === 'lost' && o.scared && !o.saved);
    return [...(scared ? [{ icon: 'villager', text: 'A villager is too scared to move!', done: false }] : []), { icon: 'villager', text: `Villagers safe ${state.flags.saved}/3` + (found > state.flags.saved ? ` · ${found - state.flags.saved} following` : ''), done: state.flags.saved >= 3 },
      { icon: 'villager', text: `From the round after you find them, villagers walk ${TUNE.followSteps} steps to the way out at the end of every round. A Mist creature next to one scares them still, unless a hero is beside them.`, rule: true, done: false }];
  },

  aiTargets(state, hero) {
    // a scared villager needs a hero to chase the foe away
    const scared = state.objects.find(o => o.type === 'lost' && o.scared && !o.saved);
    if (scared) {
      const f = state.foes.find(f => f.hp > 0 && !f.lurk && !f.heavy && dist(f.x, f.y, scared.x, scared.y) <= 1);
      if (f) return around(f.x, f.y);
    }
    // a Mist creature stands in a villager's way out: go and bonk the closest one
    const way = state.objects.filter(o => o.type === 'lost' && o.found && !o.saved).flatMap(o => inTheWay(state, o, exitGoals(state)))
      .map(u => state.foes.find(f => f.uid === u && f.hp > 0)).filter(Boolean)
      .sort((a, b) => dist(hero.x, hero.y, a.x, a.y) - dist(hero.x, hero.y, b.x, b.y))[0];
    if (way && !state.objects.some(o => o.type === 'lost' && !o.found && dist(hero.x, hero.y, o.x, o.y) <= 3)) return around(way.x, way.y);
    const mine = state.objects.filter(o => o.type === 'lost' && o.found && !o.saved && o.leader === hero.slot);
    const lost = state.objects.filter(o => o.type === 'lost' && !o.found);
    const partnerLeads = state.objects.some(o => o.type === 'lost' && o.found && !o.saved && o.leader !== hero.slot);
    if (lost.length) {
      const v = lost.sort((a, b) => dist(hero.x, hero.y, a.x, a.y) - dist(hero.x, hero.y, b.x, b.y))[0];
      return around(v.x, v.y);
    }
    // walk beside the villagers on their way out, never in front of them (only one fits on a square)
    const walking = state.objects.filter(o => o.type === 'lost' && o.found && !o.saved);
    if (walking.length) {
      const way = new Set(walking.flatMap(v => wayOut(state, v)).map(([x, y]) => key(x, y)));
      const v = walking.sort((a, b) => dist(hero.x, hero.y, a.x, a.y) - dist(hero.x, hero.y, b.x, b.y))[0];
      const spots = [];
      for (let x = 0; x < COLS; x++) for (let y = 0; y < ROWS; y++) {
        const d = dist(x, y, v.x, v.y);
        if (d >= 1 && d <= 2 && !way.has(key(x, y)) && canEnterTerrain(state, x, y, { kind: 'hero' })) spots.push([x, y, d]);
      }
      // right beside them is best: a villager with a hero beside them is brave enough to walk past Mist creatures
      const beside = spots.filter(p => p[2] === 1);
      if (spots.length) return (beside.length ? beside : spots).map(([x, y]) => [x, y]);
    }
    if (mine.length || partnerLeads || !lost.length) return state.twisted ? [[6, 7], [6, 6], [5, 6], [4, 8]] : [[5, 7], [4, 6], [5, 6]];
    return null;
  },

  aiChoice(state, c, r) { return c.id === 'split' ? (r < 0.5 ? 'split' : 'together') : null; },
};

// The way out: the signpost at F9 and the squares around it (E8, F8, and G8 once the waterfall path opens).
// A villager who reaches any of them is safe.
function isSafe(state, x, y) {
  if (cheb(x, y, EXITS[0][0], EXITS[0][1]) > 1) return false;
  const t = state.tiles[key(x, y)];
  return t !== 'crag' && t !== 'falls';
}
function exitGoals(state) {
  const out = [];
  for (let x = 4; x <= 6; x++) for (let y = 7; y <= 8; y++) if (isSafe(state, x, y)) out.push([x, y]);
  return out;
}

// the squares a found villager will walk through on the way out (for the hint and the bot: don't stand there)
function wayOut(state, v) {
  if (v.plan && v.plan.length) return v.plan;
  const field = distanceField(exitGoals(state), (x, y) => canEnterTerrain(state, x, y, { kind: 'hero' }) || !!heroAt(state, x, y) || (x === v.x && y === v.y));
  return pathDown(field, v.x, v.y, () => true);
}

function around(x, y) { return [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]; }

function findVillagers(state, ev) {
  for (const v of state.objects) {
    if (v.type !== 'lost' || v.found || state.fog[key(v.x, v.y)]) continue;
    const h = state.heroes.find(h => dist(h.x, h.y, v.x, v.y) === 1);
    if (h) {
      v.found = true; v.leader = h.slot; v.foundRound = state.round;
      ev && ev.push({ e: 'found', id: v.id, hero: h.slot });
      ev && say(ev, 'You found a lost villager! "Thank you! I know the way out now!"');
    }
  }
}

// A found villager walks TUNE.followSteps squares toward the way out, the same every time. Heroes and friends step
// aside to let them by (just like a villager steps aside for a hero), but nobody stops on anyone else's square.
// They take the shortest way that no Mist creature stands in (round the back of Bogroot by the waterfall path, if
// that's the only way), and once they pick a way round they stick to it while it stays open, so they never dither
// back and forth. If every way is blocked they head the straight way, never backwards, and wait for the heroes to
// clear it. A villager who bumps into a Mist creature hiding in the fog gives it away (it wakes up) and stops.
function followStep(state, v, ev) {
  const goals = exitGoals(state);
  const hiding = (x, y) => state.foes.find(f => f.hp > 0 && f.lurk && f.x === x && f.y === y);
  const awake = (x, y) => { const f = foeAt(state, x, y); return f && !f.lurk ? f : null; };
  // walkable for a villager: open ground, or a square a friend (hero, villager, dragon) can step aside from
  const ground = (x, y) => {
    const t = state.tiles[key(x, y)];
    if (BLOCKING.has(t) || t === 'water') return false;
    return state.objects.every(o => o === v || o.x !== x || o.y !== y || !isSolid(state, o) || FRIENDLY.has(o.type));
  };
  const free = (x, y) => !heroAt(state, x, y) && !foeAt(state, x, y) && state.objects.every(o => o === v || o.x !== x || o.y !== y || !isSolid(state, o));
  const open = (x, y) => ground(x, y) && !awake(x, y);
  const clear = distanceField(goals, ground); // the way if no Mist creature stood in it
  const start = clear[key(v.x, v.y)];
  // keep to the way already picked while it is still open and still starts from here
  let plan = v.plan && v.plan.length && dist(v.plan[0][0], v.plan[0][1], v.x, v.y) === 1 && v.plan.every(([a, b]) => open(a, b)) ? v.plan : null;
  if (!plan) {
    const field = distanceField(goals, open);
    plan = field[key(v.x, v.y)] < Infinity ? pathDown(field, v.x, v.y, open) : null;
  }
  let path = [];
  if (plan) {
    path = plan.slice(0, TUNE.followSteps);
  } else {
    // no open way: step the straight way (never backwards) until something is in the way
    const way = pathDown(clear, v.x, v.y, ground).slice(0, TUNE.followSteps);
    for (const sq of way) { if (awake(...sq)) break; path.push(sq); }
  }
  // a creature hiding in the fog on the way jumps out
  const hid = path.findIndex(([a, b]) => hiding(a, b));
  if (hid >= 0) {
    const lurker = hiding(...path[hid]);
    path = path.slice(0, hid);
    lurker.lurk = false; lurker.asleep = false;
    if (state.fog[key(lurker.x, lurker.y)]) { state.fog[key(lurker.x, lurker.y)] = false; ev.push({ e: 'unfog', x: lurker.x, y: lurker.y }); }
    ev.push({ e: 'reveal', uid: lurker.uid });
    say(ev, 'Eek! A Mist creature was hiding in the fog, right in the villager\'s way!');
  }
  // reaching the way out ends the walk; otherwise stop on a free square (step back behind a friend if need be)
  const out = path.findIndex(([a, b]) => isSafe(state, a, b));
  if (out >= 0) path = path.slice(0, out + 1);
  else while (path.length && !free(...path[path.length - 1])) path.pop();
  if (path.length) {
    [v.x, v.y] = path[path.length - 1];
    ev.push({ e: 'objmove', id: v.id, path });
  }
  v.plan = plan ? plan.slice(path.length) : null;
  if (v.plan && !v.plan.length) v.plan = null;
  // still not out? note which Mist creatures stand on the way, so the heroes (and the hint) know who to bonk
  v.blockers = path.length ? [] : inTheWay(state, v, goals);
}

// the squares from (x, y) down a distance field to its goal
function pathDown(field, x, y, ok) {
  const out = [];
  for (let i = 0; i < 40 && field[key(x, y)] > 0 && field[key(x, y)] < Infinity; i++) {
    let best = null, bd = field[key(x, y)];
    for (const d of ORTHO) {
      const nx = x + DIRS[d][0], ny = y + DIRS[d][1];
      if (inBounds(nx, ny) && ok(nx, ny) && field[key(nx, ny)] < bd) { bd = field[key(nx, ny)]; best = [nx, ny]; }
    }
    if (!best) break;
    [x, y] = best; out.push(best);
  }
  return out;
}

// A scared villager freezes until the heroes bonk the creature away. But if that creature is boxed in and has no
// way to the heroes, the villager hops one square back, so nobody is stuck for good.
function backAway(state, v, f, ev) {
  const field = distanceField(state.heroes.map(h => [h.x, h.y]), (x, y) => (canEnterTerrain(state, x, y, f) && !foeAt(state, x, y)) || (x === f.x && y === f.y));
  if (field[key(f.x, f.y)] < Infinity) return;
  let best = null, bd = dist(v.x, v.y, f.x, f.y);
  for (const d of ORTHO) {
    const nx = v.x + DIRS[d][0], ny = v.y + DIRS[d][1];
    if (!inBounds(nx, ny) || !canEnterTerrain(state, nx, ny, { kind: 'hero' }) || heroAt(state, nx, ny) || foeAt(state, nx, ny)) continue;
    const dd = Math.min(...state.foes.filter(o => o.hp > 0 && !o.lurk).map(o => dist(o.x, o.y, nx, ny)));
    if (dd > bd) { bd = dd; best = [nx, ny]; }
  }
  if (!best) return;
  v.x = best[0]; v.y = best[1];
  ev.push({ e: 'objmove', id: v.id, path: [best] });
}

// the Mist creatures on the villager's shortest way out, if you could walk through creatures
function inTheWay(state, v, goals) {
  const field = distanceField(goals, (x, y) => canEnterTerrain(state, x, y, { kind: 'hero' }) || (x === v.x && y === v.y) || !!foeAt(state, x, y));
  const out = [];
  let [x, y] = [v.x, v.y];
  for (let i = 0; i < 30 && field[key(x, y)] > 0 && field[key(x, y)] < Infinity; i++) {
    let best = null, bd = field[key(x, y)];
    for (const d of ORTHO) { const nx = x + DIRS[d][0], ny = y + DIRS[d][1]; if (inBounds(nx, ny) && field[key(nx, ny)] < bd) { bd = field[key(nx, ny)]; best = [nx, ny]; } }
    if (!best) break;
    [x, y] = best;
    const f = foeAt(state, x, y);
    if (f && !f.heavy) out.push(f.uid);
  }
  return out;
}
