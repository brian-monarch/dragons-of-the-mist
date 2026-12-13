import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame, apply, chooseAction, SCENARIOS, reachable, clone, previewFollowers } from '../src/engine/index.js';
import { runScenario } from '../sim/simulate.mjs';

const mk = (pair = ['rory', 'hamish'], seed = 42, initiative) =>
  createGame({ scenario: SCENARIOS[1], heroes: [{ id: pair[0] }, { id: pair[1] }], seed, initiative });

test('map quest accepts the right squares and hints on wrong ones', () => {
  const s = mk();
  assert.equal(s.phase, 'quest');
  const miss = apply(s, { t: 'quest', x: 0, y: 0 });
  assert.equal(miss[0].e, 'questmiss');
  apply(s, { t: 'quest', x: 4, y: 3 });
  assert.equal(s.phase, 'choice');
});

test('guards choice skips the grown-up hero first turn', () => {
  const s = mk(undefined, 42, null);
  apply(s, { t: 'quest', x: 4, y: 3 });
  apply(s, { t: 'choose', option: 'wake' });
  assert.equal(s.active, 0);
  apply(s, { t: 'end' });
  assert.equal(s.round, 2, 'grown-up turn was skipped, round advanced');
});

test('hamish moves 2, rory moves 3', () => {
  const s = mk();
  apply(s, { t: 'quest', x: 4, y: 3 }); apply(s, { t: 'choose', option: 'run' });
  const r = [...reachable(s, s.heroes[0], 3).values()];
  assert.ok(r.some(n => n.cost === 3));
  assert.ok([...reachable(s, s.heroes[1], 2).values()].every(n => n.cost <= 2));
});

test('same seed replays identically', () => {
  const play = () => { const s = mk(['isla', 'morag'], 99); const bot = { s: 5 }; let g = 0; while (s.phase !== 'over' && g++ < 999) apply(s, chooseAction(s, { bot })); return JSON.stringify(s.outcome); };
  assert.equal(play(), play());
});

test('clone gives an independent copy (undo)', () => {
  const s = mk(); const c = clone(s); c.heroes[0].hearts = 1; assert.equal(s.heroes[0].hearts, 7);
});

test('scenario 1 is a gentle tutorial (>=95% wins)', () => {
  const r = runScenario(SCENARIOS[1], 400);
  assert.ok(r.win >= 0.95, 'win rate ' + r.win);
});

test('turn flow: fastest hero first, move once, then action, then roll', async () => {
  const s = createGame({ scenario: SCENARIOS[1], heroes: [{ id: 'rory' }, { id: 'hamish' }], seed: 5 });
  apply(s, { t: 'quest', x: 4, y: 3 }); apply(s, { t: 'choose', option: 'run' });
  assert.equal(s.active, 0, 'Rory (speed 3) goes before Hamish (speed 1)');
  const h = s.heroes[0];
  assert.equal(h.stage, 'move');
  const { options } = await import('../src/engine/index.js');
  const m = options(s).moves[0];
  apply(s, { t: 'move', x: m.x, y: m.y });
  assert.equal(h.stage, 'action');
  assert.equal(options(s).moves.length, 0, 'only one move per turn');
  apply(s, { t: 'end' });
  assert.equal(s.active, 1);
});

