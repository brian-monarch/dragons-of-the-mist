// Scenario 12 · Queen of the Loch (under Loch Ness). Target 50%. The Finale.
// Three phases on one board, the bottom of the loch:
//   1. Find Nessie: she hides under one of the loch squares A1 to F6. The young hero taps a square; the ripples
//      say warm (2 squares away or closer), cold, or SPLASH (found her! she dives off to a spot close by).
//      Three splashes and she rises. Every 5 taps the Mist creeps 1 closer.
//   2. The Gloom Tentacles: 3 of them with 5 hearts (one fewer for the Star Pebble gift at Skye or for pressing on
//      at Urquhart; never fewer than 2), plus a little one (1 heart) when the World Mist is 3 or more. Each grabs a hero up
//      to 2 squares away. They are all loch water, so Earth is the element to use.
//   3. The Pearl: once the last tentacle is gone, Nessie's crown opens. The Pearl only cracks when BOTH heroes
//      strike it in the same round (Old Fergus's clue). 2 cracks free her (1 if the stones at Clava were kept lit).
//      The Dragon Mother's Flame (from Ailsa) is a sure strike, once.
// Twist (Mist 4): the Pearl pulses: one more tentacle grows, and Nessie's tail starts sweeping a row each round.
// Bog Mistwalkers drift in every other round.
import { addFoe, addObject, placeHero, say, hurtHero, damageFoe, rollMistDice, pushMist, heal, freeSpotNear } from '../game.js';
import { rand } from '../rng.js';
import { hardMatchup } from '../data.js';
import { dist, cheb, key, inBounds, terrainAt, canEnterTerrain, heroAt, foeAt, ROWS, COLS } from '../grid.js';

export const TUNE = { tentacles: 3, tentacleHp: 5, littleHp: 1, reach: 2, cracks: 2, tapsPerMist: 5, splashes: 3, warm: 2, every: 1, tailHurt: 2, restHearts: 2, regrowHp: 3, regrowMax: 2 };

const LAIR = [3, 3];                     // D4, where Nessie settles once she rises
// where the tentacles grow, nearest the heroes first
const ARMS = [[1, 5], [5, 4], [3, 6], [4, 5], [2, 2], [5, 1]];
const DRIFT = [[0, 8], [6, 8], [0, 4], [6, 4], [0, 0], [6, 0]];
const AREA = 6;                          // A1..F6

