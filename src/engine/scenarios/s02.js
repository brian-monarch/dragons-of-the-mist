// Scenario 2 · The Troll's Toll (Stirling Bridge). Target 90%.
import { addFoe, addObject, placeHero, say, setChoice } from '../game.js';
import { dist, key } from '../grid.js';

export const TUNE = { trollHp: 9, startWalkers: 4, cairnies: [[2, 6]], tollCost: 3, riddleOdds: 0.7 };

const STONES = [[6, 3], [5, 3], [5, 4], [4, 4], [4, 5]];   // G4 F4 F5 E5 E6
const BRIDGE = [[3, 3], [3, 4], [3, 5]];                    // D4 D5 D6
const RIDDLES = [
  { q: 'Riddle me this! I have a neck but no head, and I wear a little cap. What am I?', a: 'bottle', opts: [['bottle', '🍾 A bottle'], ['giraffe', '🦒 A giraffe'], ['snowman', '⛄ A snowman']] },
  { q: 'Riddle me this! What has lots of keys but cannot open a single door?', a: 'piano', opts: [['castle', '🏰 A castle'], ['piano', '🎹 A piano'], ['jailer', '💂 A guard']] },
  { q: 'Riddle me this! What gets wetter and wetter the more it dries?', a: 'towel', opts: [['towel', '🧺 A towel'], ['fish', '🐟 A fish'], ['rain', '🌧️ The rain']] },
];

