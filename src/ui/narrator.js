// Narrator: reads lines aloud. Text is always shown too.
// Lines recorded by our storyteller (Adam, via tools/voice) play as clips from assets/voice/<NARRATOR>/.
// A character can speak for himself: speak(text, { voice: 'haggis' }) plays from assets/voice/haggis/.
// A line is looked up whole first, then sentence by sentence; anything not recorded falls back to the
// device voice (prefers British English), so a new or unusual line is never silent.
import { audioCtx, wakeAudio, duckMusic } from './audio.js';
import { spokenText, voiceKey, splitSentences } from './voicekey.js';

const NARRATOR = 'adam'; // folder under assets/voice/, matches "narrator" in tools/voice/voices.json
const VOICES = { [NARRATOR]: {}, haggis: { rate: 1.05, pitch: 1.7 } }; // rate and pitch: only for the device voice, if a clip is missing
const GAP_MS = 160;      // breath between stitched sentences

let talking = -1; // token of the line being spoken (see busy())
let enabled = true, voice = null, out = null, token = 0, current = null;
const clips = {};          // voice → its recorded clips (from manifest.json)
const buffers = new Map(); // file → Promise<AudioBuffer>
let bufCtx = null;         // the audio context those were decoded for (the sound can be restarted with a new one)

// ?dev: every line handed to the narrator is logged, so a test can check each one has a recorded clip
const said = typeof location !== 'undefined' && /[?&]dev\b/.test(location.search) ? (window.__dotmSaid = []) : null;

