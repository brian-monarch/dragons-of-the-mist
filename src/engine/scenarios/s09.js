// Scenario 9 · The Dragon Mother of the Cairngorms. Target 70%. Act 3 opener (paired with 10).
// Ailsa, the great Dragon Mother, sleeps by her empty nest. Bogroot's ogres have 3 of her eggs in snowy camps.
// Walk next to an egg to pick it up (carrying an egg makes you 1 square slower), then bring it next to the nest.
// Twist: the eggs hatch! Baby dragons can't be carried, but they follow the hero who walks next to them.
// Choice (at the twist): chase Bogroot (beat him now; he is gone from Urquhart, but one egg rolls away into the
// snow for Ailsa to find later) or save every egg (Bogroot stomps off to Loch Ness).
// Campaign memory: Fudge stays out of it if you left them lunch at Loch Lomond; the clan's bonks from
// the bridge at Eilean Donan leave Bogroot bruised (3 fewer hearts).
import { addFoe, addObject, placeHero, say, setChoice, freeSpotNear } from '../game.js';
import { dist, key, inBounds, canEnterTerrain, foeAt, heroAt, distanceField, ORTHO, DIRS, ROWS, nextTo, standSquares, BLOCKING, isSolid, FRIENDLY, occupied } from '../grid.js';

// Dec 7 (one thing per square): babies must reach a side of the nest (they run for it once their hero is there); guards have 9 hearts (Dec 8)
// Dec 11: babies waddle the whole way to their hero after that hero's turn (shown on the board), so Bogroot got 3 more hearts
export const TUNE = { need: 3, slow: 1, guardHp: 12, bogrootHp: 11, bruise: 2, trollSteps: [3, 5] };

const NEST = [3, 7];                              // D8
const CAMPS = [[1, 1], [5, 3], [0, 5]];           // B2, F4, A6
const GUARDS = ['ogre', 'snowtroll', 'fudge']; // Mudge is already free (scenario 3); Fudge is this scenario's boss
const TROLLS = { 2: [6, 0], 3: [0, 0], 5: [6, 5], 6: [0, 3] };

