// Dragons of the Mist rules engine. Pure: no DOM, no Math.random. Mutates state in place;
// callers that need undo should clone() first. Every apply() returns a list of events for the UI to animate.
//
// A round, board-game style:
//   1. Turn order: heroes go fastest first (Speed on the hero card), then the Mist creatures.
//   2. On your turn: MOVE once (or stay), then pick ONE ACTION (attack, power, use, rest), then THROW the dragon dice.
//   3. Mist creatures move and bump you: they throw Mist dice (how many is shown ahead of time). The Mist Clock goes up 1.
// Attacks: pick one of your 5 elements and throw its dice (1-5, from the hero card). The element wheel turns 2 dice
// gold if it beats the foe's element hard, 1 if a little; 1 or 2 black the other way round. The dragon die: star (1 heart), double star (2 hearts), or spark (fills Ember's meter).
// 6 sparks: the young hero can call Ember's Roar (3 hearts off any foe).

import { COLS, ROWS, DIRS, ORTHO, sides, key, coordName, dist, cheb, inBounds, parseMap, terrainAt, heroAt, foeAt, canEnterTerrain, reachable, distanceField, lineTiles, BLOCKING, blockingObjectAt, occupied } from './grid.js';
import { HEROES, POWERS, FOES, EMBER, ELEMENTS, matchup, hardMatchup, GOLD_GOOD, BLACK_BAD, DICE_CAP, SPARKS_FULL, ROAR_HEARTS, diceFor, DIE_FACES, GOLD_FACES, BLACK_FACES, ITEMS, TREASURE_OF, BOSS_OF, dieFace, mistDieFace } from './data.js';
import { rand } from './rng.js';

export const MIST_MAX = 8;
export const FULL_VICTORY_MAX_MIST = 5;
export const HAMISH_SHIELD = 1;

export function clone(state) { return JSON.parse(JSON.stringify(state)); }

// ---------------------------------------------------------------- setup

// cfg: { scenario, heroes: [{id, name, cloak}, {id, name, cloak}], seed, campaign: {...} }
export function createGame(cfg) {
  const sc = cfg.scenario;
  const camp = Object.assign({ ember: 'egg', cards: [], helper: false, sparks: 0, mistStart: 0, flags: {}, upgrades: {}, unicorn: false, tokens: [], friends: {}, worldMist: 0, items: {} }, cfg.campaign || {});
  const state = {
    v: 2,
    scenarioId: sc.id,
    rng: (cfg.seed >>> 0) || 1,
    round: 1,
    mist: Math.max(-1, camp.mistStart + (camp.helper ? -1 : 0)), // a helper or Star Pebble starts the clock one step back
    phase: 'quest',
    resume: 'hero',
    active: 0,
    order: [0, 1],
    turnIdx: 0,
    // Turn order rules (sim experiments; the game itself plays 'fixed'). See initiativeSeq().
    // turn order: 'mistdie' (see initRound); null = the old fixed order (saves from before the Mist Die)
    init: cfg.initiative === undefined ? 'mistdie' : cfg.initiative,
    seq: null, seqIdx: 0, picks: null, mistRoll: 2, foeBlock: false,
    tiles: parseMap(sc.map),
    fog: new Array(COLS * ROWS).fill(false),
    weather: sc.weather || 'clear',
    heroes: cfg.heroes.map((h, i) => makeHero(h, i, camp)),
    foes: [],
    objects: [],
    highFived: 0,
    shield: { dragon: false, prickles: false, hidden: false, frozen: false, blackFoe: false },
    cards: camp.cards.map(id => ({ id, used: false })),
    ember: camp.ember,
    campaign: camp,
    flags: {},
    quest: null,
    choice: null,
    twisted: false,
    outcome: null,
    nextUid: 1,
    stickers: [],
    friendsMade: [],
    found: [],        // treasures opened this scenario: [{ item, slot }] (kept only if the scenario is won)
    // Ember's meter: every spark face fills it; full (6) lets the young hero call Ember's Roar.
    // Campaign sparks and a helper token start it 2 up each; Lucky White Heather starts it 2 up.
    sparks: 0,
    danger: [],       // squares where something lands next foe phase (shown on the board; dodge them)
    stats: { attacks: 0, stars: 0, misses: 0, strong: 0, weak: 0, popped: 0, highfives: 0, tired: 0, questMisses: 0, hurt: 0, rests: 0, powers: 0,
      defeated: 0, bosses: 0, bestThrow: 0, bestDoubles: 0, cardsUsed: 0, roars: 0, els: {} },
  };
  state.order = turnOrder(state);
  state.sparks = Math.min(SPARKS_FULL, 2 * ((camp.sparks || 0) + (camp.helper ? 1 : 0)) + 2 * state.heroes.reduce((s, h) => s + (h.luck || 0), 0));
  const ev = [];
  sc.setup(state, ev);
  placeTreasure(state, camp);
  for (const h of state.heroes) revealAround(state, h, 1, null);
  if (!state.quest) state.phase = state.choice ? 'choice' : 'hero';
  if (state.phase === 'hero') startRound(state, ev);
  else if (state.phase === 'choice') state.pendingTurn = true;
  state.introEvents = ev;
  return state;
}

function makeHero(h, slot, camp) {
  const d = HEROES[h.id];
  const up = (camp.upgrades && camp.upgrades[h.id]) || {};
  // treasures this player has found (campaign.items: { itemId: slot })
  const items = Object.entries(camp.items || {}).filter(([, s]) => s === slot).map(([id]) => id).filter(id => ITEMS[id]);
  const elements = { ...d.elements };
  let extraHearts = 0, block = 0, luck = 0, moveUp = 0, strongUp = 0, restUp = 0, coolUp = 0, dashUp = 0;
  for (const id of items) {
    const it = ITEMS[id]; if (it.el) elements[it.el] = (elements[it.el] || 0) + 1;
    extraHearts += it.heart || 0; block += it.block || 0; luck += it.luck || 0;
    moveUp += it.move || 0; strongUp += it.strong || 0; restUp += it.rest || 0; coolUp += it.cool || 0; dashUp += it.dash || 0;
  }
  const hearts = d.hearts + (camp.helper ? 1 : 0) + extraHearts;
  return {
    kind: 'hero', id: h.id, slot, name: h.name || d.names[0], cloak: h.cloak || d.cloaks[0],
    x: 0, y: 0, main: d.main, elements, speed: d.speed, items, block, blockUsed: 0, luck, lastEl: null,
    hearts, maxHearts: hearts,
    move: d.move + moveUp,
    burst: up.move ? 1 : 0, // Burst of Speed upgrade: +2 Move for one turn, once per adventure
    bonusDice: 0, goldUp: up.attack || 0, goldNext: 0, powerUp: up.power || 0,
    strongUp, restUp, coolUp,
    dash: d.speed + dashUp, // Speed on the hero card = Dash tokens per adventure
    steps: 0, stage: 'wait', acted: false, moved: false, pending: null, cd: {}, skip: false, swims: false,
    carrying: null, unicornUsed: false,
    wade: d.wade || 0, surefoot: !!d.surefoot, fiveReach: d.fiveReach || 1, smith: !!d.smith, tuneDie: 0,
  };
}

// fastest first; a tie goes to the young hero
export function turnOrder(state) {
  return [0, 1].sort((a, b) => (state.heroes[b].speed - state.heroes[a].speed) || (a - b));
}

// helpers for scenarios
export function placeHero(state, slot, x, y) { state.heroes[slot].x = x; state.heroes[slot].y = y; }

export const FOE_HEARTS = 1.3;
export function addFoe(state, type, x, y, extra = {}, ev = null) {
  const d = FOES[type];
  const swims = extra.swims ?? !!d.swims;
  const spot = freeSpotNear(state, x, y, swims);
  if (!spot) return null;
  // a Wisp floats over water; a Cairnie sits still (asleep) until a hero comes near, and is too heavy to push
  const base = { kind: 'foe', uid: state.nextUid++, type, x: spot[0], y: spot[1], hp: d.hp, maxHp: d.hp,
    move: d.move, dice: d.dice, el: d.el, asleep: false, age: 0 };
  if (d.swims) base.swims = true;
  if (d.heavy) base.heavy = true;
  if (d.wakeRange) { base.asleep = true; base.wakeRange = d.wakeRange; }
  const f = Object.assign(base, extra);
  // Elite (Brian, Dec 11 2026): the same creature made tougher than its usual self for this scenario's difficulty.
  // Not this scenario's own boss (it is special already), not a wall or a friend.
  if (extra.elite == null && !d.thing && !d.friend && f.hp > d.hp && BOSS_OF[state.scenarioId] !== type) f.elite = true;
  // Mist creatures got tougher with the 5-4-3-2-1 dice (Dec 9 2026): every foe's hearts x FOE_HEARTS, rounded
  if (!d.friend && f.hp > 1) f.hp = Math.round(f.hp * FOE_HEARTS);
  f.maxHp = f.hp;
  state.foes.push(f);
  if (ev) ev.push({ e: 'spawn', uid: f.uid, type, x: f.x, y: f.y });
  return f;
}

