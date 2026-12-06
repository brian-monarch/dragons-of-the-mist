// Scenario 4 · Ogre Fog in Glencoe. Target 82%. First grid-square Map Quest, fog, lost villagers, Bogroot appears.
import { addFoe, addObject, placeHero, say, setChoice } from '../game.js';
import { dist, cheb, key, inBounds, canEnterTerrain, foeAt, heroAt, distanceField, ORTHO, DIRS, COLS, ROWS } from '../grid.js';

export const TUNE = { bogrootHp: 10, lurkers: 4, grunts: 1, followSteps: 2 };

const EXITS = [[5, 8], [6, 8]];
const VILLAGERS = [[1, 4], [4, 3], [2, 6]];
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
  twistAt: 4,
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
    VILLAGERS.forEach(([x, y], i) => addObject(state, { type: 'lost', x, y, block: false, found: false, saved: false, seed: i }));
    addObject(state, { type: 'exit', x: EXITS[0][0], y: EXITS[0][1] });
    addObject(state, { type: 'sleepdragon', dragon: 'corrie', x: 6, y: 7, color: '#dfe6ee', hiddenUntil: 'falls' });
    const lurk = [[0, 6], [5, 4], [3, 7], [3, 5]];
    for (let i = 0; i < TUNE.lurkers; i++) addFoe(state, 'mistwalker', lurk[i][0], lurk[i][1], { lurk: true, asleep: true });
    const grunts = [[4, 6], [1, 7]];
    for (let i = 0; i < TUNE.grunts; i++) addFoe(state, 'ogre', grunts[i][0], grunts[i][1], { lurk: true, asleep: true });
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
    say(ev, 'The Living Map glows and the fog thins along the safe path! Find the 3 lost villagers and lead them to the far end of the glen at F9.');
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

  onTurnEnd(state, hero, ev) {
    findVillagers(state, ev);
    // found villagers hurry toward the way out on their own
    for (const v of state.objects.filter(o => o.type === 'lost' && o.found && !o.saved)) {
      if (state.foes.some(f => f.hp > 0 && !f.lurk && !f.heavy && dist(f.x, f.y, v.x, v.y) <= 1)) { v.scared = true; continue; }
      v.scared = false;
      const goal = state.twisted ? [[6, 7], [6, 8]] : [[5, 8], [4, 8]];
      followStep(state, v, goal, ev);
      if (EXITS.some(([ex, ey]) => cheb(v.x, v.y, ex, ey) <= 1) && (ex0Open(state) || cheb(v.x, v.y, 5, 8) <= 1)) {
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
    if (spawn) { addFoe(state, 'mistwalker', spawn[0], spawn[1], {}, ev); say(ev, 'Mmmisty... a Mistwalker drifts down from the mountain!', 'mistwalker'); }
  },

  onTwist(state, ev) {
    const b = addFoe(state, 'bogroot', 5, 7, { hp: TUNE.bogrootHp, heavy: true }, ev);
    if (b) { b.maxHp = TUNE.bogrootHp; }
    for (const [x, y] of FALLS) { state.tiles[key(x, y)] = 'cobble'; state.fog[key(x, y)] = false; }
    ev.push({ e: 'terrain', tiles: FALLS, to: 'cobble' });
    ev.push({ e: 'unfogmany', tiles: FALLS });
    say(ev, 'STOMP STOMP! Ogre King Bogroot blocks the way out! "Nobody leaves MY glen!" But look... a secret path behind the waterfall!', 'bogroot');
    setChoice(state, {
      id: 'split',
      prompt: 'Split up to cover two paths, or stay together?',
      options: [
        { id: 'split', label: 'Split up', help: 'Both heroes move 1 extra square. But apart, every bump hurts 1 more.' },
        { id: 'together', label: 'Stay together', help: 'Slower and safer. Both heroes roll 1 extra die on every attack!' },
      ],
    });
  },

  checkWin(state) { return state.flags.saved >= 3; },

  // gold square: the way out, once all 3 villagers are found and only the walk out is left
  finishSay: 'All the villagers are found! The gold square is the way out.',
  finishSquares(state) {
    const lost = state.objects.filter(o => o.type === 'lost');
    return lost.length && lost.every(o => o.found) && state.flags.saved < 3 ? [EXITS[0]] : null;
  },

  goal(state) {
    const found = state.objects.filter(o => o.type === 'lost' && o.found).length;
    const scared = state.objects.some(o => o.type === 'lost' && o.scared && !o.saved);
    return [...(scared ? [{ icon: 'villager', text: 'A villager is too scared to move!', done: false }] : []), { icon: 'villager', text: `Villagers safe ${state.flags.saved}/3` + (found > state.flags.saved ? ` · ${found - state.flags.saved} following` : ''), done: state.flags.saved >= 3 }];
  },

  aiTargets(state, hero) {
    // a scared villager needs a hero to chase the foe away
    const scared = state.objects.find(o => o.type === 'lost' && o.scared && !o.saved);
    if (scared) {
      const f = state.foes.find(f => f.hp > 0 && !f.lurk && !f.heavy && dist(f.x, f.y, scared.x, scared.y) <= 1);
      if (f) return around(f.x, f.y);
    }
    const mine = state.objects.filter(o => o.type === 'lost' && o.found && !o.saved && o.leader === hero.slot);
    const lost = state.objects.filter(o => o.type === 'lost' && !o.found);
    const partnerLeads = state.objects.some(o => o.type === 'lost' && o.found && !o.saved && o.leader !== hero.slot);
    if (lost.length) {
      const v = lost.sort((a, b) => dist(hero.x, hero.y, a.x, a.y) - dist(hero.x, hero.y, b.x, b.y))[0];
      return around(v.x, v.y);
    }
    if (mine.length || partnerLeads || !lost.length) return state.twisted ? [[6, 7], [6, 6], [5, 6], [4, 8]] : [[5, 7], [4, 6], [5, 6]];
    return null;
  },

  aiChoice(state, c, r) { return c.id === 'split' ? (r < 0.5 ? 'split' : 'together') : null; },
};

function ex0Open() { return true; }

function around(x, y) { return [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]; }

function findVillagers(state, ev) {
  for (const v of state.objects) {
    if (v.type !== 'lost' || v.found || state.fog[key(v.x, v.y)]) continue;
    const h = state.heroes.find(h => dist(h.x, h.y, v.x, v.y) === 1);
    if (h) {
      v.found = true; v.leader = h.slot;
      ev && ev.push({ e: 'found', id: v.id, hero: h.slot });
      ev && say(ev, 'You found a lost villager! "Thank you! I know the way out now!"');
    }
  }
}

function followStep(state, v, goals, ev) {
  const blocked = (x, y) => !canEnterTerrain(state, x, y, { kind: 'hero' }) && !(x === v.x && y === v.y);
  const field = distanceField(goals, (x, y) => !blocked(x, y));
  const path = [];
  v.block = false;
  for (let s = 0; s < TUNE.followSteps; s++) {
    if (field[key(v.x, v.y)] === 0) break;
    let best = null, bd = field[key(v.x, v.y)];
    for (const d of ORTHO) {
      const nx = v.x + DIRS[d][0], ny = v.y + DIRS[d][1];
      if (!inBounds(nx, ny) || blocked(nx, ny)) continue;
      if (field[key(nx, ny)] < bd) { bd = field[key(nx, ny)]; best = [nx, ny]; }
    }
    if (!best) break;
    v.x = best[0]; v.y = best[1]; path.push(best);
  }
  if (path.length) ev.push({ e: 'objmove', id: v.id, path });
}