for (const v of Object.keys(VOICES)) {
  fetch(`assets/voice/${v}/manifest.json`, { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).then(m => {
    if (m?.clips) { for (const c of Object.values(m.clips)) c.dir = v; clips[v] = m.clips; }
  }).catch(() => {});
}

function pickVoice() {
  if (!('speechSynthesis' in window)) return null;
  const vs = speechSynthesis.getVoices();
  const pref = [/en-GB.*(Daniel|Arthur|Serena|Kate|Martha|Google UK English Female)/i, /en-GB/i, /en-IE|en-AU/i, /^en/i];
  for (const re of pref) { const v = vs.find(x => re.test(x.lang + ' ' + x.name)); if (v) return v; }
  return vs[0] || null;
}
if ('speechSynthesis' in window) {
  voice = pickVoice();
  speechSynthesis.onvoiceschanged = () => { voice = pickVoice(); };
}

const ctxReady = () => { const c = audioCtx(); return c && c.state === 'running' ? c : null; };
const clipFor = (text, v = NARRATOR) => clips[v] && clips[v][voiceKey(text)];

function load(clip) {
  const c = audioCtx();
  if (!c) return Promise.reject(new Error('no audio'));
  if (bufCtx !== c) { buffers.clear(); bufCtx = c; }
  const url = `assets/voice/${clip.dir}/${clip.f}.mp3`;
  if (!buffers.has(url)) {
    const p = fetch(url).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
      .then(b => new Promise((res, rej) => c.decodeAudioData(b, res, rej)));
    p.catch(() => buffers.delete(url));
    buffers.set(url, p);
    if (buffers.size > 40) buffers.delete(buffers.keys().next().value);
  }
  return buffers.get(url);
}

// Warm up the next line so it starts without a pause (e.g. the next story panel).
export function preload(text, v = NARRATOR) {
  if (!enabled || !text) return;
  const t = spokenText(text), whole = clipFor(t, v);
  const list = whole ? [whole] : splitSentences(t).map(s => clipFor(s.text, v)).filter(Boolean);
  for (const c of list) load(c).catch(() => {});
}

export function setVoice(on) { enabled = on; if (!on) stop(); }
export function stop() {
  token++; duckMusic(false);
  if (current) { try { current.stop(); } catch {} current = null; }
  if ('speechSynthesis' in window) speechSynthesis.cancel();
}

// device voice for one piece of text; resolves when it ends
function deviceSay(text, { rate, pitch, onWord, offset = 0 }) {
  const est = 600 + text.length * 55;
  if (!('speechSynthesis' in window)) return new Promise(r => setTimeout(r, Math.min(est, 3500)));
  return new Promise(resolve => {
    const u = new SpeechSynthesisUtterance(text);
    if (voice) u.voice = voice;
    u.rate = rate; u.pitch = pitch;
    let done = false; const fin = () => { if (!done) { done = true; resolve(); } };
    u.onend = fin; u.onerror = fin;
    if (onWord) u.onboundary = e => { if (e.name === 'word' || e.name === undefined) onWord(offset + e.charIndex); };
    setTimeout(fin, est + 2500); // safety for browsers that never fire onend
    speechSynthesis.speak(u);
  });
}

// one recorded clip; word highlights follow the recording's own timings (or an even spread if it has none)
async function clipSay(clip, text, { onWord, offset = 0, my }) {
  const c = ctxReady();
  const buf = await load(clip);
  if (my !== token) return;
  if (!out || out.context !== c) { out = c.createGain(); out.gain.value = 1; out.connect(c.destination); }
  const src = c.createBufferSource();
  src.buffer = buf; src.connect(out);
  current = src;
  const timers = [];
  if (onWord) {
    const words = clip.w || [...text.matchAll(/\S+/g)].map(m => [m.index, Math.round((m.index / text.length) * buf.duration * 900)]);
    for (const [ci, ms] of words) timers.push(setTimeout(() => { if (my === token) onWord(offset + ci); }, ms));
  }
  await new Promise(res => {
    src.onended = res;
    src.start();
    setTimeout(res, buf.duration * 1000 + 1500); // safety
  });
  timers.forEach(clearTimeout);
  if (current === src) current = null;
}

// Returns a promise that resolves when speaking ends (or after a reading-time estimate if voice is off).
export function speak(text, { voice: who = NARRATOR, rate = VOICES[who].rate ?? 0.98, pitch = VOICES[who].pitch ?? 1.05, interrupt = true, onWord = null, minMs = 0 } = {}) {
  const t = spokenText(text);
  if (said && t) said.push(who === NARRATOR ? t : `${who}: ${t}`);
  const est = 600 + t.length * 55;
  if (!enabled || !t) return new Promise(r => setTimeout(r, Math.max(minMs, Math.min(est, 3500))));
  if (interrupt) stop();
  const my = token, t0 = Date.now();
  talking = my;
  // the first tap only asks the audio to wake up; give it a moment so the first line is Adam too
  const c = audioCtx();
  if (clips[who] && c && c.state !== 'running') return Promise.race([c.resume().catch(() => {}), new Promise(r => setTimeout(r, 500))])
    .then(() => my === token ? speakNow(t, { who, rate, pitch, onWord, minMs, my, t0 }) : undefined);
  return speakNow(t, { who, rate, pitch, onWord, minMs, my, t0 });
}

function speakNow(t, { who, rate, pitch, onWord, minMs, my, t0 }) {
  const est = 600 + t.length * 55;
  // recorded clips: the whole line, or sentence by sentence (null = not recorded)
  let parts = null;
  if (clips[who] && ctxReady()) {
    const whole = clipFor(t, who);
    if (whole) parts = [{ text: t, start: 0, clip: whole }];
    else {
      const ss = splitSentences(t).map(s => ({ ...s, clip: clipFor(s.text, who) }));
      if (ss.some(s => s.clip)) parts = ss;
    }
  }
  if (!parts && !('speechSynthesis' in window)) return new Promise(r => setTimeout(r, Math.max(minMs, Math.min(est, 3500))));
  parts = parts || [{ text: t, start: 0, clip: null }];
  for (const p of parts) if (p.clip) load(p.clip).catch(() => {}); // fetch them all at once

  duckMusic(true);
  return (async () => {
    for (let i = 0; i < parts.length && my === token; i++) {
      const p = parts[i];
      if (i) await new Promise(r => setTimeout(r, GAP_MS));
      if (my !== token) break;
      try {
        if (p.clip && ctxReady()) await clipSay(p.clip, p.text, { onWord, offset: p.start, my });
        else { await deviceSay(p.text, { rate, pitch, onWord, offset: p.start }); wakeAudio(); }
      } catch {
        if (my === token) { await deviceSay(p.text, { rate, pitch, onWord, offset: p.start }); wakeAudio(); }
      }
    }
    if (talking === my) { talking = -1; duckMusic(false); }
    // if the voice failed or ended suspiciously fast, still give readers minMs to read
    const left = minMs - (Date.now() - t0);
    if (left > 0) await new Promise(r => setTimeout(r, left));
  })();
}

// Several lines in a row, each in its own voice: speakAll([{ text: 'Och, nearly!', voice: 'haggis' }, { text: 'Try again!' }]).
// If anything else speaks (or the voice is stopped) in the middle, the rest is dropped.
export async function speakAll(list) {
  for (const { text, ...opts } of list) {
    const p = speak(text, opts), my = token;
    await p;
    if (my !== token) return;
  }
}

// true while a line is still being read (so a gentle prompt can wait its turn instead of cutting in)
export const busy = () => enabled && talking === token;
export const voiceOn = () => enabled && ('speechSynthesis' in window || !!(clips[NARRATOR] && audioCtx()));
