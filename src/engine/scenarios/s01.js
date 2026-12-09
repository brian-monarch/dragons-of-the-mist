// Scenario 1 · The Sleeping Castle (Edinburgh Castle). Tutorial. Target win rate 95%+.
import { addFoe, addObject, placeHero, say, setChoice, heal, bestElement, freeSquareNear } from '../game.js';
import { dist, coordName, nextTo, standSquares, occupied } from '../grid.js';

export const TUNE = {
  startWalkers: 1,
  clankHp: 3,
  hatchRounds: 4,
};

const EGG = [4, 3];         // E4
const CHILL = 2;            // a Mist creature this close to the egg (in steps) keeps it from hatching
const GATE = [2, 0];        // C1

export default {
  id: 1,
  key: 'castle',
  name: 'The Sleeping Castle',
  place: 'Edinburgh Castle',
  act: 1,
  target: 0.95,
  weather: 'clear',
  dragon: 'ember',
  twistAt: 4,
  map: [
    '.t...t.',
    '...#...',
    '.#,,,#.',
    '.,,,,,h',
    '#,,#,,,',
    '.,,,,,.',
    '.,#,,#.',
    '.,,,,,.',
    '##,,,##',
  ],
  arrive: 'The castle dragons are snoring on the walls, and Mistwalkers are climbing the Castle Rock! Somewhere inside, the last dragon egg is wobbling.',
  goalIcon: 'egg',

  setup(state, ev) {
    placeHero(state, 0, GATE[0], GATE[1]);
    placeHero(state, 1, GATE[0] + 1, GATE[1]);
    const starts = [[1, 7], [5, 5], [3, 8], [0, 6]];
    for (let i = 0; i < TUNE.startWalkers; i++) addFoe(state, 'mistwalker', starts[i][0], starts[i][1]);
    state.flags.hatch = 0;
    state.flags.eggFound = false;
    state.quest = {
      prompts: [
        'Something is wiggling inside the castle! Tap the glowing purple square to look.',
      ],
      answer: [EGG],
      guide: true,
      hint: 'Look for the glowing purple circle on the board, and tap it!',
      progress: 0,
    };
  },

  onQuestSolved(state, ev) {
    addObject(state, { type: 'egg', x: EGG[0], y: EGG[1], use: true, useLabel: 'Warm' });
    say(ev, 'There it is! The last dragon egg, wobbling in the Great Hall. Get to it and keep the Mist creatures away while it hatches!');
    setChoice(state, {
      id: 'guards',
      prompt: 'Wake the sleepy castle guards first? They will hold the gate, but it takes a turn.',
      options: [
        { id: 'wake', label: 'Wake the guards', help: 'The grown-up hero spends a turn. No Mistwalkers sneak in by the gate.' },
        { id: 'run', label: 'Run for the egg!', help: 'No waiting. Go go go!' },
      ],
    });
  },

  onChoice(state, id, opt, ev) {
    if (id === 'guards') {
      state.flags.guards = opt === 'wake';
      if (state.flags.guards) {
        state.heroes[1].skip = true;
        addObject(state, { type: 'guard', x: 0, y: 0 });
        addObject(state, { type: 'guard', x: 6, y: 0 });
        say(ev, 'The guards yawn, stretch, and stand tall at the gate. "We have it covered!"');
      } else {
        say(ev, 'No time to lose. Run for the egg!');
      }
    }
  },

  onEnter(state, hero, ev) {
    const map = state.objects.find(o => o.type === 'livingmap' && !o.gone);
    if (map && nextTo(hero.x, hero.y, map.x, map.y)) {
      map.gone = true;
      state.flags.mapCaught = true;
      ev.push({ e: 'pickup', id: map.id, type: 'livingmap', hero: hero.slot });
      say(ev, 'Got it! The Living Map is safe!');
    }
    const egg = state.objects.find(o => o.type === 'egg' && !o.gone);
    if (egg && !state.flags.eggFound && nextTo(hero.x, hero.y, egg.x, egg.y)) {
      state.flags.eggFound = true;
      ev.push({ e: 'eggfound' });
      say(ev, 'You found the egg! Stay next to it, and keep the Mist creatures away from it, so it can hatch.');
    }
  },

  // Warm the egg: something to tap while guarding. Both heroes warming in one round counts double (Stronger Together).
  onUse(state, hero, obj, ev) {
    if (obj.type !== 'egg') return;
    if (state.flags.warmRound !== state.round) { state.flags.warmRound = state.round; state.flags.warm = 0; }
    state.flags.warm++;
    heal(state, 1, ev, 'warm', hero);
    ev.push({ e: 'eggwarm', x: obj.x, y: obj.y, n: state.flags.warm });
    say(ev, state.flags.warm >= 2 ? 'Both heroes hug the egg! It glows twice as bright!' : 'The egg wiggles happily. Something inside kicks!');
  },

  onRoundEnd(state, ev) {
    const egg = state.objects.find(o => o.type === 'egg' && !o.gone);
    // a Mist creature close to the egg (2 steps or less) breathes cold on it: no hatching this round (shoo it away first)
    const chilly = egg && state.foes.some(f => f.hp > 0 && dist(f.x, f.y, egg.x, egg.y) <= CHILL);
    if (egg && chilly && state.heroes.some(h => nextTo(h.x, h.y, egg.x, egg.y))) {
      ev.push({ e: 'hatchtick', n: state.flags.hatch, of: TUNE.hatchRounds, cold: true });
      say(ev, 'Brrr! A Mist creature is breathing cold on the egg, so it can not hatch this round. Bonk it away!');
      return;
    }
    if (egg && state.heroes.some(h => nextTo(h.x, h.y, egg.x, egg.y))) {
      state.flags.hatch += (state.flags.warmRound === state.round && state.flags.warm >= 2) ? 2 : 1;
      ev.push({ e: 'hatchtick', n: state.flags.hatch, of: TUNE.hatchRounds });
      if (state.flags.hatch >= TUNE.hatchRounds) {
        egg.gone = true;
        state.flags.hatched = true;
        state.ember = 'hatchling';
        ev.push({ e: 'hatch', x: egg.x, y: egg.y });
        say(ev, 'Crack... crack... POP! A baby dragon! Meet Ember! Ember can puff fire now!');
      } else {
        say(ev, state.flags.hatch <= 1 ? 'The egg is wobbling!' : 'Crack! Almost there!');
      }
    }
  },

  onMist(state, step, ev) {
    // Mistwalkers climb the Castle Rock at certain steps. South climbers are stopped by the guards.
    const climbs = { 2: { at: [6, 1], south: true }, 5: { at: [0, 5], wisp: true } };
    const c = climbs[step];
    if (!c) return;
    if (c.south && state.flags.guards) { say(ev, 'A Mistwalker tries to climb in, but the guards shoo it away!'); ev.push({ e: 'guardblock' }); return; }
    if (c.wisp) { addFoe(state, 'wisp', c.at[0], c.at[1], {}, ev); say(ev, 'Flicker-flicker! A Wisp floats out of a cold castle brazier. Water puts it out!', 'wisp'); return; }
    addFoe(state, 'mistwalker', c.at[0], c.at[1], {}, ev);
    say(ev, 'Mmmisty... A Mistwalker climbs over the wall!', 'mistwalker');
  },

  onTwist(state, ev) {
    ev.push({ e: 'boom' });
    say(ev, "BOOM! The castle's One O'Clock Gun! The Living Map flies out of your hands and flutters away! Walk next to it to catch it!");
    // the map lands about 3 squares from the nearest hero
    const cands = [[4, 8], [6, 7], [6, 4], [0, 3], [2, 8], [6, 2]]; // open squares (A8 would box the corner in)
    let best = null, bestScore = Infinity;
    for (const [x, y] of cands) {
      if (occupied(state, x, y)) continue;
      const near = Math.min(...state.heroes.map(h => dist(h.x, h.y, x, y)));
      const score = Math.abs(near - 3);
      if (score < bestScore) { bestScore = score; best = [x, y]; }
    }
    if (!best) best = freeSquareNear(state, 2, 5);
    addObject(state, { type: 'livingmap', x: best[0], y: best[1] });
    ev.push({ e: 'mapflies', x: best[0], y: best[1] });
    // this scenario's boss: the castle's old knight, lost in the Mist (he turns back into himself when you win)
    const r = addFoe(state, 'clank', 0, 8, { hp: TUNE.clankHp }, ev);
    if (r) say(ev, 'Clank, clank! A misty suit of armour marches out of the Great Hall. It is Sir Clank, lost in the Mist!', 'clank');
  },

  checkWin(state) {
    return !!(state.flags.hatched && state.flags.mapCaught);
  },

  // gold squares: next to the Living Map, once Ember has hatched and only the catch is left
  finishSay: 'Walk onto a gold square, next to the Living Map, to catch it and win!',
  finishSquares(state) {
    const map = state.objects.find(o => o.type === 'livingmap' && !o.gone);
    return state.flags.hatched && map && !state.flags.mapCaught ? standSquares(state, map.x, map.y) : null;
  },

  goal(state) {
    const f = state.flags;
    const steps = [];
    steps.push({ icon: 'egg', text: f.hatched ? 'Ember hatched!' : f.eggFound ? `Hatch the egg ${f.hatch}/${TUNE.hatchRounds}` : 'Find the egg', done: !!f.hatched });
    // the rule for a hatching round, as its own line (a round only counts when it is true)
    if (f.eggFound && !f.hatched) steps.push({ icon: 'mist', text: 'Each round: a hero next to the egg, and no Mist creature 2 steps or closer', done: false, rule: true });
    if (state.twisted) steps.push({ icon: 'map', text: f.mapCaught ? 'Map caught!' : 'Walk next to the Living Map to catch it', done: !!f.mapCaught });
    return steps;
  },

  // a Mist creature beside the egg stops the hatching: bonk it before warming
  aiAction(state, h, o) {
    const egg = state.objects.find(x => x.type === 'egg' && !x.gone);
    if (!egg) return null;
    const cold = o.attacks.map(u => state.foes.find(f => f.uid === u)).filter(f => dist(f.x, f.y, egg.x, egg.y) <= CHILL).sort((a, b) => a.hp - b.hp)[0];
    if (cold) return { t: 'attack', uid: cold.uid, el: bestElement(state, h, cold) };
    return null;
  },

  aiTargets(state, hero) {
    const map = state.objects.find(o => o.type === 'livingmap' && !o.gone);
    const egg = state.objects.find(o => o.type === 'egg' && !o.gone);
    const eggTiles = egg ? ring(egg.x, egg.y) : null;
    if (map) {
      const [a, b] = state.heroes;
      const da = dist(a.x, a.y, map.x, map.y), db = dist(b.x, b.y, map.x, map.y);
      const chaser = egg ? (da <= db ? a : b) : null;
      if (!egg || hero === chaser) return ring(map.x, map.y);
      return eggTiles;
    }
    if (egg) {
      // a Mist creature is chilling the egg: stand where you can bonk it and still be beside the egg
      const cold = state.foes.filter(f => f.hp > 0 && dist(f.x, f.y, egg.x, egg.y) <= CHILL);
      const spots = eggTiles.filter(([x, y]) => cold.some(f => dist(f.x, f.y, x, y) === 1));
      if (spots.length) return spots;
      // no square is next to both: one hero keeps the egg company, the other goes and bonks the chilly one
      const p = state.heroes[1 - hero.slot];
      if (cold.length && nextTo(p.x, p.y, egg.x, egg.y)) return cold.flatMap(f => ring(f.x, f.y));
      return eggTiles;
    }
    return null;
  },
};

// the 4 squares touching its sides: where a hero stands to be "next to" it
function ring(x, y) { return [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]; }

export { coordName };
