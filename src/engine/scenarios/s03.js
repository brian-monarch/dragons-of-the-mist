// Scenario 3 · Rescue the Unicorn (Loch Lomond). Target 86%.
import { addFoe, addObject, placeHero, say, setChoice, freeSquareNear } from '../game.js';
import { dist, cheb, key, nextTo, standSquares, blockingObjectAt } from '../grid.js';

export const TUNE = { quietRange: 3, wakeAt: 5, lunchCost: 2, startWalkers: 4, ogreHp: 6 };

const SORCHA = [2, 6];                      // C7
const KNOTS = [[2, 5], [2, 7], [3, 6]];     // C6 C8 D7
const NK = KNOTS.length;
const BOAT = [0, 0];                        // A1 (on the water), back down the shore: a dash before the loch floods
const HOOVES = [[4, 1], [4, 2], [3, 3], [3, 4], [3, 5]];
const FLOOD = [[1, 2], [2, 1], [1, 1], [2, 2], [1, 3]];

export default {
  id: 3,
  key: 'lomond',
  name: 'Rescue the Unicorn',
  place: 'Loch Lomond',
  act: 1,
  target: 0.86,
  weather: 'sunny',
  dragon: 'thistle',
  twistAt: 4,
  map: [
    'ww.h.t.',
    'ww..h..',
    'w.....t',
    'ww.....',
    'w..h...',
    'ww.....',
    'w......',
    'w.h...t',
    'w......',
  ],
  arrive: 'Sorcha the unicorn is caught in an ogre net on the bonnie banks of Loch Lomond. Mudge and Fudge are fast asleep beside her. Shhh!',
  goalIcon: 'unicorn',

  setup(state) {
    placeHero(state, 0, 5, 0);
    placeHero(state, 1, 6, 0); // G1 (G2 is a tree)
    addObject(state, { type: 'sorcha', x: SORCHA[0], y: SORCHA[1], block: true });
    KNOTS.forEach(([x, y], i) => addObject(state, { type: 'knot', x, y, block: true, use: true, useLabel: 'Untie' }));
    addObject(state, { type: 'boat', x: BOAT[0], y: BOAT[1] });
    for (const [x, y] of HOOVES) addObject(state, { type: 'hoof', x, y, hidden: true });
    addObject(state, { type: 'sleepdragon', dragon: 'thistle', x: 6, y: 8, color: '#8a6bb8' }); // G9, tucked in the far corner (out of everyone's way)
    addFoe(state, 'mudge', 4, 7, { asleep: true, untargetable: true, hp: TUNE.ogreHp }); // never poke a sleeping ogre
    addFoe(state, 'fudge', 5, 6, { asleep: true, untargetable: true, hp: TUNE.ogreHp });
    const starts = [[6, 4], [4, 8], [1, 4], [6, 7]];
    for (let i = 0; i < TUNE.startWalkers; i++) addFoe(state, 'mistwalker', starts[i][0], starts[i][1]);
    state.flags.noise = 0;
    state.flags.knots = 0;
    state.flags.floodIdx = 0;
    state.quest = {
      prompts: [
        'Map key: the horseshoe means hoofprints! Tap the hoofprint closest to you.',
        'Tap the next hoofprint!',
        'And the next one!',
        'Keep following!',
        'The last hoofprint, right by Sorcha!',
      ],
      answer: HOOVES,
      from: [5, 0],
      hint: 'Look for the little horseshoe marks on the ground, one step at a time.',
      progress: 0,
      showObjects: 'hoof',
    };
  },

  onQuestSolved(state, ev) {
    say(ev, 'There she is! Sorcha, all tangled in the ogres\' net.');
    setChoice(state, {
      id: 'lunch',
      prompt: 'The ogres are snoring. Leave them your packed lunch so they stay asleep?',
      options: [
        { id: 'lunch', label: 'Leave our lunch', help: `Each hero loses ${TUNE.lunchCost} hearts (hungry tummies!), but Mudge and Fudge sleep all day and remember your kindness.` },
        { id: 'sneak', label: 'Sneak past', help: `Keep your hearts. But shhh! Fighting near the ogres makes noise, and ${TUNE.wakeAt} noises wake them. Sneak all the way for a sticker!` },
      ],
    });
  },

  onChoice(state, id, opt, ev) {
    if (id !== 'lunch') return;
    if (opt === 'lunch') {
      state.flags.lunch = true;
      for (const h of state.heroes) { const n = Math.min(TUNE.lunchCost, h.hearts - 1); h.hearts -= n; ev.push({ e: 'hurt', hero: h.slot, amount: n, hearts: h.hearts, from: 'lunch' }); }
      for (const f of state.foes) if (f.type === 'mudge' || f.type === 'fudge') f.deepSleep = true;
      state.stickers.push('s3.lunch');
      state.friendsMade.push('ogres');
      say(ev, 'You tiptoe over and leave sandwiches by their noses. Mudge smiles in his sleep. "Mmm... jam..."');
    } else {
      say(ev, 'Sneaky sneaky. Watch the Noise meter!');
    }
  },

  onUse(state, hero, obj, ev) {
    if (obj.type === 'knot') {
      obj.gone = true;
      state.flags.knots++;
      ev.push({ e: 'untie', id: obj.id, n: state.flags.knots });
      say(ev, state.flags.knots >= NK ? 'The net falls away! Sorcha is free! Get one hero next to the boat, and Sorcha will gallop back for the other!' : `Untied! ${NK - state.flags.knots} more knot${state.flags.knots === NK - 1 ? '' : 's'}!`);
      if (state.flags.knots >= NK) {
        const s = state.objects.find(o => o.type === 'sorcha');
        if (s) s.free = true;
        ev.push({ e: 'sorchafree' });
      }
    }
  },

  // Only fighting close to the sleeping ogres makes noise, so a brave 6-year-old can still pop Mistwalkers far away.
  onFoeHit(state, foe, dmg, ev) {
    const near = state.foes.some(o => (o.type === 'mudge' || o.type === 'fudge') && o.asleep && o.hp > 0 && cheb(o.x, o.y, foe.x, foe.y) <= TUNE.quietRange);
    if (!near) return;
    if (!state.flags.shushed && !state.flags.lunch) { state.flags.shushed = true; say(ev, 'Shhh! Fighting close to the ogres makes noise. Far away is fine!'); }
    noise(state, 1, ev);
  },

  onRoundEnd(state, ev) {
    if (state.twisted) {
      const slow = state.campaign.tokens.includes('riverpebble');
      if (!slow || state.round % 2 === 0) flood(state, ev);
    }
  },

  onMist(state, step, ev) {
    const spawn = { 1: [6, 3], 2: [6, 2], 3: [3, 8], 5: [6, 5], 6: [2, 8] }[step]; // no step-4 walker: it used to get stuck behind Sorcha anyway
    if (spawn && step % 2 === 1) { addFoe(state, 'bogwalker', spawn[0], spawn[1], {}, ev); say(ev, 'Mmmsquelch... a Bog Mistwalker rises out of the loch. Earth soaks up water!', 'bogwalker'); }
    else if (spawn) { addFoe(state, 'mistwalker', spawn[0], spawn[1], {}, ev); say(ev, 'Mmmisty... a Mistwalker squelches out of the reeds!', 'mistwalker'); }
  },

  onTwist(state, ev) {
    say(ev, 'The loch is rising in the Mist! The low ground by the water starts to flood!');
    flood(state, ev);
  },

  checkWin(state) {
    // Sorcha's Ride: once she is free, one hero next to the boat is enough. Sorcha gallops back for the other one.
    const won = state.flags.knots >= NK && state.heroes.some(h => nextTo(h.x, h.y, BOAT[0], BOAT[1]));
    // the sneaky way: no lunch, and the ogres never woke up
    if (won && !state.flags.lunch && state.flags.noise < TUNE.wakeAt && !state.stickers.includes('s3.quiet')) state.stickers.push('s3.quiet');
    return won;
  },

  // gold square: next to the boat, once Sorcha is free
  finishSay: 'Sorcha is free! The gold square is next to the boat. One hero there wins!',
  finishSquares(state) { return state.flags.knots >= NK ? standSquares(state, BOAT[0], BOAT[1]) : null; },

  goal(state) {
    const f = state.flags;
    const out = [{ icon: 'knot', text: f.knots >= NK ? 'Sorcha is free!' : `Untie the knots ${f.knots}/${NK}`, done: f.knots >= NK }];
    if (f.knots >= NK) out.push({ icon: 'boat', text: 'One hero next to the boat!', done: false });
    if (!f.lunch && state.foes.some(x => (x.type === 'mudge' || x.type === 'fudge') && x.asleep)) out.push({ icon: 'noise', text: `Noise ${f.noise}/${TUNE.wakeAt}`, done: false, meter: f.noise / TUNE.wakeAt });
    return out;
  },

  aiTargets(state, hero) {
    const knots = state.objects.filter(o => o.type === 'knot' && !o.gone);
    if (knots.length) {
      // each hero takes the knot nearest to them; stand next to it
      const k = knots.sort((a, b) => dist(hero.x, hero.y, a.x, a.y) - dist(hero.x, hero.y, b.x, b.y))[0];
      return [[k.x + 1, k.y], [k.x - 1, k.y], [k.x, k.y + 1], [k.x, k.y - 1]];
    }
    return standSquares(state, BOAT[0], BOAT[1]);
  },

  aiChoice(state, c, r) { return c.id === 'lunch' ? (r < 0.5 ? 'lunch' : 'sneak') : null; },
};

