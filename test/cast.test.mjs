import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame, apply, chooseAction, SCENARIO_LIST, typicalCampaign, FOES, HEROES, DRAGONS, finishSquares } from '../src/engine/index.js';
import { CAST } from '../src/ui/cast.js';

// play a few bot games per scenario and note every foe that shows up
function seen(sc, games = 12) {
  const foes = new Set();
  for (let i = 0; i < games; i++) {
    const st = createGame({ scenario: sc, heroes: [{ id: i % 2 ? 'isla' : 'rory' }, { id: i % 3 ? 'hamish' : 'morag' }], seed: 77 + i, campaign: typicalCampaign(sc.id) });
    const bot = { s: i * 31 + 7 };
    let g = 0;
    st.foes.forEach(f => foes.add(f.type));
    while (st.phase !== 'over' && g++ < 2000) { apply(st, chooseAction(st, { bot, mistake: 0.12 })); st.foes.forEach(f => foes.add(f.type)); }
  }
  return foes;
}

test('the Characters page lists every foe in the adventures it really appears in', () => {
  for (const sc of SCENARIO_LIST) {
    for (const type of seen(sc)) {
      if (FOES[type].thing) continue; // a crumbly wall is not a character
      const c = CAST.find(x => x.id === type);
      assert.ok(c, `${type} is missing from the Characters page`);
      assert.ok(c.in === 'all' || c.in.includes(sc.id), `${FOES[type].name} shows up in scenario ${sc.id} but the Characters page does not say so`);
    }
  }
});

test('every hero, foe and woken dragon has a place on the Characters page', () => {
  for (const id of Object.keys(HEROES)) assert.ok(CAST.some(c => c.id === id && c.kind === 'hero'), id);
  for (const [id, d] of Object.entries(FOES)) if (!d.thing) assert.ok(CAST.some(c => c.id === id && (c.kind === 'foe' || (d.friend && c.kind === 'friend'))), id);
  for (const [n, d] of Object.entries(DRAGONS)) {
    const c = CAST.find(x => x.id === d.id);
    assert.ok(c, d.id);
    assert.ok(c.in === 'all' || c.in.includes(+n), `${d.name} wakes in scenario ${n}`);
  }
});

test('the gold finish square only shows once the other goals are done', () => {
  for (const sc of SCENARIO_LIST) {
    const st = createGame({ scenario: sc, heroes: [{ id: 'rory' }, { id: 'hamish' }], seed: 5, campaign: typicalCampaign(sc.id) });
    assert.deepEqual(finishSquares(st), [], `scenario ${sc.id} starts with a gold square`);
  }
});

test('characters stay a "?" until you reach their adventure', async () => {
  const { castMet } = await import('../src/ui/extras.js');
  const p = { done: { 1: 'full' }, retreats: { 2: 1 } };
  const by = id => CAST.find(c => c.id === id);
  assert.ok(castMet(by('rory'), p));
  assert.ok(castMet(by('clank'), p));
  assert.ok(!castMet(by('rattlebones'), p));
  assert.ok(castMet(by('grumbleguts'), p));
  assert.ok(!castMet(by('gorm'), p));
  assert.ok(castMet(by('gorm'), p, 5));
  assert.ok(!castMet(by('nessie'), p));
});