export default {
  id: 9,
  key: 'cairngorms',
  name: 'The Dragon Mother',
  place: 'The Cairngorms',
  act: 3,
  target: 0.70,
  weather: 'snow',
  dragon: 'ailsa',
  twistAt: 4,
  map: [
    'tnnnnnt',
    'nnn.nnn',
    'nnnnncn',
    'nncnnnn',
    'nnnnnnn',
    'tnnnncn',
    'nnnnnnn',
    'nnncnnt',
    'tnnnnnn',
  ],
  arrive: 'High in the snowy Cairngorms sleeps Ailsa, the great Dragon Mother. Her nest is empty. The ogres stole her eggs.',
  goalIcon: 'egg',
  previewFollowers: true, // the board shows where each baby will waddle after its hero's turn

  setup(state) {
    placeHero(state, 0, 2, 6);
    placeHero(state, 1, 4, 6);
    addObject(state, { type: 'sleepdragon', dragon: 'ailsa', x: NEST[0], y: NEST[1], color: '#c4542a', block: true });
    const lunch = !!(state.campaign.flags && state.campaign.flags['s3.lunch']);
    CAMPS.forEach(([x, y], i) => {
      addObject(state, { type: 'egg', x, y, camp: i, block: false });
      const guard = GUARDS[i];
      if (lunch && guard === 'fudge') return; // Fudge remembers your sandwiches
      const g = addFoe(state, guard, x + (x < 3 ? 1 : -1), y, { hp: TUNE.guardHp, goal: around(x, y), camp: i });
      if (g) g.maxHp = g.hp;
    });
    state.flags.saved = 0;
    state.flags.need = TUNE.need;
    state.flags.lunchFriends = lunch;
    state.quest = {
      prompts: [
        "Grid squares! Bogroot's ogres hid Ailsa's eggs in three snowy camps. The first camp is at B2. Tap B2!",
        'The next camp is at F4. Tap F4!',
        'And the last camp is at A6. Tap A6!',
      ],
      answer: CAMPS,
      hint: 'Find the letter along the bottom first, then count up the side to the number.',
      progress: 0,
    };
  },

  onQuestSolved(state, ev) {
    say(ev, 'Walk next to an egg to pick it up, then carry it back next to the nest at D8. Eggs are heavy: you walk 1 square slower while you carry one.');
    if (state.flags.lunchFriends) say(ev, 'Fudge is here, but he remembers your packed lunch at Loch Lomond. "Me not fight my sandwich friends!" He waves and goes for a nap.');
    if (state.campaign.tokens.includes('stoneshard')) {
      const m = state.heroes.find(h => h.id === 'morag');
      say(ev, m ? `The Lit Stone Shard from Clava glows in ${m.name}'s pocket. Her rune never needs to rest today!` : 'The Lit Stone Shard from Clava glows in your pocket.');
    }
  },

  onChoice(state, id, opt, ev) {
    if (id !== 'bogroot') return;
    const b = bogroot(state);
    if (opt === 'chase') {
      state.flags.chase = true;
      state.flags.need = TUNE.need - 1;
      // the egg (or baby) furthest from the nest rolls into a soft snowdrift
      const lost = loose(state).sort((a, b) => dist(b.x, b.y, NEST[0], NEST[1]) - dist(a.x, a.y, NEST[0], NEST[1]))[0];
      if (lost && state.flags.saved < state.flags.need + 1) {
        lost.gone = true;
        for (const h of state.heroes) if (h.carrying === lost.id) h.carrying = null;
        ev.push({ e: 'pickup', id: lost.id, type: lost.type, away: true });
        state.flags.lostOne = true;
      }
      if (b) { b.untargetable = false; b.goal = null; }
      say(ev, 'After him! While you chase Bogroot, one little egg rolls away into a soft snowdrift. Don\'t worry: Ailsa will find it later. Bonk Bogroot and bring the others home!');
    } else {
      state.flags.saveAll = true;
      state.stickers.push('s9.eggs');
      if (b) { b.hp = 0; ev.push({ e: 'floataway', uid: b.uid, stomp: true }); }
      say(ev, '"Fine! Keep your eggs! I\'ll be waiting at Loch Ness!" Bogroot stomps off down the mountain. Now bring every egg home!', 'bogroot');
    }
  },

  onEnter(state, hero, ev) { gather(state, hero, ev); },

  onTurnEnd(state, hero, ev) {
    gather(state, hero, ev);
    // babies waddle after the hero leading them
    for (const b of state.objects.filter(o => o.type === 'baby' && !o.gone && o.leader === hero.slot)) {
      const was = b.stuck;
      waddle(state, b, hero, ev);
      deliver(state, b, ev);
      if (b.stuck && !was) say(ev, 'Peep! A Mist creature is in the baby dragon\'s way. Bonk it, or walk round it, and the baby will come.');
    }
    // heavy eggs make you slower next turn
    hero.moveBonus = hero.carrying ? -TUNE.slow : 0;
    if (state.campaign.tokens.includes('stoneshard') && hero.id === 'morag') hero.cd.rune = 0;
  },

  onTwist(state, ev) {
    say(ev, 'Crack! Crack! The eggs are hatching! Walk next to a baby dragon, and it follows you. After your turn, it waddles right up beside you, like a duckling.');
    for (const egg of state.objects.filter(o => o.type === 'egg' && !o.gone && !o.saved)) {
      const carrier = state.heroes.find(h => h.carrying === egg.id);
      egg.gone = true;
      let spot = [egg.x, egg.y];
      if (carrier) { carrier.carrying = null; carrier.moveBonus = 0; spot = freeNear(state, carrier.x, carrier.y) || spot; }
      const b = addObject(state, { type: 'baby', x: spot[0], y: spot[1], leader: carrier ? carrier.slot : null, block: false });
      ev.push({ e: 'hatchbaby', egg: egg.id, id: b.id, x: b.x, y: b.y });
    }
    const hp = TUNE.bogrootHp - (state.campaign.flags && state.campaign.flags['s8.bridge'] ? TUNE.bruise : 0);
    const bg = addFoe(state, 'bogroot', 3, 0, { hp, heavy: true, untargetable: true, goal: [[3, 1]] }, ev);
    if (bg) bg.maxHp = bg.hp;
    say(ev, `STOMP! Ogre King Bogroot climbs up the mountain${hp < TUNE.bogrootHp ? ', still sore from the castle bridge' : ''}. "Those babies are MINE!"`, 'bogroot');
    setChoice(state, {
      id: 'bogroot',
      prompt: 'Bogroot is here! Chase him, or save every egg?',
      options: [
        { id: 'chase', label: 'Chase Bogroot', help: 'Bonk him now and he is gone for good. But one egg rolls away into the snow, and Ailsa will have to find it later.' },
        { id: 'eggs', label: 'Save every egg', help: 'Bogroot stomps off to Loch Ness, and you bring all 3 home. He will be waiting at Urquhart Castle.' },
      ],
    });
  },

  onMist(state, step, ev) {
    if (!TUNE.trollSteps.includes(step)) return;
    const [x, y] = TROLLS[step] || [6, 0];
    addFoe(state, 'snowtroll', x, y, {}, ev);
    say(ev, 'Grrr-brrr! A Snow Troll stomps out of the snow!', 'snowtroll');
  },

  onFoeDefeated(state, foe, ev) {
    if (foe.type === 'bogroot') {
      state.flags.bogrootBeaten = true;
      say(ev, '"OOF! All right, you win! No more eggs for me!" Bogroot rolls all the way down the mountain like a big green snowball.', 'bogroot');
    }
  },

  checkWin(state) {
    const f = state.flags;
    return f.saved >= f.need && (!f.chase || f.bogrootBeaten);
  },

  // gold square: the nest, once the last egg (or baby) is on its way home and Bogroot is dealt with
  finishSay: 'Last one! The gold squares are next to the nest. Bring it home!',
  finishSquares(state) {
    const f = state.flags;
    if (f.saved >= f.need || (f.chase && !f.bogrootBeaten)) return null;
    const coming = loose(state).filter(o => (o.type === 'egg' && state.heroes.some(h => h.carrying === o.id)) || (o.type === 'baby' && o.leader != null)).length;
    return f.saved + coming >= f.need ? standSquares(state, NEST[0], NEST[1]) : null;
  },

  goal(state) {
    const f = state.flags;
    const out = [{ icon: 'egg', text: `${state.twisted ? 'Babies' : 'Eggs'} home ${f.saved}/${f.need}`, done: f.saved >= f.need, meter: f.saved / f.need }];
    if (state.heroes.some(h => h.carrying)) out.push({ icon: 'boot', text: 'Carrying an egg: 1 square slower', done: false });
    // the babies' rule, as its own line (Dec 11): who they follow, and when they walk
    if (state.twisted && loose(state).some(o => o.type === 'baby')) out.push({ icon: 'egg', text: 'A baby follows the hero who walks next to it. After that hero\'s turn, it waddles up beside them. Next to the nest, it runs home.', done: false, rule: true });
    if (f.chase) { const b = bogroot(state); out.push({ icon: 'bonk', text: f.bogrootBeaten ? 'Bogroot is beaten!' : `Bonk Bogroot: ${b ? b.hp : 0} hearts left`, done: !!f.bogrootBeaten }); }
    return out;
  },

  aiTargets(state, hero) {
    const nest = around(NEST[0], NEST[1]);
    if (hero.carrying || state.objects.some(o => o.type === 'baby' && !o.gone && o.leader === hero.slot)) return nest;
    const p = state.heroes[1 - hero.slot];
    const free = loose(state).filter(o => !(o.type === 'egg' && state.heroes.some(h => h.carrying === o.id)) && !(o.type === 'baby' && o.leader != null));
    if (free.length) {
      const sorted = free.sort((a, b) => dist(hero.x, hero.y, a.x, a.y) - dist(hero.x, hero.y, b.x, b.y));
      const mine = sorted.find(o => dist(hero.x, hero.y, o.x, o.y) <= dist(p.x, p.y, o.x, o.y)) || sorted[0];
      return around(mine.x, mine.y);
    }
    const b = bogroot(state);
    if (state.flags.chase && b) return around(b.x, b.y);
    return null;
  },

  aiChoice(state, c, r) { return c.id === 'bogroot' ? (r < 0.5 ? 'chase' : 'eggs') : null; },
};

