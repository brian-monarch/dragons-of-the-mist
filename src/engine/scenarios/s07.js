// Scenario 7 · The Fairy Pools of Skye. Target 75%. Campaign midpoint.
// Collect the Star Pebbles (step on them). The first pebble shows a picture: Selkie sleeps in the pool whose
// stone has the same picture. Stones turn over when a hero stands next to them. Bog Mistwalkers rise from the
// pools every round. Twist: a pool shows a vision of Nessie, crying, with the Gloom Pearl on her crown.
// Choice: keep all the pebbles, or throw one in for Nessie (then you need one more).
import { addFoe, addObject, placeHero, say, setChoice, partnerOf } from '../game.js';
import { dist, cheb, key, ROWS } from '../grid.js';
import { rand } from '../rng.js';

export const TUNE = { need: 3, rightPools: 4, carrierHp: 7, giftDist: 1, riseFrom: 1, riseEvery: 1, rattleHp: 10, whistleEvery: 3, riseMinDist: 2 };

export const SYMBOLS = ['fish', 'shell', 'moon', 'star', 'heart'];
export const SYMBOL_NAMES = { fish: 'fish', shell: 'seashell', moon: 'moon', star: 'star', heart: 'heart' };
const POOLS = [
  { tiles: [[0, 7], [1, 7], [0, 8], [1, 8]], stone: [2, 7] },   // stone C8
  { tiles: [[5, 7], [6, 7], [5, 8], [6, 8]], stone: [4, 7] },   // stone E8
  { tiles: [[0, 4], [1, 4]], stone: [2, 4] },                   // stone C5
  { tiles: [[5, 4], [6, 4]], stone: [4, 4] },                   // stone E5
  { tiles: [[2, 1], [3, 1]], stone: [4, 1] },                   // stone E2
];
const PEBBLES = [[6, 3], [0, 6], [3, 8]];   // G4 on the ground; A7 and D9 inside glowing Bog Mistwalkers