test('element wheel: 2 gold, 1 gold, 1 black, 2 black (Brian, Dec 13)', async () => {
  const { ELEMENTS, matchup, hardMatchup, clashWhy, dicePool } = await import('../src/engine/index.js');
  for (const a of ELEMENTS) {
    const r = ELEMENTS.filter(b => b !== a).map(b => matchup(a, b)).sort().join(',');
    assert.equal(r, '-1,-2,1,2', a);
    const h = ELEMENTS.filter(b => b !== a).map(b => hardMatchup(a, b)).sort().join(',');
    assert.equal(h, '-1,0,0,1', a);
    for (const b of ELEMENTS) { assert.equal(matchup(a, b) + matchup(b, a), 0); if (a !== b) assert.ok(clashWhy(a, b)); }
  }
  // Brian's example: Fire gets 2 gold vs Ice, 1 gold vs Wind, 1 black vs Earth, 2 black vs Water
  const hero = {};
  const pool = def => { const p = dicePool(hero, 5, matchup('fire', def)); return [p.gold, p.black]; };
  assert.deepEqual(pool('ice'), [2, 0]);
  assert.deepEqual(pool('wind'), [1, 0]);
  assert.deepEqual(pool('earth'), [0, 1]);
  assert.deepEqual(pool('water'), [0, 2]);
  assert.deepEqual(pool('fire'), [0, 0]);
});

// the Mist Die: creatures first, in the middle or last; Dash jumps a hero to the front
test('mist die orders the round and dash jumps ahead of the creatures', () => {
  let seen = new Set();
  for (let seed = 1; seed < 60; seed++) {
    const s = mk(['rory', 'hamish'], seed);
    apply(s, { t: 'quest', x: 4, y: 3 }); apply(s, { t: 'choose', option: 'run' });
    seen.add(s.mistRoll);
    if (s.mistRoll === 2) { assert.equal(s.phase, 'hero'); assert.equal(s.seq[s.seq.length - 1].f != null, true, 'creatures last'); continue; }
    assert.equal(s.phase, 'dash');
    if (s.mistRoll === 1) assert.deepEqual(s.picks, [false, null], 'only the grown-up is asked when creatures go in the middle');
    for (const slot of [0, 1]) if (s.picks[slot] === null) apply(s, { t: 'dash', slot, yes: slot === 1 });
    assert.equal(s.heroes[1].dash, 0, 'Hamish spent his one Dash token');
    assert.equal(s.seq[0].h, 1, 'the grown-up dashed to the front');
  }
  assert.equal(seen.size, 3, 'all three Mist Die faces come up');
});

// One thing per square (Dec 2026): after every move in every scenario, no hero, Mist creature or standing object
// shares a square with another one. Only a chest, a mark on the ground or a doorway may.
test('nobody ever shares a square (chests and ground marks aside)', async () => {
  const { SCENARIO_LIST, typicalCampaign, isSolid, KID_HEROES, GROWN_HEROES } = await import('../src/engine/index.js');
  const pairs = KID_HEROES.flatMap(k => GROWN_HEROES.map(g => [k, g]));
  for (const sc of SCENARIO_LIST) {
    for (let i = 0; i < 12; i++) {
      const pair = pairs[(i * 5) % pairs.length];
      const s = createGame({ scenario: sc, heroes: [{ id: pair[0] }, { id: pair[1] }], seed: 77 + i, campaign: typicalCampaign(sc.id) });
      const bot = { s: i + 1 };
      for (let n = 0; s.phase !== 'over' && n < 2000; n++) {
        apply(s, chooseAction(s, { bot, mistake: 0.12 }));
        if (s.phase === 'quest') continue;
        const seen = new Map();
        const put = (x, y, who) => { const k = x + ',' + y; assert.ok(!seen.has(k), `s${sc.id} seed ${77 + i}: ${who} and ${seen.get(k)} share ${k}`); seen.set(k, who); };
        for (const h of s.heroes) put(h.x, h.y, 'hero ' + h.id);
        for (const f of s.foes) if (f.hp > 0) put(f.x, f.y, 'foe ' + f.type);
        for (const o of s.objects) if (isSolid(s, o)) put(o.x, o.y, 'object ' + o.type);
      }
    }
  }
});

