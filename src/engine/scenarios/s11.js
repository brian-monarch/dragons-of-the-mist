// Scenario 11 · The Battle of Urquhart Castle (Loch Ness shore). Target 62%. Act 3 finale.
// The ruined castle stands on a point in the loch. Three old walls cross the board, and each has two crumbly
// stones side by side (4 hearts each, 8 a wall). Bonk both to bring a wall down: the heroes bash side by side.
// Then reach the water gate at F9: Nessie's front door.
// Bog Mistwalkers wade out of the loch every third round. Ogre King Bogroot, this scenario's boss, comes for the heroes
// (with fewer hearts if you chased him off in the Cairngorms). Once the last wall falls, the tail sweeps 2 rows.
// Friends come back (campaign memory): Grumbleguts holds up one stone of the first wall, Gorm throws a boulder at a wall,
// Mudge & Fudge bring soup, and Sorcha heals the most tired hero every round.
// Twist: Nessie's tail rises out of the loch and sweeps a row of the shore every round, shown one round ahead.
// Choice (when the last wall falls): rest at the castle (heal up now, and both heroes start the finale with
// 2 extra hearts, but the Mist creeps 1 closer) or press on (both heroes walk 1 extra square, and Nessie has
// 1 fewer Gloom Tentacle in the finale).
import { addFoe, addObject, placeHero, say, setChoice, heal, hurtHero, damageFoe, rollMistDice, pushMist, freeSpotNear } from '../game.js';
import { dist, cheb, key, inBounds, terrainAt, canEnterTerrain, heroAt, foeAt, ROWS, COLS } from '../grid.js';

export const TUNE = { wallHp: 3, gormHit: 3, gormAt: 2, bogrootHp: 5, bruise: 2, wideTail: true, every: 4, tailHurt: 2, sorcha: 1, soupAt: 3, soup: 2, pressMove: 1 };

const WALLS = [[[2, 2], [3, 2]], [[3, 4], [4, 4]], [[2, 6], [3, 6]]];   // C3+D3, D5+E5, C7+D7: the crumbly stones of each wall
const GATE = [5, 8];                      // F9, the water gate
const SORCHA = [0, 0];                    // A1, waiting on the shore
const BOG = [[6, 0], [6, 2], [5, 1], [6, 4], [5, 3], [6, 6], [6, 8]]; // loch squares where Bog Mistwalkers wade out

