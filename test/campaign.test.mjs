import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame, apply, SCENARIOS } from '../src/engine/index.js';
import { key } from '../src/engine/grid.js';
import { newProgress, available, applyOutcome, campaignFor, travelDirection, typicalCampaign } from '../src/engine/campaign.js';
import { runScenario } from '../sim/simulate.mjs';

test('scenarios go in number order, one at a time', () => {
  const p = newProgress();
  for (let id = 1; id <= 12; id++) { assert.deepEqual(available(p), [id]); p.done[id] = 'full'; }
  assert.deepEqual(available(p), []);
});

test('finishing a pair scenario first hands a helper token to the other', () => {
  const p = newProgress(); p.done[1] = 'full';
  const res = applyOutcome(p, SCENARIOS[2], { outcome: { result: 'full', hearts: 12, maxHearts: 17 }, flags: {}, stickers: [], friendsMade: [] });
  assert.equal(res.token.id, 'riverpebble');
  assert.deepEqual(campaignFor(p, 3).tokens, ['riverpebble']);
  assert.equal(res.medal, 'gold');
  assert.ok(p.cards.includes('bramble'));
});

test('retreat raises world mist but does not complete the scenario', () => {
  const p = newProgress();
  applyOutcome(p, SCENARIOS[1], { outcome: { result: 'retreat' } });
  assert.equal(p.worldMist, 1);
  assert.ok(!p.done[1]);
});

test('travel directions point the right way across Scotland', () => {
  assert.equal(travelDirection(1, 2), 'W');       // Edinburgh -> Stirling
  assert.match(travelDirection(4, 5), /N/);       // Glencoe -> Ben Nevis
});

test('stirling: stepping-stone quest turns the stones to ford', () => {
  const s = createGame({ scenario: SCENARIOS[2], heroes: [{ id: 'rory' }, { id: 'hamish' }], seed: 3, campaign: typicalCampaign(2) });
  for (const [x, y] of s.quest.answer) apply(s, { t: 'quest', x, y });
  assert.equal(s.tiles[key(6, 3)], 'ford');
  assert.equal(s.tiles[key(4, 5)], 'ford');
});

for (const id of [2, 3, 4, 5, 6, 7, 8, 9, 10]) {
  test(`scenario ${id} stays near its target win rate`, () => {
    const sc = SCENARIOS[id];
    const r = runScenario(sc, 400);
    assert.ok(Math.abs(r.win - sc.target) <= 0.06, `win ${r.win} vs ${sc.target}`);
  });
}
