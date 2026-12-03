import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame, apply, chooseAction, SCENARIOS, reachable, clone } from '../src/engine/index.js';
import { runScenario } from '../sim/simulate.mjs';

const mk = (pair = ['rory', 'hamish'], seed = 42) =>
  createGame({ scenario: SCENARIOS[1], heroes: [{ id: pair[0] }, { id: pair[1] }], seed });

test('map quest accepts the right squares and hints on wrong ones', () => {
  const s = mk();
  assert.equal(s.phase, 'quest');
  const miss = apply(s, { t: 'quest', x: 0, y: 0 });
  assert.equal(miss[0].e, 'questmiss');
  apply(s, { t: 'quest', x: 2, y: 3 });
  apply(s, { t: 'quest', x: 4, y: 3 });
  assert.equal(s.phase, 'choice');
});

test('guards choice skips the grown-up hero first turn', () => {
  const s = mk();
  apply(s, { t: 'quest', x: 2, y: 3 }); apply(s, { t: 'quest', x: 4, y: 3 });
  apply(s, { t: 'choose', option: 'wake' });
  assert.equal(s.active, 0);
  apply(s, { t: 'end' });
  assert.equal(s.round, 2, 'grown-up turn was skipped, round advanced');
});

test('hamish moves 2, rory moves 3', () => {
  const s = mk();
  apply(s, { t: 'quest', x: 2, y: 3 }); apply(s, { t: 'quest', x: 4, y: 3 }); apply(s, { t: 'choose', option: 'run' });
  const r = [...reachable(s, s.heroes[0], 3).values()];
  assert.ok(r.some(n => n.cost === 3));
  assert.ok([...reachable(s, s.heroes[1], 2).values()].every(n => n.cost <= 2));
});

test('same seed replays identically', () => {
  const play = () => { const s = mk(['isla', 'morag'], 99); const bot = { s: 5 }; let g = 0; while (s.phase !== 'over' && g++ < 999) apply(s, chooseAction(s, { bot })); return JSON.stringify(s.outcome); };
  assert.equal(play(), play());
});

test('clone gives an independent copy (undo)', () => {
  const s = mk(); const c = clone(s); c.courage = 1; assert.equal(s.courage, 10);
});

test('scenario 1 is a gentle tutorial (>=95% wins)', () => {
  const r = runScenario(SCENARIOS[1], 400);
  assert.ok(r.win >= 0.95, 'win rate ' + r.win);
});
