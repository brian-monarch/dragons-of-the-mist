// The practice game must play out the same way for every pair of heroes: the coach's script depends on it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, apply, options, activeHero, finishSquares, bestElement, PRACTICE_GAME, PRACTICE, KID_HEROES, GROWN_HEROES, SCENARIO_LIST } from '../src/engine/index.js';

export function playPractice(pair) {
  const st = createGame({ scenario: PRACTICE_GAME, heroes: pair.map(id => ({ id })), seed: 7, campaign: { ember: 'hatchling', cards: ['ember'] } });
  const log = [];
  const step = (a, why) => { const ev = apply(st, a); assert.ok(ev.length, `${pair}: ${why} did nothing`); log.push(...ev); return ev; };
  assert.equal(st.phase, 'hero'); assert.equal(st.active, 0); assert.equal(st.mistRoll, 2);
  // round 1, young hero: walk next to Mistwalker 1 and bonk it
  step({ t: 'move', x: PRACTICE.walkTo[0], y: PRACTICE.walkTo[1] }, 'kid move');
  const f1 = st.foes[0];
  assert.ok(options(st).attacks.includes(f1.uid), 'foe 1 in reach');
  step({ t: 'attack', uid: f1.uid, el: bestElement(st, activeHero(st), f1) }, 'kid aim');
  step({ t: 'roll' }, 'kid throw');
  assert.equal(f1.hp <= 0 || !st.foes.includes(f1), true, `${pair}: foe 1 popped`);
  // grown-up: walk onto the chest, then Done
  assert.equal(st.active, 1);
  step({ t: 'move', x: PRACTICE.chest[0], y: PRACTICE.chest[1] }, 'grown move');
  assert.equal(st.found.length, 1, 'chest opened');
  const kidHearts = st.heroes[0].hearts;
  step({ t: 'end' }, 'grown done');
  // creatures: Mistwalker 2 walks up and bumps the young hero; round 2 starts with the young hero, next to it
  assert.equal(st.round, 2); assert.equal(st.phase, 'hero'); assert.equal(st.active, 0);
  assert.equal(st.heroes[0].hearts, kidHearts - 1, `${pair}: kid lost 1 heart`);
  assert.equal(st.mist, 1);
  const f2 = st.foes.find(f => f.hp > 0);
  assert.ok(options(st).attacks.includes(f2.uid), `${pair}: foe 2 next to the kid`);
  step({ t: 'card', id: 'ember' }, 'card');
  step({ t: 'attack', uid: f2.uid, el: bestElement(st, activeHero(st), f2) }, 'kid aim 2');
  step({ t: 'roll' }, 'kid throw 2');
  assert.ok(!st.foes.some(f => f.hp > 0), `${pair}: foe 2 popped`);
  assert.equal(st.active, 1);
  assert.deepEqual(finishSquares(st), [PRACTICE.finish]);
  step({ t: 'move', x: PRACTICE.finish[0], y: PRACTICE.finish[1] }, 'grown to gold');
  assert.equal(st.phase, 'over'); assert.equal(st.outcome.result, 'full');
  return { st, log };
}

test('practice game plays the same for all 16 hero pairs', () => {
  for (const k of KID_HEROES) for (const g of GROWN_HEROES) playPractice([k, g]);
});

test('practice game stays out of the campaign', () => {
  assert.ok(!SCENARIO_LIST.includes(PRACTICE_GAME));
});
