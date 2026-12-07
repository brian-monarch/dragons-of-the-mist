import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame, apply, chooseAction, SCENARIO_LIST, typicalCampaign } from '../src/engine/index.js';

// A game saved halfway (JSON in localStorage or Supabase) must carry on exactly as if it had never stopped.
function step(st, bot) { const a = chooseAction(st, { bot, mistake: 0.1 }); if (!a) return false; if (!apply(st, a).length) apply(st, { t: 'end' }); return true; }

test('a game saved and loaded mid-scenario plays on identically', () => {
  for (const sc of SCENARIO_LIST) {
    const mk = () => createGame({ scenario: sc, heroes: [{ id: 'rory' }, { id: 'hamish' }], seed: 777 + sc.id, campaign: typicalCampaign(sc.id) });
    const a = mk(), botA = { s: 99 };
    for (let i = 0; i < 25 && a.phase !== 'over'; i++) step(a, botA);
    const saved = JSON.parse(JSON.stringify(a)); delete saved.introEvents;
    const b = saved, botB = { ...botA };
    let n = 0;
    while (a.phase !== 'over' && n++ < 2000) { step(a, botA); step(b, botB); }
    delete a.introEvents;
    assert.deepEqual(b, a, `scenario ${sc.id} diverged after loading`);
  }
});

test('saved names that are not on the name buttons go back to the hero\'s first name, half-played game included', async () => {
  const { fixNames } = await import('../src/ui/save.js');
  const bad = '<img src=x onerror=alert(1)>';
  const save = { heroes: [{ id: 'rory', name: bad }, { id: 'hamish', name: 'Chris' }],
    run: { state: { heroes: [{ id: 'rory', name: bad }, { id: 'hamish', name: 'Hamish' }] }, undo: { heroes: [{ id: 'rory', name: bad }] } } };
  fixNames(save);
  assert.equal(save.heroes[0].name, 'Rory');
  assert.equal(save.heroes[1].name, 'Chris');
  assert.equal(save.run.state.heroes[0].name, 'Rory');
  assert.equal(save.run.undo.heroes[0].name, 'Rory');
});