export function addObject(state, obj) {
  const o = Object.assign({ id: 'o' + state.nextUid++, gone: false }, obj);
  state.objects.push(o);
  return o;
}

export function freeSpotNear(state, x, y, swims = false) {
  return freeSquareNear(state, x, y, { kind: 'foe', swims });
}

// The nearest square to (x, y) that `who` can stand on and nobody is using (one thing per square).
// Used when something is put down or pushed aside (a foe arrives, the loch floods under a hero...).
export function freeSquareNear(state, x, y, who = { kind: 'hero' }) {
  const ok = (cx, cy) => inBounds(cx, cy) && canEnterTerrain(state, cx, cy, who) && !occupied(state, cx, cy);
  if (ok(x, y)) return [x, y];
  for (let r = 1; r < 6; r++) {
    for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) {
      if (Math.abs(dx) + Math.abs(dy) !== r) continue;
      if (ok(x + dx, y + dy)) return [x + dx, y + dy];
    }
  }
  return null;
}

export function say(ev, text, who = 'narrator') { ev.push({ e: 'say', text, who }); }

export function setChoice(state, choice) {
  state.resume = state.phase === 'choice' ? state.resume : state.phase;
  state.choice = choice;
  state.phase = 'choice';
}

// heal one hero (hero given) or both heroes (hero null)
export function heal(state, n, ev, why, hero = null) {
  const list = hero ? [hero] : state.heroes;
  for (const h of list) {
    const before = h.hearts;
    h.hearts = Math.min(h.maxHearts, h.hearts + n);
    if (h.hearts !== before) ev.push({ e: 'heal', hero: h.slot, amount: h.hearts - before, hearts: h.hearts, why });
  }
}

export function teamHearts(state) { return state.heroes.reduce((s, h) => s + h.hearts, 0); }
export function teamMaxHearts(state) { return state.heroes.reduce((s, h) => s + h.maxHearts, 0); }

export function pushMist(state, delta, ev, why) {
  const before = state.mist;
  state.mist = Math.max(0, Math.min(MIST_MAX, state.mist + delta));
  if (state.mist !== before) ev.push({ e: 'mist', from: before, to: state.mist, why });
}

export function partnerOf(state, hero) { return state.heroes[1 - hero.slot]; }
export function aliveFoes(state) { return state.foes.filter(f => f.hp > 0); }

// ---------------------------------------------------------------- turn flow

function scenarioOf(state) { return SCENARIOS[state.scenarioId]; }
let SCENARIOS = {};
export function registerScenarios(map) { SCENARIOS = map; }

// ---------------------------------------------------------------- treasure

// Each scenario 2-9 hides one chest, a few steps off the heroes' path. A chest is the one thing a hero can share a
// square with: walk (or glide, or ride) onto it and it opens by itself, for free.
// A secret chest only shows up when a hero stands next to it. Already found in an earlier try? No chest.
function placeTreasure(state, camp) {
  const t = TREASURE_OF[state.scenarioId];
  if (!t || (camp.owned || []).includes(t[0])) return;
  const h0 = state.heroes[0];
  const busy = (x, y) => heroAt(state, x, y) || foeAt(state, x, y) || state.objects.some(o => !o.gone && o.x === x && o.y === y)
    || state.objects.some(o => !o.gone && dist(o.x, o.y, x, y) <= 1 && blockingObjectAt(state, o.x, o.y) === o);
  const field = distanceField([[h0.x, h0.y]], (x, y) => canEnterTerrain(state, x, y, h0));
  const cands = [];
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const d = field[key(x, y)];
    if (d >= 3 && d <= 6 && !busy(x, y) && !state.foes.some(f => dist(f.x, f.y, x, y) <= 1) && terrainAt(state, x, y) !== 'water') cands.push([x, y, d]);
  }
  if (t[2] && !busy(t[2][0], t[2][1])) cands.unshift([t[2][0], t[2][1], -1]);
  if (!cands.length) return;
  if (t[2]) { addObject(state, { type: 'treasure', x: cands[0][0], y: cands[0][1], item: t[0], secret: t[1], hidden: t[1], block: false }); return; }
  // off to the side: prefer squares near the left/right edges, then a steady pick by scenario
  cands.sort((a, b) => (Math.abs(b[0] - 3) - Math.abs(a[0] - 3)) || (a[2] - b[2]) || (a[1] - b[1]) || (a[0] - b[0]));
  const [x, y] = cands[state.scenarioId % Math.min(3, cands.length)];
  addObject(state, { type: 'treasure', x, y, item: t[0], secret: t[1], hidden: t[1], block: false });
}

function openTreasureAt(state, h, ev) {
  const o = state.objects.find(o => o.type === 'treasure' && !o.gone && o.x === h.x && o.y === h.y);
  if (!o) return;
  o.gone = true;
  state.found.push({ item: o.item, slot: h.slot });
  // the treasure works straight away for the rest of this scenario
  const it = ITEMS[o.item];
  h.items.push(o.item);
  if (it.el) h.elements[it.el] = (h.elements[it.el] || 0) + 1;
  if (it.heart) { h.maxHearts += it.heart; h.hearts += it.heart; }
  if (it.block) h.block += it.block;
  if (it.luck) h.luck += it.luck;
  if (it.dash) h.dash += it.dash;
  ev.push({ e: 'treasure', hero: h.slot, id: o.id, item: o.item, secret: o.secret });
}

// A hero has just arrived on a square, however they got there (walked, glided, rode Sorcha, piped by Angus).
function landed(state, h, ev) {
  revealAround(state, h, 1, ev);
  openTreasureAt(state, h, ev);
  revealSecrets(state, ev);
  const sc = scenarioOf(state);
  if (sc.onEnter) sc.onEnter(state, h, ev);
}

function revealSecrets(state, ev) {
  for (const o of state.objects) if (o.type === 'treasure' && o.hidden && !o.gone && state.heroes.some(h => dist(h.x, h.y, o.x, o.y) <= 1)) {
    o.hidden = false;
    ev.push({ e: 'secret', id: o.id, x: o.x, y: o.y });
  }
}

// ---------------------------------------------------------------- turn order: the Mist Die and Dash
// Every round starts with one roll of the Mist Die: the Mist creatures go FIRST, in the MIDDLE (between the young
// hero and the grown-up) or LAST. Heroes go young hero, then grown-up. A hero the creatures would go before may
// spend a Dash token to jump to the very front. Dash tokens per adventure = the hero's Speed (Isla 4, Rory 3,
// Morag 2, Hamish 1); treasures can add more.
// The creatures act together, strongest first. Old saves (state.init null) keep the fixed heroes-then-foes order.
export const MIST_DIE = ['first', 'middle', 'last'];
const FOE_SPOT = [-1, 1.5, 3];

// would the creatures go before this hero this round (so a Dash could help)?
export function foesBefore(state, slot) {
  return state.mistRoll === 0 || (state.mistRoll === 1 && slot === 1);
}
function foeStrength(f) { const d = FOES[f.type] || {}; return (d.boss ? 100 : 0) + (f.maxHp || f.hp) * 2 + (f.dice || 0); }
function buildSeq(state) {
  const entries = state.heroes.map(h => ({ h: h.slot, sp: state.picks[h.slot] === true ? -2 : 1 + h.slot, tie: h.slot }));
  const foes = state.foes.filter(f => f.hp > 0).sort((a, b) => foeStrength(b) - foeStrength(a) || a.uid - b.uid);
  foes.forEach((f, i) => entries.push({ f: f.uid, sp: FOE_SPOT[state.mistRoll], tie: 2 + i }));
  entries.sort((a, b) => a.sp - b.sp || a.tie - b.tie);
  state.seq = entries; state.seqIdx = 0;
  state.order = entries.filter(e => e.h != null).map(e => e.h);
}
// Plays the round from where it is: a hero's turn waits for the players; foes act straight away.
function runSeq(state, ev) {
  const sc = scenarioOf(state);
  while (state.seqIdx < state.seq.length) {
    const e = state.seq[state.seqIdx];
    if (e.h != null) {
      if (state.foeBlock) { endFoeBlock(state, ev); if (state.phase === 'over' || checkWin(state, ev)) return; }
      state.turnIdx = state.order.indexOf(e.h); startTurn(state, e.h, ev); return;
    }
    state.seqIdx++;
    const f = state.foes.find(x => x.uid === e.f && x.hp > 0);
    if (!f) continue;
    if (!state.foeBlock) { state.foeBlock = true; ev.push({ e: 'foephase' }); }
    const at = ev.length, from = [f.x, f.y];
    foeAct(state, sc, f, ev);
    if (ev.length > at) ev.splice(at, 0, foeTurnEvent(f, from, ev.slice(at)));
    if (state.phase === 'over' || checkWin(state, ev)) return;
    if (state.phase === 'choice') { state.resumeSeq = true; return; }
  }
  if (state.foeBlock) { endFoeBlock(state, ev); if (state.phase === 'over' || checkWin(state, ev)) return; }
  roundEnd(state, ev);
}
// dragon-card shields last until the creatures have had their go (which may be next round, if they went first)
function endFoeBlock(state, ev) {
  state.foeBlock = false;
  const sc = scenarioOf(state);
  if (sc.onFoesDone) sc.onFoesDone(state, ev); // what happens right after the creatures' go (a flame blown out...)
  state.shield = { dragon: false, prickles: false, hidden: false, frozen: false, blackFoe: false };
  state.foes = state.foes.filter(f => f.hp > 0);
}
function initRound(state, ev) {
  const rigged = state.rig && state.rig.mistRoll && state.rig.mistRoll.length ? state.rig.mistRoll.shift() : null;
  state.mistRoll = rigged != null ? rigged : Math.floor(rand(state) * 3);
  // only a hero the creatures would go before, with a Dash left, gets asked
  state.picks = state.heroes.map(h => (h.dash > 0 && foesBefore(state, h.slot) && aliveFoes(state).length) ? null : false);
  ev.push({ e: 'mistroll', round: state.round, v: state.mistRoll, face: MIST_DIE[state.mistRoll], ask: state.picks.map(p => p === null) });
  if (state.picks.some(p => p === null)) { state.phase = 'dash'; return; }
  startSeq(state, ev);
}
function startSeq(state, ev) {
  state.phase = 'hero';
  for (const h of state.heroes) { h.stage = 'wait'; h.blockUsed = 0; }
  buildSeq(state);
  ev.push({ e: 'round', round: state.round, order: state.order.slice(), seq: state.seq.map(e => ({ ...e })) });
  runSeq(state, ev);
}

