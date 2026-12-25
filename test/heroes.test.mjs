import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame, apply, options, addFoe, attackDice, SCENARIOS, HEROES, KID_HEROES, GROWN_HEROES, reachable, key,
  skimTargets, snareTargets, tuneTiles, unicornTiles, canHighFive, typicalCampaign } from '../src/engine/index.js';

// a board in the middle of a normal turn, with only the foes the test adds
function board(kid, grown) {
  const s = createGame({ scenario: SCENARIOS[1], heroes: [{ id: kid }, { id: grown }], seed: 3, campaign: typicalCampaign(1) });
  let g = 0;
  while (s.phase !== 'hero' && g++ < 50) apply(s, s.phase === 'quest' ? { t: 'quest', ...xy(s.quest.answer[s.quest.progress || 0]) } : s.phase === 'choice' ? { t: 'choose', option: s.choice.options[0].id } : { t: 'dash', slot: s.picks.findIndex(p => p === null), yes: false });
  s.foes = []; s.objects = []; s.ember = 'hatchling';
  s.tiles = s.tiles.map(() => 'grass');
  return s;
}
const xy = ([x, y]) => ({ x, y });
function activate(s, slot) { s.active = slot; const h = s.heroes[slot]; h.stage = 'action'; h.acted = false; h.moved = true; h.steps = 0; return h; }

test('four young heroes and four grown-ups, each with their own power and name buttons', () => {
  assert.deepEqual(KID_HEROES.length, 4); assert.deepEqual(GROWN_HEROES.length, 4);
  for (const id of [...KID_HEROES, ...GROWN_HEROES]) {
    const d = HEROES[id];
    assert.deepEqual(Object.values(d.elements).sort(), [1, 2, 3, 4, 5], `${id} has a 5-4-3-2-1 element ladder`);
    assert.ok(d.names.length >= 2, `${id} has name buttons`);
  }
  assert.ok(HEROES.callum.names.includes('Nolan')); assert.ok(HEROES.angus.names.includes('Chris'));
  assert.deepEqual(HEROES.flora.names.slice(1).sort(), ['Julia', 'Lydia']); assert.deepEqual(HEROES.effie.names.slice(1).sort(), ['Jess', 'Sarah']);
});

test("Callum skims a stone at a foe 3 squares away in a line", () => {
  const s = board('callum', 'hamish');
  const h = activate(s, 0); h.x = 0; h.y = 4;
  const near = addFoe(s, 'mistwalker', 3, 4), off = addFoe(s, 'mistwalker', 2, 6);
  assert.deepEqual(skimTargets(s, h), [near.uid]);
  apply(s, { t: 'power', power: 'skim', uid: near.uid });
  assert.equal(h.stage, 'roll');
  assert.equal(h.pending.el, 'water', 'his own 5 Water dice beat 3 Ice dice with 2 gold against a wind Mistwalker');
  const ev = apply(s, { t: 'roll' });
  assert.ok(ev.some(e => e.e === 'roll' && e.kind === 'skim'));
  assert.equal(off.hp, off.maxHp);
});

test('Callum wades through one water square but never stops in it', () => {
  const s = board('callum', 'hamish');
  const h = s.heroes[0]; h.x = 0; h.y = 0;
  s.tiles[key(1, 0)] = 'water'; s.tiles[key(2, 0)] = 'water'; s.tiles[key(0, 1)] = 'water';
  const r = reachable(s, h, 4);
  assert.ok(!r.has(key(1, 0)), 'not in the water');
  assert.ok(r.has(key(0, 2)), 'across a 1-square stream');
  assert.ok(!r.has(key(3, 0)), 'not across 2 squares of water');
});

test("Flora's brambles hold a foe for one turn", () => {
  const s = board('flora', 'hamish');
  const h = activate(s, 0); h.x = 0; h.y = 0;
  const f = addFoe(s, 'mistwalker', 2, 1);
  assert.ok(snareTargets(s, h).includes(f.uid));
  apply(s, { t: 'power', power: 'snare', uid: f.uid });
  assert.ok(f.snared);
});

