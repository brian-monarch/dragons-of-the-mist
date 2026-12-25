import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame, apply, SCENARIOS } from '../src/engine/index.js';
import { key } from '../src/engine/grid.js';
import { newProgress, available, applyOutcome, campaignFor, travelDirection, typicalCampaign, autoPack, validPack, applyBadge, owedUpgrades, helperWaiting, fixUpgrades } from '../src/engine/campaign.js';
import { scoreFor, BADGES } from '../src/engine/record.js';
import { runScenario } from '../sim/simulate.mjs';

test('scenarios go in number order, one at a time', () => {
  const p = newProgress();
  for (let id = 1; id <= 12; id++) { assert.deepEqual(available(p), [id]); p.done[id] = 'full'; }
  assert.deepEqual(available(p), []);
});

test('finishing a pair scenario first hands a helper token to the other', () => {
  const p = newProgress(); p.done[1] = 'full';
  const res = applyOutcome(p, SCENARIOS[2], fakeWin(2));
  assert.equal(res.token.id, 'riverpebble');
  assert.deepEqual(campaignFor(p, 3).tokens, ['riverpebble']);
  assert.ok(['bronze', 'silver', 'gold'].includes(res.medal));
  assert.ok(p.cards.includes('bramble'));
});

// a finished game state, as small as applyOutcome and the Record Book need
function fakeWin(id, { result = 'full', found = [], round = 5, hearts = [5, 6] } = {}) {
  return { scenarioId: id, round, mist: 3, outcome: { result, hearts: 11, maxHearts: 17 }, flags: {}, stickers: [], friendsMade: [], found,
    heroes: hearts.map((h, slot) => ({ slot, hearts: h })), cards: [], stats: { defeated: 3, bosses: 0, hurt: 6, els: {} } };
}

test('treasure is kept only when you open the chest and win', () => {
  const p = newProgress(); p.done[1] = 'full';
  applyOutcome(p, SCENARIOS[2], { ...fakeWin(2, { found: [{ item: 'shell', slot: 0 }] }), outcome: { result: 'retreat' } });
  assert.equal(p.items.shell, undefined, 'a Retreat puts the treasure back in its chest');
  assert.ok(campaignFor(p, 2).owned.indexOf('shell') < 0);
  applyOutcome(p, SCENARIOS[2], fakeWin(2, { found: [{ item: 'shell', slot: 0 }] }));
  assert.ok(p.items.shell != null);
  assert.ok(campaignFor(p, 2).owned.includes('shell'), 'the chest stays shut next time');
});

test('a replay never changes the story, but can raise the best score and keep a chest', () => {
  const p = newProgress(); p.done[1] = 'full'; p.cards = ['ember'];
  applyOutcome(p, SCENARIOS[2], fakeWin(2));
  const mist = p.worldMist, order = p.order.length, tokens = p.tokens.length, best = p.best[2];
  for (let i = 3; i <= 7; i++) { p.done[i] = 'full'; p.cards.push(['', '', '', 'thistle', 'corrie', 'frost', 'puffer', 'selkie'][i]); }
  const res = applyOutcome(p, SCENARIOS[2], { ...fakeWin(2, { found: [{ item: 'shell', slot: 1 }], round: 2, hearts: [7, 10] }), flags: { riddle: true } });
  assert.ok(res.replay);
  assert.equal(p.worldMist, mist); assert.equal(p.order.length, order); assert.equal(p.tokens.length, tokens);
  assert.equal(p.flags['s2.riddle'], undefined);
  assert.ok(p.best[2] > best && res.newBest);
  assert.ok(p.items.shell != null);
  applyOutcome(p, SCENARIOS[2], { ...fakeWin(2), outcome: { result: 'retreat' } });
  assert.equal(p.worldMist, mist, 'a Retreat on a replay costs nothing');
  // a replay brings the dragons you have now (3 of them)
  const c = campaignFor(p, 2);
  assert.equal(c.cards.length, 3);
  assert.ok(c.replay);
});