function startRound(state, ev) {
  if (state.init) return initRound(state, ev);
  state.order = turnOrder(state);
  state.turnIdx = 0;
  for (const h of state.heroes) { h.stage = 'wait'; h.blockUsed = 0; }
  ev.push({ e: 'round', round: state.round, order: state.order.slice() });
  startTurn(state, state.order[0], ev);
}

function startTurn(state, slot, ev) {
  state.active = slot;
  const h = state.heroes[slot];
  h.steps = h.move + (state.flags.moveBonus || 0) + (h.moveBonus || 0);
  h.moveBonus = 0;
  h.acted = false;
  h.moved = false;
  h.pending = null;
  h.stage = 'move';
  h.startX = h.x; h.startY = h.y;
  for (const k of Object.keys(h.cd)) h.cd[k] = Math.max(0, h.cd[k] - 1);
  ev.push({ e: 'turn', hero: slot, round: state.round, first: state.turnIdx === 0 });
  if (h.skip) {
    h.skip = false;
    h.stage = 'done';
    ev.push({ e: 'skipturn', hero: slot });
    endTurn(state, ev);
  }
}

function endTurn(state, ev) {
  if (state.phase !== 'hero') return;
  const sc = scenarioOf(state);
  const h = state.heroes[state.active];
  h.stage = 'done'; h.pending = null;
  if (sc.onTurnEnd) { sc.onTurnEnd(state, h, ev); if (checkWin(state, ev)) return; }
  if (state.init) { state.seqIdx++; return runSeq(state, ev); }
  state.turnIdx++;
  if (state.turnIdx < state.order.length) startTurn(state, state.order[state.turnIdx], ev);
  else roundEnd(state, ev);
}

function roundEnd(state, ev) {
  const sc = scenarioOf(state);
  if (!state.init) { ev.push({ e: 'foephase' }); foePhase(state, ev); if (state.phase !== 'over' && sc.onFoesDone) sc.onFoesDone(state, ev); }
  else state.foes = state.foes.filter(f => f.hp > 0); // each foe already took its own turn (new arrivals go next round)
  if (state.phase === 'over') return;
  if (state.weather === 'sunny') heal(state, 1, ev, 'sun');
  if (sc.onRoundEnd) sc.onRoundEnd(state, ev);
  if (checkWin(state, ev)) return;
  if (!state.init) state.shield = { dragon: false, prickles: false, hidden: false, frozen: false, blackFoe: false };
  const rate = sc.mistRate ? sc.mistRate(state) : 1;
  for (let i = 0; i < rate; i++) {
    pushMist(state, 1, ev, 'tick');
    afterMistRise(state, ev);
    if (state.phase === 'over') return;
  }
  // a scenario can promise its twist by a set round, even if the Mist was pushed back (Brian, Dec 11: Glencoe)
  if (!state.twisted && sc.twistRound && state.round >= sc.twistRound) twistNow(state, ev);
  state.round++;
  for (const h of state.heroes) h.swims = false;
  if (state.phase === 'choice') { state.resume = 'hero'; state.pendingTurn = true; return; }
  startRound(state, ev);
}

function afterMistRise(state, ev) {
  const sc = scenarioOf(state);
  if (state.mist >= MIST_MAX) { finish(state, 'retreat', ev); return; }
  if (!state.twisted && state.mist >= (sc.twistAt || 4)) twistNow(state, ev);
  if (sc.onMist) sc.onMist(state, state.mist, ev);
}

function twistNow(state, ev) {
  const sc = scenarioOf(state);
  state.twisted = true;
  ev.push({ e: 'twist' });
  if (sc.onTwist) sc.onTwist(state, ev);
}

function checkWin(state, ev) {
  if (state.phase === 'over') return true;
  const sc = scenarioOf(state);
  if (sc.checkWin(state)) {
    finish(state, state.mist <= FULL_VICTORY_MAX_MIST ? 'full' : 'misty', ev);
    return true;
  }
  return false;
}

function finish(state, result, ev) {
  state.phase = 'over';
  state.outcome = { result, mist: state.mist, round: state.round, hearts: teamHearts(state), maxHearts: teamMaxHearts(state), flags: state.flags };
  ev.push({ e: 'outcome', result });
}

// ---------------------------------------------------------------- dice

// A Mist creature throws n Mist dice. In the foe preview (a throwaway copy) the dice are not thrown: each counts
// as its average (1 heart), so the preview never gives away the real throw and footprints stay the same.
// black: how many of the n dice a dragon blackened (their double claw is a puff of mist); they are the last ones.
export function rollMistDice(state, n, black = 0) {
  const faces = [];
  const rig = !state.preview && state.rig && state.rig.mist && state.rig.mist.shift();
  if (rig) { for (let i = 0; i < Math.max(0, n); i++) faces.push(Math.min(rig[i] || 0, i >= n - black ? 1 : 2)); return faces; }
  for (let i = 0; i < Math.max(0, n); i++) faces.push(state.preview ? 1 : mistDieFace(rand(state), i >= n - black));
  return faces;
}

// n dragon dice, the last `gold` of them gold and the `black` before those black (both never at once: they cancel).
export function rollDice(state, n, gold = 0, black = 0) {
  const faces = [];
  // the practice game (tutorial.js) sets its throws ahead of time, so every child's first bonk works
  const rig = !state.preview && state.rig && state.rig.dice && state.rig.dice.shift();
  if (rig) { for (let i = 0; i < Math.max(0, n); i++) faces.push(Math.min(rig[i] || 0, i >= n - gold || i < n - gold - black ? 2 : 1)); return faces; }
  for (let i = 0; i < Math.max(0, n); i++) faces.push(dieFace(rand(state), i >= n - gold ? 'g' : i >= n - gold - black ? 'b' : 'n'));
  return faces;
}

// Put a throw together: own dice (capped at DICE_CAP, every die past the cap turns one gold), plus gold and black.
// A gold and a black cancel out. Returns { n, gold, black }.
export function dicePool(hero, own, m, extraGold = 0) {
  own = Math.max(1, own);
  const over = Math.max(0, own - DICE_CAP);
  const n = Math.min(own, DICE_CAP);
  // the element wheel: m gold dice (+1 with the Thistle Brooch), or -m black dice
  const gold = (m > 0 ? m + (hero.strongUp || 0) : 0) + (hero.goldUp || 0) + (hero.goldNext || 0) + over + extraGold;
  const black = m < 0 ? -m : 0;
  const net = gold - black;
  return { n, gold: Math.max(0, Math.min(n, net)), black: Math.max(0, Math.min(n, -net)) };
}
// average hearts of a pool (hints and the bot)
export function poolHearts(p) { return (p.n - p.gold - p.black) * 5 / 6 + p.gold * 7 / 6 + p.black * 3 / 6; }

// Dice a hero throws in an element (shown on the hero card): the card's 1-5, +1 for a treasure of that element.
export function elementDice(hero, el) {
  const d = HEROES[hero.id];
  const base = diceFor((d && d.elements[el]) || 0);
  const item = (hero.items || []).filter(id => ITEMS[id] && ITEMS[id].el === el).length;
  return { base, item, n: base + item };
}

// How many dice a hero throws with an element against a foe (for the UI preview too).
export function attackDice(state, hero, el, foe, extra = 0) {
  const { base, item } = elementDice(hero, el);
  const m = foe ? matchup(el, foe.el) : 0;
  const own = base + item + hero.bonusDice + (hero.tuneDie || 0) + extra;
  const { n, gold, black } = dicePool(hero, own, m);
  return { n, m, own, base, item, gold, black, upgrade: hero.bonusDice + extra };
}