export default {
  id: 11,
  key: 'urquhart',
  name: 'The Battle of Urquhart Castle',
  place: 'Urquhart Castle',
  act: 3,
  target: 0.62,
  weather: 'clear',
  dragon: 'ember',
  twistAt: 4,
  map: [
    '#,,,,,w',
    ',,,,,,w',
    '##,,##w',
    '.....ww',
    '###,,ww',
    '.h...ww',
    '##,,#ww',
    '..h..ww',
    '.....ww',
  ],
  arrive: "The ruined castle on the shore of Loch Ness is Nessie's front door. Every monster that's left is waiting there.",
  goalIcon: 'bonk',

  setup(state) {
    placeHero(state, 0, 1, 0);
    placeHero(state, 1, 3, 0);
    const fl = (state.campaign && state.campaign.flags) || {}, fr = (state.campaign && state.campaign.friends) || {};
    WALLS.forEach((pair, i) => pair.forEach(([x, y]) => {
      const w = addFoe(state, 'ruinwall', x, y, { n: i, hp: TUNE.wallHp, asleep: true, deepSleep: true, heavy: true });
      if (w) w.maxHp = w.hp;
    }));
    addObject(state, { type: 'watergate', x: GATE[0], y: GATE[1], block: false });
    if (state.campaign.unicorn) addObject(state, { type: 'sorcha', x: SORCHA[0], y: SORCHA[1], block: true, free: true });
    // the army behind the walls
    addFoe(state, 'wisp', 1, 3); // a cold Wisp over the castle ruins
    addFoe(state, 'ogre', 0, 5);
    addFoe(state, 'cairnie', 5, 5); // misty rubble: it wakes when you come close
    // this scenario's boss: Bogroot comes for the heroes (bruised if you chased him off in the Cairngorms)
    addFoe(state, 'bogroot', 3, 8, { hp: TUNE.bogrootHp - (fl['s9.chase'] ? TUNE.bruise : 0), heavy: true });
    state.flags.walls = 0;
    state.flags.troll = !!fr.grumbleguts;
    state.flags.gorm = !!fr.gorm;
    state.flags.soup = !!(fl['s3.lunch'] || fr.ogres);
    state.flags.bogroot = !fl['s9.chase'];
    if (state.flags.troll) {
      // Grumbleguts has been holding the first gate open for you
      // Grumbleguts holds up one stone of the first wall: only the other one is left to bonk
      const w = state.foes.find(f => f.type === 'ruinwall' && f.n === 0);
      if (w) state.foes = state.foes.filter(f => f !== w);
      addObject(state, { type: 'trollfriend', x: 4, y: 1, block: true });
    }
    state.quest = {
      prompts: [
        'Plan the attack with grid squares! Each old wall has two crumbly stones. The first wall crumbles at C3. Tap C3!',
        'The second wall crumbles at E5, by the water. Tap E5!',
        'The third wall crumbles at D7. Tap D7!',
        "And Nessie's water gate is at F9. Tap F9!",
      ],
      answer: [WALLS[0][0], WALLS[1][1], WALLS[2][1], GATE],
      hint: 'Find the letter along the bottom first, then count up the side to the number.',
      progress: 0,
    };
  },

  onQuestSolved(state, ev) {
    say(ev, 'Every wall has two crumbly stones. Bonk them both, side by side, to bring the wall down. Then get a hero to the water gate!');
    const f = state.flags;
    if (f.troll) say(ev, 'Look! Grumbleguts the troll is here, holding up one of the crumbly stones. "Friends cross for free!"', 'grumbleguts');
    if (f.gorm) say(ev, 'Far up the hill, Gorm the Giant is picking up a big boulder. "I help too!"', 'gorm');
    if (state.objects.some(o => o.type === 'sorcha')) say(ev, 'Sorcha the unicorn waits on the shore. Every round she heals the most tired hero.');
    say(ev, f.bogroot ? 'Ogre King Bogroot is stomping round the courtyard, and he has seen you! "Nobody gets to Nessie!"' : 'Ogre King Bogroot is back, still sore from the Cairngorms. "Nobody gets to Nessie!"', 'bogroot');
  },

  onChoice(state, id, opt, ev) {
    if (id !== 'loch') return;
    if (opt === 'rest') {
      state.flags.rest = true;
      heal(state, 99, ev, 'rest');
      pushMist(state, 1, ev, 'rest');
      say(ev, 'You sit by the old fire and catch your breath. Everyone is full of hearts again, and you will dive with 2 extra hearts each. But the Mist creeps a little closer...');
    } else {
      state.flags.press = true;
      state.flags.moveBonus = TUNE.pressMove;
      say(ev, 'No time to lose! You both run 1 extra square, and Nessie will have one fewer Gloom Tentacle when you dive.');
    }
  },

  // walls never move or bump; Bog Mistwalkers wade; the tail lands where it was aimed, then aims again
  foeTurn(state, f, ev) {
    if (f.type === 'ruinwall') return true;
    return false;
  },

  onFoeDefeated(state, foe, ev) {
    if (foe.type === 'ruinwall') {
      ev.push({ e: 'smash', x: foe.x, y: foe.y, wall: true });
      if (state.foes.some(f => f.type === 'ruinwall' && f.n === foe.n && f.hp > 0)) { say(ev, 'Crunch! One crumbly stone is down. Bonk the other one too!'); return; }
      state.flags.walls++;
      const left = 3 - state.flags.walls;
      if (left > 0) say(ev, `CRASH! The wall tumbles down! ${left === 1 ? 'One more wall to go.' : 'Two more walls to go.'}`);
      else {
        say(ev, 'CRASH! The last wall tumbles down! The water gate is open.');
        setChoice(state, {
          id: 'loch',
          prompt: 'The water gate is open! Rest first, or press on?',
          options: [
            { id: 'rest', label: 'Rest at the castle', help: 'Everyone heals right up now, and you dive with 2 extra hearts each. But the Mist creeps 1 closer.' },
            { id: 'press', label: 'Press on', help: 'Both heroes run 1 extra square, and Nessie has 1 fewer Gloom Tentacle when you dive.' },
          ],
        });
      }
    }
    if (foe.type === 'bogroot') say(ev, 'Bogroot sits down with a splash. "Fine! FINE! I\'m going home to my mum!" He waddles off along the shore.', 'bogroot');
  },

  onEnter(state, hero, ev) {
    if (state.flags.walls >= 3 && hero.x === GATE[0] && hero.y === GATE[1] && !state.flags.through) {
      state.flags.through = true;
      // the Dragon Roll Call: every dragon the heroes brought swoops down to the water gate
      const ids = state.cards.map(c => c.id).filter(id => id !== 'ember');
      const spots = [[4, 8], [4, 7], [5, 7], [3, 8], [3, 7], [2, 8]];
      for (const id of ids) {
        const sp = spots.find(([x, y]) => !heroAt(state, x, y) && !foeAt(state, x, y) && !state.objects.some(o => !o.gone && o.x === x && o.y === y));
        if (!sp) break;
        addObject(state, { type: 'sleepdragon', dragon: id, x: sp[0], y: sp[1], block: false });
      }
      ev.push({ e: 'rollcall' });
    }
  },

  onRoundEnd(state, ev) {
    const f = state.flags;
    // Nessie's tail sweeps the row it aimed at last round, then aims at a new one
    if (f.tail) { sweep(state, ev); if (state.phase === 'over') return; }
    // Sorcha heals the most tired hero
    if (state.objects.some(o => o.type === 'sorcha')) {
      const h = [...state.heroes].sort((a, b) => (a.hearts - a.maxHearts) - (b.hearts - b.maxHearts))[0];
      if (h.hearts < h.maxHearts) heal(state, TUNE.sorcha, ev, 'unicorn', h);
    }
    if (f.soup && state.round === TUNE.soupAt) {
      say(ev, 'Mudge and Fudge come puffing up the hill with their giant soup pot. "Soup for our sandwich friends!" Slurp: 2 hearts each!', 'mudge');
      heal(state, TUNE.soup, ev, 'soup');
    }
    if (f.gorm && state.round === TUNE.gormAt) {
      const w = nextWall(state)[0];
      if (w) {
        ev.push({ e: 'boulder', x: w.x, y: w.y });
        say(ev, 'WHUMP! Gorm the Giant throws a huge boulder at the wall!', 'gorm');
        damageFoe(state, w, TUNE.gormHit, ev, 'gorm');
      }
    }
    // a Bog Mistwalker wades out of the loch beside the heroes
    if (state.round % TUNE.every === 0 && state.flags.walls < 3) {
      const low = Math.min(...state.heroes.map(h => h.y));
      const spot = BOG.filter(([x, y]) => !foeAt(state, x, y)).sort((a, b) => Math.abs(a[1] - low - 1) - Math.abs(b[1] - low - 1))[0];
      if (spot && addFoe(state, 'bogwalker', spot[0], spot[1], { swims: true }, ev)) say(ev, 'Mmmsquelch... a Bog Mistwalker wades out of the loch!', 'bogwalker');
    }
  },

  onTwist(state, ev) {
    state.flags.tail = true;
    ev.push({ e: 'tailrise' });
    say(ev, "SPLOOSH! A giant tail rises out of Loch Ness! The Gloom Pearl makes Nessie thrash. Watch the glowing row: that's where the tail will sweep next!");
    aimTail(state, ev);
  },

  checkWin(state) { return !!state.flags.through; },

  finishSay: 'The water gate glows gold! Get a hero there to win!',
  finishSquares(state) { return state.flags.walls >= 3 ? [GATE] : null; },

  goal(state) {
    const f = state.flags;
    const out = [{ icon: 'bonk', text: `Walls down ${f.walls}/3`, done: f.walls >= 3, meter: f.walls / 3 }];
    const ws = nextWall(state);
    if (ws.length) out.push({ icon: 'star', text: `Bonk the crumbly stones: ${ws.map(w => 'ABCDEFG'[w.x] + (w.y + 1)).join(' and ')}`, done: false });
    out.push({ icon: 'boat', text: 'Reach the water gate at F9', done: !!f.through });
    if (state.danger.length) out.push({ icon: 'mist', text: "Nessie's tail! Step off the glowing row", done: false });
    return out;
  },

  aiTargets(state, hero) {
    const ws = nextWall(state);
    if (!ws.length) return [GATE];
    // stand in front of a crumbly stone (the one the partner isn't already at)
    const p = state.heroes[1 - hero.slot];
    const spots = ws.flatMap(w => [[w.x, w.y - 1], [w.x, w.y + 1]]).filter(([x, y]) => inBounds(x, y) && canEnterTerrain(state, x, y, hero) && !(p.x === x && p.y === y));
    return spots.length ? spots : ws.flatMap(w => around(w.x, w.y));
  },

  aiChoice(state, c, r) { return c.id === 'loch' ? (r < 0.5 ? 'rest' : 'press') : null; },
};