function noise(state, n, ev) {
  if (state.flags.lunch) return;
  const ogres = state.foes.filter(f => (f.type === 'mudge' || f.type === 'fudge') && f.hp > 0 && f.asleep);
  if (!ogres.length) return;
  state.flags.noise = Math.min(TUNE.wakeAt, state.flags.noise + n);
  ev.push({ e: 'noise', n: state.flags.noise, of: TUNE.wakeAt });
  if (state.flags.noise >= TUNE.wakeAt) {
    for (const f of ogres) { f.asleep = false; f.untargetable = false; ev.push({ e: 'wake', uid: f.uid }); }
    say(ev, 'Too noisy! Mudge and Fudge wake up! "WHO\'S STEALING OUR UNICORN?"', 'mudge');
  }
}

function flood(state, ev) {
  while (state.flags.floodIdx < FLOOD.length) {
    const [x, y] = FLOOD[state.flags.floodIdx++];
    if (state.tiles[key(x, y)] === 'water') continue;
    if (blockingObjectAt(state, x, y)) continue;
    state.tiles[key(x, y)] = 'water';
    ev.push({ e: 'terrain', tiles: [[x, y]], to: 'water' });
    // whoever stood there scrambles up the bank to the nearest free square
    for (const h of state.heroes) if (h.x === x && h.y === y) { const t = freeSquareNear(state, x + 1, y, h) || [x + 1, y]; h.x = t[0]; h.y = t[1]; ev.push({ e: 'move', hero: h.slot, path: [t], slide: true }); }
    for (const f of state.foes) if (f.hp > 0 && f.x === x && f.y === y) { const t = freeSquareNear(state, x + 1, y, f) || [x + 1, y]; f.x = t[0]; f.y = t[1]; ev.push({ e: 'shove', uid: f.uid, x: f.x, y: f.y }); }
    return;
  }
}