// Chance (0..1) that n dragon dice take at least k hearts.
export function chanceAtLeast(n, k, gold = 0, black = 0) {
  if (k <= 0) return 1;
  let dist = [1];
  for (let i = 0; i < n; i++) {
    const nd = new Array(dist.length + 2).fill(0);
    const faces = i >= n - gold ? GOLD_FACES : i >= n - gold - black ? BLACK_FACES : DIE_FACES;
    dist.forEach((p, s) => { for (const f of faces) nd[s + f] += p / faces.length; });
    dist = nd;
  }
  return dist.reduce((a, p, s) => a + (s >= k ? p : 0), 0);
}

// best element against a foe (used by hints and the bot)
export function bestElement(state, hero, foe, extra = 0) {
  let best = hero.main, bn = -1;
  for (const el of ELEMENTS) { const n = poolHearts(attackDice(state, hero, el, foe, extra)) + (el === hero.main ? 0.01 : 0); if (n > bn) { bn = n; best = el; } }
  return best;
}

// How many Mist dice a foe throws when it bumps a hero (shown on the board before the foes' turn; each die takes
// 1 heart on average). Small foes throw 1, big ones 2; +1 if the foe's element beats the hero's main element, -1 if it is weak (never below 1).
export function foeBump(state, foe, hero) {
  const m = hardMatchup(foe.el, hero.main);
  return { n: Math.max(1, foe.dice - 1 + (m > 0 ? 1 : 0)), m };
}
export const foeDice = foeBump;

// ---------------------------------------------------------------- damage

export function hurtHero(state, hero, amount, ev, from) {
  if (amount <= 0) return;
  hero.hearts -= amount;
  state.stats.hurt += amount;
  ev.push({ e: 'hurt', hero: hero.slot, amount, hearts: Math.max(0, hero.hearts), from });
  if (hero.hearts <= 0) {
    state.stats.tired++;
    hero.hearts = Math.ceil(hero.maxHearts / 2);
    ev.push({ e: 'tired', hero: hero.slot, hearts: hero.hearts });
    pushMist(state, 1, ev, 'tired');
    afterMistRise(state, ev);
  }
}

export function damageFoe(state, foe, dmg, ev, src) {
  if (foe.hp <= 0 || dmg <= 0) return;
  const sc = scenarioOf(state);
  if (sc.onFoeHit && sc.onFoeHit(state, foe, dmg, ev, src) === false) return;
  foe.hp -= dmg;
  ev.push({ e: 'foehit', uid: foe.uid, dmg, hp: Math.max(0, foe.hp), src });
  if (foe.asleep && foe.hp > 0 && !foe.deepSleep) { foe.asleep = false; ev.push({ e: 'wake', uid: foe.uid }); }
  if (foe.hp <= 0) {
    foe.hp = 0;
    const walker = /walker/.test(foe.type);
    if (walker) state.stats.popped++;
    countDefeat(state, foe);
    ev.push({ e: walker ? 'pop' : 'defeat', uid: foe.uid, type: foe.type, x: foe.x, y: foe.y });
    if (sc.onFoeDefeated) sc.onFoeDefeated(state, foe, ev);
  }
}

// every foe sent packing counts for the score; bosses count extra
function countDefeat(state, foe) {
  if (FOES[foe.type] && FOES[foe.type].thing) return; // a crumbly wall is not a foe
  if (FOES[foe.type] && FOES[foe.type].boss) state.stats.bosses++; else state.stats.defeated++;
}

function knockback(state, foe, fromX, fromY, n, ev) {
  const dx = Math.sign(foe.x - fromX), dy = Math.sign(foe.y - fromY);
  for (let i = 0; i < n; i++) {
    const nx = foe.x + dx, ny = foe.y + dy;
    if (inBounds(nx, ny) && terrainAt(state, nx, ny) === 'gap' && !foe.heavy) { knockOff(state, foe, ev); break; }
    if (!inBounds(nx, ny) || !canEnterTerrain(state, nx, ny, foe) || foeAt(state, nx, ny) || heroAt(state, nx, ny)) break;
    foe.x = nx; foe.y = ny;
    ev.push({ e: 'shove', uid: foe.uid, x: nx, y: ny });
  }
}

// pushed over the edge (off the train): gone with a "wheee"
export function knockOff(state, foe, ev) {
  foe.hp = 0;
  if (/walker/.test(foe.type)) state.stats.popped++;
  countDefeat(state, foe);
  ev.push({ e: 'floataway', uid: foe.uid, off: true });
  const sc = scenarioOf(state);
  if (sc.onFoeDefeated) sc.onFoeDefeated(state, foe, ev);
}

// ---------------------------------------------------------------- foes

function foePhase(state, ev) {
  const sc = scenarioOf(state);
  for (const f of state.foes) {
    if (f.hp <= 0) continue;
    const at = ev.length, from = [f.x, f.y];
    foeAct(state, sc, f, ev);
    // a foe that did something gets a 'foeturn' event first, so the UI can spotlight it and show what is coming
    if (ev.length > at) ev.splice(at, 0, foeTurnEvent(f, from, ev.slice(at)));
    if (state.phase === 'over') return;
  }
  state.foes = state.foes.filter(f => f.hp > 0);
}

function foeTurnEvent(f, from, evs) {
  const path = [];
  let target = null, dmg = 0, bump = 0;
  for (const e of evs) {
    if (e.e === 'foemove' && e.uid === f.uid) path.push(...e.path);
    if (e.e === 'foeattack' && (e.uid === f.uid || e.uid === 0) && target === null) { target = e.hero; dmg = e.dmg; bump = e.bump; }
  }
  return { e: 'foeturn', uid: f.uid, type: f.type, from, path, target, dmg, bump };
}

// One Mist creature's go: maybe call a friend, walk, then bump a hero next to it.
function foeAct(state, sc, f, ev) {
  {
    f.age++;
    if (sc.foeTurn && sc.foeTurn(state, f, ev) === true) return; // scenario handled it
    if (f.snared) { f.snared = false; ev.push({ e: 'snared', uid: f.uid, free: true }); return; } // Flora's brambles hold it this turn
    if (f.asleep && f.wakeRange && !f.lurk && state.heroes.some(h => dist(h.x, h.y, f.x, f.y) <= f.wakeRange)) {
      f.asleep = false; ev.push({ e: 'wake', uid: f.uid }); say(ev, FOES[f.type].says, f.type);
    }
    if (f.asleep || f.lurk) return;
    const def = FOES[f.type];
    if (def.summonEvery && !f.noSummon && f.age % def.summonEvery === 0) {
      const s = addFoe(state, def.summons || (f.type === 'bogroot' ? 'ogre' : 'mistwalker'), f.x, f.y, {}, ev);
      if (s) say(ev, def.says, f.type);
    }
    if (!state.shield.frozen && !state.shield.hidden && f.move > 0) foeMove(state, f, ev);
    if (state.shield.hidden) return;
    const near = state.heroes.filter(h => dist(h.x, h.y, f.x, f.y) === 1).sort((a, b) => a.hearts - b.hearts);
    const target = near.find(h => h.slot === f.focus) || near[0];
    if (target) {
      if (state.shield.dragon) { ev.push({ e: 'block', hero: target.slot, by: 'dragonshield', from: f.uid }); return; }
      const { n, m } = foeBump(state, f, target);
      const faces = rollMistDice(state, n, state.shield.blackFoe ? 1 : 0);
      const stars = faces.reduce((a, b) => a + b, 0);
      const p = partnerOf(state, target);
      const apart = dist(p.x, p.y, target.x, target.y) > 2;
      let extra = 0;
      if (state.flags.split && apart) extra = 1;
      let shield = 0;
      if (target.id === 'hamish' && stars > 0) shield = Math.min(stars, HAMISH_SHIELD);
      if (target.block > target.blockUsed && stars > shield) { const b = Math.min(stars - shield, target.block - target.blockUsed); shield += b; target.blockUsed += b; }
      const dmg = Math.max(0, stars - shield) + (stars > 0 ? extra : 0);
      ev.push({ e: 'foeattack', uid: f.uid, hero: target.slot, bump: n, faces, stars, m, shield, dmg, el: f.el, black: state.shield.blackFoe && n ? 1 : 0 });
      if (dmg > 0) hurtHero(state, target, dmg, ev, f.uid);
      else ev.push({ e: 'block', hero: target.slot, by: shield ? 'shield' : 'miss', from: f.uid });
      if (state.shield.prickles) damageFoe(state, f, 1, ev, 'prickles');
    }
  }
}

