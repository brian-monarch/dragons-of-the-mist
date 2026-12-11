// Scenario 10 · The Ring of Standing Stones (Clava Cairns). Target 66%. Act 3 (paired with 9).
// Five cold standing stones in a ring. Light them in order (the next one glows): get within 3 squares of it and tap Light,
// or puff dragon fire at it. Not while a Mist creature stands next to it. Mist creatures next to the newest flame
// after their turn blow it out, unless as many heroes stand guard beside it. Old Fergus sleeps inside the centre stone under a spell.
// Twist: the lit stones shine the Living Map into the sky and Fergus wakes up with the clue for the finale.
// Captain Rattlebones makes his last stand. Choice: chase the fleeing Mistwalkers (free more villagers,
// sticker, and a spring in your step) or keep the stones lit (the flames burning now can't be blown out,
// and the Pearl needs 1 fewer hit in the finale).
import { addFoe, addObject, placeHero, say, setChoice } from '../game.js';
import { dist, cheb, ROWS } from '../grid.js';

export const TUNE = { stones: 5, walkersFrom: 1, every: 1, rattleHp: 5, double: [5], reach: 2 };

const STONES = [[1, 2], [1, 5], [3, 7], [5, 5], [5, 2]]; // B3, B6, D8, F6, F3: once round the ring
const CENTRE = [3, 4];                                    // D5, Fergus asleep in the centre stone
const STONEWING = [3, 8];                                 // D9
const EDGES = [[0, 8], [6, 8], [0, 0], [6, 0], [0, 4], [6, 4]];