function around(x, y) { return [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]; }
function nextWall(state) { const ws = state.foes.filter(f => f.type === 'ruinwall' && f.hp > 0); const n = Math.min(...ws.map(w => w.n)); return ws.filter(w => w.n === n); }

function laneTiles(state, y) {
  const out = [];
  for (let x = 0; x < COLS; x++) { const t = terrainAt(state, x, y); if (t && t !== 'water' && t !== 'wall') out.push([x, y]); }
  return out;
}

// aim at the row of a hero (taking turns between them), skipping wall rows. Once the last wall is down the tail
// thrashes wider: 2 rows (the hero's and the one nearer the loch), a dash for the water gate.
function aimTail(state, ev) {
  const h = state.heroes[state.round % 2];
  let y = h.y;
  if (!laneTiles(state, y).length) y = Math.max(0, y - 1);
  state.danger = laneTiles(state, y);
  if (TUNE.wideTail && !state.foes.some(f => f.type === 'ruinwall' && f.hp > 0)) {
    const y2 = y + 1 < ROWS && laneTiles(state, y + 1).length ? y + 1 : y - 1;
    if (y2 >= 0 && y2 !== y) state.danger = state.danger.concat(laneTiles(state, y2));
  }
  ev.push({ e: 'aimtail', tiles: state.danger.slice(), y });
}