// The Mist Creature Rule (Brian, Dec 9 2026; Frosthaven basics, kid-sized). Every walking creature:
//  1. picks a focus: the hero it can reach and bump in the fewest steps (tie: closer as the crow flies, then the young hero);
//  2. walks the shortest way to a square next to its focus. It may pass through other creatures but never stops on one;
//  3. can't get there this turn? It gets as close as it can along that path, and never ends farther away;
//  4. already next to its focus? It stays put and bumps.
//  5. Objective creatures (f.goal: the puffer, the banner, a flame...) use the objective as their focus, unless a hero is
//     right next to them or stands in their way: then that hero is the focus.
// It sets f.focus (a hero slot or null) for the bump and the preview.
export function foeMove(state, f, ev, goalTiles = null) {
  const heroes = state.heroes;
  const targets = goalTiles || f.goal || null;
  const terr = (x, y) => canEnterTerrain(state, x, y, f);
  // walking through: terrain ok, no hero in the way (other creatures are fine to pass)
  const through = (x, y) => terr(x, y) && !heroAt(state, x, y);
  const free = (x, y) => (x === f.x && y === f.y) || !foeAt(state, x, y);
  const nextToHero = heroes.filter(h => dist(h.x, h.y, f.x, f.y) === 1);
  f.focus = null;
  let goals = null;
  if (targets) {
    if (nextToHero.length) { f.focus = nextToHero.sort((a, b) => a.hearts - b.hearts)[0].slot; return; }
    // a hero standing on the way to the objective becomes the focus
    const open = distanceField(targets, (x, y) => terr(x, y));
    const shut = distanceField(targets, through);
    const here = key(f.x, f.y);
    if (open[here] < Infinity && shut[here] > open[here]) {
      const blocker = heroes.filter(h => open[key(h.x, h.y)] < open[here]).sort((a, b) => dist(a.x, a.y, f.x, f.y) - dist(b.x, b.y, f.x, f.y))[0];
      if (blocker) f.focus = blocker.slot;
    }
    if (f.focus === null) {
      goals = targets.filter(([x, y]) => inBounds(x, y) && terr(x, y) && free(x, y));
      if (!goals.length) goals = targets.filter(([x, y]) => inBounds(x, y) && terr(x, y)); // all taken: crowd as close as it can
    }
  }
  if (!goals) {
    if (f.focus === null) {
      if (nextToHero.length) { f.focus = nextToHero.sort((a, b) => a.hearts - b.hearts)[0].slot; return; }
      let best = null;
      for (const h of heroes) {
        const sq = sides(h.x, h.y).filter(([x, y]) => through(x, y) && free(x, y));
        const fd = distanceField(sq, through)[key(f.x, f.y)];
        const score = [fd, dist(h.x, h.y, f.x, f.y), h.slot];
        if (!best || score[0] < best.s[0] || (score[0] === best.s[0] && (score[1] < best.s[1] || (score[1] === best.s[1] && score[2] < best.s[2])))) best = { h, s: score };
      }
      if (best) f.focus = best.h.slot;
    }
    const fh = heroes.find(h => h.slot === f.focus);
    if (!fh) return;
    if (dist(fh.x, fh.y, f.x, f.y) === 1) return;
    goals = sides(fh.x, fh.y).filter(([x, y]) => through(x, y) && free(x, y));
    // every square next to the focus is filled: head for the focus itself and stop as close as possible
    if (!goals.length) goals = [[fh.x, fh.y]];
  }
  if (!goals.length) return;
  const gset = new Set(goals.map(([x, y]) => key(x, y)));
  const field = distanceField(goals, (x, y) => through(x, y) || gset.has(key(x, y)));
  if (field[key(f.x, f.y)] === Infinity || field[key(f.x, f.y)] === 0) return;
  // walk down the field (through other creatures), then back up to the last square nobody else stands on
  const route = [];
  let cx = f.x, cy = f.y;
  for (let s = 0; s < f.move; s++) {
    const here = field[key(cx, cy)];
    if (here === 0) break;
    let best = null, bestD = here, bestTie = Infinity;
    for (const d of ORTHO) {
      const nx = cx + DIRS[d][0], ny = cy + DIRS[d][1];
      if (!inBounds(nx, ny) || !through(nx, ny)) continue;
      const dd = field[key(nx, ny)];
      const tie = foeAt(state, nx, ny) ? 1 : 0; // on equal paths, prefer an open square
      if (dd < bestD || (dd === bestD && dd < here && tie < bestTie)) { bestD = dd; best = [nx, ny]; bestTie = tie; }
    }
    if (!best) break;
    cx = best[0]; cy = best[1];
    route.push(best);
  }
  while (route.length && foeAt(state, route[route.length - 1][0], route[route.length - 1][1])) route.pop();
  if (!route.length) return;
  const end = route[route.length - 1];
  f.x = end[0]; f.y = end[1];
  ev.push({ e: 'foemove', uid: f.uid, path: route });
}

// ---------------------------------------------------------------- foe preview

// What every awake foe will do in the next Mist creatures' turn, worked out on a copy of the game
// (foes never act randomly, so this is exactly what happens unless the heroes change things first).
// Returns [{ uid, path: [[x,y]...], target: heroSlot|null, dice, m, el, summon }]. Scenario-scripted foes are skipped.
export function previewFoes(state) {
  const sim = clone(state);
  const out = new Map();
  const before = new Map(sim.foes.map(f => [f.uid, [f.x, f.y]]));
  const ev = [];
  sim.phase = 'foes';
  sim.preview = true; // Mist dice count as their average here (see rollMistDice)
  foePhase(sim, ev); // the real foe turn, played on a throwaway copy (dice there are throwaway too)
  for (const e of ev) {
    if (e.e === 'foemove') { const it = out.get(e.uid) || {}; it.path = (it.path || []).concat(e.path); out.set(e.uid, it); }
    if (e.e === 'foeattack') { const it = out.get(e.uid) || {}; it.target = e.hero; it.bump = e.bump; it.dmg = e.dmg; it.m = e.m; out.set(e.uid, it); }
  }
  const res = [];
  for (const f of state.foes) {
    if (f.hp <= 0 || f.untargetable) continue;
    const it = out.get(f.uid);
    if (!it && (f.asleep || f.lurk)) continue;
    const def = FOES[f.type];
    res.push({ uid: f.uid, from: before.get(f.uid), path: (it && it.path) || [], target: it && it.target != null ? it.target : null,
      bump: (it && it.bump) || 0, dmg: (it && it.dmg) || 0, m: (it && it.m) || 0, el: f.el, summon: !!(def.summonEvery && !f.noSummon && (f.age + 1) % def.summonEvery === 0) });
  }
  return res;
}

// Where friends who follow a hero (Scenario 9's baby dragons) will walk when the active hero ends their turn now,
// worked out on a throwaway copy, like the foe preview. Returns [{ id, from: [x,y], path: [[x,y]...], leader, stuck }].
export function previewFollowers(state) {
  const sc = scenarioOf(state);
  if (!sc.previewFollowers || !sc.onTurnEnd || state.phase !== 'hero') return [];
  const sim = clone(state);
  sim.preview = true;
  const h = sim.heroes[sim.active];
  const before = new Map(sim.objects.map(o => [o.id, [o.x, o.y]]));
  const ev = [];
  sc.onTurnEnd(sim, h, ev);
  const moves = new Map();
  for (const e of ev) if (e.e === 'objmove') moves.set(e.id, (moves.get(e.id) || []).concat(e.path));
  return sim.objects.filter(o => o.leader === h.slot && before.has(o.id) && !state.objects.find(x => x.id === o.id).gone)
    .map(o => ({ id: o.id, from: before.get(o.id), path: moves.get(o.id) || [], leader: h.slot, stuck: !!o.stuck, home: !!o.saved }));
}

// ---------------------------------------------------------------- options (for UI and AI)

export function activeHero(state) { return state.heroes[state.active]; }

export function heroPowers(state, hero) {
  const list = [];
  const p = HEROES[hero.id].power;
  list.push(p);
  if (hero.id === 'isla' && state.fog.some(Boolean)) list.push('mapread');
  if (hero.id === 'morag' && state.campaign.unicorn) list.push('unicorn');
  return list;
}

export function powerStatus(state, hero, power) {
  const p = POWERS[power];
  if (hero.acted || hero.stage === 'roll') return { ok: false, why: 'You already did your action.' };
  if ((hero.cd[power] || 0) > 0) return { ok: false, why: `Recharging: ready in ${hero.cd[power]} turn${hero.cd[power] === 1 ? '' : 's'}.` };
  if (power === 'firepuff') {
    if (state.ember === 'egg') return { ok: false, why: 'Ember has not hatched yet!' };
    if (!ORTHO.some(d => lineTiles(state, hero.x, hero.y, d, 3).some(([x, y]) => { const f = foeAt(state, x, y); return f && !f.untargetable; }))) return { ok: false, why: 'No foes in a straight line from you.' };
  }
  if (power === 'caber' && !adjacentFoes(state, hero).length) return { ok: false, why: 'Stand next to a foe to toss your caber.' };
  if (power === 'rune' && state.heroes.every(h => h.hearts >= h.maxHearts)) return { ok: false, why: 'Everyone has full hearts!' };
  if (power === 'glide' && !glideTiles(state, hero).length) return { ok: false, why: 'Nowhere to glide.' };
  if (power === 'mapread' && !state.fog.some(Boolean)) return { ok: false, why: 'No fog to read here.' };
  if (power === 'skim' && !skimTargets(state, hero).length) return { ok: false, why: 'No foe in a straight line, 3 squares or closer.' };
  if (power === 'snare' && !snareTargets(state, hero).length) return { ok: false, why: 'No foe 3 squares or closer.' };
  if (power === 'tune' && !tuneTiles(state, hero).length) return { ok: false, why: 'Your partner has nowhere to go.' };
  if (power === 'smash' && !adjacentFoes(state, hero).length) return { ok: false, why: 'Stand next to a foe to swing your hammer.' };
  if (power === 'unicorn' && (!state.campaign.unicorn || hero.unicornUsed)) return { ok: false, why: 'Sorcha is resting.' };
  return { ok: true, help: p.help };
}

