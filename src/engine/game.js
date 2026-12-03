// Dragons of the Mist rules engine. Pure: no DOM, no Math.random. Mutates state in place;
// callers that need undo should clone() first. Every apply() returns a list of events for the UI to animate.

import { COLS, ROWS, DIRS, ORTHO, key, coordName, dist, cheb, inBounds, parseMap, terrainAt, heroAt, foeAt,
  objectsAt, canEnterTerrain, reachable, distanceField, lineTiles, BLOCKING } from './grid.js';
import { HEROES, POWERS, FOES, EMBER, baseLuckDeck, teamUpFor, DRAGON_CARDS } from './data.js';
import { rand, shuffle } from './rng.js';

export const MIST_MAX = 8;
export const FULL_VICTORY_MAX_MIST = 5;
export const TEAM_COOLDOWN = 2;

export function clone(state) { return JSON.parse(JSON.stringify(state)); }

// ---------------------------------------------------------------- setup

// cfg: { scenario, heroes: [{id, name, cloak}, {id, name, cloak}], seed, campaign: {...} }
export function createGame(cfg) {
  const sc = cfg.scenario;
  const camp = Object.assign({ ember: 'egg', cards: [], helper: false, sparks: 0, mistStart: 0, flags: {}, upgrades: {}, unicorn: false, tokens: [], friends: {}, worldMist: 0 }, cfg.campaign || {});
  const state = {
    v: 1,
    scenarioId: sc.id,
    rng: (cfg.seed >>> 0) || 1,
    round: 1,
    mist: Math.max(0, camp.mistStart + (camp.helper ? -1 : 0)),
    phase: 'quest',
    resume: 'hero',
    active: 0,
    courage: 10,
    maxCourage: 10,
    tiles: parseMap(sc.map),
    fog: new Array(COLS * ROWS).fill(false),
    weather: sc.weather || 'clear',
    heroes: cfg.heroes.map((h, i) => makeHero(h, i, camp)),
    foes: [],
    objects: [],
    luck: { deck: [], discard: [] },
    teamCd: 0,
    highFived: 0,
    shield: { wallUsed: false, dragon: false, prickles: false, hidden: false, frozen: false },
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
    stats: { attacks: 0, sparks: 0, whoops: 0, popped: 0, teamups: 0, highfives: 0, tired: 0, questMisses: 0, hurt: 0 },
  };
  state.luck.deck = shuffle(state, baseLuckDeck(camp.sparks + (camp.helper ? 1 : 0)));
  const ev = [];
  sc.setup(state, ev);
  for (const h of state.heroes) revealAround(state, h, 1, null);
  if (!state.quest) state.phase = state.choice ? 'choice' : 'hero';
  if (state.phase === 'hero') startTurn(state, 0, ev);
  state.introEvents = ev;
  return state;
}

function makeHero(h, slot, camp) {
  const d = HEROES[h.id];
  const up = (camp.upgrades && camp.upgrades[h.id]) || {};
  return {
    kind: 'hero', id: h.id, slot, name: h.name || d.names[0], cloak: h.cloak || d.cloaks[0],
    x: 0, y: 0,
    move: d.move + (up.move || 0), attack: d.attack + (up.attack || 0), powerUp: up.power || 0,
    steps: 0, acted: false, moved: false, cd: {}, runeCharged: true, skip: false, swims: false,
    carrying: null, unicornUsed: false,
  };
}

// helpers for scenarios
export function placeHero(state, slot, x, y) { state.heroes[slot].x = x; state.heroes[slot].y = y; }