test("Angus's tune moves his partner and gives them a die", () => {
  const s = board('rory', 'angus');
  const h = activate(s, 1); h.x = 3; h.y = 3; s.heroes[0].x = 0; s.heroes[0].y = 0;
  const [x, y] = tuneTiles(s, h).find(([x, y]) => x === 2 && y === 2);
  apply(s, { t: 'power', power: 'tune', x, y });
  assert.deepEqual([s.heroes[0].x, s.heroes[0].y], [2, 2]);
  assert.equal(s.heroes[0].tuneDie, 1);
  // and his pipes reach 2 squares for a High Five
  s.active = 0; s.heroes[0].stage = 'action'; s.highFived = 0;
  s.heroes[1].x = 2; s.heroes[1].y = 4;
  assert.ok(canHighFive(s));
});

test("Effie's Anvil Smash hits every foe next to her", () => {
  const s = board('rory', 'effie');
  const h = activate(s, 1); h.x = 3; h.y = 3;
  const a = addFoe(s, 'mistwalker', 2, 3), b = addFoe(s, 'mistwalker', 4, 3);
  apply(s, { t: 'power', power: 'smash' });
  assert.deepEqual(h.pending.uids.sort(), [a.uid, b.uid].sort());
  const ev = apply(s, { t: 'roll' });
  assert.ok(ev.some(e => e.e === 'smash'));
});

test('a Cairnie sits still until a hero comes within 2 squares, and is too heavy to push', () => {
  const s = board('rory', 'hamish');
  s.heroes[0].x = 0; s.heroes[0].y = 0; s.heroes[1].x = 1; s.heroes[1].y = 0;
  const c = addFoe(s, 'cairnie', 4, 6);
  assert.ok(c.asleep && c.heavy);
  const w = addFoe(s, 'wisp', 6, 8);
  assert.ok(w.swims, 'a Wisp floats over water');
});

test('element ladder: 2 gold dice for the right element, 1 gold a step further, 2 black for the wrong one, never more than 6 dice', () => {
  const s = board('rory', 'hamish');
  const h = activate(s, 0);
  const ice = addFoe(s, 'snowwalker', 0, 0), water = addFoe(s, 'bogwalker', 1, 0), wind = addFoe(s, 'mistwalker', 2, 0);
  let d = attackDice(s, h, 'fire', ice); assert.equal(d.n, 5); assert.equal(d.gold, 2); assert.equal(d.black, 0);
  d = attackDice(s, h, 'fire', water); assert.equal(d.n, 5); assert.equal(d.black, 2); assert.equal(d.gold, 0);
  d = attackDice(s, h, 'fire', wind); assert.equal(d.n, 5); assert.equal(d.gold, 1); assert.equal(d.black, 0);
  h.goldUp = 1; d = attackDice(s, h, 'fire', water); assert.equal(d.black, 1, 'a gold and a black cancel out');
  h.goldUp = 0; h.tuneDie = 3; d = attackDice(s, h, 'fire', wind); assert.equal(d.n, 6); assert.equal(d.gold, 3, 'dice past 6 turn gold (2) + 1 for wind');
});

test("Morag's unicorn only offers squares a hero can really stand on", () => {
  const s = board('rory', 'morag'); s.campaign.unicorn = true;
  const h = activate(s, 1); h.x = 3; h.y = 3; s.heroes[0].x = 3; s.heroes[0].y = 4;
  s.tiles[key(4, 3)] = 'water'; s.tiles[key(2, 3)] = 'wall'; addFoe(s, 'mistwalker', 3, 2);
  const tiles = unicornTiles(s, h), has = (x, y) => tiles.some(t => t[0] === x && t[1] === y);
  for (const [x, y] of [[3, 3], [3, 4], [4, 3], [2, 3], [3, 2]]) assert.ok(!has(x, y), `${x},${y}`);
  assert.ok(has(5, 3) && !has(9, 3));
  for (const [x, y] of tiles) { const c = structuredClone(s); apply(c, { t: 'power', power: 'unicorn', x, y, who: 1 }); assert.deepEqual([c.heroes[1].x, c.heroes[1].y], [x, y]); }
});