export function glideTiles(state, hero) {
  const out = [];
  const r = 4 + hero.powerUp;
  for (let x = 0; x < COLS; x++) for (let y = 0; y < ROWS; y++) {
    const d = dist(hero.x, hero.y, x, y);
    if (d === 0 || d > r) continue;
    const t = terrainAt(state, x, y);
    if (BLOCKING.has(t) || t === 'water' || occupied(state, x, y)) continue;
    out.push([x, y]);
  }
  return out;
}

// Morag's Unicorn Call: where Sorcha can set the hero down
export function unicornTiles(state, hero) {
  const out = [];
  for (let x = 0; x < COLS; x++) for (let y = 0; y < ROWS; y++) {
    if (dist(hero.x, hero.y, x, y) <= 5 && canEnterTerrain(state, x, y, hero) && !occupied(state, x, y)) out.push([x, y]);
  }
  return out;
}

// Callum's Skimming Stone: any foe in a straight line, up to 3 squares (walls stop the stone, water does not)
export function skimTargets(state, hero) {
  const out = [];
  const r = (POWERS.skim.range || 3) + (hero.powerUp || 0);
  for (const d of ORTHO) for (const [x, y] of lineTiles(state, hero.x, hero.y, d, r)) {
    const f = foeAt(state, x, y);
    if (f && !f.untargetable) { out.push(f.uid); break; }
  }
  return out;
}
// Flora's Bramble Snare: any awake foe 3 squares or closer
export function snareTargets(state, hero) {
  const r = (POWERS.snare.range || 3) + (hero.powerUp || 0);
  return state.foes.filter(f => f.hp > 0 && !f.untargetable && !f.snared && !(FOES[f.type] || {}).thing && !(FOES[f.type] || {}).friend
    && dist(f.x, f.y, hero.x, hero.y) <= r).map(f => f.uid);
}
// Angus's Rousing Tune: where his partner could walk to right now
export function tuneTiles(state, hero) {
  const p = partnerOf(state, hero);
  return [...reachable(state, p, p.move).values()].filter(n => n.cost > 0).map(n => [n.x, n.y]);
}

export function adjacentFoes(state, hero) {
  return state.foes.filter(f => f.hp > 0 && !f.untargetable && dist(f.x, f.y, hero.x, hero.y) === 1);
}

export function usableObjects(state, hero) {
  return state.objects.filter(o => !o.gone && o.use && (o.useRange != null ? dist(o.x, o.y, hero.x, hero.y) <= o.useRange : dist(o.x, o.y, hero.x, hero.y) <= 1)
    && !guardedNow(state, o));
}

// a guarded object (heather a Snowy Mistwalker is napping in...) can't be used while a Mist creature stands next to it
export function guardedNow(state, o) {
  return !!o.guarded && state.foes.some(f => f.hp > 0 && !f.untargetable && dist(f.x, f.y, o.x, o.y) <= 1);
}

export function canHighFive(state) {
  if (state.phase !== 'hero') return false;
  const h = activeHero(state), p = partnerOf(state, h);
  const reach = Math.max(h.fiveReach || 1, p.fiveReach || 1); // Angus's pipes reach 2 squares
  return state.highFived < state.round && dist(h.x, h.y, p.x, p.y) <= reach && dist(h.x, h.y, p.x, p.y) > 0 && h.stage !== 'roll';
}

// Ember's Roar: the young hero's action for the turn, once the meter is full.
export function canRoar(state) {
  if (state.phase !== 'hero' || state.sparks < SPARKS_FULL) return false;
  const h = activeHero(state);
  return h.slot === 0 && !h.acted && h.stage !== 'roll' && state.ember !== 'egg' && state.foes.some(f => f.hp > 0 && !f.untargetable);
}

// Burst of Speed (an Act-end upgrade): before moving, once per adventure, walk 2 more squares this turn
export const BURST_STEPS = 2;
export function canBurst(h) { return !!h && h.burst > 0 && h.stage === 'move' && !h.moved && !h.acted; }

// what the active hero can do right now
export function options(state) {
  const h = activeHero(state);
  const o = { hero: h.slot, stage: h.stage, moves: [], attacks: [], powers: [], uses: [], rest: false, burst: false, highfive: canHighFive(state), roar: canRoar(state), cards: [], roll: null };
  if (state.phase !== 'hero') return o;
  if (h.stage === 'roll') { o.roll = h.pending; return o; }
  if (!h.acted) {
    if (h.stage === 'move' && !h.moved) o.moves = [...reachable(state, h, h.steps).values()].filter(n => n.cost > 0);
    o.burst = canBurst(h);
    o.attacks = adjacentFoes(state, h).map(f => f.uid);
    o.powers = heroPowers(state, h).map(p => Object.assign({ power: p }, powerStatus(state, h, p)));
    o.uses = usableObjects(state, h).map(x => x.id);
    o.rest = h.hearts < h.maxHearts;
  }
  o.cards = state.cards.filter(c => !c.used).map(c => c.id);
  return o;
}

// ---------------------------------------------------------------- apply

