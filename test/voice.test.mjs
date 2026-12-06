import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spokenText, voiceKey, splitSentences } from '../src/ui/voicekey.js';

test('spoken text drops markup and reads fractions', () => {
  assert.equal(spokenText('3 stars! <span class="strong">Super strong!</span>'), '3 stars! Super strong!');
  assert.equal(spokenText('Where next?. Tap it'), 'Where next? Tap it');
  assert.equal(spokenText('Guard the egg 2/3'), 'Guard the egg 2 of 3');
});

test('voice keys are stable and ignore spacing', () => {
  assert.equal(voiceKey('Hello  there!'), voiceKey('Hello there!'));
  assert.notEqual(voiceKey('Hello there!'), voiceKey('Hello there?'));
});

test('sentences keep their offsets', () => {
  const t = 'Full Victory! Rory and Hamish did it together! Hoo...';
  for (const s of splitSentences(t)) assert.equal(t.slice(s.start, s.start + s.text.length), s.text);
  assert.deepEqual(splitSentences(t).map(s => s.text), ['Full Victory!', 'Rory and Hamish did it together!', 'Hoo...']);
});

test('the narrator has recorded every pair of names a player can pick', async () => {
  const { HEROES } = await import('../src/engine/data.js');
  const { readFileSync } = await import('node:fs');
  const cast = JSON.parse(readFileSync(new URL('../tools/voice/cast.json', import.meta.url), 'utf8'));
  const have = new Set(cast.pairs.map(p => p.map(h => `${h.id}:${h.name}`).join('+')));
  const { KID_HEROES, GROWN_HEROES } = await import('../src/engine/data.js');
  for (const k of KID_HEROES) for (const kn of HEROES[k].names)
    for (const a of GROWN_HEROES) for (const an of HEROES[a].names)
      assert.ok(have.has(`${k}:${kn}+${a}:${an}`), `cast.json is missing ${kn} + ${an}`);
});