export default {
  id: 12,
  key: 'deep',
  name: 'Queen of the Loch',
  place: 'Under Loch Ness',
  act: 4,
  target: 0.50,
  weather: 'clear',
  dragon: 'nessie',
  twistAt: 4,
  map: [
    'cuuuuuc',
    'uuuuuuu',
    'uucuuuu',
    'uuuuucu',
    'uuuuuuu',
    'ucuuuuu',
    'uuuuuuu',
    'uuuucuu',
    'uuuuuuu',
  ],
  arrive: 'The water of Loch Ness is dark and deep. Somewhere below, a cold grey Pearl is glowing, and a great shape is moving. All your dragons are with you. Dive!',
  goalIcon: 'pearl',

  setup(state) {
    placeHero(state, 0, 2, 8);
    placeHero(state, 1, 4, 8);
    const fl = (state.campaign && state.campaign.flags) || {};
    if (fl['s11.rest']) for (const h of state.heroes) { h.maxHearts += TUNE.restHearts; h.hearts += TUNE.restHearts; }
    const kind = (fl['s7.gift'] ? 1 : 0) + (fl['s11.press'] ? 1 : 0);
    // the Pearl's own tentacles, fewer for every kindness; a mistier Scotland adds little ones (2 hearts)
    state.flags.arms = Math.max(2, TUNE.tentacles - kind);
    state.flags.little = (state.campaign.worldMist || 0) >= 3 ? 1 : 0;
    state.flags.kind = kind;
    state.flags.need = Math.max(1, TUNE.cracks - (fl['s10.keep'] ? 1 : 0));
    state.flags.cracks = 0;
    state.flags.splashes = 0;
    state.flags.taps = 0;
    state.flags.hide = hideSpot(state, null);
    state.quest = {
      prompts: [
        'Nessie is hiding under one of the loch squares, from A1 to F6. Tap a square to send down a ripple! Warm means she is close. Cold means far away.',
        'SPLASH! You found her, and she dived away, somewhere close by. Find her again!',
        'SPLASH! One more splash and Nessie will rise. She is still close by!',
      ],
      answer: [],
      taps: [],
      chip: huntChip(0, 0),
      hint: 'Tap a square near the warm ripples. Cold ripples mean she is far from there.',
      progress: 0,
    };
  },

  // phase 1: the hunt
  onQuestTap(state, x, y, ev) {
    const q = state.quest, f = state.flags;
    if (x < 0 || y < 0 || x >= AREA || y >= AREA) {
      ev.push({ e: 'questmiss', x, y, hint: 'Nessie is somewhere in the loch squares A1 to F6. Tap one of those!', misses: 0 });
      return false;
    }
    f.taps++;
    const [hx, hy] = f.hide;
    const d = dist(x, y, hx, hy);
    const name = 'ABCDEFG'[x] + (y + 1);
    if (d === 0) {
      f.splashes++;
      q.progress = Math.min(q.prompts.length - 1, f.splashes);
      q.taps = [];
      q.splashAt = [x, y]; // she dived away from here: the next hiding spot is 2 or 3 squares off
      ev.push({ e: 'questok', x, y, step: f.splashes, of: TUNE.splashes, splash: true });
      if (f.splashes >= TUNE.splashes) { rise(state, x, y, ev); return true; }
      f.hide = hideSpot(state, [x, y]);
    } else {
      const clue = d <= TUNE.warm ? 'warm' : 'cold';
      q.taps.push({ x, y, clue });
      ev.push({ e: 'ripple', x, y, clue });
      say(ev, clue === 'warm' ? `${name} is warm! Nessie is close.` : `${name} is cold. Nessie is far away.`);
    }
    q.chip = huntChip(f.taps, f.splashes);
    if (f.taps % TUNE.tapsPerMist === 0) {
      pushMist(state, 1, ev, 'search');
      say(ev, 'The Mist creeps a little closer while you search...');
    }
    return false;
  },

  // the bot hunts like a family: keeps track of what the ripples said, sometimes taps a hunch
  aiQuest(state, r, mistake) {
    const q = state.quest, f = state.flags;
    const cand = [];
    for (let x = 0; x < AREA; x++) for (let y = 0; y < AREA; y++) {
      const ok = q.taps.every(t => (dist(x, y, t.x, t.y) <= TUNE.warm) === (t.clue === 'warm') && !(t.x === x && t.y === y));
      if (ok && (!f.last || dist(x, y, f.last[0], f.last[1]) <= 3) && !(f.last && f.last[0] === x && f.last[1] === y)) cand.push([x, y]);
    }
    if (!cand.length || r() < mistake * 2) return [Math.floor(r() * AREA), Math.floor(r() * AREA)];
    // a square that splits the candidates about in half, or a candidate when only a few are left
    if (cand.length <= 2) return cand[Math.floor(r() * cand.length)];
    let best = cand[0], bs = 1e9;
    for (const c of cand) {
      const warm = cand.filter(o => dist(o[0], o[1], c[0], c[1]) <= TUNE.warm).length;
      const s = Math.abs(warm - cand.length / 2) + r() * 0.8;
      if (s < bs) { bs = s; best = c; }
    }
    return best;
  },

  onQuestSolved(state, ev) {
    const n = state.flags.arms + state.flags.little;
    say(ev, `Clear the Gloom Tentacles! There ${n === 1 ? 'is 1' : `are ${n}`}. Each one grabs any hero within 2 squares, so be quick and brave!`);
    if (state.flags.kind) say(ev, state.flags.kind === 2 ? 'Your kindness made the Pearl weaker: 2 fewer tentacles!' : 'Your kindness made the Pearl weaker: 1 fewer tentacle!');
    if (state.flags.need === 1) say(ev, 'The stones you kept lit at Clava are still glowing: the Pearl will glow gold with just one go together!');
  },

  foeTurn(state, f, ev) {
    if (f.type === 'nessie') return true;
    if (f.type !== 'tentacle') return false;
    // a tentacle stays put and grabs the nearest hero within reach
    const t = state.heroes.filter(h => dist(h.x, h.y, f.x, f.y) <= TUNE.reach).sort((a, b) => dist(a.x, a.y, f.x, f.y) - dist(b.x, b.y, f.x, f.y) || a.hearts - b.hearts)[0];
    if (!t) return true;
    if (state.shield.hidden || state.shield.frozen) return true;
    if (state.shield.dragon) { ev.push({ e: 'block', hero: t.slot, by: 'dragonshield', from: f.uid }); return true; }
    const n = hardMatchup(f.el, t.main) > 0 ? 2 : 1;
    const faces = rollMistDice(state, n), stars = faces.reduce((a, b) => a + b, 0);
    let shield = 0;
    if (t.id === 'hamish') shield = Math.min(stars, 1);
    if (t.block > t.blockUsed && stars > shield) { const b = Math.min(stars - shield, t.block - t.blockUsed); shield += b; t.blockUsed += b; }
    const dmg = Math.max(0, stars - shield);
    ev.push({ e: 'foeattack', uid: f.uid, hero: t.slot, bump: n, faces, stars, m: n > 1 ? 1 : 0, shield, dmg, el: f.el, what: 'grab' });
    if (dmg > 0) hurtHero(state, t, dmg, ev, f.uid);
    else ev.push({ e: 'block', hero: t.slot, by: shield ? 'shield' : 'miss', from: f.uid });
    if (state.shield.prickles) damageFoe(state, f, 1, ev, 'prickles');
    return true;
  },

  // phase 3: the Pearl only cracks to two heroes striking together in the same round
  onFoeHit(state, foe, dmg, ev, src) {
    if (foe.type !== 'nessie') return;
    strike(state, state.active, ev);
    return false;
  },

  onUse(state, hero, obj, ev) {
    if (obj.type !== 'flame') return;
    obj.gone = true;
    ev.push({ e: 'flame', hero: hero.slot });
    say(ev, "Ember dives with the Dragon Mother's Flame! WHOOSH! A sure blast of warm fire on the Pearl!");
    strike(state, hero.slot, ev);
  },

  onFoeDefeated(state, foe, ev) {
    if (foe.type !== 'tentacle') return;
    const left = state.foes.filter(f => f.type === 'tentacle' && f.hp > 0).length;
    if (state.flags.open) { if (!left) say(ev, 'The tentacle melts into bubbles! Now warm the Pearl together!'); return; }
    if (left) { say(ev, `The tentacle melts away into bubbles! ${left === 1 ? 'One more to go.' : `${left} more to go.`}`); return; }
    if (state.flags.open) return;
    state.flags.open = true;
    const n = nessie(state);
    if (n) n.untargetable = false;
    // Ailsa's gift: a hero next to Nessie can send Ember diving in with it, once (it counts as a sure strike)
    addObject(state, { type: 'flame', x: n ? n.x : LAIR[0], y: n ? n.y : LAIR[1], use: true, useLabel: "Mother's Flame", useRange: 1, block: false });
    ev.push({ e: 'crownopen' });
    say(ev, `The last tentacle is gone! Nessie's crown opens, and there is the Gloom Pearl. Remember Old Fergus: both heroes must warm it with dragon fire in the same round! It needs ${state.flags.need === 1 ? 'one go' : 'two goes'} together.`);
  },

  onRoundEnd(state, ev) {
    const f = state.flags;
    if (f.strikes && f.strikes.length === 1) say(ev, 'Only one hero warmed the Pearl this round. Warm it together next time!');
    f.strikes = [];
    // the Pearl fights back: every round it isn't cracked, a Gloom Tentacle grows back (never more than 2 at once)
    if (f.open && !f.free && f.crackRound !== state.round && state.foes.filter(t => t.type === 'tentacle' && t.hp > 0).length < TUNE.regrowMax) {
      const spot = ARMS.filter(([x, y]) => !foeAt(state, x, y) && !heroAt(state, x, y))
        .sort((a, b) => Math.min(...state.heroes.map(h => dist(h.x, h.y, a[0], a[1]))) - Math.min(...state.heroes.map(h => dist(h.x, h.y, b[0], b[1]))))[0];
      if (spot && addFoe(state, 'tentacle', spot[0], spot[1], { hp: TUNE.regrowHp, heavy: true, el: 'water' }, ev)) {
        say(ev, f.toldRegrow ? 'Glooom... another tentacle grows back!' : 'Glooom! The Pearl fights back! A Gloom Tentacle grows back. Every round the Pearl is not warmed together, another one grows. Quick!', 'tentacle');
        f.toldRegrow = true;
      }
    }
    if (f.tail) { sweep(state, ev); if (state.phase === 'over') return; }
    // Bog Mistwalkers drift in from the dark water
    if (f.risen && state.round >= 2 && state.round % TUNE.every === 0) {
      const k = state.round / TUNE.every;
      const e = DRIFT[k % DRIFT.length];
      if (k % 2 === 0) { if (addFoe(state, 'wisp', e[0], e[1], {}, ev)) say(ev, 'Flicker-flicker! A cold Wisp drifts over the dark water. Water puts it out!', 'wisp'); }
      else if (addFoe(state, 'bogwalker', e[0], e[1], {}, ev)) say(ev, 'Mmmsquelch... a Bog Mistwalker drifts out of the dark water!', 'bogwalker');
    }
  },

  onTwist(state, ev) {
    say(ev, "The Gloom Pearl pulses grey! Nessie's tail starts to thrash. Watch the glowing row: that's where it will sweep next!");
    if (state.flags.risen && !state.flags.open) {
      const spot = ARMS.find(([x, y]) => !foeAt(state, x, y) && !heroAt(state, x, y));
      if (spot) {
        const t = addFoe(state, 'tentacle', spot[0], spot[1], { hp: TUNE.tentacleHp, heavy: true }, ev);
        if (t) { t.maxHp = t.hp; say(ev, 'Glooom... and one more Gloom Tentacle grows!', 'tentacle'); }
      }
    }
    state.flags.tail = true;
    aimTail(state, ev);
  },

  checkWin(state) { return !!state.flags.free; },

  finishSay: 'One more warm-up together and Nessie is free!',
  finishSquares() { return null; },

  goal(state) {
    const f = state.flags;
    if (!f.risen) {
      const left = TUNE.tapsPerMist - (f.taps % TUNE.tapsPerMist);
      return [{ icon: 'compass', text: `Find Nessie: splashes ${f.splashes}/${TUNE.splashes}`, done: false, meter: f.splashes / TUNE.splashes },
        { icon: 'mist', text: `Ripples sent: ${f.taps}. The Mist creeps closer in ${left} more.`, done: false }];
    }
    const arms = state.foes.filter(x => x.type === 'tentacle' && x.hp > 0).length;
    const out = [{ icon: 'compass', text: 'Nessie found!', done: true }];
    out.push({ icon: 'fire', text: arms ? `Gloom Tentacles left: ${arms}` : 'Every tentacle is gone!', done: !arms && f.open });
    if (f.open) out.push({ icon: 'hug', text: `Warm the Pearl together: ${f.cracks}/${f.need}`, done: !!f.free, meter: f.cracks / f.need });
    if (state.danger.length) out.push({ icon: 'mist', text: "Nessie's tail! Step off the glowing row", done: false });
    return out;
  },

  aiTargets(state, hero) {
    const f = state.flags;
    if (!f.open) {
      const arms = state.foes.filter(x => x.type === 'tentacle' && x.hp > 0).sort((a, b) => dist(a.x, a.y, hero.x, hero.y) - dist(b.x, b.y, hero.x, hero.y));
      if (arms.length) return around(arms[0].x, arms[0].y);
    }
    const n = nessie(state);
    return n ? around(n.x, n.y) : null;
  },

  // strike the Pearl when you can; the young hero saves the Mother's Flame for a round when the partner can strike too
  aiAction(state, h, o) {
    const n = nessie(state);
    if (!n || !state.flags.open) return null;
    const p = state.heroes[1 - h.slot];
    const adjN = dist(h.x, h.y, n.x, n.y) === 1;
    const flame = state.objects.find(x => x.type === 'flame' && !x.gone);
    const partnerCan = dist(p.x, p.y, n.x, n.y) <= 2 || (state.flags.strikes || []).includes(p.slot);
    if (flame && o.uses.includes(flame.id) && partnerCan) return { t: 'use', id: flame.id };
    if (adjN && o.attacks.includes(n.uid)) return { t: 'attack', uid: n.uid, el: bestEl(h) };
    return null;
  },

  aiChoice() { return null; },
};

