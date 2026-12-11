// Scenario 6 · The Dragon Express (Glenfinnan Viaduct). Target 77%.
// The board is the train: engine at the top, coal tender, passenger carriage, treasure carriage at the back.
// Every round, one hero shovels coal (Feed) so the train chugs on. Mistwalkers climb aboard and creep up to
// Puffer, the sleepy engine dragon: if one is next to Puffer at the end of the round, the train does not move.
// A hit on a Mistwalker at the edge of the roof knocks it right off the train.
// Twist: the track ahead vanishes in the Mist. Light Puffer's lamp (or puff fire at it) so the train can see.
import { addFoe, addObject, placeHero, say, setChoice, knockOff, pushMist } from '../game.js';
import { dist, cheb, key, terrainAt, inBounds, ROWS } from '../grid.js';

// need 5 (Dec 9 overnight check): with the Mist Creature Rule a hero in the narrow gap stops the walkers, and 4 chugs
// were won in round 4 almost half the time. 5 chugs, no climber in round 1 and no double climb keep it a round 5-8 ride.
export const TUNE = { need: 5, needUnhooked: 5, unhookMist: 1, spawnFrom: 2, smudgeAt: 4, walkerHp: 2, doubleAt: [], slowMist: 1, smudgeHp: 5 };

const PUFFER = [3, 7];   // D8
const LAMP = [3, 8];     // D9, the very front of the engine
const COAL = [4, 5];     // E6, the coal tender: a coal heap with Puffer's firebox right behind it (one square)
const CHEST = [1, 0];    // B1, the treasure carriage: the real treasure chest sits here (TREASURE_OF in data.js)
const NEAR_PUFFER = [[2, 7], [4, 7], [3, 6]];
const FRONT = [[1, 8], [5, 5], [1, 6], [5, 8], [1, 5], [5, 6]];