const SCENARIO = {
  id: 7,
  key: 'skye',
  name: 'The Fairy Pools of Skye',
  place: 'Isle of Skye',
  act: 2,
  target: 0.75,
  weather: 'drizzle',
  dragon: 'selkie',
  twistAt: 4,
  map: [
    'ww.h.ww',
    'ww...ww',
    '.......',
    '..h.b..',
    'ww...ww',
    '.......',
    '.b...h.',
    '..ww...',
    '.......',
  ],
  arrive: 'The Fairy Pools are the clearest blue water in Scotland. Every pool is a secret doorway, and a sea dragon is hiding in one of them.',
  goalIcon: 'pebble',

  setup(state) {
    placeHero(state, 0, 5, 0);
    placeHero(state, 1, 6, 0);
    // shuffle the pictures onto the pool stones; one of them is Selkie's pool
    const syms = SYMBOLS.slice();
    for (let i = syms.length - 1; i > 0; i--) { const j = Math.floor(rand(state) * (i + 1)); [syms[i], syms[j]] = [syms[j], syms[i]]; }
    POOLS.forEach((p, i) => addObject(state, { type: 'poolstone', x: p.stone[0], y: p.stone[1], block: true, symbol: syms[i], pool: i, flipped: false, useLabel: 'Wake Selkie' }));
    const right = Math.floor(rand(state) * TUNE.rightPools); // never the pool right next to where you start
    state.flags.pool = right;
    state.flags.symbol = syms[right];
    const [sx, sy] = POOLS[right].tiles[0];
    addObject(state, { type: 'sleepdragon', dragon: 'selkie', x: sx, y: sy, color: '#c9d6df', hiddenUntil: 'woken', underwater: true });
    // one pebble twinkles on the ground; two more glow inside Bog Mistwalkers (bonk them and the pebble pops out)
    addObject(state, { type: 'pebble', x: PEBBLES[0][0], y: PEBBLES[0][1] });
    PEBBLES.slice(1).forEach(([x, y], i) => addFoe(state, i ? 'mistwalker' : 'bogwalker', x, y, { pebble: true, glow: true, hp: TUNE.carrierHp, move: 1 }));
    state.flags.pebbles = 0;
    state.flags.need = TUNE.need;
    state.flags.known = false;
    state.quest = {
      prompts: [
        'Map key: a star means a Star Pebble! The first star is at G4. Find G along the bottom, then go up to 4. Tap G4!',
        'Look! The next star is glowing inside a Bog Mistwalker at A7. Tap A7!',
        'And a Mistwalker has swallowed one at D9. Tap D9!',
      ],
      answer: PEBBLES,
      hint: 'Find the letter along the bottom first, then count up the side to the number.',
      progress: 0,
    };
  },

  onQuestSolved(state, ev) {
    say(ev, 'Step on the Star Pebble to pick it up. Two greedy Mistwalkers swallowed the others: bonk the glowing ones and the pebbles pop out! The first pebble shows a secret picture.');
    if (state.campaign.tokens.includes('whistle')) say(ev, 'Toot toot! You brought the Train Whistle. It will scare Bog Mistwalkers back into the pools.');
  },

  onEnter(state, hero, ev) {
    pickPebble(state, hero, ev);
    flipStones(state, ev);
  },
  onTurnEnd(state, hero, ev) { flipStones(state, ev); },

  onUse(state, hero, obj, ev) {
    if (obj.type !== 'poolstone') return;
    state.flags.woken = true;
    ev.push({ e: 'selkie', pool: obj.pool });
    say(ev, 'You drop the Star Pebbles into the pool. Plip, plop, plip! The water glows silver... and up pops Selkie the sea dragon, wide awake!');
  },

  onChoice(state, id, opt, ev) {
    if (id !== 'nessie') return;
    if (opt === 'gift') {
      state.flags.gift = true;
      state.stickers.push('s7.gift');
      if (state.flags.pebbles > 0) state.flags.pebbles--;
      else state.flags.need++;
      const spot = giftSpot(state);
      if (spot) addObject(state, { type: 'pebble', x: spot[0], y: spot[1] });
      ev.push({ e: 'gift' });
      say(ev, 'You throw a Star Pebble into the pool for Nessie. Far away, a sad song turns a tiny bit happier. And look: a new pebble twinkles nearby!');
      updateUse(state);
    } else {
      state.flags.keptPebbles = true;
      say(ev, 'You keep all your pebbles safe. They will glow in your pocket for the rest of the journey.');
    }
  },

  onFoeDefeated(state, foe, ev) {
    if (!foe.pebble) return;
    foe.pebble = false;
    ev.push({ e: 'pebblepop', x: foe.x, y: foe.y });
    gainPebble(state, ev, 'Pop! A Star Pebble flies out of the Mistwalker and into your hand!');
  },

  onRoundEnd(state, ev) {
    // the Train Whistle scares one Bog Mistwalker back into the pools every third round
    if (state.campaign.tokens.includes('whistle') && state.round % TUNE.whistleEvery === 0) {
      const bogs = state.foes.filter(f => f.hp > 0 && f.type === 'bogwalker' && !f.pebble);
      const f = bogs.sort((a, b) => nearHero(state, a) - nearHero(state, b))[0];
      if (f) { f.hp = 0; ev.push({ e: 'floataway', uid: f.uid }); say(ev, 'TOOT TOOT! The Train Whistle scares a Bog Mistwalker back into the water!'); }
    }
    if (state.round >= TUNE.riseFrom && (state.round - TUNE.riseFrom) % TUNE.riseEvery === 0) rise(state, ev);
  },

  onTwist(state, ev) {
    ev.push({ e: 'vision' });
    const morag = state.heroes.find(h => h.id === 'morag');
    say(ev, 'The pools go still. In the water you see a picture: Nessie, deep under Loch Ness, crying. The Gloom Pearl glows grey on her crown.');
    say(ev, `${morag ? morag.name + ' hears' : 'You hear'} a sad song in the water. Is Nessie bad... or is she trapped?`);
    const r = addFoe(state, 'rattlebones', 3, 7, { hp: TUNE.rattleHp }, ev);
    if (r) say(ev, 'Rattle rattle, toot! Captain Rattlebones jumps out of a pool. "No peeking! The Gloom Pearl is a SECRET!"', 'rattlebones');
    setChoice(state, {
      id: 'nessie',
      prompt: 'Nessie looks so sad. Throw a Star Pebble into the pool for her?',
      options: [
        { id: 'gift', label: 'Throw one for Nessie', help: 'A kind gift. A new pebble pops up nearby to pick up, and your kindness will help Nessie at the very end.' },
        { id: 'keep', label: 'Keep all our pebbles', help: 'Keep them safe. Their glow gives Ember 2 sparks at the start of every Highlands adventure.' },
      ],
    });
  },

  checkWin(state) { return !!state.flags.woken; },

  // gold square: Selkie's stone, once the pebbles are found and the right stone is turned over
  finishSay: 'The gold square is Selkie\'s stone. Go and wake her!',
  finishSquares(state) {
    const f = state.flags, stone = rightStone(state);
    return stone && f.pebbles >= f.need && f.known && stone.flipped && !f.woken ? [[stone.x, stone.y]] : null;
  },

  goal(state) {
    const f = state.flags;
    const out = [{ icon: 'pebble', text: f.pebbles >= f.need ? 'Star Pebbles found!' : `Star Pebbles ${f.pebbles}/${f.need}`, done: f.pebbles >= f.need }];
    const stone = rightStone(state);
    if (!f.known) out.push({ icon: 'dragon', text: 'Find Selkie\'s pool', done: false });
    else out.push({ icon: 'dragon', text: stone.flipped ? `Selkie's pool: the ${SYMBOL_NAMES[f.symbol]} stone` : `Find the ${SYMBOL_NAMES[f.symbol]} stone by a pool`, done: !!f.woken });
    return out;
  },

  aiTargets(state, hero) {
    const f = state.flags;
    const p = partnerOf(state, hero);
    const around = (x, y) => [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1], [x + 1, y + 1], [x - 1, y - 1], [x + 1, y - 1], [x - 1, y + 1]];
    const stone = rightStone(state);
    const pebbles = state.objects.filter(o => o.type === 'pebble' && !o.gone)
      .concat(state.foes.filter(x => x.hp > 0 && x.pebble).map(x => ({ x: x.x, y: x.y, foe: true })));
    if (f.pebbles >= f.need && f.known && stone.flipped) return [[stone.x + 1, stone.y], [stone.x - 1, stone.y], [stone.x, stone.y + 1], [stone.x, stone.y - 1]];
    if (pebbles.length && f.pebbles < f.need) {
      const mine = pebbles.slice().sort((a, b) => dist(hero.x, hero.y, a.x, a.y) - dist(hero.x, hero.y, b.x, b.y))
        .find(o => dist(hero.x, hero.y, o.x, o.y) <= dist(p.x, p.y, o.x, o.y) || pebbles.length === 1);
      if (mine) return mine.foe ? [[mine.x + 1, mine.y], [mine.x - 1, mine.y], [mine.x, mine.y + 1], [mine.x, mine.y - 1]] : [[mine.x, mine.y]];
    }
    // explore: walk past the stones nobody has turned over yet
    const hidden = state.objects.filter(o => o.type === 'poolstone' && !o.flipped);
    if (f.known && !stone.flipped && hidden.length) {
      const s = hidden.sort((a, b) => dist(hero.x, hero.y, a.x, a.y) - dist(hero.x, hero.y, b.x, b.y))[0];
      return around(s.x, s.y);
    }
    if (pebbles.length) { const o = pebbles.sort((a, b) => dist(hero.x, hero.y, a.x, a.y) - dist(hero.x, hero.y, b.x, b.y))[0]; return o.foe ? [[o.x + 1, o.y], [o.x - 1, o.y], [o.x, o.y + 1], [o.x, o.y - 1]] : [[o.x, o.y]]; }
    if (stone.flipped) return [[stone.x + 1, stone.y], [stone.x - 1, stone.y], [stone.x, stone.y + 1], [stone.x, stone.y - 1]];
    if (hidden.length) { const s = hidden.sort((a, b) => dist(hero.x, hero.y, a.x, a.y) - dist(hero.x, hero.y, b.x, b.y))[0]; return around(s.x, s.y); }
    return null;
  },

  aiChoice(state, c, r) { return c.id === 'nessie' ? (r < 0.5 ? 'gift' : 'keep') : null; },
};

