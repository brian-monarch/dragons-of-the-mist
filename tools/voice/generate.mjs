// Records the narrator's lines (and the lines of characters with their own voice, like the wee haggis) with ElevenLabs and saves them as static clips the game plays.
//   ELEVENLABS_API_KEY=... node tools/voice/generate.mjs [--voice=haggis] [--max-chars=30000] [--dry-run] [--no-prune]
//
// Reads tools/voice/lines.json (from collect.mjs), voices.json and directions.json.
// Writes assets/voice/<voice>/<key>-<v>.mp3 and assets/voice/<voice>/manifest.json:
//   { voice, clips: { <key>: { f: file stem, v: version, d: ms, w: [[charIndex, ms], ...] } } }
// Only new or changed lines are recorded, so re-running is cheap. Lines that no longer exist are removed.
import { readFileSync, writeFileSync, mkdirSync, existsSync, unlinkSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { voiceKey, spokenText } from '../../src/ui/voicekey.js';

const here = new URL('.', import.meta.url);
const root = new URL('../../', import.meta.url);
const arg = (n, d) => { const a = process.argv.find(x => x === `--${n}` || x.startsWith(`--${n}=`)); return a ? (a.includes('=') ? a.split('=')[1] : true) : d; };
const DRY = !!arg('dry-run', false), PRUNE = !arg('no-prune', false), MAX = +arg('max-chars', 30000);
const KEY = process.env.ELEVENLABS_API_KEY;
if (!DRY && !KEY) { console.error('ELEVENLABS_API_KEY is not set.'); process.exit(1); }

const read = f => JSON.parse(readFileSync(new URL(f, here), 'utf8'));
const allLines = read('lines.json');
const cfg = read('voices.json');
const directions = read('directions.json');
for (const u of allLines) if (u.voice && !cfg.voices[u.voice]) throw new Error(`voices.json has no voice called ${u.voice}`);
const only = arg('voice', 'all');
if (only !== 'all' && !cfg.voices[only]) { console.error(`No voice called ${only} in voices.json.`); process.exit(1); }
let budget = MAX, recorded = 0, missed = 0; // shared by every voice in this run
for (const vname of Object.keys(cfg.voices)) if (only === 'all' || only === vname) await recordVoice(vname);
if (missed && !recorded) process.exit(1);

async function recordVoice(vname) {
const voice = cfg.voices[vname], lines = allLines.filter(u => (u.voice || cfg.narrator) === vname);
const dir = new URL(`assets/voice/${vname}/`, root);
mkdirSync(dir, { recursive: true });
const manPath = new URL('manifest.json', dir);
const man = existsSync(manPath) ? JSON.parse(readFileSync(manPath, 'utf8')) : { voice: vname, clips: {} };
man.voice = vname; man.name = voice.name;

const directed = u => directions[u.text] || `${voice.direction[u.kind] || ''} ${u.text}`.trim();
const versionOf = u => createHash('sha1').update(JSON.stringify([directed(u), voice.voice_id, voice.model_id, voice.voice_settings, voice.output_format])).digest('hex').slice(0, 8);

// start time of every word in the spoken text, from ElevenLabs' per-character alignment of the directed text
function wordTimes(text, dtext, al) {
  if (!al || !al.characters || al.characters.length !== dtext.length) return null;
  const map = []; let depth = 0; // indexes of dtext that are real speech (outside [tags])
  for (let i = 0; i < dtext.length; i++) { const c = dtext[i]; if (c === '[') depth++; else if (c === ']') depth = Math.max(0, depth - 1); else if (!depth) map.push(i); }
  const at = []; let j = 0;
  for (let i = 0; i < text.length; i++) {
    if (/\s/.test(text[i])) continue;
    while (j < map.length && dtext[map[j]] !== text[i]) j++;
    if (j >= map.length) return null;
    at[i] = map[j++];
  }
  const w = [];
  for (let i = 0; i < text.length; i++) if (!/\s/.test(text[i]) && (i === 0 || /\s/.test(text[i - 1]))) w.push([i, Math.round(al.character_start_times_seconds[at[i]] * 1000)]);
  return w;
}

async function call(path, body, json) {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(`https://api.elevenlabs.io${path}`, { method: 'POST', headers: { 'xi-api-key': KEY, 'content-type': 'application/json' }, body: JSON.stringify(body) });
    if (res.ok) return json ? res.json() : Buffer.from(await res.arrayBuffer());
    const msg = await res.text();
    if ((res.status === 429 || res.status >= 500) && attempt < 5) { await new Promise(r => setTimeout(r, 2000 * 2 ** attempt)); continue; }
    const e = new Error(`${res.status} ${msg.slice(0, 300)}`); e.status = res.status; throw e;
  }
}

let timestamps = true;
const LATE_MS = 650; // the first word should start almost at once
const late = c => c?.w?.[0]?.[1] ?? 0;
async function record(u) {
  const dtext = directed(u);
  const body = { text: dtext, model_id: voice.model_id, voice_settings: voice.voice_settings, language_code: 'en' };
  const q = `?output_format=${voice.output_format}`;
  if (timestamps) {
    try {
      // short lines sometimes come back with a stray extra phrase before the real words: retake those
      let best = null;
      for (let take = 0; take < 4; take++) {
        const r = await call(`/v1/text-to-speech/${voice.voice_id}/with-timestamps${q}`, body, true);
        const al = r.alignment;
        const d = al?.character_end_times_seconds?.length ? Math.round(al.character_end_times_seconds.at(-1) * 1000) : null;
        const got = { audio: Buffer.from(r.audio_base64, 'base64'), d, w: wordTimes(u.text, dtext, al) };
        if (!best || late(got) < late(best)) best = got;
        if (late(best) <= LATE_MS) break;
      }
      if (late(best) > LATE_MS) console.warn(`  still a late start (${late(best)} ms): ${u.text.slice(0, 60)}`);
      return best;
    } catch (e) {
      if (e.status === 401 || e.status === 402 || e.status === 403 || e.status === 429) throw e;
      console.warn(`  timestamps not available (${e.message.slice(0, 80)}); recording without word timings`);
      timestamps = false;
    }
  }
  const audio = await call(`/v1/text-to-speech/${voice.voice_id}${q}`, body, false);
  const kbps = +(voice.output_format.split('_')[2] || 64);
  return { audio, d: Math.round(audio.length * 8 / kbps), w: null };
}

// ---------------------------------------------------------------- plan
const want = new Map(lines.map(u => [u.key, u]));
for (const u of lines) if (u.key !== voiceKey(u.text) || u.text !== spokenText(u.text)) throw new Error(`lines.json is stale; run collect.mjs (${u.text})`);
const todo = lines.filter(u => man.clips[u.key]?.v !== versionOf(u) || late(man.clips[u.key]) > LATE_MS);
const queue = [];
for (const u of todo) { if (u.text.length > budget) break; budget -= u.text.length; queue.push(u); }
const chars = queue.reduce((s, u) => s + u.text.length, 0);
console.log(`${voice.name}: ${lines.length} lines · ${lines.length - todo.length} already recorded · ${todo.length} to record`);
console.log(`this run: ${queue.length} lines, ${chars.toLocaleString()} characters (limit ${MAX.toLocaleString()})${DRY ? ' · dry run' : ''}`);
if (DRY) { for (const u of queue.slice(0, 15)) console.log(`  ${u.kind.padEnd(7)} ${directed(u).slice(0, 100)}`); return; }

// ---------------------------------------------------------------- record, 3 at a time
let done = 0, failed = 0;
const save = () => writeFileSync(manPath, JSON.stringify(man) + '\n');
async function worker() {
  while (queue.length) {
    const u = queue.shift(), v = versionOf(u);
    try {
      const r = await record(u);
      const old = man.clips[u.key];
      const f = `${u.key}-${v}`;
      writeFileSync(new URL(`${f}.mp3`, dir), r.audio);
      if (old && old.f !== f && existsSync(new URL(`${old.f}.mp3`, dir))) unlinkSync(new URL(`${old.f}.mp3`, dir));
      man.clips[u.key] = { f, v, d: r.d, ...(r.w ? { w: r.w } : {}) };
      if (++done % 25 === 0) { save(); console.log(`  ${done} recorded`); }
    } catch (e) {
      failed++;
      console.error(`  failed: ${u.text.slice(0, 60)} → ${e.message}`);
      if (e.status === 401 || e.status === 402 || e.status === 403) { queue.length = 0; }
    }
  }
}
await Promise.all([worker(), worker(), worker()]);

// ---------------------------------------------------------------- prune lines the game no longer says
if (PRUNE) {
  for (const k of Object.keys(man.clips)) if (!want.has(k)) { const f = new URL(`${man.clips[k].f}.mp3`, dir); if (existsSync(f)) unlinkSync(f); delete man.clips[k]; }
  const keep = new Set(Object.values(man.clips).map(c => `${c.f}.mp3`));
  for (const f of readdirSync(dir)) if (f.endsWith('.mp3') && !keep.has(f)) unlinkSync(new URL(f, dir));
}
save();
const left = lines.filter(u => man.clips[u.key]?.v !== versionOf(u)).length; // late starts are retried next run
console.log(`recorded ${done}, failed ${failed}. ${Object.keys(man.clips).length}/${lines.length} lines have a clip${left ? `; ${left} left for the next run` : ''}.`);
recorded += done; missed += failed;
}