function sweep(state, ev) {
  if (state.danger.length) {
    const tiles = state.danger.slice();
    ev.push({ e: 'tailsweep', tiles, y: tiles[0][1] });
    for (const h of state.heroes) {
      if (!tiles.some(([x, y]) => x === h.x && y === h.y)) continue;
      const faces = rollMistDice(state, TUNE.tailHurt), stars = faces.reduce((a, b) => a + b, 0);
      const shield = h.id === 'hamish' ? Math.min(1, stars) : 0;
      const dmg = Math.max(0, stars - shield);
      ev.push({ e: 'foeattack', uid: 0, hero: h.slot, bump: TUNE.tailHurt, faces, stars, m: 0, shield, dmg, el: 'water', what: 'tail' });
      if (dmg > 0) hurtHero(state, h, dmg, ev, 0);
      if (state.phase === 'over') return;
    }
    for (const f of state.foes) if (f.hp > 0 && f.type !== 'ruinwall' && !f.heavy && tiles.some(([x, y]) => x === f.x && y === f.y)) damageFoe(state, f, 1, ev, 'tail');
    state.foes = state.foes.filter(f => f.hp > 0);
  }
  if (state.phase !== 'over') aimTail(state, ev);
}

export { ROWS, cheb, key, freeSpotNear };
