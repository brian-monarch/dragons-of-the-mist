// Which lines logged by audit-play.cjs would not be read fully by the narrator.
//   NOT COLLECTED: tools/voice/collect.mjs doesn't gather it, so it will never be recorded (fix collect.mjs or the line)
//   not recorded yet: collected, waiting for the "Record narrator voice" Action
import { readFileSync } from 'node:fs';
const R = new URL('../../', import.meta.url).pathname;
const { voiceKey, splitSentences, spokenText } = await import(R + 'src/ui/voicekey.js');
const said = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const man = JSON.parse(readFileSync(R + 'assets/voice/adam/manifest.json', 'utf8')).clips;
const lines = new Set(JSON.parse(readFileSync(R + 'tools/voice/lines.json', 'utf8')).map(u => u.key));
let nc = 0, nr = 0;
for (const t of said) {
  const parts = [t, ...splitSentences(t).map(s => s.text)];
  const has = set => set.has ? set.has(voiceKey(t)) || splitSentences(t).every(s => set.has(voiceKey(s.text))) : !!set[voiceKey(t)] || splitSentences(t).every(s => set[voiceKey(s.text)]);
  if (!has(lines)) { nc++; const miss = splitSentences(t).filter(s => !lines.has(voiceKey(s.text))).map(s => s.text); console.log('NOT COLLECTED |', t, '  ->', JSON.stringify(miss)); }
  else if (!has(man)) { nr++; if (process.argv.includes('--all')) console.log('not recorded yet |', t); }
}
console.log(`${said.length} lines said, ${nc} not collected, ${nr} collected but not recorded yet`);