export default {
  id: 10,
  key: 'clava',
  name: 'The Ring of Standing Stones',
  place: 'Clava Cairns',
  act: 3,
  target: 0.66,
  weather: 'clear',
  dragon: 'stonewing',
  twistAt: 4,
  map: [
    't.....t',
    '.......',
    '.h.....',
    '.......',
    'h.....h',
    '.......',
    '.....h.',
    '.......',
    't.....t',
  ],
  arrive: 'This is Clava, where the dragons kept the Heart of Alba. Once the stones glowed like candles. Now every stone is cold and dark.',
  goalIcon: 'fire',

  setup(state) {
    placeHero(state, 0, 2, 0);
    placeHero(state, 1, 4, 0);
    STONES.forEach(([x, y], i) => addObject(state, { type: 'ringstone', x, y, n: i, block: true, lit: false, use: i === 0, useLabel: 'Light', useRange: TUNE.reach, guarded: true })); // no lighting with a Mist creature next to it
    addObject(state, { type: 'fergusstone', x: CENTRE[0], y: CENTRE[1], block: true });
    addObject(state, { type: 'sleepdragon', dragon: 'stonewing', x: STONEWING[0], y: STONEWING[1], color: '#6c7b70', block: true });
    addFoe(state, 'mistwalker', 0, 7);
    addFoe(state, 'wisp', 6, 8); // a cold Wisp, drawn to the dark stones
    // this scenario's boss leads the march from the start; the last stone won't light until he is popped
    addFoe(state, 'rattlebones', 3, 2, { hp: TUNE.rattleHp });
    state.flags.hot = -1;
    state.flags.lit = 0;
    state.flags.safe = 0;
    state.quest = {
      prompts: [
        'Grid squares! The stones must be lit in order, all the way round the ring. The first stone is at B3. Tap B3!',
        'The second stone is at B6. Tap B6!',
        'The third is at the top: D8. Tap D8!',
        'The fourth is at F6. Tap F6!',
        'And the last one is at F3. Tap F3!',
      ],
      answer: STONES,
      hint: 'Find the letter along the bottom first, then count up the side to the number.',
      progress: 0,
    };
  },

  onQuestSolved(state, ev) {
    say(ev, 'Rattle rattle, TOOOT! Captain Rattlebones is here, leading the Mist creatures. "Nobody lights these candles! Nessie\'s secret stays secret!" The last stone will not light until he is popped.', 'rattlebones');
    say(ev, 'The first stone glows a little, waiting for fire. Get close to it, 2 squares away or nearer, and tap Light, or puff dragon fire at it. A stone will not light while a Mist creature is next to it: bonk it away first. Mist creatures also try to blow out the newest flame: stand guard next to it.');
  },

  onChoice(state, id, opt, ev) {
    if (id !== 'stones') return;
    if (opt === 'keep') {
      state.flags.keep = true;
      state.flags.safe = state.flags.lit;
      ev.push({ e: 'stonesafe', n: state.flags.safe });
      say(ev, state.flags.lit ? 'You cup your hands around the flames. The lit stones burn bright and strong now: no Mistwalker can blow them out!' : 'You guard the ring. The Pearl will be a little weaker in the finale!');
    } else {
      state.flags.chase = true;
      state.flags.moveBonus = 1;
      state.stickers.push('s10.villagers');
      say(ev, 'After them! Running after the Mistwalkers puts a spring in your step: both heroes walk 1 extra square. And look, you freed some villagers they had muddled!');
    }
  },

  onUse(state, hero, obj, ev) {
    if (obj.type === 'ringstone') lightStone(state, obj, ev);
  },

  onFire(state, hero, tiles, ev) {
    const next = nextStone(state);
    if (next && tiles.some(([x, y]) => x === next.x && y === next.y)) lightStone(state, next, ev);
  },

  // right after the Mist creatures' go: Mist creatures next to the newest flame blow it out, unless as many heroes
  // stand guard beside it
  onFoesDone(state, ev) {
    const newest = newestFlame(state);
    if (newest) {
      const blowers = state.foes.filter(f => f.hp > 0 && dist(newest.x, newest.y, f.x, f.y) === 1);
      const guards = state.heroes.filter(h => dist(newest.x, newest.y, h.x, h.y) === 1);
      if (blowers.length > guards.length) {
        newest.lit = false;
        state.flags.lit--;
        state.flags.hot = newest.n; // the creatures stay to guard the dark stone (they never turn back)
        ev.push({ e: 'stoneout', id: newest.id, uid: blowers[0].uid });
        say(ev, `Whoooo! ${blowers[0].type === 'rattlebones' ? 'A kazoo blast' : 'A Mistwalker'} blows out the newest flame! Light it again, and stand guard next to it.`, blowers[0].type);
      }
    }
    updateUse(state);
  },

  onRoundEnd(state, ev) {
    updateUse(state);
    // Mistwalkers head for the stone that changed last: a new flame (to blow it out) or the stone they just blew out
    // (to keep it dark). They never turn back to an older stone. With nothing to guard, they come for you.
    const hot = state.objects.find(o => o.type === 'ringstone' && o.n === state.flags.hot && o.n >= state.flags.safe);
    for (const f of state.foes) if (f.hp > 0 && f.type !== 'rattlebones') f.goal = hot ? around(hot.x, hot.y) : null;
    if (state.round >= TUNE.walkersFrom && state.round % TUNE.every === 0) {
      const e = EDGES[state.round % EDGES.length];
      if (state.round % 3 === 2) { addFoe(state, 'wisp', e[0], e[1], {}, ev); say(ev, 'Flicker-flicker! A Wisp floats in to blow out the flames!', 'wisp'); }
      else addFoe(state, 'mistwalker', e[0], e[1], {}, ev);
      if (TUNE.double.includes(state.round)) { const e2 = EDGES[(state.round + 3) % EDGES.length]; addFoe(state, 'mistwalker', e2[0], e2[1], {}, ev); }
      say(ev, 'Mmmisty... a Mistwalker creeps out of the trees!', 'mistwalker');
    }
  },

  onTwist(state, ev) {
    const isla = state.heroes.find(h => h.id === 'isla');
    const fs = state.objects.find(o => o.type === 'fergusstone');
    if (fs) { fs.gone = true; addObject(state, { type: 'fergus', x: fs.x, y: fs.y, block: true }); }
    ev.push({ e: 'fergus', x: CENTRE[0], y: CENTRE[1] });
    say(ev, `The lit stones shine the Living Map up into the sky! The centre stone cracks open, and out steps ${isla ? `Old Fergus, ${isla.name}'s grandpa!` : 'Old Fergus the mapmaker!'}`);
    say(ev, '"Thank you, heroes! Listen: the Pearl only warms up when two heroes give it dragon fire together. Then it can come home."', 'fergus');
    setChoice(state, {
      id: 'stones',
      prompt: 'Some Mistwalkers are running away. Chase them, or guard the stones?',
      options: [
        { id: 'chase', label: 'Chase them', help: 'Free the villagers they muddled (a sticker!), and both heroes walk 1 extra square.' },
        { id: 'keep', label: 'Keep the stones lit', help: 'The flames burning now can never be blown out. And in the finale, the Pearl needs 1 fewer hit!' },
      ],
    });
  },

  onFoeDefeated(state, foe, ev) {
    if (foe.type === 'rattlebones') updateUse(state);
    if (foe.type === 'rattlebones') say(ev, 'Captain Rattlebones drops his kazoo, and the Mist puffs off his coat. "You want to HELP Nessie? Why didn\'t you say so! Captain Rab, at your service. I\'ll sail you to her myself!"', 'rattlebones');
  },

  checkWin(state) { return state.flags.lit >= TUNE.stones; },

  // gold square: the last standing stone, once the other four are lit
  finishSay: 'The last stone glows gold! Light it to win!',
  finishSquares(state) {
    const next = nextStone(state);
    return next && state.flags.lit === TUNE.stones - 1 && !rattle(state) ? [[next.x, next.y]] : null;
  },

  goal(state) {
    const f = state.flags;
    const next = nextStone(state);
    const out = [{ icon: 'fire', text: `Stones lit ${f.lit}/${TUNE.stones}`, done: f.lit >= TUNE.stones, meter: f.lit / TUNE.stones }];
    if (next) out.push({ icon: 'star', text: `Next: the glowing stone at ${'ABCDEFG'[next.x]}${next.y + 1}. Light it from up to ${TUNE.reach} squares away`, done: false });
    if (next) out.push({ icon: 'bonk', text: 'A stone will not light with a Mist creature next to it', done: false, rule: true });
    if (f.lit > f.safe) out.push({ icon: 'mist', text: 'Guard the newest flame', done: false });
    const r = rattle(state);
    out.push({ icon: 'bonk', text: r ? `Pop Captain Rattlebones to light the last stone: ${r.hp} hearts left` : 'Captain Rattlebones is popped!', done: !r });
    return out;
  },

  aiTargets(state, hero) {
    const next = nextStone(state);
    const p = state.heroes[1 - hero.slot];
    const nf = newestFlame(state);
    const threats = nf ? state.foes.filter(f => f.hp > 0 && dist(nf.x, nf.y, f.x, f.y) <= 2) : [];
    const nearer = next && dist(hero.x, hero.y, next.x, next.y) <= dist(p.x, p.y, next.x, next.y);
    if (threats.length && (!nearer || p.stage === 'done')) return threats.flatMap(f => around(f.x, f.y));
    // a Mist creature sitting by the next stone: bonk it first
    const sitters = next ? state.foes.filter(f => f.hp > 0 && !f.untargetable && dist(next.x, next.y, f.x, f.y) <= 1) : [];
    if (sitters.length) return sitters.flatMap(f => around(f.x, f.y));
    const r = rattle(state);
    if (r && (state.flags.lit >= TUNE.stones - 1 || dist(hero.x, hero.y, r.x, r.y) <= 2)) return around(r.x, r.y);
    if (next) return around(next.x, next.y);
    return null;
  },

  aiChoice(state, c, r) { return c.id === 'stones' ? (r < 0.5 ? 'chase' : 'keep') : null; },
};

function around(x, y) { return [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]; }
function nextStone(state) { return state.objects.filter(o => o.type === 'ringstone' && !o.lit).sort((a, b) => a.n - b.n)[0] || null; }
function newestFlame(state) { return state.objects.filter(o => o.type === 'ringstone' && o.lit && o.n >= state.flags.safe).sort((a, b) => b.n - a.n)[0] || null; }
function updateUse(state) { const next = nextStone(state); const wait = state.flags.lit === TUNE.stones - 1 && !!rattle(state); for (const s of state.objects.filter(o => o.type === 'ringstone')) s.use = s === next && !wait; }

function rattle(state) { return state.foes.find(f => f.type === 'rattlebones' && f.hp > 0) || null; }
function lightStone(state, stone, ev) {
  if (stone.lit || stone !== nextStone(state)) return;
  if (state.flags.lit === TUNE.stones - 1 && rattle(state)) {
    say(ev, 'The last stone stays cold! Captain Rattlebones is still tooting his kazoo. Pop him first!', 'rattlebones');
    return;
  }
  state.flags.hot = stone.n;
  stone.lit = true;
  state.flags.lit++;
  updateUse(state);
  ev.push({ e: 'stonelit', id: stone.id, n: state.flags.lit, of: TUNE.stones, x: stone.x, y: stone.y });
  const left = TUNE.stones - state.flags.lit;
  say(ev, left ? `WHOOSH! The stone glows with dragon fire! ${left} more to go. The next one is glowing.` : 'All five stones blaze! The ring of fire lights up the whole sky!');
}

export { ROWS, cheb };