export default {
  id: 2,
  key: 'stirling',
  name: "The Troll's Toll",
  place: 'Stirling Bridge',
  act: 1,
  target: 0.90,
  weather: 'clear',
  dragon: 'bramble',
  twistAt: 4,
  map: [
    't..h.t.',
    '..h...h',
    '.......',
    'www=www',
    'www=www',
    'www=www',
    '...,...',
    '.h.,.h.',
    't..,..t',
  ],
  arrive: 'Nobody crosses Stirling Bridge without paying Grumbleguts the Troll. Today he wants something shiny, and he is very stubborn.',
  goalIcon: 'bridge',

  setup(state) {
    placeHero(state, 0, 2, 0);
    placeHero(state, 1, 4, 0);
    const troll = addFoe(state, 'grumbleguts', 3, 4, { hp: TUNE.trollHp, heavy: true, swims: true });
    troll.maxHp = TUNE.trollHp;
    const starts = [[1, 7], [5, 7], [0, 1], [6, 1], [3, 8]];
    for (let i = 0; i < TUNE.startWalkers; i++) addFoe(state, 'mistwalker', starts[i][0], starts[i][1]);
    for (const [x, y] of TUNE.cairnies) addFoe(state, 'cairnie', x, y); // sits still until a hero comes close
    for (const [x, y] of [[1, 3], [2, 5], [6, 5], [0, 4]]) addObject(state, { type: 'decoy', x, y });
    addObject(state, { type: 'sleepdragon', dragon: 'bramble', x: 1, y: 4, color: '#5d8f57' });
    state.quest = {
      prompts: [
        'Only some stepping stones are safe! Tap the glowing stone to wake it.',
        'Splash! Tap the next glowing stone.',
        'And the next one!',
        'Keep going!',
        'Last one! Tap the final stone.',
      ],
      answer: STONES,
      reveal: 'ford',               // each stone rises as it is found
      guide: true,
      hint: 'Look for the glowing purple circle in the river, and tap it!',
      progress: 0,
    };
  },

  onQuestSolved(state, ev) {
    const still = STONES.filter(([x, y]) => state.tiles[key(x, y)] !== 'ford');
    for (const [x, y] of still) state.tiles[key(x, y)] = 'ford';
    if (still.length) ev.push({ e: 'terrain', tiles: still, to: 'ford' });
    say(ev, 'The safe stones rise out of the river! Now cross to the far bank, both of you!');
  },

  onEnter(state, hero, ev) {
    const troll = state.foes.find(f => f.type === 'grumbleguts' && f.hp > 0);
    if (troll && !state.flags.trollDeal && !state.flags.fightTroll && dist(hero.x, hero.y, troll.x, troll.y) === 1) {
      const coin = state.campaign.tokens.includes('shinycoin');
      say(ev, 'HALT! Grumbleguts wants his toll! Something shiny, or answer my riddle!', 'grumbleguts');
      setChoice(state, {
        id: 'troll',
        prompt: 'Grumbleguts blocks the bridge. What will you do?',
        options: [
          coin ? { id: 'toll', label: 'Give him the Shiny Coin', help: 'He loves shiny things! It costs you nothing.' }
            : { id: 'toll', label: 'Pay the toll', help: `Give him your shiny buttons. Each hero loses ${TUNE.tollCost} hearts, but he becomes a friend.` },
          { id: 'riddle', label: 'Answer his riddle', help: 'The young hero answers. Get it right and he becomes a friend!' },
          { id: 'fight', label: 'Fight the troll!', help: `He is big and stubborn (${troll.hp} hearts).` },
        ],
      });
    }
  },

  onChoice(state, id, opt, ev) {
    if (id === 'troll') {
      if (opt === 'toll') {
        if (!state.campaign.tokens.includes('shinycoin')) for (const h of state.heroes) { const n = Math.min(TUNE.tollCost, h.hearts - 1); h.hearts -= n; ev.push({ e: 'hurt', hero: h.slot, amount: n, hearts: h.hearts, from: 'toll' }); }
        state.stickers.push('s2.toll');
        befriend(state, ev, 'Ooh, SHINY! Grumbleguts says thank you and steps aside. "Friends?"');
      } else if (opt === 'riddle') {
        const r = RIDDLES[(state.flags.riddleTries || 0) % RIDDLES.length];
        setChoice(state, { id: 'riddle', prompt: r.q, kid: true, options: r.opts.map(([oid, label]) => ({ id: oid, label, help: '' })) });
      } else {
        state.flags.fightTroll = true;
        say(ev, 'Grumbleguts rolls up his sleeves. "Nobody beats Grumbleguts!"', 'grumbleguts');
      }
    }
    if (id === 'riddle') {
      const r = RIDDLES[(state.flags.riddleTries || 0) % RIDDLES.length];
      if (opt === r.a) {
        state.stickers.push('s2.riddle');
        befriend(state, ev, `Grrr... that's RIGHT! A ${r.a}! Grumbleguts laughs so hard his nose wobbles. "You can cross, clever friends!"`);
      } else {
        state.flags.riddleTries = (state.flags.riddleTries || 0) + 1;
        say(ev, 'Ha ha! Not quite! Come back and try another riddle.', 'grumbleguts');
        // step away and try again next time someone walks up
        state.flags.trollDeal = false;
      }
    }
  },

  onUse() {},

  onMist(state, step, ev) {
    const spawn = { 3: [3, 8], 4: [0, 8], 5: [6, 8], 6: [6, 7] }[step];
    if (spawn) { addFoe(state, 'mistwalker', spawn[0], spawn[1], {}, ev); say(ev, 'Mmmisty... another Mistwalker shuffles out of the reeds!', 'mistwalker'); }
  },

  onTwist(state, ev) {
    ev.push({ e: 'rumble' });
    say(ev, 'CRRRACK! Half of the old bridge crumbles into the river! Use the stepping stones!');
    const broken = [[3, 3], [3, 4]];
    for (const [x, y] of broken) {
      state.tiles[key(x, y)] = 'water';
      for (const h of state.heroes) if (h.x === x && h.y === y) { const t = nearestDry(state, x, y); ev.push({ e: 'move', hero: h.slot, path: [t], slide: true }); h.x = t[0]; h.y = t[1]; }
    }
    ev.push({ e: 'terrain', tiles: broken, to: 'water' });
    const troll = state.foes.find(f => f.type === 'grumbleguts' && f.hp > 0);
    if (troll) {
      troll.hp = 0; state.foes = state.foes.filter(f => f !== troll);
      ev.push({ e: 'floataway', uid: troll.uid });
      say(ev, 'SPLASH! Grumbleguts falls in and floats away down the river, grumbling. "Not fair!"', 'grumbleguts');
      state.flags.trollGone = true;
    }
  },

  onFoeDefeated(state, foe, ev) {
    if (foe.type === 'grumbleguts') { state.flags.trollBeaten = true; say(ev, 'Grumbleguts sits down with a big BUMP. "Fine! Cross my silly bridge!" He sulks off.'); }
  },

  checkWin(state) { return state.heroes.every(h => h.y >= 6); },

  goal(state) {
    const n = state.heroes.filter(h => h.y >= 6).length;
    const out = [{ icon: 'bridge', text: n === 2 ? 'Across!' : `Cross the river ${n}/2`, done: n === 2 }];
    const troll = state.foes.find(f => f.type === 'grumbleguts' && f.hp > 0);
    if (troll) out.push({ icon: 'troll', text: 'Get past Grumbleguts', done: false });
    return out;
  },

  aiTargets(state) {
    const out = [];
    for (let x = 0; x < 7; x++) for (let y = 6; y < 8; y++) out.push([x, y]);
    return out;
  },

  aiChoice(state, c, r) {
    if (c.id === 'troll') return r < 0.35 ? 'toll' : r < 0.82 ? 'riddle' : 'fight';
    if (c.id === 'riddle') {
      const rd = RIDDLES[(state.flags.riddleTries || 0) % RIDDLES.length];
      return r < TUNE.riddleOdds ? rd.a : c.options.find(o => o.id !== rd.a).id;
    }
    return null;
  },
};

function befriend(state, ev, text) {
  const troll = state.foes.find(f => f.type === 'grumbleguts' && f.hp > 0);
  state.flags.trollDeal = true;
  state.friendsMade.push('grumbleguts');
  if (troll) {
    troll.hp = 0;
    state.foes = state.foes.filter(f => f !== troll);
    ev.push({ e: 'befriend', uid: troll.uid, type: 'grumbleguts', x: 2, y: 6 });
    addObject(state, { type: 'trollfriend', x: 0, y: 6, block: true });
  }
  say(ev, text, 'grumbleguts');
}

function nearestDry(state, x, y) {
  let best = null, bd = 99;
  for (let yy = 0; yy < 9; yy++) for (let xx = 0; xx < 7; xx++) {
    const t = state.tiles[key(xx, yy)];
    if (t === 'water' || t === 'wall' || t === 'tree') continue;
    if (state.heroes.some(h => h.x === xx && h.y === yy) || state.foes.some(f => f.hp > 0 && f.x === xx && f.y === yy)) continue;
    const d = dist(x, y, xx, yy); if (d < bd) { bd = d; best = [xx, yy]; }
  }
  return best;
}
