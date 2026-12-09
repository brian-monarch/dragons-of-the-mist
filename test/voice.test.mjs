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

// Every fixed line main.js hands to the narrator (speak, hints, bubbles, banners, pick sheets) must be in
// tools/voice/lines.json, or it would be read by the device voice instead of the narrator.
// Lines built from pieces (`${name}'s turn!`) are checked by playing the game: tools/voice/audit-play.cjs.
test('every fixed line the game says is collected for the narrator', async () => {
  const { readFileSync } = await import('node:fs');
  const { bannerSay } = await import('../src/ui/script.js');
  const src = readFileSync(new URL('../src/ui/main.js', import.meta.url), 'utf8');
  const have = new Set(JSON.parse(readFileSync(new URL('../tools/voice/lines.json', import.meta.url), 'utf8')).map(u => u.key));
  const said = t => have.has(voiceKey(t)) || splitSentences(spokenText(t)).every(s => have.has(voiceKey(s.text)));
  // one call argument starting at i (skips strings and nested brackets)
  const readArg = i => {
    let depth = 0, j = i;
    for (; j < src.length; j++) {
      const c = src[j];
      if (c === '"' || c === "'" || c === '`') { const q = c; j++; while (src[j] !== q) { if (src[j] === '\\') j++; j++; } continue; }
      if ('([{'.includes(c)) depth++;
      else if (')]}'.includes(c)) { if (!depth) break; depth--; }
      else if (c === ',' && !depth) break;
    }
    return [src.slice(i, j).trim(), j];
  };
  const lits = a => /\$\{|\+|\(/.test(a) ? [] : [...a.matchAll(/(['"`])((?:\\.|(?!\1).)*)\1/g)].map(m => m[2].replace(/\\'/g, "'"));
  const missing = [];
  for (const m of src.matchAll(/(?<![\w.])(speak|toastHint|bubble|bubbleQuick|banner|pickSheet)\(/g)) {
    if (/function\s+$/.test(src.slice(m.index - 9, m.index))) continue;
    const [a1, e1] = readArg(m.index + m[0].length);
    if (m[1] === 'banner') {
      const [a2] = readArg(e1 + 1);
      const [t1] = lits(a1), [t2] = lits(a2);
      if (t1 && !/\$\{|\+|\(/.test(a2) && !said(bannerSay(t1, t2))) missing.push(bannerSay(t1, t2));
      continue;
    }
    for (const t of lits(a1)) if (/[a-z]/i.test(t) && !said(t)) missing.push(t);
  }
  assert.deepEqual(missing, [], 'run node tools/voice/collect.mjs (and add the line there if it is built in main.js)');
});

// The wee haggis has his own voice: all his lines are collected for it, and none are left to the narrator.
test('the wee haggis speaks for himself', async () => {
  const { readFileSync } = await import('node:fs');
  const { HAGGIS_HELLO, HAGGIS_SAY } = await import('../src/ui/script.js');
  const read = f => JSON.parse(readFileSync(new URL(f, import.meta.url), 'utf8'));
  const lines = read('../tools/voice/lines.json'), voices = read('../tools/voice/voices.json').voices;
  const his = new Map(lines.filter(u => u.voice === 'haggis').map(u => [u.key, u])), adams = new Set(lines.filter(u => !u.voice).map(u => u.key));
  assert.equal(Object.keys(HAGGIS_HELLO).length, 12);
  for (const l of [...Object.values(HAGGIS_HELLO), ...Object.values(HAGGIS_SAY).flat()]) {
    assert.ok(his.has(voiceKey(l)), `not collected for the haggis: ${l}`);
    assert.ok(!adams.has(voiceKey(l)), `also given to the narrator: ${l}`);
  }
  for (const u of his.values()) assert.ok(voices.haggis.direction[u.kind], `voices.json has no haggis direction for "${u.kind}"`);
});