// the line under the board while hunting: how many ripples so far, and how many splashes
function huntChip(taps, splashes) {
  if (!taps) return 'Find Nessie! The young hero taps a loch square. Warm is close, cold is far.';
  return `Ripples: ${taps} · Splashes: ${splashes} of ${TUNE.splashes}. Orange is warm, blue is cold. Every ${TUNE.tapsPerMist} ripples, the Mist creeps closer.`;
}

function around(x, y) { return [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]; }
function nessie(state) { return state.foes.find(f => f.type === 'nessie' && f.hp > 0); }
function bestEl(h) { return Object.entries(h.elements).sort((a, b) => b[1] - a[1])[0][0]; }

// a new hiding spot: anywhere at first, then close to the last splash (but never the same square)
function hideSpot(state, last) {
  const opts = [];
  for (let x = 0; x < AREA; x++) for (let y = 0; y < AREA; y++) {
    if (last && (dist(x, y, last[0], last[1]) < 2 || dist(x, y, last[0], last[1]) > 3)) continue;
    if (heroAt(state, x, y)) continue;
    opts.push([x, y]);
  }
  state.flags.last = last;
  return opts[Math.floor(rand(state) * opts.length)];
}

function rise(state, x, y, ev) {
  const f = state.flags;
  f.risen = true;
  const n = addFoe(state, 'nessie', LAIR[0], LAIR[1], { hp: 9, untargetable: true, heavy: true });
  if (n) n.maxHp = n.hp;
  ev.push({ e: 'nessierise', x, y, uid: n && n.uid, lx: LAIR[0], ly: LAIR[1] });
  say(ev, 'SPLASH! Nessie rises up out of the deep! The grey Gloom Pearl glows on her crown, and her sad eyes look at you.', 'nessie');
  for (let i = 0; i < f.arms + f.little; i++) {
    const [ax, ay] = ARMS[i];
    const hp = i < f.arms ? TUNE.tentacleHp : TUNE.littleHp;
    const t = addFoe(state, 'tentacle', ax, ay, { hp, heavy: true, el: 'water' }, ev);
    if (t) t.maxHp = t.hp;
  }
  say(ev, 'Gloooom... Gloom Tentacles curl up around her!', 'tentacle');
}