// the pool thanks you: a new pebble pops up right next to the young hero, on dry land nobody is standing on
function giftSpot(state) {
  const h = state.heroes[0];
  let best = null, bd = 99;
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < 7; x++) {
    const t = state.tiles[key(x, y)];
    if (t === 'water' || state.objects.some(o => !o.gone && o.x === x && o.y === y) || state.foes.some(f => f.hp > 0 && f.x === x && f.y === y) || state.heroes.some(q => q.x === x && q.y === y)) continue;
    const d = Math.abs(dist(h.x, h.y, x, y) - TUNE.giftDist);
    if (d < bd) { bd = d; best = [x, y]; }
  }
  return best;
}

export default SCENARIO;

function rightStone(state) { return state.objects.find(o => o.type === 'poolstone' && o.pool === state.flags.pool); }
function nearHero(state, f) { return Math.min(...state.heroes.map(h => dist(h.x, h.y, f.x, f.y))); }

function pickPebble(state, hero, ev) {
  const peb = state.objects.find(o => o.type === 'pebble' && !o.gone && o.x === hero.x && o.y === hero.y);
  if (!peb) return;
  peb.gone = true;
  ev.push({ e: 'pickup', id: peb.id, type: 'pebble', hero: hero.slot });
  gainPebble(state, ev, null);
}