// Friends step aside (Brian, Dec 8 2026): a hero walks past a villager, dragon or unicorn but never stops on them;
// rocks and Mist creatures still block.
test('heroes walk past friendly characters but not through obstacles or foes', () => {
  const s = mk();
  const h = s.heroes[0];
  s.foes = []; s.objects = [];
  s.heroes[1].x = 6; s.heroes[1].y = 8;
  h.x = 2; h.y = 3;
  s.objects.push({ id: 900, type: 'lost', x: 2, y: 4 });
  let r = reachable(s, h, 2);
  assert.ok(!r.has(2 + 4 * 7), 'never stops on the villager');
  assert.ok(r.has(2 + 5 * 7), 'walks past the villager');
  s.objects[0].type = 'knot';
  r = reachable(s, h, 2);
  assert.ok(!r.has(2 + 5 * 7) || r.get(2 + 5 * 7).cost > 2, 'a knot blocks the straight path');
});

// Glencoe villagers (Brian, Dec 8): once found, they walk the same 3 squares toward the way out at the end of every
// round (never after a single hero's turn), step past heroes but never stop on one, never wander backwards, and a
// Mist creature next to one scares them still unless a hero is beside them.
test('Glencoe villagers walk 3 squares a round, sensibly', () => {
  const sc = SCENARIOS[4];
  const s = createGame({ scenario: sc, heroes: [{ id: 'rory' }, { id: 'hamish' }], seed: 5 });
  s.fog = {}; s.foes = [];
  const v = s.objects.find(o => o.type === 'lost' && o.x === 6 && o.y === 2); // G3
  v.x = 4; v.y = 2; // E3
  for (const o of s.objects) if (o.type === 'lost' && o !== v) o.gone = o.saved = true;
  v.found = true; v.leader = 0;
  s.heroes[0].x = 0; s.heroes[0].y = 0; s.heroes[1].x = 1; s.heroes[1].y = 0;
  const ev = [];
  sc.onTurnEnd(s, s.heroes[0], ev);
  assert.deepEqual([v.x, v.y], [4, 2], 'no walking after a single hero turn');
  sc.onRoundEnd(s, ev);
  assert.deepEqual([v.x, v.y], [4, 5], 'walks exactly 3 squares north toward F9');
  // a hero standing in the way: the villager steps past but doesn't stop on them
  s.heroes[0].x = 4; s.heroes[0].y = 6;
  sc.onRoundEnd(s, ev);
  assert.ok(!(v.x === 4 && v.y === 6), 'never stops on a hero');
  assert.ok(v.saved, 'walked past the hero to the way out');
  // scared: a Mistwalker next to a villager freezes them, unless a hero stands beside
  const s2 = createGame({ scenario: sc, heroes: [{ id: 'rory' }, { id: 'hamish' }], seed: 5 });
  s2.fog = {}; s2.foes = [];
  const w = s2.objects.find(o => o.type === 'lost' && o.x === 6 && o.y === 2);
  w.x = 4; w.y = 3;
  for (const o of s2.objects) if (o.type === 'lost' && o !== w) o.gone = o.saved = true;
  w.found = true;
  s2.heroes[0].x = 0; s2.heroes[0].y = 0; s2.heroes[1].x = 1; s2.heroes[1].y = 0;
  s2.foes.push({ uid: 99, type: 'mistwalker', x: 3, y: 3, hp: 2, maxHp: 2, move: 1, dice: 1, el: 'wind' });
  sc.onRoundEnd(s2, []);
  assert.ok(w.scared, 'scared still');
  s2.heroes[0].x = 5; s2.heroes[0].y = 3;
  sc.onRoundEnd(s2, []);
  assert.ok(!w.scared && w.y > 3, 'brave with a hero beside them');
});