export function apply(state, a) {
  const ev = [];
  const sc = scenarioOf(state);
  if (state.phase === 'over') return ev;

  if (a.t === 'quest') {
    if (state.phase !== 'quest') return ev;
    const q = state.quest;
    // a scenario with its own puzzle (the finale's hunt for Nessie) answers every tap itself
    if (sc.onQuestTap) {
      if (sc.onQuestTap(state, a.x, a.y, ev)) {
        q.done = true;
        state.phase = 'hero';
        if (sc.onQuestSolved) sc.onQuestSolved(state, ev);
        if (state.phase === 'hero') startRound(state, ev);
        else state.pendingTurn = true;
      }
      return ev;
    }
    const want = q.answer[q.progress || 0];
    if (want[0] === a.x && want[1] === a.y) {
      q.progress = (q.progress || 0) + 1;
      q.misses = 0;
      ev.push({ e: 'questok', x: a.x, y: a.y, step: q.progress, of: q.answer.length });
      // a puzzle that wakes squares one by one (the troll bridge's stepping stones) shows each as it is found
      if (q.reveal && state.tiles[key(a.x, a.y)] !== q.reveal) { state.tiles[key(a.x, a.y)] = q.reveal; ev.push({ e: 'terrain', tiles: [[a.x, a.y]], to: q.reveal }); }
      if (q.progress >= q.answer.length) {
        state.quest.done = true;
        state.phase = 'hero';
        if (sc.onQuestSolved) sc.onQuestSolved(state, ev);
        if (state.phase === 'hero') startRound(state, ev);
        else state.pendingTurn = true;
      }
    } else {
      state.stats.questMisses++;
      q.misses = (q.misses || 0) + 1;
      ev.push({ e: 'questmiss', x: a.x, y: a.y, hint: q.hint, misses: q.misses, answer: q.misses >= 3 ? want : null });
    }
    return ev;
  }

  if (a.t === 'dash') {
    if (state.phase !== 'dash' || state.picks[a.slot] !== null) return ev;
    const h = state.heroes[a.slot];
    const yes = !!a.yes && h.dash > 0;
    if (yes) { h.dash--; state.stats.dashes = (state.stats.dashes || 0) + 1; }
    state.picks[a.slot] = yes;
    ev.push({ e: 'dash', hero: a.slot, yes, left: h.dash });
    if (state.picks.every(p => p !== null)) startSeq(state, ev);
    return ev;
  }

  if (a.t === 'choose') {
    if (state.phase !== 'choice') return ev;
    const c = state.choice;
    state.choice = null;
    state.phase = state.resume || 'hero';
    ev.push({ e: 'chose', id: c.id, option: a.option });
    sc.onChoice(state, c.id, a.option, ev);
    if (state.phase === 'choice') return ev; // chained choice
    if (checkWin(state, ev)) return ev;
    if (state.resumeSeq && state.phase === 'hero') { state.resumeSeq = false; runSeq(state, ev); }
    else if (state.pendingTurn) { state.pendingTurn = false; startRound(state, ev); }
    else if (state.endAfterChoice && state.phase === 'hero') { state.endAfterChoice = false; endTurn(state, ev); }
    return ev;
  }

  if (state.phase !== 'hero') return ev;
  const h = activeHero(state);

  // free actions, any time on your turn (except mid-roll)
  if (a.t === 'highfive') {
    if (!canHighFive(state)) return ev;
    state.highFived = state.round;
    state.stats.highfives++;
    ev.push({ e: 'highfive', hero: h.slot });
    heal(state, 1, ev, 'highfive');
    return ev;
  }
  if (a.t === 'roar') {
    const f = state.foes.find(x => x.uid === a.uid && x.hp > 0 && !x.untargetable);
    if (!canRoar(state) || !f) return ev;
    state.sparks = 0;
    state.stats.roars = (state.stats.roars || 0) + 1;
    ev.push({ e: 'roar', hero: h.slot, uid: f.uid, x: f.x, y: f.y });
    damageFoe(state, f, ROAR_HEARTS, ev, 'roar');
    h.acted = true;
    if (checkWin(state, ev)) return ev;
    if (state.phase === 'choice') { state.endAfterChoice = true; return ev; }
    endTurn(state, ev);
    return ev;
  }
  if (a.t === 'card') {
    const c = state.cards.find(x => x.id === a.id && !x.used);
    if (!c || h.stage === 'roll') return ev;
    c.used = true;
    state.stats.cardsUsed = (state.stats.cardsUsed || 0) + 1;
    ev.push({ e: 'card', id: c.id });
    playCard(state, h, c.id, ev);
    checkWin(state, ev);
    return ev;
  }

  if (h.stage === 'roll') {
    if (a.t !== 'roll') return ev;
    resolveRoll(state, h, ev);
    h.acted = true;
  } else {
    switch (a.t) {
      case 'move': {
        if (h.acted || h.moved || h.stage !== 'move') return ev;
        const r = reachable(state, h, h.steps).get(key(a.x, a.y));
        if (!r || r.cost === 0) return ev;
        h.steps -= r.cost;
        h.x = a.x; h.y = a.y; h.moved = true; h.stage = 'action';
        ev.push({ e: 'move', hero: h.slot, path: r.path });
        landed(state, h, ev);
        break;
      }
      case 'burst': {
        if (!canBurst(h)) return ev;
        h.burst--; h.steps += BURST_STEPS;
        state.stats.bursts = (state.stats.bursts || 0) + 1;
        ev.push({ e: 'burst', hero: h.slot, steps: h.steps });
        return ev;
      }
      case 'stay': {
        if (h.stage !== 'move') return ev;
        h.stage = 'action';
        ev.push({ e: 'stay', hero: h.slot });
        return ev;
      }
      case 'attack': {
        const f = state.foes.find(x => x.uid === a.uid && x.hp > 0);
        if (!f || h.acted || dist(f.x, f.y, h.x, h.y) !== 1 || f.untargetable) return ev;
        const el = ELEMENTS.includes(a.el) ? a.el : h.main;
        const { n, m, gold, black } = attackDice(state, h, el, f);
        h.pending = { kind: 'attack', uid: f.uid, el, dice: n, m, gold, black };
        h.stage = 'roll';
        ev.push({ e: 'aim', hero: h.slot, uid: f.uid, el, dice: n, m, gold, black });
        return ev;
      }
      case 'power': {
        const st = powerStatus(state, h, a.power);
        if (!st.ok || !heroPowers(state, h).includes(a.power)) return ev;
        const r = usePower(state, h, a, ev);
        if (!r) return ev;
        state.stats.powers++;
        if (r === 'roll') { h.stage = 'roll'; return ev; }
        h.acted = true;
        break;
      }
      case 'use': {
        const o = usableObjects(state, h).find(x => x.id === a.id);
        if (!o || h.acted) return ev;
        ev.push({ e: 'use', hero: h.slot, id: o.id, type: o.type });
        sc.onUse(state, h, o, ev);
        if (!o.free) h.acted = true;
        break;
      }
      case 'rest': {
        if (h.acted) return ev;
        state.stats.rests++;
        ev.push({ e: 'rest', hero: h.slot });
        heal(state, 2 + (h.restUp || 0), ev, 'rest', h);
        h.acted = true;
        break;
      }
      case 'end': {
        h.acted = true;
        break;
      }
      default: return ev;
    }
  }
  if (checkWin(state, ev)) return ev;
  if (state.phase === 'choice') {
    if (h.acted) state.endAfterChoice = true;
    return ev;
  }
  if (h.acted) endTurn(state, ev);
  else if (h.moved && h.stage === 'action' && !hasAnyAction(state, h)) {
    // nothing to do after moving: the turn ends on its own so nobody gets stuck
  }
  return ev;
}

function hasAnyAction(state, h) { const o = options(state); return o.attacks.length || o.uses.length || o.powers.some(p => p.ok) || o.rest; }

// Fog: clear tiles around a hero. Foes lurking under fog wake when uncovered.
export function revealAround(state, h, r, ev) {
  const tiles = [];
  for (let x = h.x - r; x <= h.x + r; x++) for (let y = h.y - r; y <= h.y + r; y++) {
    if (x < 0 || y < 0 || x >= COLS || y >= ROWS) continue;
    if (state.fog[key(x, y)]) { state.fog[key(x, y)] = false; tiles.push([x, y]); }
  }
  if (tiles.length) {
    if (ev) ev.push({ e: 'unfogmany', tiles });
    wakeUncovered(state, ev);
  }
  return tiles;
}
export function wakeUncovered(state, ev) {
  for (const f of state.foes) if (f.hp > 0 && f.lurk && !state.fog[key(f.x, f.y)]) { f.lurk = false; f.asleep = false; if (ev) ev.push({ e: 'reveal', uid: f.uid }); }
  const sc = scenarioOf(state);
  if (sc.onReveal) sc.onReveal(state, ev);
}

function resolveRoll(state, h, ev) {
  const p = h.pending; h.pending = null;
  const sc = scenarioOf(state);
  const faces = rollDice(state, p.dice, p.gold || 0, p.black || 0);
  const stars = faces.reduce((s, x) => s + x, 0);
  // sparks fill Ember's meter (only once Ember has hatched)
  const sparks = faces.filter(x => x === 0).length;
  const before = state.sparks;
  if (state.ember !== 'egg') state.sparks = Math.min(SPARKS_FULL, state.sparks + sparks);
  const gained = state.sparks - before;
  state.stats.sparks = (state.stats.sparks || 0) + gained;
  h.tuneDie = 0; // the piper's extra die lasts one throw
  h.goldNext = 0; // so does a dragon's gold die
  if (p.kind === 'attack' || p.kind === 'caber' || p.kind === 'skim' || p.kind === 'smash') {
    h.lastEl = p.el || h.lastEl;
    state.stats.els = state.stats.els || {};
    if (p.el) state.stats.els[p.el] = (state.stats.els[p.el] || 0) + 1;
  }
  state.stats.attacks++;
  state.stats.stars += stars;
  state.stats.bestThrow = Math.max(state.stats.bestThrow || 0, stars);
  state.stats.bestDoubles = Math.max(state.stats.bestDoubles || 0, faces.filter(x => x === 2).length);
  if (!stars) state.stats.misses++;
  if (p.m >= 2) state.stats.strong++; // Element Expert badge: the element that beats the foe hard
  if (p.m <= -2) state.stats.weak++;
  if (p.kind === 'attack' || p.kind === 'caber' || p.kind === 'skim') {
    const f = state.foes.find(x => x.uid === p.uid && x.hp > 0);
    ev.push({ e: 'roll', hero: h.slot, kind: p.kind, el: p.el, faces, gold: p.gold || 0, black: p.black || 0, stars, m: p.m, uid: p.uid, hpBefore: f ? f.hp : 0, foeEl: f ? f.el : null, sparks: gained, meter: state.sparks });
    if (f && stars > 0) damageFoe(state, f, smithHit(h, f, stars), ev, p.kind);
    else if (f) ev.push({ e: 'whoops', uid: f.uid });
    if (p.kind === 'caber' && f && f.hp > 0 && !f.heavy) knockback(state, f, h.x, h.y, 2 + h.powerUp, ev);
  }
  if (p.kind === 'smash') {
    ev.push({ e: 'roll', hero: h.slot, kind: p.kind, el: 'fire', faces, gold: p.gold || 0, black: 0, stars, m: 0, sparks: gained, meter: state.sparks });
    ev.push({ e: 'smash', hero: h.slot, uids: p.uids });
    for (const uid of p.uids) {
      const f = state.foes.find(x => x.uid === uid && x.hp > 0);
      if (!f) continue;
      const dmg = Math.max(0, stars + hardMatchup('fire', f.el));
      if (dmg > 0) damageFoe(state, f, smithHit(h, f, dmg), ev, 'smash'); else ev.push({ e: 'whoops', uid: f.uid });
    }
  }
  if (p.kind === 'firepuff') {
    ev.push({ e: 'roll', hero: h.slot, kind: p.kind, el: 'fire', faces, gold: p.gold || 0, black: 0, stars, m: 0, sparks: gained, meter: state.sparks });
    ev.push({ e: 'firepuff', hero: h.slot, dir: p.dir, tiles: p.tiles });
    for (const [x, y] of p.tiles) {
      if (state.fog[key(x, y)]) { state.fog[key(x, y)] = false; ev.push({ e: 'unfog', x, y }); }
      const f = foeAt(state, x, y);
      if (f && !f.untargetable) {
        // fire melts ice: double hearts; water puts it out: one heart fewer
        const dmg = puffHit(stars, f);
        if (dmg > 0) damageFoe(state, f, dmg, ev, 'fire'); else if (stars) ev.push({ e: 'whoops', uid: f.uid });
      }
    }
    wakeUncovered(state, ev);
    if (sc.onFire) sc.onFire(state, h, p.tiles, ev);
  }
}