export function addFoe(state, type, x, y, extra = {}, ev = null) {
  const d = FOES[type];
  const spot = freeSpotNear(state, x, y, extra.swims);
  if (!spot) return null;
  const f = Object.assign({ kind: 'foe', uid: state.nextUid++, type, x: spot[0], y: spot[1], hp: d.hp, maxHp: d.hp,
    move: d.move, hit: d.hit, asleep: false, age: 0 }, extra);
  if (extra.hp) f.maxHp = extra.hp;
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
  const ok = (cx, cy) => inBounds(cx, cy) && canEnterTerrain(state, cx, cy, { kind: 'foe', swims }) && !foeAt(state, cx, cy) && !heroAt(state, cx, cy);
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

export function heal(state, n, ev, why) {
  const before = state.courage;
  state.courage = Math.min(state.maxCourage, state.courage + n);
  if (state.courage !== before) ev.push({ e: 'heal', amount: state.courage - before, courage: state.courage, why });
}

export function pushMist(state, delta, ev, why) {
  const before = state.mist;
  state.mist = Math.max(0, Math.min(MIST_MAX, state.mist + delta));
  if (state.mist !== before) ev.push({ e: 'mist', from: before, to: state.mist, why });
}

export function partnerOf(state, hero) { return state.heroes[1 - hero.slot]; }
export function heroIdx(state, id) { return state.heroes.findIndex(h => h.id === id); }
export function hasHero(state, id) { return state.heroes.some(h => h.id === id); }
export function aliveFoes(state) { return state.foes.filter(f => f.hp > 0); }

// ---------------------------------------------------------------- turn flow

function scenarioOf(state) { return SCENARIOS[state.scenarioId]; }
let SCENARIOS = {};
export function registerScenarios(map) { SCENARIOS = map; }

function startTurn(state, slot, ev) {
  state.active = slot;
  const h = state.heroes[slot];
  h.steps = h.move + (state.flags.moveBonus || 0) + (h.moveBonus || 0);
  h.moveBonus = 0;
  h.acted = false;
  h.moved = false;
  h.startX = h.x; h.startY = h.y;
  for (const k of Object.keys(h.cd)) h.cd[k] = Math.max(0, h.cd[k] - 1);
  if (h.id === 'morag' && !h.runeCharged && (nearStone(state, h) || state.campaign.tokens.includes('stoneshard'))) { h.runeCharged = true; ev.push({ e: 'recharge', hero: slot, why: 'stone' }); }
  ev.push({ e: 'turn', hero: slot, round: state.round });
  if (h.skip) {
    h.skip = false;
    ev.push({ e: 'skipturn', hero: slot });
    endTurn(state, ev);
  }
}

function nearStone(state, h) {
  for (const d of ORTHO) {
    const t = terrainAt(state, h.x + DIRS[d][0], h.y + DIRS[d][1]);
    if (t === 'stone') return true;
  }
  return false;
}

function endTurn(state, ev) {
  if (state.phase !== 'hero') return;
  const sc = scenarioOf(state);
  if (sc.onTurnEnd) { sc.onTurnEnd(state, state.heroes[state.active], ev); if (checkWin(state, ev)) return; }
  if (state.active === 0) startTurn(state, 1, ev);
  else roundEnd(state, ev);
}

function roundEnd(state, ev) {
  const sc = scenarioOf(state);
  ev.push({ e: 'foephase' });
  foePhase(state, ev);
  if (state.phase === 'over') return;
  if (state.weather === 'sunny') heal(state, 1, ev, 'sun');
  if (sc.onRoundEnd) sc.onRoundEnd(state, ev);
  if (checkWin(state, ev)) return;
  // reset per-round shields
  state.shield = { wallUsed: false, dragon: false, prickles: false, hidden: false, frozen: false };
  // Mist tick
  const rate = sc.mistRate ? sc.mistRate(state) : 1;
  for (let i = 0; i < rate; i++) {
    pushMist(state, 1, ev, 'tick');
    afterMistRise(state, ev);
    if (state.phase === 'over') return;
  }
  state.round++;
  state.teamCd = Math.max(0, state.teamCd - 1);
  if (state.phase === 'choice') { state.resume = 'hero'; state.pendingTurn = true; return; }
  startTurn(state, 0, ev);
}

function afterMistRise(state, ev) {
  const sc = scenarioOf(state);
  if (state.mist >= MIST_MAX) { finish(state, 'retreat', ev); return; }
  if (!state.twisted && state.mist >= (sc.twistAt || 4)) {
    state.twisted = true;
    ev.push({ e: 'twist' });
    if (sc.onTwist) sc.onTwist(state, ev);
  }
  if (sc.onMist) sc.onMist(state, state.mist, ev);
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
  state.outcome = { result, mist: state.mist, round: state.round, courage: state.courage, flags: state.flags };
  ev.push({ e: 'outcome', result });
}

// ---------------------------------------------------------------- damage

function hurtTeam(state, hero, amount, ev, from) {
  if (amount <= 0) return;
  if (state.shield.dragon) { ev.push({ e: 'block', hero: hero.slot, by: 'dragonshield', from }); return; }
  const ham = state.heroes.find(h => h.id === 'hamish');
  if (ham && !state.shield.wallUsed && (ham === hero || dist(ham.x, ham.y, hero.x, hero.y) === 1)) {
    state.shield.wallUsed = true;
    ev.push({ e: 'block', hero: hero.slot, by: 'shieldwall', from });
    return;
  }
  state.courage -= amount;
  state.stats.hurt += amount;
  ev.push({ e: 'hurt', hero: hero.slot, amount, courage: Math.max(0, state.courage), from });
  if (state.courage <= 0) {
    state.stats.tired++;
    state.courage = 5;
    ev.push({ e: 'tired', courage: 5 });
    pushMist(state, 1, ev, 'tired');
    afterMistRise(state, ev);
  }
}

function drawLuck(state) {
  if (!state.luck.deck.length) {
    state.luck.deck = shuffle(state, state.luck.discard);
    state.luck.discard = [];
  }
  const c = state.luck.deck.pop();
  state.luck.discard.push(c);
  if (c === 'x2' || c === 'miss') {
    state.luck.deck = shuffle(state, state.luck.deck.concat(state.luck.discard));
    state.luck.discard = [];
  }
  return c;
}

function luckDamage(base, card) {
  switch (card) {
    case 'miss': return 0;
    case 'x2': return base * 2;
    case '+1': return base + 1;
    case '+2': return base + 2;
    case '-1': return Math.max(1, base - 1);
    default: return base;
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
    ev.push({ e: walker ? 'pop' : 'defeat', uid: foe.uid, type: foe.type, x: foe.x, y: foe.y });
    if (sc.onFoeDefeated) sc.onFoeDefeated(state, foe, ev);
  }
}

function knockback(state, foe, fromX, fromY, n, ev) {
  const dx = Math.sign(foe.x - fromX), dy = Math.sign(foe.y - fromY);
  for (let i = 0; i < n; i++) {
    const nx = foe.x + dx, ny = foe.y + dy;
    if (!inBounds(nx, ny) || !canEnterTerrain(state, nx, ny, foe) || foeAt(state, nx, ny) || heroAt(state, nx, ny)) break;
    foe.x = nx; foe.y = ny;
    ev.push({ e: 'shove', uid: foe.uid, x: nx, y: ny });
  }
}

// ---------------------------------------------------------------- foes

function foePhase(state, ev) {
  const sc = scenarioOf(state);
  for (const f of state.foes) {
    if (f.hp <= 0) continue;
    f.age++;
    if (sc.foeTurn && sc.foeTurn(state, f, ev) === true) continue; // scenario handled it
    if (f.asleep || f.lurk) continue;
    const def = FOES[f.type];
    if (def.summonEvery && f.age % def.summonEvery === 0) {
      const s = addFoe(state, 'mistwalker', f.x, f.y, {}, ev);
      if (s && f.type === 'bogroot') { s.type = 'ogre'; s.hp = s.maxHp = FOES.ogre.hp; s.move = 2; s.hit = 2; }
      if (s) say(ev, def.says, f.type);
    }
    if (!state.shield.frozen && !state.shield.hidden && f.move > 0) foeMove(state, f, ev);
    if (state.shield.hidden) continue;
    // attack
    let target = null;
    if (f.ranged) {
      let best = Infinity;
      for (const h of state.heroes) { const d = dist(f.x, f.y, h.x, h.y); if (d <= f.ranged && d < best) { best = d; target = h; } }
    } else {
      target = state.heroes.find(h => dist(h.x, h.y, f.x, f.y) === 1) || null;
    }
    if (target) {
      let dmg = f.hit;
      const p = partnerOf(state, target);
      const apart = dist(p.x, p.y, target.x, target.y) > 2;
      if (target.id === 'isla' && apart) dmg += 1;
      if (state.flags.split && apart) dmg += 1;
      ev.push({ e: 'foeattack', uid: f.uid, hero: target.slot, ranged: !!f.ranged });
      hurtTeam(state, target, dmg, ev, f.uid);
      if (state.shield.prickles) damageFoe(state, f, 1, ev, 'prickles');
      if (state.phase === 'over') return;
    }
  }
  // tidy dead foes out after animations had a chance (keep list small)
  state.foes = state.foes.filter(f => f.hp > 0);
}

function foeMove(state, f, ev) {
  const goals = [];
  const targets = f.targets ? f.targets(state) : null;
  const heroes = state.heroes;
  if (targets) goals.push(...targets);
  else for (const h of heroes) goals.push([h.x, h.y]);
  const pass = (x, y) => canEnterTerrain(state, x, y, f) && (!foeAt(state, x, y) || (x === f.x && y === f.y));
  const passGoal = (x, y) => pass(x, y) || heroes.some(h => h.x === x && h.y === y);
  const field = distanceField(goals, passGoal);
  const path = [];
  for (let s = 0; s < f.move; s++) {
    if (!targets && heroes.some(h => dist(h.x, h.y, f.x, f.y) === 1)) break;
    const here = field[key(f.x, f.y)];
    if (here === 0) break;
    let best = null, bestD = here;
    for (const d of ORTHO) {
      const nx = f.x + DIRS[d][0], ny = f.y + DIRS[d][1];
      if (!inBounds(nx, ny)) continue;
      if (!canEnterTerrain(state, nx, ny, f) || foeAt(state, nx, ny) || heroAt(state, nx, ny)) continue;
      const dd = field[key(nx, ny)];
      if (dd < bestD) { bestD = dd; best = [nx, ny]; }
    }
    if (!best) break;
    f.x = best[0]; f.y = best[1];
    path.push(best);
  }
  if (path.length) ev.push({ e: 'foemove', uid: f.uid, path });
}

// ---------------------------------------------------------------- options (for UI and AI)

export function activeHero(state) { return state.heroes[state.active]; }

export function powerStatus(state, hero, power) {
  const p = POWERS[power];
  if (hero.acted) return { ok: false, why: 'You already did your action.' };
  if ((hero.cd[power] || 0) > 0) return { ok: false, why: power === 'firepuff' ? 'Ember is catching her breath.' : 'Needs a turn to recharge.' };
  if (power === 'firepuff') {
    if (state.ember === 'egg') return { ok: false, why: 'Ember has not hatched yet!' };
    const p2 = partnerOf(state, hero);
    if (state.mist >= 5 && dist(p2.x, p2.y, hero.x, hero.y) > 2) return { ok: false, why: 'Ember is sleepy in the Mist. Stand near your friend!' };
  }
  if (power === 'caber') {
    if (!adjacentFoes(state, hero).length) return { ok: false, why: 'Stand next to a foe to toss your caber.' };
  }
  if (power === 'rune') {
    if (!hero.runeCharged) return { ok: false, why: 'The rune needs a rest. Huddle or stand by a standing stone.' };
    if (state.courage >= state.maxCourage) return { ok: false, why: 'Courage is already full!' };
  }
  if (power === 'mapread' && !state.fog.some(Boolean)) return { ok: false, why: 'No fog to read here.' };
  if (power === 'unicorn' && (!state.campaign.unicorn || hero.unicornUsed)) return { ok: false, why: 'Sorcha is resting.' };
  return { ok: true, help: p.help };
}

export function heroPowers(state, hero) {
  const list = [];
  if (hero.id === 'rory') list.push('firepuff');
  if (hero.id === 'isla') { list.push('compass'); if (state.fog.some(Boolean)) list.push('mapread'); }
  if (hero.id === 'hamish') list.push('caber');
  if (hero.id === 'morag') { list.push('rune'); if (state.campaign.unicorn) list.push('unicorn'); }
  return list;
}

export function adjacentFoes(state, hero) {
  return state.foes.filter(f => f.hp > 0 && !f.untargetable && dist(f.x, f.y, hero.x, hero.y) === 1);
}

export function usableObjects(state, hero) {
  return state.objects.filter(o => !o.gone && o.use && (o.useRange != null ? dist(o.x, o.y, hero.x, hero.y) <= o.useRange : dist(o.x, o.y, hero.x, hero.y) <= 1)
    && (!o.canUse || o.canUse(state, hero)));
}

export function teamUpStatus(state) {
  const [a, b] = state.heroes;
  const t = teamUpFor(a.id, b.id);
  if (!t) return { ok: false, why: 'No team-up.' };
  if (state.phase !== 'hero' || state.active !== 0) return { ok: false, why: 'Team-Ups start on the first hero\'s turn.', t };
  if (a.acted) return { ok: false, why: 'You already did your action.', t };
  if (b.skip) return { ok: false, why: 'Your friend is busy this round.', t };
  if (state.teamCd > 0) return { ok: false, why: 'The Team Star is still filling up.', t };
  if (dist(a.x, a.y, b.x, b.y) !== 1) return { ok: false, why: 'Stand side by side to Team-Up!', t };
  return { ok: true, t };
}

export function canHighFive(state) {
  if (state.phase !== 'hero') return false;
  const h = activeHero(state), p = partnerOf(state, h);
  return state.highFived < state.round && dist(h.x, h.y, p.x, p.y) === 1;
}

export function options(state) {
  const h = activeHero(state);
  const o = { hero: h.slot, moves: [], attacks: [], powers: [], uses: [], teamup: teamUpStatus(state), highfive: canHighFive(state), cards: [] };
  if (state.phase !== 'hero') return o;
  if (!h.acted) {
    o.moves = [...reachable(state, h, h.steps).values()].filter(n => n.cost > 0);
    o.attacks = adjacentFoes(state, h).map(f => f.uid);
    o.powers = heroPowers(state, h).map(p => Object.assign({ power: p }, powerStatus(state, h, p)));
    o.uses = usableObjects(state, h).map(x => x.id);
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
    const want = q.answer[q.progress || 0];
    if (want[0] === a.x && want[1] === a.y) {
      q.progress = (q.progress || 0) + 1;
      ev.push({ e: 'questok', x: a.x, y: a.y, step: q.progress, of: q.answer.length });
      if (q.progress >= q.answer.length) {
        state.quest.done = true;
        state.phase = 'hero';
        if (sc.onQuestSolved) sc.onQuestSolved(state, ev);
        if (state.phase === 'hero') startTurn(state, 0, ev);
        else state.pendingTurn = true;
      }
    } else {
      state.stats.questMisses++;
      ev.push({ e: 'questmiss', x: a.x, y: a.y, hint: q.hint });
    }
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
    if (state.pendingTurn) { state.pendingTurn = false; startTurn(state, 0, ev); }
    else if (state.endAfterChoice && state.phase === 'hero') { state.endAfterChoice = false; endTurn(state, ev); }
    return ev;
  }

  if (state.phase !== 'hero') return ev;
  const h = activeHero(state);

  switch (a.t) {
    case 'move': {
      if (h.acted) return ev;
      const r = reachable(state, h, h.steps).get(key(a.x, a.y));
      if (!r || r.cost === 0) return ev;
      h.steps -= r.cost;
      h.x = a.x; h.y = a.y; h.moved = true;
      ev.push({ e: 'move', hero: h.slot, path: r.path });
      revealAround(state, h, 1, ev);
      if (sc.onEnter) sc.onEnter(state, h, ev);
      break;
    }
    case 'attack': {
      const f = state.foes.find(x => x.uid === a.uid && x.hp > 0);
      if (!f || h.acted || dist(f.x, f.y, h.x, h.y) !== 1) return ev;
      heroAttack(state, h, f, h.attack, ev, 'attack');
      h.acted = true;
      break;
    }
    case 'power': {
      const st = powerStatus(state, h, a.power);
      if (!st.ok || !heroPowers(state, h).includes(a.power)) return ev;
      if (!usePower(state, h, a, ev)) return ev;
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
    case 'huddle': {
      if (h.acted) return ev;
      heal(state, 2, ev, 'huddle');
      if (h.id === 'morag' && !h.runeCharged) { h.runeCharged = true; ev.push({ e: 'recharge', hero: h.slot, why: 'rest' }); }
      ev.push({ e: 'huddle', hero: h.slot });
      h.acted = true;
      break;
    }
    case 'highfive': {
      if (!canHighFive(state)) return ev;
      state.highFived = state.round;
      state.stats.highfives++;
      ev.push({ e: 'highfive', hero: h.slot });
      heal(state, 1, ev, 'highfive');
      return ev;
    }
    case 'card': {
      const c = state.cards.find(x => x.id === a.id && !x.used);
      if (!c) return ev;
      c.used = true;
      ev.push({ e: 'card', id: c.id });
      playCard(state, h, c.id, ev);
      checkWin(state, ev);
      return ev;
    }
    case 'teamup': {
      const st = teamUpStatus(state);
      if (!st.ok) return ev;
      if (!doTeamUp(state, st.t, a, ev)) return ev;
      state.teamCd = TEAM_COOLDOWN + 1; // +1 because the round end ticks it once
      state.stats.teamups++;
      if (checkWin(state, ev)) return ev;
      state.heroes[0].acted = true; state.heroes[1].acted = true;
      roundEnd(state, ev);
      return ev;
    }
    case 'end': {
      h.acted = true;
      break;
    }
    default: return ev;
  }
  if (checkWin(state, ev)) return ev;
  if (state.phase === 'choice') {
    // a scenario asked a question mid-turn; finish the turn after the answer if the hero acted
    if (h.acted) state.endAfterChoice = true;
    return ev;
  }
  if (h.acted) endTurn(state, ev);
  return ev;
}

// After a mid-turn choice resolves, the UI calls this to continue.
export function continueAfterChoice(state) {
  const ev = [];
  if (state.endAfterChoice && state.phase === 'hero') { state.endAfterChoice = false; endTurn(state, ev); }
  return ev;
}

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

function heroAttack(state, h, f, base, ev, src) {
  const card = drawLuck(state);
  state.stats.attacks++;
  if (card === 'x2') state.stats.sparks++;
  if (card === 'miss') state.stats.whoops++;
  const dmg = luckDamage(base, card);
  ev.push({ e: 'attack', hero: h.slot, uid: f.uid, card, dmg, src });
  if (dmg > 0) damageFoe(state, f, dmg, ev, src);
  else ev.push({ e: 'whoops', uid: f.uid });
  return dmg;
}

function usePower(state, h, a, ev) {
  const sc = scenarioOf(state);
  switch (a.power) {
    case 'firepuff': {
      if (!ORTHO.includes(a.dir)) return false;
      const em = EMBER[state.ember];
      const len = em.puffLen + h.powerUp;
      const tiles = lineTiles(state, h.x, h.y, a.dir, len);
      ev.push({ e: 'firepuff', hero: h.slot, dir: a.dir, tiles });
      for (const [x, y] of tiles) {
        if (state.fog[key(x, y)]) { state.fog[key(x, y)] = false; ev.push({ e: 'unfog', x, y }); }
        const f = foeAt(state, x, y);
        if (f && !f.untargetable) damageFoe(state, f, em.puffDmg, ev, 'fire');
      }
      wakeUncovered(state, ev);
      if (sc.onFire) sc.onFire(state, h, tiles, ev);
      h.cd.firepuff = POWERS.firepuff.cooldown;
      return true;
    }
    case 'compass': {
      if (!ORTHO.includes(a.dir)) return false;
      const n = 2 + h.powerUp;
      ev.push({ e: 'compass', hero: h.slot, dir: a.dir });
      const [dx, dy] = DIRS[a.dir];
      // move the hero further along the direction first so they don't block each other
      const order = [...state.heroes].sort((p, q) => (q.x * dx + q.y * dy) - (p.x * dx + p.y * dy));
      for (const hero of order) {
        const path = [];
        for (let i = 0; i < n; i++) {
          const nx = hero.x + dx, ny = hero.y + dy;
          if (!inBounds(nx, ny) || !canEnterTerrain(state, nx, ny, hero) || foeAt(state, nx, ny) || heroAt(state, nx, ny)) break;
          hero.x = nx; hero.y = ny; path.push([nx, ny]);
        }
        if (path.length) { ev.push({ e: 'move', hero: hero.slot, path, slide: true }); revealAround(state, hero, 1, ev); if (sc.onEnter) sc.onEnter(state, hero, ev); }
      }
      h.cd.compass = POWERS.compass.cooldown;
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
    case 'caber': {
      const f = state.foes.find(x => x.uid === a.uid && x.hp > 0);
      if (!f || dist(f.x, f.y, h.x, h.y) !== 1) return false;
      ev.push({ e: 'caber', hero: h.slot, uid: f.uid });
      heroAttack(state, h, f, h.attack, ev, 'caber');
      if (f.hp > 0 && !f.heavy) knockback(state, f, h.x, h.y, 2 + h.powerUp, ev);
      h.cd.caber = POWERS.caber.cooldown;
      return true;
    }
    case 'rune': {
      ev.push({ e: 'rune', hero: h.slot });
      heal(state, 3 + h.powerUp, ev, 'rune');
      h.runeCharged = state.campaign.tokens.includes('stoneshard');
      return true;
    }
    case 'unicorn': {
      const target = state.heroes[a.who ?? h.slot];
      if (!target || a.x == null) return false;
      if (dist(target.x, target.y, a.x, a.y) > 5 || !inBounds(a.x, a.y)) return false;
      const t = terrainAt(state, a.x, a.y);
      if (BLOCKING.has(t) || foeAt(state, a.x, a.y) || heroAt(state, a.x, a.y)) return false;
      ev.push({ e: 'unicorn', hero: target.slot, from: [target.x, target.y], to: [a.x, a.y] });
      target.x = a.x; target.y = a.y;
      heal(state, 1, ev, 'unicorn');
      h.unicornUsed = true;
      if (sc.onEnter) sc.onEnter(state, target, ev);
      return true;
    }
  }
  return false;
}

function doTeamUp(state, t, a, ev) {
  const sc = scenarioOf(state);
  const [a0, a1] = state.heroes;
  const byId = id => state.heroes.find(h => h.id === id);
  switch (t.id) {
    case 'caber_flame': {
      if (!ORTHO.includes(a.dir)) return false;
      const ham = byId('hamish');
      const tiles = lineTiles(state, ham.x, ham.y, a.dir, 5);
      ev.push({ e: 'teamup', id: t.id, dir: a.dir, tiles, from: [ham.x, ham.y] });
      for (const [x, y] of tiles) {
        const f = foeAt(state, x, y);
        if (f && !f.untargetable) { damageFoe(state, f, 3, ev, 'teamup'); if (f.hp > 0 && !f.heavy) knockback(state, f, ham.x, ham.y, 1, ev); }
        if (state.fog[key(x, y)]) { state.fog[key(x, y)] = false; ev.push({ e: 'unfog', x, y }); }
      }
      if (sc.onFire) sc.onFire(state, byId('rory'), tiles, ev);
      return true;
    }
    case 'star_path': {
      if (a.x == null) return false;
      const mor = byId('morag'), isl = byId('isla');
      if (dist(mor.x, mor.y, a.x, a.y) > 6) return false;
      if (!canEnterTerrain(state, a.x, a.y, mor) || foeAt(state, a.x, a.y) || state.fog[key(a.x, a.y)]) return false;
      const occ = heroAt(state, a.x, a.y);
      const tmp = [mor.x, mor.y];
      mor.x = -9; mor.y = -9; isl.x = -9; isl.y = -9; // lift both
      if (occ) { /* landing on yourself is fine: both lifted */ }
      const land2 = freeSpotNear(state, a.x, a.y) && (() => {
        for (const d of ORTHO) { const nx = a.x + DIRS[d][0], ny = a.y + DIRS[d][1]; if (inBounds(nx, ny) && canEnterTerrain(state, nx, ny, isl) && !foeAt(state, nx, ny)) return [nx, ny]; }
        return null;
      })();
      if (!land2) { mor.x = tmp[0]; mor.y = tmp[1]; return false; }
      mor.x = a.x; mor.y = a.y; isl.x = land2[0]; isl.y = land2[1];
      ev.push({ e: 'teamup', id: t.id, to: [[mor.slot, a.x, a.y], [isl.slot, land2[0], land2[1]]] });
      heal(state, 2, ev, 'teamup');
      mor.runeCharged = true;
      if (sc.onEnter) { sc.onEnter(state, mor, ev); sc.onEnter(state, isl, ev); }
      return true;
    }
    case 'dragon_shield': {
      ev.push({ e: 'teamup', id: t.id });
      state.shield.dragon = true;
      const hit = new Set();
      for (const h of state.heroes) for (const f of adjacentFoes(state, h)) hit.add(f);
      for (const f of hit) damageFoe(state, f, 1, ev, 'teamup');
      pushMist(state, -1, ev, 'teamup');
      return true;
    }
    case 'trailblazer': {
      if (!ORTHO.includes(a.dir)) return false;
      const ham = byId('hamish');
      const [dx, dy] = DIRS[a.dir];
      const tiles = [];
      for (let i = 1; i <= 3; i++) {
        const x = ham.x + dx * i, y = ham.y + dy * i;
        if (!inBounds(x, y)) break;
        tiles.push([x, y]);
        const tt = terrainAt(state, x, y);
        if (tt === 'wall' || tt === 'crag' || tt === 'tree') { state.tiles[key(x, y)] = 'cobble'; ev.push({ e: 'smash', x, y }); }
        const f = foeAt(state, x, y);
        if (f && !f.untargetable) damageFoe(state, f, 2, ev, 'teamup');
        if (state.fog[key(x, y)]) { state.fog[key(x, y)] = false; ev.push({ e: 'unfog', x, y }); }
      }
      ev.push({ e: 'teamup', id: t.id, dir: a.dir, tiles });
      if (sc.onSmash) sc.onSmash(state, tiles, ev);
      // both charge up to 3 along the cleared line
      const order = [...state.heroes].sort((p, q) => (q.x * dx + q.y * dy) - (p.x * dx + p.y * dy));
      for (const hero of order) {
        const path = [];
        for (let i = 0; i < 3; i++) {
          const nx = hero.x + dx, ny = hero.y + dy;
          if (!inBounds(nx, ny) || !canEnterTerrain(state, nx, ny, hero) || foeAt(state, nx, ny) || heroAt(state, nx, ny)) break;
          hero.x = nx; hero.y = ny; path.push([nx, ny]);
        }
        if (path.length) { ev.push({ e: 'move', hero: hero.slot, path, slide: true }); if (sc.onEnter) sc.onEnter(state, hero, ev); }
      }
      return true;
    }
  }
  return false;
}

function playCard(state, h, id, ev) {
  switch (id) {
    case 'ember': pushMist(state, -1, ev, 'card'); break;
    case 'bramble': for (const hero of state.heroes) for (const f of adjacentFoes(state, hero)) if (!f.heavy) knockback(state, f, hero.x, hero.y, 1, ev); break;
    case 'thistle': state.shield.prickles = true; break;
    case 'corrie': state.shield.hidden = true; break;
    case 'frost': state.shield.frozen = true; break;
    case 'puffer':
      for (const hero of state.heroes) for (const f of state.foes) if (f.hp > 0 && !f.heavy && cheb(f.x, f.y, hero.x, hero.y) <= 2) knockback(state, f, hero.x, hero.y, 2, ev);
      break;
    case 'selkie': heal(state, 2, ev, 'card'); for (const hero of state.heroes) hero.swims = true; break;
    case 'granite': state.shield.frozen = true; break;
    case 'ailsa': heal(state, 4, ev, 'card'); pushMist(state, -1, ev, 'card'); break;
    case 'stonewing': for (const hero of state.heroes) { hero.cd = {}; hero.runeCharged = true; } state.teamCd = 0; break;
  }
}

export function goalOf(state) { return scenarioOf(state).goal(state); }
export function scenarioDef(state) { return scenarioOf(state); }
export { coordName };