function around(x, y) { return [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]; }
function bogroot(state) { return state.foes.find(f => f.type === 'bogroot' && f.hp > 0); }
function loose(state) { return state.objects.filter(o => (o.type === 'egg' || o.type === 'baby') && !o.gone && !o.saved); }
function nearNest(x, y) { return nextTo(x, y, NEST[0], NEST[1]); }

function freeNear(state, x, y) {
  for (const [dx, dy] of [[0, -1], [-1, 0], [1, 0], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const nx = x + dx, ny = y + dy;
    if (inBounds(nx, ny) && canEnterTerrain(state, nx, ny, { kind: 'hero' }) && !foeAt(state, nx, ny) && !heroAt(state, nx, ny)) return [nx, ny];
  }
  return null;
}

// pick up an egg next to you, start leading a baby next to you, and drop off at the nest
function gather(state, hero, ev) {
  if (!state.twisted && !hero.carrying) {
    const egg = state.objects.find(o => o.type === 'egg' && !o.gone && !o.saved && nextTo(o.x, o.y, hero.x, hero.y) && !state.heroes.some(h => h.carrying === o.id));
    if (egg) {
      hero.carrying = egg.id;
      ev.push({ e: 'eggpick', id: egg.id, hero: hero.slot });
      for (const g of state.foes) if (g.hp > 0 && g.camp === egg.camp) g.goal = null; // the guard gives chase
      say(ev, egg.camp === 1 && !state.flags.lunchFriends ? 'You grab the egg right from under the Snow Troll\'s nose! Now carry it to the nest.' : 'You pick up a warm dragon egg! Carry it back to the nest at D8.');
    }
  }
  if (hero.carrying) {
    const egg = state.objects.find(o => o.id === hero.carrying);
    if (egg) { egg.x = hero.x; egg.y = hero.y; }
    if (egg && nearNest(hero.x, hero.y)) {
      hero.carrying = null;
      egg.saved = true; egg.x = NEST[0] + (state.flags.saved % 2 ? 1 : -1); egg.y = NEST[1] + 1;
      egg.gone = true;
      state.flags.saved++;
      ev.push({ e: 'eggnest', id: egg.id, n: state.flags.saved, of: state.flags.need });
      say(ev, state.flags.saved >= state.flags.need ? 'The last egg is home! The nest is full and warm.' : `An egg is safe in the nest! Ailsa smiles in her sleep. ${state.flags.need - state.flags.saved} more to go.`);
    }
  }
  for (const b of state.objects.filter(o => o.type === 'baby' && !o.gone && o.leader == null && nextTo(o.x, o.y, hero.x, hero.y))) {
    b.leader = hero.slot;
    ev.push({ e: 'babyfollow', id: b.id, hero: hero.slot });
    say(ev, 'Peep peep! This baby dragon follows you now. After your turn, it waddles right up beside you.');
  }
  for (const b of state.objects.filter(o => o.type === 'baby' && !o.gone && o.leader === hero.slot)) deliver(state, b, ev);
}

// a baby is home when it toddles next to the nest
function deliver(state, b, ev) {
  if (b.gone || !nearNest(b.x, b.y)) return;
  b.gone = true; b.saved = true;
  state.flags.saved++;
  ev.push({ e: 'eggnest', id: b.id, baby: true, n: state.flags.saved, of: state.flags.need });
  say(ev, state.flags.saved >= state.flags.need ? 'The last baby dragon snuggles into the nest!' : `A baby dragon snuggles into the nest! ${state.flags.need - state.flags.saved} more to go.`);
}

// A baby follows the hero it is leading, the same way every time (Brian, Dec 11: it was hard to tell if a baby would move).
// Right after that hero's turn, it waddles the whole way to a free square beside the hero, walking past friends but
// never through a Mist creature. If that hero is next to the nest, it runs to a free side of the nest instead (home!).
// Already beside the hero: it stays put. No way through the Mist creatures: it waits where it is (b.stuck, for the hint).
function waddle(state, b, hero, ev) {
  const mine = (x, y) => b.x === x && b.y === y;
  const ground = (x, y) => inBounds(x, y) && !BLOCKING.has(state.tiles[key(x, y)]) && state.tiles[key(x, y)] !== 'water' && !foeAt(state, x, y)
    && state.objects.every(o => o === b || o.x !== x || o.y !== y || !isSolid(state, o) || FRIENDLY.has(o.type));
  const free = (x, y) => mine(x, y) || (ground(x, y) && !occupied(state, x, y));
  const home = nearNest(hero.x, hero.y);
  if (!home && nextTo(b.x, b.y, hero.x, hero.y)) { b.stuck = false; return; }
  const goals = (home ? around(NEST[0], NEST[1]) : around(hero.x, hero.y)).filter(([x, y]) => free(x, y));
  const field = distanceField(goals, (x, y) => ground(x, y) || mine(x, y));
  if (!(field[key(b.x, b.y)] < Infinity)) { b.stuck = true; return; }
  b.stuck = false;
  const path = [];
  for (let s = 0; s < (TUNE.follow || 60) && field[key(b.x, b.y)] > 0; s++) {
    let best = null, bd = field[key(b.x, b.y)];
    for (const d of ORTHO) {
      const nx = b.x + DIRS[d][0], ny = b.y + DIRS[d][1];
      if (inBounds(nx, ny) && field[key(nx, ny)] < bd) { bd = field[key(nx, ny)]; best = [nx, ny]; }
    }
    if (!best) break;
    b.x = best[0]; b.y = best[1]; path.push(best);
  }
  if (path.length) ev.push({ e: 'objmove', id: b.id, path });
}

export { ROWS, freeSpotNear };