export default {
  id: 6,
  key: 'express',
  name: 'The Dragon Express',
  place: 'Glenfinnan Viaduct',
  act: 2,
  target: 0.77,
  weather: 'clear',
  dragon: 'puffer',
  twistAt: 4,
  map: [
    'grrrrrg',
    'grrrrrg',
    'grrrrrg',
    'grrrrrg',
    'gggrggg',
    'grrrrrg',
    'grrrrrg',
    'gggrggg',
    'grrrrrg',
  ],
  arrive: 'A steam train is puffing across the great curved bridge of Glenfinnan. Its engine dragon is falling asleep, and Mistwalkers are climbing aboard!',
  goalIcon: 'fire',

  setup(state) {
    placeHero(state, 0, 2, 3);
    placeHero(state, 1, 4, 3); // the grown-up can reach the coal on the very first turn
    addObject(state, { type: 'sleepdragon', dragon: 'puffer', x: PUFFER[0], y: PUFFER[1], color: '#3a3f4a', block: true, awakeOnBoard: true });
    // feeding the fire and lighting the lamp are each a hero's action for the turn, like an attack (playtest: clearer, and harder)
    addObject(state, { type: 'lamp', x: LAMP[0], y: LAMP[1], block: true, use: false, useLabel: 'Light' });
    addObject(state, { type: 'coal', x: COAL[0], y: COAL[1], block: true, use: true, useLabel: 'Feed' });
    addFoe(state, 'mistwalker', 1, 6, { goal: NEAR_PUFFER, move: 1, hp: TUNE.walkerHp });
    addFoe(state, 'mistwalker', 5, 3, { goal: NEAR_PUFFER, move: 1, hp: TUNE.walkerHp });
    state.flags.chugs = 0;
    state.flags.need = TUNE.need;
    state.flags.fedRound = 0;
    state.flags.climbAt = FRONT[TUNE.spawnFrom % FRONT.length]; // where the next Mistwalker grabs the edge (shown as misty hands)
    state.quest = {
      prompts: [
        'Grid squares! Puffer, the sleepy engine dragon, is at D8. Find D along the bottom, then go up to 8. Tap D8!',
        'The coal tender is at E6. Tap E6!',
        'And the treasure chest at the back of the train is at B1. Tap B1!',
      ],
      answer: [PUFFER, COAL, CHEST],
      hint: 'Find the letter along the bottom first, then count up the side to the number.',
      progress: 0,
    };
  },

  onQuestSolved(state, ev) {
    say(ev, 'All aboard the Dragon Express! Every round, one hero shovels coal into the fire (that is their action), and the other keeps the Mist creatures away from Puffer.');
    setChoice(state, {
      id: 'treasure',
      prompt: 'The treasure carriage is heavy. Unhook it so the train goes faster?',
      options: [
        { id: 'unhook', label: 'Unhook it', help: 'The lighter train is faster: the Mist Clock goes back 1. Bye bye, treasure!' },
        { id: 'keep', label: 'Keep the treasure', help: 'A heavier train, so no head start. But the treasure gives Ember 2 sparks at the island castle later!' },
      ],
    });
  },

  onChoice(state, id, opt, ev) {
    if (id !== 'treasure') return;
    if (opt === 'unhook') {
      state.flags.unhooked = true;
      state.flags.need = TUNE.needUnhooked;
      state.mist -= TUNE.unhookMist;
      ev.push({ e: 'mist', from: state.mist + TUNE.unhookMist, to: state.mist, why: 'unhook' });
      const tiles = [];
      for (let y = 0; y <= 1; y++) for (let x = 0; x < 7; x++) if (terrainAt(state, x, y) !== 'gap') { state.tiles[key(x, y)] = 'gap'; tiles.push([x, y]); }
      const chest = state.objects.find(o => o.type === 'treasure' && !o.gone);
      if (chest) { chest.gone = true; ev.push({ e: 'pickup', id: chest.id, type: 'treasure', away: true }); }
      ev.push({ e: 'terrain', tiles, to: 'gap' });
      for (const f of state.foes) if (f.hp > 0 && f.y <= 1) knockOff(state, f, ev);
      say(ev, 'Clunk! The treasure carriage rolls away down the track. The train feels lighter already!');
    } else {
      state.flags.keptTreasure = true;
      state.stickers.push('s6.treasure');
      say(ev, state.objects.some(o => o.type === 'treasure' && !o.gone)
        ? 'We keep the treasure! The chest is at the very back of the train. Walk onto it to open it, but don\'t forget the coal!'
        : 'We keep the treasure! Guard the back of the train too.');
    }
  },

  onUse(state, hero, obj, ev) {
    if (obj.type === 'coal') {
      state.flags.fedRound = state.round;
      obj.use = false;
      ev.push({ e: 'feed', x: obj.x, y: obj.y });
      say(ev, 'Shovel, shovel! Puffer\'s fire roars. Chuff chuff!');
    }
    if (obj.type === 'lamp') lightLamp(state, ev);
  },

  onFire(state, hero, tiles, ev) {
    if (state.twisted && !state.flags.lamp && tiles.some(([x, y]) => x === LAMP[0] && y === LAMP[1])) lightLamp(state, ev);
  },

  // Push them off the roof: a hit on a Mistwalker standing at the edge knocks it off the train.
  onFoeHit(state, foe, dmg, ev, src) {
    if (foe.heavy || !/walker|ogre/.test(foe.type) || state.phase !== 'hero') return;
    const h = state.heroes[state.active];
    const dx = Math.sign(foe.x - h.x), dy = Math.sign(foe.y - h.y);
    const nx = foe.x + dx, ny = foe.y + dy;
    if (inBounds(nx, ny) && terrainAt(state, nx, ny) === 'gap') {
      if (!state.flags.toldPush) { state.flags.toldPush = true; say(ev, 'BONK! Right off the edge of the roof! Hits at the edge knock Mistwalkers off the train!'); }
      knockOff(state, foe, ev);
      return false;
    }
  },

  onRoundEnd(state, ev) {
    const coal = state.objects.find(o => o.type === 'coal');
    const fed = state.flags.fedRound === state.round;
    const pests = state.foes.filter(f => f.hp > 0 && !f.heavy && NEAR_PUFFER.some(([x, y]) => f.x === x && f.y === y));
    const bothered = pests.length > 0;
    const dark = state.twisted && !state.flags.lamp;
    if (fed && !bothered && !dark) {
      state.flags.chugs++;
      ev.push({ e: 'chug', n: state.flags.chugs, of: state.flags.need });
      say(ev, state.flags.chugs >= state.flags.need ? 'CHUFF CHUFF CHUFF! The Dragon Express makes it across the bridge!' : `Chuff chuff! The train rolls on. ${state.flags.need - state.flags.chugs} more to go!`);
    } else if (!fed) say(ev, 'Nobody fed the fire! The train slows down... Feed the coal next round!');
    else if (bothered) say(ev, 'You fed the fire, but a Mistwalker blew mist at Puffer! Puffer yawns, so no chug this round. Keep them away from Puffer!');
    else say(ev, 'You fed the fire, but the train can\'t see the track in the Mist! No chug until you light Puffer\'s lamp at the front!');
    if (!fed && TUNE.slowMist) pushMist(state, TUNE.slowMist, ev, 'slow'); // a cold engine lets the Mist catch up
    if (bothered) {
      // Puffer sneezes the pests away, so one Mistwalker can only slow the train once
      for (const f of pests) { f.hp = 0; ev.push({ e: 'floataway', uid: f.uid, sneeze: true }); }
      say(ev, 'AH-CHOO! Puffer sneezes the Mistwalker right off the train.');
    }
    if (coal) coal.use = true;
    climbAboard(state, ev);
  },

  onTwist(state, ev) {
    const lamp = state.objects.find(o => o.type === 'lamp');
    if (lamp) lamp.use = true;
    ev.push({ e: 'lampneed', x: LAMP[0], y: LAMP[1] }); // point at the lamp, so nobody mixes it up with the coal
    say(ev, 'Oh no! The track ahead is lost in thick Mist. The train can\'t see where to go! Light Puffer\'s lamp at the front of the engine. A puff of dragon fire works too!');
  },

  checkWin(state) { return state.flags.chugs >= state.flags.need; },

  goal(state) {
    const f = state.flags;
    const bothered = state.foes.some(x => x.hp > 0 && !x.heavy && NEAR_PUFFER.some(([a, b]) => x.x === a && x.y === b));
    const dark = state.twisted && !f.lamp;
    // a chug needs all three at the end of the round: fire fed, nobody at Puffer's nose, and the lamp lit once it's dark
    const why = f.fedRound !== state.round ? ' · feed the coal' : bothered ? ' · fed, but a Mistwalker is at Puffer!' : dark ? ' · fed, but light the lamp!' : ' · fire fed!';
    const out = [{ icon: 'fire', text: `Chugs ${f.chugs}/${f.need}${why}`, done: f.chugs >= f.need, meter: f.chugs / f.need }];
    if (dark) out.push({ icon: 'star', text: 'Light Puffer\'s lamp at D9, the front of the engine!', done: false });
    out.push({ icon: 'dragon', text: bothered ? 'A Mistwalker is bothering Puffer!' : 'Keep Mistwalkers away from Puffer', done: false });
    return out;
  },

  aiTargets(state, hero) {
    const p = state.heroes[1 - hero.slot];
    const coal = state.objects.find(o => o.type === 'coal');
    const lamp = state.objects.find(o => o.type === 'lamp');
    const near = (o) => [[o.x + 1, o.y], [o.x - 1, o.y], [o.x, o.y + 1], [o.x, o.y - 1]];
    const closer = (o) => dist(hero.x, hero.y, o.x, o.y) <= dist(p.x, p.y, o.x, o.y);
    const needLamp = state.twisted && !state.flags.lamp && lamp;
    const needCoal = state.flags.fedRound !== state.round && coal;
    // the grown-up makes sure the coal gets shovelled; whoever is nearer (or last to move) lights the lamp
    if (hero.slot === 1 && needCoal) return near(coal);
    if (needLamp && (closer(lamp) || p.stage === 'done')) return near(lamp);
    if (needCoal && (closer(coal) || p.stage === 'done')) return near(coal);
    const pests = state.foes.filter(f => f.hp > 0 && cheb(f.x, f.y, PUFFER[0], PUFFER[1]) <= 2);
    if (pests.length) return pests.flatMap(f => near(f));
    return null;
  },

  aiChoice(state, c, r) { return c.id === 'treasure' ? (r < 0.5 ? 'unhook' : 'keep') : null; },
};