export function puffHit(stars, f) { const m = hardMatchup('fire', f.el); return m > 0 ? stars * 2 : Math.max(0, stars + m); }

// Effie's Smith's Strength: double damage to things (a crumbly wall, a gate)
const EMBER_PUFF = 3;  // Ember's own Fire dice for a Fire Puff
const SMASH_DICE = 4;  // Effie's Anvil Smash
function smithHit(h, f, dmg) { return h.smith && FOES[f.type] && FOES[f.type].thing ? dmg * 2 : dmg; }

function usePower(state, h, a, ev) {
  const sc = scenarioOf(state);
  switch (a.power) {
    case 'firepuff': {
      if (!ORTHO.includes(a.dir)) return false;
      const em = EMBER[state.ember];
      const tiles = lineTiles(state, h.x, h.y, a.dir, em.puffLen + h.powerUp);
      // Ember's own fire: 3 Fire dice (4 once Ember is Small, 5 when Big), at every foe in the line
      const pool = dicePool(h, EMBER_PUFF + em.puffDice + h.bonusDice + (h.tuneDie || 0), 0);
      const dice = pool.n;
      h.pending = { kind: 'firepuff', dir: a.dir, tiles, dice, gold: pool.gold, el: 'fire', m: 0 };
      h.cd.firepuff = Math.max(1, POWERS.firepuff.cooldown + 1 - (h.coolUp || 0));
      ev.push({ e: 'aim', hero: h.slot, kind: 'firepuff', dir: a.dir, tiles, el: 'fire', dice, gold: pool.gold, m: 0 });
      return 'roll';
    }
    case 'caber': {
      const f = state.foes.find(x => x.uid === a.uid && x.hp > 0);
      if (!f || dist(f.x, f.y, h.x, h.y) !== 1) return false;
      const { n, m, gold, black } = attackDice(state, h, 'earth', f, 2 + h.powerUp);
      h.pending = { kind: 'caber', uid: f.uid, el: 'earth', dice: n, m, gold, black };
      h.cd.caber = Math.max(1, POWERS.caber.cooldown + 1 - (h.coolUp || 0));
      ev.push({ e: 'aim', hero: h.slot, kind: 'caber', uid: f.uid, el: 'earth', dice: n, m, gold, black });
      return 'roll';
    }
    case 'glide': {
      if (a.x == null || !glideTiles(state, h).some(([x, y]) => x === a.x && y === a.y)) return false;
      ev.push({ e: 'glide', hero: h.slot, from: [h.x, h.y], to: [a.x, a.y] });
      h.x = a.x; h.y = a.y;
      h.cd.glide = Math.max(1, POWERS.glide.cooldown + 1 - (h.coolUp || 0));
      landed(state, h, ev);
      return true;
    }
    case 'skim': {
      const f = state.foes.find(x => x.uid === a.uid && x.hp > 0);
      if (!f || !skimTargets(state, h).includes(f.uid)) return false;
      const el = ELEMENTS.includes(a.el) ? a.el : bestElement(state, h, f);
      const { n, m, gold, black } = attackDice(state, h, el, f);
      h.pending = { kind: 'skim', uid: f.uid, el, dice: n, m, gold, black };
      h.cd.skim = Math.max(1, POWERS.skim.cooldown + 1 - (h.coolUp || 0));
      ev.push({ e: 'aim', hero: h.slot, kind: 'skim', uid: f.uid, el, dice: n, m, gold, black });
      return 'roll';
    }
    case 'snare': {
      const f = state.foes.find(x => x.uid === a.uid && x.hp > 0);
      if (!f || !snareTargets(state, h).includes(f.uid)) return false;
      f.snared = true;
      h.cd.snare = Math.max(1, POWERS.snare.cooldown + 1 - (h.coolUp || 0));
      ev.push({ e: 'snare', hero: h.slot, uid: f.uid, x: f.x, y: f.y });
      return true;
    }
    case 'tune': {
      const p = partnerOf(state, h);
      if (a.x == null || !tuneTiles(state, h).some(([x, y]) => x === a.x && y === a.y)) return false;
      const r = reachable(state, p, p.move).get(key(a.x, a.y));
      ev.push({ e: 'tune', hero: h.slot, partner: p.slot });
      ev.push({ e: 'move', hero: p.slot, path: r.path });
      p.x = a.x; p.y = a.y;
      p.tuneDie = 1 + (h.powerUp || 0);
      h.cd.tune = Math.max(1, POWERS.tune.cooldown + 1 - (h.coolUp || 0));
      landed(state, p, ev);
      return true;
    }
    case 'smash': {
      const fs = adjacentFoes(state, h);
      if (!fs.length) return false;
      // the hammer: 4 Fire dice at every foe next to her
      const pool = dicePool(h, SMASH_DICE + h.bonusDice + (h.tuneDie || 0) + (h.powerUp || 0), 0);
      const dice = pool.n;
      h.pending = { kind: 'smash', uids: fs.map(f => f.uid), el: 'fire', dice, gold: pool.gold, m: 0 };
      h.cd.smash = Math.max(1, POWERS.smash.cooldown + 1 - (h.coolUp || 0));
      ev.push({ e: 'aim', hero: h.slot, kind: 'smash', uids: fs.map(f => f.uid), el: 'fire', dice, gold: pool.gold, m: 0 });
      return 'roll';
    }
    case 'rune': {
      ev.push({ e: 'rune', hero: h.slot });
      heal(state, 3 + h.powerUp, ev, 'rune');
      h.cd.rune = Math.max(1, POWERS.rune.cooldown + 1 - (h.coolUp || 0));
      return true;
    }
    case 'mapread': {
      const tiles = [];
      for (let x = h.x - 2; x <= h.x + 2; x++) for (let y = h.y - 2; y <= h.y + 2; y++) {
        if (inBounds(x, y) && state.fog[key(x, y)]) { state.fog[key(x, y)] = false; tiles.push([x, y]); }
      }
      ev.push({ e: 'mapread', hero: h.slot, tiles });
      wakeUncovered(state, ev);
      if (sc.onMapRead) sc.onMapRead(state, h, tiles, ev);
      return true;
    }
    case 'unicorn': {
      const target = state.heroes[a.who ?? h.slot];
      if (!target || a.x == null) return false;
      if (!unicornTiles(state, target).some(([x, y]) => x === a.x && y === a.y)) return false;
      ev.push({ e: 'unicorn', hero: target.slot, from: [target.x, target.y], to: [a.x, a.y] });
      target.x = a.x; target.y = a.y;
      heal(state, 1, ev, 'unicorn', target);
      h.unicornUsed = true;
      landed(state, target, ev);
      return true;
    }
  }
  return false;
}

function playCard(state, h, id, ev) {
  switch (id) {
    case 'ember': pushMist(state, -1, ev, 'card'); for (const hero of state.heroes) hero.goldNext = (hero.goldNext || 0) + 1; break;
    case 'bramble': for (const hero of state.heroes) for (const f of adjacentFoes(state, hero)) if (!f.heavy) knockback(state, f, hero.x, hero.y, 2, ev); break;
    case 'thistle': state.shield.prickles = true; state.shield.blackFoe = true; break;
    case 'corrie': state.shield.hidden = true; break;
    case 'frost': state.shield.frozen = true; break;
    case 'puffer':
      for (const hero of state.heroes) for (const f of state.foes) if (f.hp > 0 && !f.heavy && cheb(f.x, f.y, hero.x, hero.y) <= 2) knockback(state, f, hero.x, hero.y, 2, ev);
      break;
    case 'selkie': heal(state, 3, ev, 'card'); for (const hero of state.heroes) hero.swims = true; break;
    case 'granite': state.shield.frozen = true; break;
    case 'ailsa': heal(state, 3, ev, 'card'); pushMist(state, -1, ev, 'card'); break;
    case 'stonewing': for (const hero of state.heroes) { hero.cd = {}; hero.goldNext = (hero.goldNext || 0) + 1; } break;
  }
}

export function goalOf(state) { return scenarioOf(state).goal(state); }
// The gold "finish" square(s): only once every other objective is done and reaching this square is all that is left.
export function finishSquares(state) {
  const sc = scenarioOf(state);
  if (!sc.finishSquares || state.phase === 'over') return [];
  return sc.finishSquares(state) || [];
}
export function scenarioDef(state) { return scenarioOf(state); }
export { coordName };