// Cairngorms babies (Brian, Dec 11): a baby follows the hero who walks next to it; right after that hero's turn it
// waddles the whole way to a free square beside them (never during the other hero's turn), the board preview shows
// exactly that walk, and a Mist creature in every way leaves it waiting where it is.
test('Cairngorms babies follow their hero the same way every time', () => {
  const sc = SCENARIOS[9];
  const s = createGame({ scenario: sc, heroes: [{ id: 'rory' }, { id: 'hamish' }], seed: 5 });
  s.fog = {}; s.foes = []; s.phase = 'hero'; s.twisted = true;
  for (const o of s.objects) if (o.type === 'egg') o.gone = true;
  const b = { id: 900, type: 'baby', x: 0, y: 2, leader: null, block: false };
  s.objects.push(b);
  const [rory, hamish] = s.heroes;
  rory.x = 1; rory.y = 2; hamish.x = 6; hamish.y = 8;
  sc.onEnter(s, rory, []);
  assert.equal(b.leader, 0, 'walking next to a baby makes it follow you');
  rory.x = 5; rory.y = 2; s.active = 0;
  const pv = previewFollowers(s);
  assert.equal(pv.length, 1);
  sc.onTurnEnd(s, hamish, []);
  assert.deepEqual([b.x, b.y], [0, 2], 'no walking after the other hero\'s turn');
  sc.onTurnEnd(s, rory, []);
  assert.deepEqual([b.x, b.y], [4, 2], 'waddles the whole way to the square beside its hero');
  assert.deepEqual(pv[0].path[pv[0].path.length - 1], [4, 2], 'the preview showed exactly that');
  sc.onTurnEnd(s, rory, []);
  assert.deepEqual([b.x, b.y], [4, 2], 'already beside its hero: stays put');
  // walled in by Mist creatures: it waits
  s.foes.push({ uid: 98, type: 'mistwalker', x: 4, y: 1, hp: 2, maxHp: 2 }, { uid: 99, type: 'mistwalker', x: 4, y: 3, hp: 2, maxHp: 2 }, { uid: 97, type: 'mistwalker', x: 3, y: 2, hp: 2, maxHp: 2 }, { uid: 96, type: 'mistwalker', x: 5, y: 2, hp: 2, maxHp: 2 });
  rory.x = 6; rory.y = 6;
  sc.onTurnEnd(s, rory, []);
  assert.deepEqual([b.x, b.y], [4, 2], 'no way through the Mist creatures: waits');
  assert.ok(b.stuck);
});

// Glencoe twist (Brian, Dec 11): he won before the stag came, so the waterfall path never opened. The twist now
// always fires by the end of round 3, even with the Mist pushed back, and saving all 3 villagers only wins after it.
test('Glencoe twist always comes by round 3, and the win waits for it', () => {
  const sc = SCENARIOS[4];
  const s = createGame({ scenario: sc, heroes: [{ id: 'rory' }, { id: 'hamish' }], seed: 7, campaign: { mistStart: -1, helper: true } });
  assert.equal(s.mist, -1);
  const bot = { s: 99 };
  for (let g = 0; g < 2000 && s.phase !== 'over' && s.round < 4; g++) {
    const a = chooseAction(s, { bot, mistake: 0 });
    const before = JSON.stringify([s.phase, s.active, s.round, s.heroes.map(h => [h.x, h.y, h.acted, h.moved])]);
    const evs = apply(s, a);
    if (!evs.length && before === JSON.stringify([s.phase, s.active, s.round, s.heroes.map(h => [h.x, h.y, h.acted, h.moved])]) && !['highfive', 'card', 'quest', 'choose'].includes(a.t)) apply(s, { t: 'end' });
  }
  assert.ok(s.round >= 4 && s.mist < 3, 'mist was still low going into round 4');
  assert.ok(s.twisted, 'twist fired by the end of round 3 anyway');
  assert.ok(s.foes.some(f => f.type === 'stag'), 'the stag is on the board');
  const t = createGame({ scenario: sc, heroes: [{ id: 'rory' }, { id: 'hamish' }], seed: 7 });
  t.flags.saved = 3;
  assert.equal(sc.checkWin(t), false, 'no win before the twist');
  t.twisted = true;
  assert.equal(sc.checkWin(t), true);
});