// Every round a Mistwalker climbs up the side near the engine and creeps toward Puffer to blow mist in his face. An Ogre Grunt drops onto the engine at round 5.
function climbAboard(state, ev) {
  const r = state.round;
  if (r < TUNE.spawnFrom) return;
  const f = FRONT[r % FRONT.length];
  const wisp = r % 3 === 0;
  if (wisp) { addFoe(state, 'wisp', f[0], f[1], { goal: NEAR_PUFFER, move: 1 }, ev); say(ev, 'Flicker-flicker! A Wisp jumps out of the coal sparks. Water puts it out!', 'wisp'); }
  else addFoe(state, 'mistwalker', f[0], f[1], { goal: NEAR_PUFFER, move: 1, hp: TUNE.walkerHp }, ev);
  if (TUNE.doubleAt.includes(r)) { const g = FRONT[(r + 1) % FRONT.length]; addFoe(state, 'mistwalker', g[0], g[1], { goal: NEAR_PUFFER, move: 1, hp: TUNE.walkerHp }, ev); }
  state.flags.climbAt = FRONT[(r + 1) % FRONT.length];
  if (!wisp || TUNE.doubleAt.includes(r)) say(ev, 'Mmmisty... a Mistwalker climbs up the side of the train!', 'mistwalker');
  if (r === TUNE.smudgeAt && !state.flags.ogre) {
    state.flags.ogre = true;
    const o = addFoe(state, 'smudge', 1, 8, { hp: TUNE.smudgeHp }, ev); // this scenario's boss
    if (o) say(ev, 'Puff! A little imp made of coal smoke hops out of the coal tender. It is Smudge the Soot Bogle! "Hee hee! Ogre King Bogroot says STOP THIS TRAIN!"', 'smudge');
  }
}

function lightLamp(state, ev) {
  if (state.flags.lamp) return;
  state.flags.lamp = true;
  const lamp = state.objects.find(o => o.type === 'lamp');
  if (lamp) { lamp.use = false; lamp.lit = true; }
  ev.push({ e: 'lamp', x: LAMP[0], y: LAMP[1] });
  say(ev, 'The lamp blazes bright! It shines a path through the Mist, and Puffer can see the track again!');
}

export { ROWS };
