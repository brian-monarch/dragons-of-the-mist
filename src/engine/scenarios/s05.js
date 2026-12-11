// Scenario 5 · The Giant of Ben Nevis. Target 80%. Act 2 opener.
// Climb the zig-zag path to the summit, where Gorm the Giant snores and sleep-throws snowballs.
// Snowballs are shown one round ahead (glowing squares): it lands on one and splashes the squares beside it. Step off to dodge.
// Choice: be brave and bonk Gorm, or gather 3 heather for a pillow and win a friend.
// Twist: an avalanche slides everyone back down the slope, and the snowballs get bigger.
import { addFoe, addObject, placeHero, say, setChoice, hurtHero, partnerOf, rollMistDice, damageFoe } from '../game.js';
import { dist, cheb, key, inBounds, canEnterTerrain, foeAt, heroAt, terrainAt, ROWS } from '../grid.js';

export const TUNE = { gormHp: 12, throwRange: 6, snowDice: 2, splashDice: 1, foeSplash: 1, startWalkers: 2, slide: 1, bigAfterTwist: true, avalancheWalkers: 0 };

const GORM = [3, 8];           // D9, on the summit
const CAIRN = [5, 8];          // F9, Frost frozen in the cairn
const HEATHER = [[0, 3], [5, 3], [1, 7]];   // A4, F4, B8: a step or two off the zig-zag path
const PATH = [[1, 1], [1, 3], [3, 3], [3, 5], [4, 6]]; // B2 → B4 → D4 → D6 → E7
const NAPPERS = [[2, 7]];                    // C8, by the B8 heather near the summit