function strike(state, slot, ev) {
  const f = state.flags;
  f.strikes = f.strikes || [];
  if (!f.strikes.includes(slot)) f.strikes.push(slot);
  if (f.strikes.length < 2) {
    ev.push({ e: 'pearlstrike', hero: slot, n: 1 });
    say(ev, 'Dragon fire on the Pearl! Now the other hero must warm it too, this round!');
    return;
  }
  f.strikes = [];
  f.cracks++;
  f.crackRound = state.round;
  ev.push({ e: 'pearlcrack', n: f.cracks, of: f.need });
  if (f.cracks < f.need) { say(ev, 'WHOOSH! Together! The grey Pearl glows a little gold. Once more, together!'); return; }
  free(state, ev);
}

function free(state, ev) {
  const n = nessie(state);
  state.flags.free = true;
  state.danger = [];
  if (n) {
    n.hp = 0;
    state.foes = state.foes.filter(f => f !== n);
    addObject(state, { type: 'sleepdragon', dragon: 'nessie', x: n.x, y: n.y, block: true });
  }
  for (const t of state.foes) if (t.hp > 0 && t.type === 'tentacle') { t.hp = 0; ev.push({ e: 'floataway', uid: t.uid }); }
  state.stats.bosses++;
  ev.push({ e: 'pearlfree', x: LAIR[0], y: LAIR[1] });
  say(ev, 'The Pearl blazes warm and gold again! The grey melts away like snow in the sun. Nessie blinks, and smiles a shy smile.', 'nessie');
}

function laneTiles(state, y) {
  const out = [];
  for (let x = 0; x < COLS; x++) { const t = terrainAt(state, x, y); if (t && canEnterTerrain(state, x, y, { kind: 'hero' }) && !(x === LAIR[0] && y === LAIR[1])) out.push([x, y]); }
  return out;
}
function aimTail(state, ev) {
  const h = state.heroes[state.round % 2];
  state.danger = laneTiles(state, h.y);
  ev.push({ e: 'aimtail', tiles: state.danger.slice(), y: h.y });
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
    for (const f of state.foes) if (f.hp > 0 && f.type === 'bogwalker' && tiles.some(([x, y]) => x === f.x && y === f.y)) damageFoe(state, f, 1, ev, 'tail');
    state.foes = state.foes.filter(f => f.hp > 0);
  }
  if (state.phase !== 'over' && !state.flags.free) aimTail(state, ev);
}

export { ROWS, cheb, key, inBounds, freeSpotNear, heal };
