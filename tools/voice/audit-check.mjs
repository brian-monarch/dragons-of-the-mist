// Which lines logged by audit-play.cjs would not be read fully by the narrator.
//   NOT COLLECTED: tools/voice/collect.mjs doesn't gather it, so it will never be recorded (fix collect.mjs or the line)
//   not recorded yet: collected, waiting for the "Record narrator voice" Action
import { readFileSync } from 'node:fs';
const R = new URL('../../', import.meta.url).pathname;
const { voiceKey, splitSentences, spokenText } = await import(R + 'src/ui/voicekey.js');
const said = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const clipsOf = v => { try { return JSON.parse(readFileSync(`${R}assets/voice/${v}/manifest.json`, 'utf8')).clips; } catch { return {}; } };
const all = JSON.parse(readFileSync(R + 'tools/voice/lines.json', 'utf8'));
const who = Object.fromEntries(['adam', 'haggis'].map(v => [v, { man: clipsOf(v), lines: new Set(all.filter(u => (u.voice || 'adam') === v).map(u => u.key)) }]));
let nc = 0, nr = 0;
for (const raw of said) {
  const hg = raw.startsWith('haggis: '), t = hg ? raw.slice(8) : raw, { man, lines } = who[hg ? 'haggis' : 'adam'];
  const has = set => set.has ? set.has(voiceKey(t)) || splitSentences(t).every(s => set.has(voiceKey(s.text))) : !!set[voiceKey(t)] || splitSentences(t).every(s => set[voiceKey(s.text)]);
  if (!has(lines)) { nc++; const miss = splitSentences(t).filter(s => !lines.has(voiceKey(s.text))).map(s => s.text); console.log('NOT COLLECTED |', t, '  ->', JSON.stringify(miss)); }
  else if (!has(man)) { nr++; if (process.argv.includes('--all')) console.log('not recorded yet |', t); }
}
console.log(`${said.length} lines said, ${nc} not collected, ${nr} collected but not recorded yet`);