export default {
  id: 5,
  key: 'bennevis',
  name: 'The Giant of Ben Nevis',
  place: 'Ben Nevis',
  act: 2,
  target: 0.80,
  weather: 'snow',
  dragon: 'frost',
  twistAt: 4,
  map: [
    'cnnnnnc',
    'cnnnnnc',
    'ccnnncc',
    'h.c...h',
    '.cc.c..',
    '...,...',
    'c,ccc..',
    '.,..c..',
    '.,..c..',
  ],
  arrive: 'Ben Nevis is the tallest mountain in all of Britain. Snoring on top is Gorm the Giant, and he is VERY grumpy.',
  goalIcon: 'boot',

  setup(state) {
    placeHero(state, 0, 2, 0);
    placeHero(state, 1, 3, 0);
    addFoe(state, 'gorm', GORM[0], GORM[1], { asleep: true, deepSleep: true, untargetable: true, hp: TUNE.gormHp, heavy: true });
    addObject(state, { type: 'sleepdragon', dragon: 'frost', x: CAIRN[0], y: CAIRN[1], color: '#9fd0ea', block: true });
    const starts = [[3, 4, 'snowwalker'], [2, 6, 'mistwalker'], [5, 4, 'snowwalker']];
    for (let i = 0; i < TUNE.startWalkers; i++) addFoe(state, starts[i][2], starts[i][0], starts[i][1]);
    addFoe(state, 'cairnie', 4, 6); // a misty summit cairn by the path: it wakes when you come close
    state.flags.heather = 0;
    state.quest = {
      prompts: [
        'Grid squares! The zig-zag path starts at B2. Find B along the bottom, then go up to 2. Tap B2!',
        'Up the path to B4. Tap B4!',
        'Now along to D4. Tap D4!',
        'Up to D6. Tap D6!',
        'Last one, near the top: E7. Tap E7!',
      ],
      answer: PATH,
      from: [1, 1],
      hint: 'Find the letter along the bottom first, then count up the side to the number.',
      progress: 0,
    };
  },

  onQuestSolved(state, ev) {
    ev.push({ e: 'unfogmany', tiles: PATH, path: true });
    say(ev, 'The Living Map lights up the zig-zag path! At the very top, Gorm the Giant is snoring like thunder.');
    setChoice(state, {
      id: 'gorm',
      prompt: 'How will you get past Gorm the Giant?',
      options: [
        { id: 'heather', label: 'Make him a pillow', help: 'Pick the 3 purple heather patches (each one is your action for a turn), then give Gorm a soft pillow. He might become a friend!' },
        { id: 'fight', label: 'Be brave and bonk him', help: 'Gorm is made of snow and ice, so fire is super strong against him!' },
      ],
    });
  },

  onChoice(state, id, opt, ev) {
    if (id !== 'gorm') return;
    const g = gorm(state);
    if (opt === 'heather') {
      state.flags.pillow = true;
      HEATHER.forEach(([x, y]) => addObject(state, { type: 'heatherpatch', x, y, use: true, useLabel: 'Pick', guarded: true }));
      // Snowy Mistwalkers are napping in two of the patches: shoo them before you can pick
      for (const [x, y] of NAPPERS) addFoe(state, 'snowwalker', x, y, {}, ev);
      say(ev, 'Find the 3 purple heather patches. Stand next to one and tap Pick. A Snowy Mistwalker is napping by the top one: bonk it first. Fire melts ice!');
    } else {
      state.flags.brave = true;
      if (g) { g.untargetable = false; g.deepSleep = false; }
      say(ev, 'Brave heroes! Climb to the top and bonk Gorm. Watch out for his snowballs!');
    }
  },

  onUse(state, hero, obj, ev) {
    if (obj.type === 'pillowspot') { obj.gone = true; befriendGorm(state, ev); return; }
    if (obj.type !== 'heatherpatch') return;
    // picking heather is your action for the turn
    for (const patch of [obj]) {
      patch.gone = true;
      state.flags.heather++;
      ev.push({ e: 'pickup', id: patch.id, type: 'heather', hero: hero.slot });
      if (state.flags.heather >= 3) {
        addObject(state, { type: 'pillowspot', x: GORM[0], y: GORM[1], use: true, useLabel: 'Pillow', free: false });
        say(ev, 'All 3 heather! Now walk up next to Gorm and give him the pillow.');
      } else say(ev, `Soft purple heather! ${3 - state.flags.heather} more to go.`);
    }
  },


  // Gorm stays put. Each foe phase: the snowball he aimed last round lands, then he aims a new one.
  foeTurn(state, f, ev) {
    if (f.type !== 'gorm') return false;
    if (state.flags.gormFriend) return true;
    if (state.danger.length) {
      const big = state.flags.bigSnow;
      const [cx, cy] = state.danger[0]; // the first square is where it lands; the rest is the splash
      ev.push({ e: 'snowball', from: [f.x, f.y], at: [cx, cy], tiles: state.danger.slice(), big });
      for (const h of state.heroes) {
        if (!state.danger.some(([x, y]) => x === h.x && y === h.y)) continue;
        // a snowball is just snow: the same dice for every hero, no element bonus. A direct hit throws more dice than the splash.
        const direct = h.x === cx && h.y === cy;
        const n = direct ? Math.round((TUNE.snowDice + (big ? 1 : 0)) / 2) : TUNE.splashDice, m = 0;
        const faces = rollMistDice(state, n);
        const stars = faces.reduce((a, b) => a + b, 0);
        const shield = h.id === 'hamish' && stars > 0 ? 1 : 0;
        const dmg = Math.max(0, stars - shield);
        ev.push({ e: 'foeattack', uid: f.uid, hero: h.slot, bump: n, faces, stars, m, shield, dmg, el: f.el, what: direct ? 'snowball' : 'splash' });
        if (dmg > 0) hurtHero(state, h, dmg, ev, f.uid);
        if (state.phase === 'over') return true;
      }
      // the splash bonks Mist creatures too (not heavy ones): lure them under it!
      const caught = state.foes.filter(o => o !== f && o.hp > 0 && !o.heavy && state.danger.some(([x, y]) => x === o.x && y === o.y));
      for (const o of caught) damageFoe(state, o, TUNE.foeSplash, ev, 'snowball');
      state.danger = [];
    }
    // aim at the nearest hero in range. Gorm never swats: every hit is a snowball you can see coming.
    const t = state.heroes.filter(h => dist(h.x, h.y, f.x, f.y) <= TUNE.throwRange).sort((a, b) => dist(a.x, a.y, f.x, f.y) - dist(b.x, b.y, f.x, f.y))[0];
    if (t) {
      // it lands on the hero's square and splashes the squares beside it; after the avalanche, the corners too
      const tiles = [[t.x, t.y]];
      const around = state.flags.bigSnow ? [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] : [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (const [dx, dy] of around) { const x = t.x + dx, y = t.y + dy; if (inBounds(x, y) && canEnterTerrain(state, x, y, { kind: 'hero' })) tiles.push([x, y]); }
      state.danger = tiles;
      ev.push({ e: 'aimsnow', tiles, at: [t.x, t.y] });
      if (!state.flags.warnedSnow) { state.flags.warnedSnow = true; say(ev, `Gorm rolls over in his sleep... a giant snowball is coming! It goes SPLAT on all the glowing blue squares, so step right off them!`, 'gorm'); }
    }
    return true;
  },

  onMist(state, step, ev) {
    const spawn = { 2: [5, 7, 'mistwalker'], 3: [1, 7, 'snowwalker'] }[step];
    if (!spawn) return;
    addFoe(state, spawn[2], spawn[0], spawn[1], {}, ev);
    if (spawn[2] === 'snowwalker') say(ev, 'Mmmbrrr... a Snowy Mistwalker slides down from the top!', 'snowwalker');
    else say(ev, 'Mmmisty... a Mistwalker drifts down the mountain!', 'mistwalker');
  },

  onTwist(state, ev) {
    ev.push({ e: 'rumble' });
    say(ev, 'RUMBLE RUMBLE! An avalanche! Whoosh, the snow slides everybody down the mountain!');
    // heroes slide down the slope, nearest the bottom first so they don't bump into each other
    const order = [...state.heroes].sort((a, b) => a.y - b.y);
    for (const h of order) {
      const path = [];
      for (let i = 0; i < TUNE.slide; i++) {
        const nx = h.x, ny = h.y - 1;
        if (!inBounds(nx, ny) || !canEnterTerrain(state, nx, ny, h) || foeAt(state, nx, ny) || heroAt(state, nx, ny)) break;
        h.x = nx; h.y = ny; path.push([nx, ny]);
      }
      if (path.length) ev.push({ e: 'move', hero: h.slot, path, slide: true });
    }
    state.danger = [];
    // the avalanche carries a Snowy Mistwalker onto the top of the mountain
    for (let i = 0; i < TUNE.avalancheWalkers; i++) addFoe(state, 'snowwalker', [5, 1][i % 2], 7, {}, ev);
    if (TUNE.bigAfterTwist) state.flags.bigSnow = true;
    const g = gorm(state);
    if (g && !state.flags.gormFriend) say(ev, 'The avalanche woke Gorm a little. His snowballs are even BIGGER now: the splash reaches the corner squares too!', 'gorm');
  },

  onFoeDefeated(state, foe, ev) {
    if (foe.type !== 'gorm') return;
    state.flags.gormBeaten = true;
    state.danger = [];
    say(ev, 'Gorm sits down with a THUMP that shakes the mountain. "All right, all right! You win! Ow."', 'gorm');
  },

  onRoundEnd(state) {
    // don't leave a snowball aimed at nobody once the giant is a friend or beaten
    if (state.flags.gormFriend || state.flags.gormBeaten) state.danger = [];
  },

  checkWin(state) { return !!(state.flags.gormFriend || state.flags.gormBeaten); },

  goal(state) {
    const f = state.flags;
    const out = [];
    const top = state.heroes.some(h => h.y >= 7);
    out.push({ icon: 'boot', text: top ? 'At the summit!' : 'Climb to the summit', done: top });
    if (f.pillow) out.push({ icon: 'rest', text: f.gormFriend ? 'Gorm is a friend!' : f.heather >= 3 ? 'Give Gorm the pillow' : `Pick heather ${f.heather}/3`, done: !!f.gormFriend });
    if (f.pillow && f.heather < 3) out.push({ icon: 'hand', text: 'Pick = stand next to a patch and tap Pick (your action). Bonk any Mist creature beside it first', done: false, rule: true });
    else if (f.brave) { const g = gorm(state); out.push({ icon: 'bonk', text: f.gormBeaten ? 'Gorm gives up!' : `Bonk Gorm: ${g ? g.hp : 0} hearts left`, done: !!f.gormBeaten }); }
    if (state.danger.length) out.push({ icon: 'mist', text: 'Snowball coming! Dodge the blue squares', done: false });
    return out;
  },

  aiTargets(state, hero) {
    const g = gorm(state);
    const near = g ? around(g.x, g.y) : [];
    if (state.flags.pillow) {
      const patches = state.objects.filter(o => o.type === 'heatherpatch' && !o.gone);
      if (patches.length) {
        // each hero heads for the patch nearest to them; if the partner is closer to it, take another one
        const p = partnerOf(state, hero);
        const sorted = patches.sort((a, b) => dist(hero.x, hero.y, a.x, a.y) - dist(hero.x, hero.y, b.x, b.y));
        const mine = sorted.find(o => dist(hero.x, hero.y, o.x, o.y) <= dist(p.x, p.y, o.x, o.y)) || (patches.length > 1 ? sorted[1] : sorted[0]);
        return [[mine.x, mine.y]];
      }
      return near;
    }
    return near;
  },

  // the grown-up reads the cards: with fiery Rory, bonking is tempting; with Isla, the pillow looks wiser
  aiChoice(state, c, r) { return c.id === 'gorm' ? (r < (state.heroes[0].id === 'rory' ? 0.55 : 0.3) ? 'fight' : 'heather') : null; },
};

function gorm(state) { return state.foes.find(f => f.type === 'gorm' && f.hp > 0); }
function around(x, y) { return [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]; }

function befriendGorm(state, ev) {
  const g = gorm(state);
  state.flags.gormFriend = true;
  state.danger = [];
  state.friendsMade.push('gorm');
  state.stickers.push('s5.gorm');
  if (g) {
    g.hp = 0;
    state.foes = state.foes.filter(f => f !== g);
    ev.push({ e: 'befriend', uid: g.uid, type: 'gorm', x: g.x, y: g.y });
    addObject(state, { type: 'gormfriend', x: GORM[0], y: GORM[1], block: true });
  }
  say(ev, 'Gorm hugs the heather pillow and opens one sleepy eye. "Ooh... soft. Nobody ever made me a pillow before." He smiles a giant smile. You have a new friend!', 'gorm');
}

export { ROWS, cheb, key, terrainAt };
