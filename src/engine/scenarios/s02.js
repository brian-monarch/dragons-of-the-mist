// Scenario 2 · The Troll's Toll (Stirling Bridge). Target 90%.
import { addFoe, addObject, placeHero, say, setChoice, freeSquareNear } from '../game.js';
import { dist, key, blockingObjectAt } from '../grid.js';

export const TUNE = { trollHp: 9, startWalkers: 2, gateHp: 5, tollCost: 3, riddleOdds: 0.7 };

// Stirling's town gate (D8, E8): two Cairnies have plonked themselves in it and will not budge. Bonk one to get through.
const GATE = [[3, 7], [4, 7]];
const TOWN_ROW = 8;   // row 9: the town street. Both heroes there = win.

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
    't.,,,.t',
    '.##,,##',
    '..bbb..',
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
    const starts = [[1, 6], [5, 6], [6, 6], [0, 1]];
    for (let i = 0; i < TUNE.startWalkers; i++) addFoe(state, 'mistwalker', starts[i][0], starts[i][1]);
    // the gate Cairnies sleep until a hero comes close, then bump, but never leave the gate
    for (const [x, y] of GATE) addFoe(state, 'cairnie', x, y, { move: 0, gate: true, hp: TUNE.gateHp });
    for (const [x, y] of [[1, 3], [2, 5], [6, 5], [0, 4]]) addObject(state, { type: 'decoy', x, y });
    addObject(state, { type: 'sleepdragon', dragon: 'bramble', x: 1, y: 4, color: '#5d8f57' });
    state.quest = {
      prompts: [
        'Only some stepping stones are safe. Find them, and you have a secret way across if the troll will not let you pass! Tap the glowing stone.',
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
    say(ev, 'The safe stones rise out of the river: your secret way across! Now get both heroes through the town gate at the top. Two sleepy Cairnies are sitting in it: bonk one out of the way.');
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

  // a befriended troll does not bump anyone while he lumbers off
  foeTurn(state, f) { return f.leaving ? true : undefined; },
  onRoundEnd(state, ev) { trollSteps(state, ev); },

  onMist(state, step, ev) {
    const spawn = { 3: [0, 6] }[step];
    if (spawn) { addFoe(state, 'mistwalker', spawn[0], spawn[1], {}, ev); say(ev, 'Mmmisty... another Mistwalker shuffles out of the reeds!', 'mistwalker'); }
  },

  onTwist(state, ev) {
    ev.push({ e: 'rumble' });
    say(ev, 'CRRRACK! Half of the old bridge crumbles into the river! Use the stepping stones!');
    const broken = [[3, 3], [3, 4]];
    for (const [x, y] of broken) {
      state.tiles[key(x, y)] = 'water';
      for (const h of state.heroes) if (h.x === x && h.y === y) { const t = nearestDry(state, x, y); ev.push({ e: 'move', hero: h.slot, path: [t], slide: true }); h.x = t[0]; h.y = t[1]; }
      // a Mist creature on the crumbling bridge scrambles to the bank too (only Grumbleguts falls in, below)
      for (const f of state.foes) if (f.hp > 0 && f.x === x && f.y === y && f.type !== 'grumbleguts' && !f.swims) { const t = nearestDry(state, x, y); if (!t) continue; f.x = t[0]; f.y = t[1]; ev.push({ e: 'foemove', uid: f.uid, path: [t] }); }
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

  checkWin(state) { return state.heroes.every(h => h.y >= TOWN_ROW); },

  // the gold squares: the town street, once a gate Cairnie is out of the way
  finishSay: 'The gold squares are Stirling town. Get both heroes there!',
  finishSquares(state) {
    if (gateShut(state)) return null;
    const out = [];
    for (let x = 1; x < 6; x++) out.push([x, TOWN_ROW]);
    return out;
  },

  goal(state) {
    const across = state.heroes.filter(h => h.y >= 6).length;
    const home = state.heroes.filter(h => h.y >= TOWN_ROW).length;
    const troll = state.foes.find(f => f.type === 'grumbleguts' && f.hp > 0);
    const out = [];
    out.push({ icon: 'bridge', text: across === 2 ? 'Over the river!' : `Cross the river ${across}/2`, done: across === 2 || home > 0 });
    if (troll) out.push({ icon: 'troll', text: 'Get past Grumbleguts (or use the stepping stones)', done: false, rule: true });
    out.push({ icon: 'bonk', text: gateShut(state) ? 'Bonk a Cairnie out of the town gate' : 'The gate is open!', done: !gateShut(state) });
    out.push({ icon: 'star', text: home === 2 ? 'Into the town!' : `Both heroes into the town ${home}/2`, done: home === 2 });
    return out;
  },

  aiTargets(state) {
    const out = [];
    // through the gate: next to a gate Cairnie while it blocks the way, then the town street
    const block = state.foes.filter(f => f.gate && f.hp > 0);
    if (block.length === GATE.length) { for (const f of block) out.push([f.x, f.y - 1]); return out; }
    for (let x = 1; x < 6; x++) out.push([x, TOWN_ROW]);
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

// both gate Cairnies still sitting in the gate: no way into the town
function gateShut(state) { return state.foes.filter(f => f.gate && f.hp > 0).length === GATE.length; }

function befriend(state, ev, text) {
  const troll = state.foes.find(f => f.type === 'grumbleguts' && f.hp > 0);
  state.flags.trollDeal = true;
  state.friendsMade.push('grumbleguts');
  // a friend now, but a slow one: he lumbers off the bridge at the end of the round
  if (troll) { troll.leaving = true; troll.untargetable = true; }
  say(ev, text, 'grumbleguts');
  if (troll) say(ev, 'Grumbleguts is a big, slow troll. He will be off the bridge at the end of this round.');
}

function trollSteps(state, ev) {
  const troll = state.foes.find(f => f.type === 'grumbleguts' && f.hp > 0 && f.leaving);
  if (!troll) return;
  troll.hp = 0;
  state.foes = state.foes.filter(f => f !== troll);
  const [tx, ty] = freeSquareNear(state, 6, 2) || [6, 2]; // he waits on the bank, on a square nobody is using
  ev.push({ e: 'befriend', uid: troll.uid, type: 'grumbleguts', x: tx, y: ty });
  addObject(state, { type: 'trollfriend', x: tx, y: ty });
  say(ev, 'Grumbleguts stomps off the bridge and waves. The way is clear!', 'grumbleguts');
}

function nearestDry(state, x, y) {
  let best = null, bd = 99;
  for (let yy = 0; yy < 9; yy++) for (let xx = 0; xx < 7; xx++) {
    const t = state.tiles[key(xx, yy)];
    if (t === 'water' || t === 'wall' || t === 'tree') continue;
    if (state.heroes.some(h => h.x === xx && h.y === yy) || state.foes.some(f => f.hp > 0 && f.x === xx && f.y === yy) || blockingObjectAt(state, xx, yy)) continue;
    const d = dist(x, y, xx, yy); if (d < bd) { bd = d; best = [xx, yy]; }
  }
  return best;
}