function gainPebble(state, ev, intro) {
  state.flags.pebbles++;
  const f = state.flags;
  if (intro) say(ev, intro);
  if (!f.known) {
    f.known = true;
    ev.push({ e: 'clue', symbol: f.symbol });
    say(ev, `A Star Pebble! It glows, and a picture appears on it: a ${SYMBOL_NAMES[f.symbol]}! Selkie sleeps in the pool with the ${SYMBOL_NAMES[f.symbol]} stone. Stand next to a stone to turn it over.`);
  } else say(ev, f.pebbles >= f.need ? `That's all the Star Pebbles! Now find the ${SYMBOL_NAMES[f.symbol]} stone and wake Selkie.` : `Another Star Pebble! ${f.need - f.pebbles} more to go.`);
  updateUse(state);
  // the vision in the pool is the heart of this adventure: it comes at the second pebble if the Mist hasn't brought it yet
  if (f.pebbles >= 2 && !state.twisted) {
    state.twisted = true;
    ev.push({ e: 'twist' });
    SCENARIO.onTwist(state, ev);
  }
}

function flipStones(state, ev) {
  for (const s of state.objects) {
    if (s.type !== 'poolstone' || s.flipped) continue;
    if (!state.heroes.some(h => cheb(h.x, h.y, s.x, s.y) <= 1)) continue;
    s.flipped = true;
    const right = s.pool === state.flags.pool;
    ev.push({ e: 'flip', id: s.id, symbol: s.symbol, right: right && state.flags.known });
    if (state.flags.known) say(ev, right ? `The ${SYMBOL_NAMES[s.symbol]}! This is Selkie's pool!` : `A ${SYMBOL_NAMES[s.symbol]}. Not this pool. Keep looking!`);
    else say(ev, `This stone has a ${SYMBOL_NAMES[s.symbol]} on it. Remember it!`);
  }
  updateUse(state);
}

// the Wake Selkie button appears at the right stone once every pebble is found
function updateUse(state) {
  const s = rightStone(state);
  if (s) s.use = !!(state.flags.pebbles >= state.flags.need && s.flipped && state.flags.known);
}

// Each round a Bog Mistwalker squelches out of a pool a little way ahead of the heroes (never right next to them).
function rise(state, ev) {
  const far = POOLS.map((p, i) => ({ i, d: Math.min(...p.tiles.map(([x, y]) => nearHeroXY(state, x, y))) }))
    .filter(p => p.d >= TUNE.riseMinDist).sort((a, b) => a.d - b.d);
  const pick = far[0];
  if (!pick) return;
  const [x, y] = POOLS[pick.i].tiles[0];
  const f = addFoe(state, 'bogwalker', x, y, {}, ev);
  if (f) say(ev, 'Mmmsquelch... a Bog Mistwalker rises out of a pool!', 'bogwalker');
}
function nearHeroXY(state, x, y) { return Math.min(...state.heroes.map(h => dist(h.x, h.y, x, y))); }

export { ROWS, key };