test('packing: 3 dragons for the team, 2 items for each hero, one of each item', () => {
  const p = newProgress();
  p.cards = ['ember', 'bramble', 'thistle', 'corrie', 'frost'];
  for (const i of ['shell', 'feather', 'heather', 'crystal', 'bannock']) p.items[i] = 1;
  const pack = autoPack(p, ['rory', 'hamish']);
  assert.equal(pack.dragons.length, 3);
  assert.equal(pack.items[0].length, 2); assert.equal(pack.items[1].length, 2);
  assert.equal(new Set([...pack.items[0], ...pack.items[1]]).size, 4);
  const odd = validPack(p, { dragons: ['ember', 'ember', 'puffer', 'frost', 'corrie', 'thistle'], items: [['shell', 'shell', 'shield'], ['shell', 'bannock', 'heather', 'crystal']] });
  assert.deepEqual(odd.dragons, ['ember', 'frost', 'corrie']);
  assert.deepEqual(odd.items, [['shell'], ['bannock', 'heather']]);
  const camp = campaignFor(p, 6, { pack: odd });
  assert.deepEqual(camp.cards, ['ember', 'frost', 'corrie']);
  assert.deepEqual(camp.items, { shell: 0, bannock: 1, heather: 1 });
  const s = createGame({ scenario: SCENARIOS[6], heroes: [{ id: 'rory' }, { id: 'hamish' }], seed: 3, campaign: camp });
  assert.deepEqual(s.heroes[0].items, ['shell']);
  assert.equal(s.cards.length, 3);
});

test('score, medal and badges come with a win', () => {
  const st = fakeWin(3, { found: [{ item: 'feather', slot: 0 }] });
  const sc = scoreFor(st);
  assert.ok(sc.total > 0 && sc.parts.some(x => x.id === 'chest'));
  const p = newProgress(); p.done = { 1: 'full', 2: 'full' };
  const res = applyOutcome(p, SCENARIOS[3], st);
  assert.equal(res.score.total, sc.total);
  assert.equal(p.best[3], sc.total);
  assert.ok(BADGES.length <= 20);
  assert.ok(res.badges.some(b => b.id === 'popper') === false);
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

test('an act upgrade that was never picked stays owed until it is', () => {
  const p = newProgress(), us = ['rory', 'hamish'];
  for (let id = 1; id <= 3; id++) p.done[id] = 'full';
  assert.equal(owedUpgrades(p, us), null);
  assert.equal(applyOutcome(p, SCENARIOS[4], fakeWin(4)).actEnd, 1);
  assert.deepEqual(owedUpgrades(p, us), { id: 4, act: 1, heroes: us });
  // "Play again" before picking: the replay gives no upgrade of its own, but the first one is still owed
  assert.equal(applyOutcome(p, SCENARIOS[4], fakeWin(4)).actEnd, null);
  assert.deepEqual(owedUpgrades(p, us).heroes, us);
  applyBadge(p, 'rory', 'attack', 1);
  assert.deepEqual(owedUpgrades(p, us), { id: 4, act: 1, heroes: ['hamish'] });
  applyBadge(p, 'hamish', 'move', 1);
  assert.equal(owedUpgrades(p, us), null);
  // two acts behind: one act at a time, first act first
  p.done[8] = 'full'; p.done[11] = 'misty';
  assert.equal(owedUpgrades(p, us).act, 2);
  for (const h of us) applyBadge(p, h, 'power', 2);
  assert.deepEqual(owedUpgrades(p, us), { id: 11, act: 3, heroes: us });
  applyBadge(p, 'rory', 'move', 3); applyBadge(p, 'hamish', 'attack', 3);
  assert.equal(owedUpgrades(p, us), null);
});

test('an old save with a doubled upgrade is asked to pick again once, not twice', () => {
  const p = newProgress(); p.done[4] = p.done[8] = 'full';
  p.upgrades = { rory: { move: 2 } }; p.badges = { rory1: 'move', rory2: 'move' };
  assert.deepEqual(fixUpgrades(p), ['rory']);
  assert.equal(owedUpgrades(p, ['rory']), null);
  delete p.badges.rory1; delete p.badges.rory2; // a save from before picks were written down per act
  assert.equal(owedUpgrades(p, ['rory']), null);
});

test('after a Retreat the helper waits until the adventure is won', () => {
  const p = newProgress();
  assert.equal(helperWaiting(p, 1), false);
  applyOutcome(p, SCENARIOS[1], fakeWin(1, { result: 'retreat' }));
  assert.equal(helperWaiting(p, 1), true);
  assert.equal(helperWaiting(p, 2), false);
  applyOutcome(p, SCENARIOS[1], fakeWin(1));
  assert.equal(helperWaiting(p, 1), false);
  assert.equal(helperWaiting({ done: {} }, 1), false); // a save from before retreats were counted
});
