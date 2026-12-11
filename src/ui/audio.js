// Sound: Web Audio. Board sounds (dice, steps, thuds) are short recordings from assets/sfx/ (Kenney, CC0);
// everything else is synthesized, and any recording that hasn't loaded falls back to its synth sound.
// Music (Kevin MacLeod, CC BY 4.0, credited in Settings) plays only on quiet screens: title, map, story
// scenes and the victory card. It never plays on the board, and it dips under the narrator.
let ctx = null, master = null, enabled = true, drone = null, musicOn = true;

// iPhones can stop a page's sound partway through: a notification chime, a call, Siri, the screen locking or
// the device voice speaking all "interrupt" it (state 'interrupted', or 'suspended'), and sometimes it even
// says 'running' while its clock has stopped. Nothing brings it back on its own, so every tap checks it and
// wakes it up, and a context that stays stuck is swapped for a fresh one (only a tap is allowed to start one).
const log = [];
function note(what) {
  log.push(`${new Date().toISOString().slice(11, 19)} ${what}`);
  if (log.length > 40) log.shift();
}
if (typeof window !== 'undefined') window.dotmAudioLog = log; // for checking on a phone: type dotmAudioLog in the console

function build() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain(); master.gain.value = enabled ? 0.55 : 0; master.connect(ctx.destination);
  musicBus = ctx.createGain(); musicBus.gain.value = ducked ? MUSIC_VOL * DUCK : MUSIC_VOL; musicBus.connect(master);
  decoded = new Map(); loadSamples();
  const mine = ctx;
  ctx.onstatechange = () => {
    if (ctx !== mine) return;
    note(`state ${mine.state}`);
    clock = null;
    // once an interruption ends, iOS lets the page carry on without a tap; try straight away and again shortly
    if (mine.state !== 'running' && mine.state !== 'closed' && !document.hidden) {
      setTimeout(wakeAudio, 300); setTimeout(wakeAudio, 1500);
    }
  };
  note('new audio');
}

function rebuild() {
  note('stuck: new audio');
  const old = ctx, hadDrone = !!drone, mood = theme && theme.mood, track = music && music.id;
  if (music) { music.srcs.forEach(x => { try { x.stop(); } catch {} }); clearTimeout(music.timer); music = null; }
  if (drone) { drone.os.forEach(o => { try { o.stop(); } catch {} }); drone = null; }
  if (theme) { clearInterval(theme.timer); theme = null; }
  ctx = null; clock = null; stuck = 0;
  try { old.onstatechange = null; Promise.resolve(old.close()).catch(() => {}); } catch {}
  build();
  if (hadDrone) startDrone();
  if (mood) startTheme(mood);
  if (track) startMusic(track);
}

// Has the clock moved since the last tap? A 'running' context whose clock has stopped plays nothing.
let clock = null, stuck = 0, lastCheck = -1e9;
function frozen() {
  const now = performance.now(), t = ctx.currentTime, last = clock;
  clock = { now, t };
  if (!last || now - last.now < 600) return null; // too soon to tell
  return t === last.t;
}

// Gently ask the sound to carry on (no tap needed when iOS allows it).
export function wakeAudio() {
  if (!ctx || ctx.state === 'running' || ctx.state === 'closed' || document.hidden) return;
  ctx.resume().catch(() => {});
}

export function setSound(on) {
  enabled = on; if (master) master.gain.value = on ? 0.55 : 0;
  if (!on) { stopDrone(); stopMusic(true); } else if (wanted) startMusic(wanted);
}
export const musicWanted = () => enabled && musicOn;
export function setMusic(on) { musicOn = on; if (!on) stopMusic(true); else if (wanted) startMusic(wanted); }
export function unlockAudio() {
  // iPhones mute Web Audio when the ring/silent switch is on silent (the narrator, music and sounds all go
  // through it). Saying this is "playback", like a video, makes it play anyway (Safari 17+).
  try { if (navigator.audioSession && navigator.audioSession.type !== 'playback') navigator.audioSession.type = 'playback'; } catch {}
  if (!ctx) { build(); if (!ctx) return; if (wanted) startMusic(wanted); }
  const now = performance.now();
  if (now - lastCheck < 250) return; // one tap fires touchend, click and the button's own call: check once
  lastCheck = now;
  if (ctx.state === 'closed') return rebuild();
  if (ctx.state !== 'running') {
    // still not running a tap after we asked: start over with a fresh one
    if (stuck++ >= 1) return rebuild();
    note(`tap wakes ${ctx.state}`);
    ctx.resume().then(() => { stuck = 0; }).catch(() => {});
    return;
  }
  const f = frozen();
  if (f) {
    if (stuck++ >= 1) return rebuild();
    note('clock stopped: restart');
    const c = ctx; c.suspend().then(() => c.resume()).catch(() => {});
    return;
  }
  if (f === false) stuck = 0;
}

// Every tap anywhere checks the sound, and coming back to the game tries to wake it.
if (typeof document !== 'undefined') {
  for (const ev of ['touchend', 'click']) document.addEventListener(ev, unlockAudio, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { clock = null; wakeAudio(); } });
  window.addEventListener('pageshow', () => { clock = null; wakeAudio(); });
}

// the shared AudioContext (null until the first tap); the narrator plays its clips through it
export function audioCtx() { return ctx; }

function tone(freq, dur, type = 'sine', vol = 0.3, slide = 0, delay = 0) {
  if (!ctx || !enabled) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master);
  o.start(t); o.stop(t + dur + 0.05);
}
function noise(dur, vol = 0.2, freq = 1200, delay = 0, q = 1) {
  if (!ctx || !enabled) return;
  const t = ctx.currentTime + delay;
  const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f); f.connect(g); g.connect(master);
  src.start(t);
}


// ---------------------------------------------------------------- recorded sounds
// name → files (one is picked at random each time, at a slightly different pitch, so 50 dice rolls never sound
// the same). Files are tiny mono mp3s; the bytes are kept so a fresh audio context (see rebuild) can decode again.
const SFX = 'assets/sfx/';
// Kenney "Impact Sounds" (CC0): soft wooden taps, a firmer wooden knock, a cushioned thump and a small click;
// Kenney "Casino Audio" (CC0): dice shaken in the hand (trimmed to 0.8 s), a handful of dice thrown, one die thrown
const nums = (n, k = 5) => Array.from({ length: k }, (_, i) => `${n}-${i + 1}`);
const SAMPLES = {
  step: nums('step'), land: nums('land'), thud: nums('thud'), click: nums('click'),
  shake: nums('shake', 3), throw: nums('throw', 3), die: nums('die', 4),
};
const bytes = new Map();   // file → Promise<ArrayBuffer>
let decoded = new Map();   // file → AudioBuffer (for the current context)
function fetchBytes(url) {
  if (!bytes.has(url)) {
    const p = fetch(url).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); });
    p.catch(() => {});
    bytes.set(url, p);
  }
  return bytes.get(url);
}
function decode(url) {
  const c = ctx;
  return fetchBytes(url).then(b => new Promise((res, rej) => c.decodeAudioData(b.slice(0), res, rej)));
}
function loadSamples() {
  const c = ctx;
  for (const f of new Set(Object.values(SAMPLES).flat())) {
    decode(`${SFX}${f}.mp3`).then(buf => { if (ctx === c) decoded.set(f, buf); }).catch(() => {});
  }
}
// one recording at a set pitch (rate) instead of a random one
function sampleAt(name, vol, delay, rate) {
  if (!ctx || !enabled) return true;
  const ready = (SAMPLES[name] || []).filter(f => decoded.has(f));
  if (!ready.length) return false;
  const src = ctx.createBufferSource(), g = ctx.createGain();
  src.buffer = decoded.get(ready[Math.floor(Math.random() * ready.length)]);
  src.playbackRate.value = rate; g.gain.value = vol;
  src.connect(g); g.connect(master);
  src.start(ctx.currentTime + delay);
  return true;
}
// play one recording of `name` at a slightly random pitch; false if none is ready (the caller then plays its synth sound)
const sample = (name, vol = 0.6, delay = 0, spread = 0.07) => sampleAt(name, vol, delay, 1 + (Math.random() * 2 - 1) * spread);

// ---------------------------------------------------------------- music
// Short (about 1 minute) mono loops, so a decoded track stays near 10 MB on a phone. Each loop overlaps the
// next by a few seconds so the seam is a soft crossfade rather than a jump.
const MUSIC = 'assets/music/';
export const TRACKS = {
  home: 'teller-of-the-tales',     // title, menus, Living Map
  story: 'teller-of-the-tales',    // story scenes (under the narrator)
  misty: 'achaidh-cheide',         // act-break story scenes
  victory: 'celtic-impulse',       // victory card
};
const MUSIC_VOL = 0.32, DUCK = 0.3, XFADE = 3;
let musicBus = null, music = null, wanted = null, ducked = false, duckTimer = null;
let musicBuf = { file: null, buf: null };
function musicBuffer(file) {
  if (musicBuf.file === file && musicBuf.ctx === ctx) return Promise.resolve(musicBuf.buf);
  const c = ctx;
  return decode(`${MUSIC}${file}.mp3`).then(buf => { musicBuf = { file, buf, ctx: c }; return buf; }); // only one kept
}
export function startMusic(id, onFail = null) {
  wanted = id;
  if (!ctx || !enabled || !musicOn) return;
  const file = TRACKS[id];
  if (!file) return;
  if (music && TRACKS[music.id] === file) { music.id = id; return; } // same tune: carry on
  stopMusic(true);
  const c = ctx, m = { id, srcs: [], timer: null, g: c.createGain() };
  music = m;
  m.g.gain.value = 0.0001; m.g.connect(musicBus);
  musicBuffer(file).then(buf => {
    if (music !== m || ctx !== c) return;
    note(`music ${id}`);
    m.g.gain.setValueAtTime(0.0001, c.currentTime);
    m.g.gain.exponentialRampToValueAtTime(1, c.currentTime + 1.5);
    const play = at => {
      if (music !== m || ctx !== c) return;
      const src = c.createBufferSource(), sg = c.createGain();
      src.buffer = buf; src.connect(sg); sg.connect(m.g);
      const len = buf.duration;
      sg.gain.setValueAtTime(0.0001, at); sg.gain.exponentialRampToValueAtTime(1, at + (m.srcs.length ? XFADE : 0.05));
      sg.gain.setValueAtTime(1, at + len - XFADE); sg.gain.linearRampToValueAtTime(0.0001, at + len);
      src.start(at); src.stop(at + len + 0.05);
      m.srcs = [...m.srcs.slice(-1), src];
      const next = at + len - XFADE;
      m.timer = setTimeout(() => play(Math.max(next, c.currentTime + 0.05)), Math.max(0, (next - c.currentTime - 1) * 1000));
    };
    play(c.currentTime + 0.05);
  }).catch(() => { if (music === m) { music = null; if (onFail) onFail(); } });
}
export function stopMusic(swap = false) {
  if (!swap) wanted = null;
  if (!music || !ctx) { music = null; return; }
  const m = music; music = null; clearTimeout(m.timer);
  note('music off');
  const t = ctx.currentTime;
  m.g.gain.cancelScheduledValues(t); m.g.gain.setValueAtTime(Math.max(0.0001, m.g.gain.value), t); m.g.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
  setTimeout(() => { m.srcs.forEach(x => { try { x.stop(); } catch {} }); try { m.g.disconnect(); } catch {} }, 1400);
}
// the narrator calls this as it starts and finishes a line; music dips to 30% under the voice
export function duckMusic(on) {
  clearTimeout(duckTimer);
  const go = () => {
    ducked = on;
    if (!musicBus || !ctx) return;
    if (music) note(on ? 'duck' : 'unduck');
    const t = ctx.currentTime, g = musicBus.gain;
    g.cancelScheduledValues(t); g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(on ? MUSIC_VOL * DUCK : MUSIC_VOL, t + (on ? 0.25 : 1.2));
  };
  if (on) go(); else duckTimer = setTimeout(go, 700); // wait out the gap between sentences
}

export const sfx = {
  tap: () => tone(660, 0.07, 'triangle', 0.15),
  step: () => sample('step', 0.55) || tone(300 + Math.random() * 60, 0.06, 'triangle', 0.1),
  // a hero piece set down at the end of its move
  land: () => sample('land', 0.7) || tone(220, 0.08, 'triangle', 0.14),
  // a big Mist creature's footstep
  thud: () => sample('thud', 0.8, 0, 0.05) || tone(110 + Math.random() * 20, 0.12, 'sine', 0.22, -30),
  // the dice rattling in the hand: a quick flurry of little clicks, each at its own pitch
  diceShake: () => {
    if (sample('shake', 0.7)) return;
    let t = 0;
    for (let i = 0; i < 8; i++) {
      if (!sampleAt('click', 0.25 + Math.random() * 0.25, t, 1.25 + Math.random() * 0.4)) return tone(660, 0.07, 'triangle', 0.15);
      t += 0.04 + Math.random() * 0.06;
    }
  },
  // the dice hitting the table: a knock, then two little bounces
  diceLand: () => {
    if (sample('throw', 0.75)) return;
    if (!sampleAt('land', 0.6, 0, 1.2 + Math.random() * 0.1)) return tone(440, 0.06, 'triangle', 0.14);
    sampleAt('click', 0.35, 0.08 + Math.random() * 0.03, 1.4); sampleAt('click', 0.2, 0.17 + Math.random() * 0.04, 1.5);
  },
  // the single Mist Die hitting the table
  dieLand: () => sample('die', 0.75) || sfx.diceLand(),
  // one die settling
  dieTick: () => sample('click', 0.4, 0, 0.12) || tone(660, 0.07, 'triangle', 0.15),
  good: () => { tone(523, 0.12, 'triangle', 0.2); tone(784, 0.18, 'triangle', 0.2, 0, 0.1); },
  nope: () => { tone(330, 0.1, 'sine', 0.15, -40); tone(294, 0.14, 'sine', 0.12, -40, 0.1); },
  hit: () => { noise(0.12, 0.35, 600); tone(180, 0.12, 'square', 0.12, -80); },
  bonk: () => tone(140, 0.18, 'sine', 0.3, -60),
  pop: () => { tone(500, 0.08, 'sine', 0.3, 900); noise(0.06, 0.15, 3000); tone(1046, 0.12, 'triangle', 0.15, 0, 0.08); },
  fire: () => { noise(0.5, 0.35, 900, 0, 0.6); tone(120, 0.4, 'sawtooth', 0.08, 200); },
  heal: () => { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.18, 'sine', 0.15, 0, i * 0.07)); },
  hurt: () => { tone(220, 0.2, 'triangle', 0.25, -90); },
  block: () => { tone(880, 0.05, 'square', 0.1); noise(0.08, 0.2, 4000); },
  whoops: () => { tone(400, 0.25, 'sine', 0.2, -250); },
  spark: () => { [1046, 1318, 1568, 2093].forEach((f, i) => tone(f, 0.12, 'triangle', 0.12, 0, i * 0.05)); },
  mist: () => { noise(0.9, 0.12, 300, 0, 0.4); tone(98, 0.9, 'sine', 0.1, -20); },
  groan: () => { tone(160, 0.6, 'sawtooth', 0.05, -50); tone(164, 0.6, 'sine', 0.08, -50); },
  boom: () => { noise(0.8, 0.6, 120, 0, 0.5); tone(60, 0.7, 'sine', 0.5, -30); },
  roar: () => { noise(1.0, 0.55, 420, 0, 0.6); tone(110, 0.9, 'sawtooth', 0.22, -40); tone(165, 0.8, 'sawtooth', 0.12, -50); },
  kazoo: () => { tone(330, 0.15, 'sawtooth', 0.1); tone(392, 0.15, 'sawtooth', 0.1, 0, 0.16); tone(370, 0.25, 'sawtooth', 0.1, -30, 0.32); },
  teamup: () => { [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, 0.25, 'triangle', 0.16, 0, i * 0.06)); noise(0.4, 0.2, 2000, 0.25); },
  highfive: () => { noise(0.05, 0.4, 2500); tone(880, 0.1, 'triangle', 0.15, 200, 0.03); },
  hatch: () => { noise(0.1, 0.3, 2000); noise(0.1, 0.3, 2400, 0.25); [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.3, 'sine', 0.16, 0, 0.5 + i * 0.09)); },
  victory: () => { const n = [523, 523, 659, 784, 659, 784, 1046]; n.forEach((f, i) => tone(f, 0.22, 'triangle', 0.2, 0, i * 0.14)); },
  retreat: () => { [392, 349, 330, 392].forEach((f, i) => tone(f, 0.3, 'sine', 0.15, 0, i * 0.2)); },
  turn: () => tone(740, 0.1, 'sine', 0.12, 120),
  // Gorm's snowball: a rising whoosh as it flies, then a big soft SPLAT
  whoosh: () => { noise(0.75, 0.16, 600, 0, 0.7); noise(0.5, 0.12, 1800, 0.25, 0.9); tone(260, 0.7, 'sine', 0.05, 500); },
  splat: () => { noise(0.6, 0.6, 420, 0, 0.4); noise(0.35, 0.35, 2600, 0.02, 0.6); tone(80, 0.55, 'sine', 0.5, -40); tone(620, 0.25, 'triangle', 0.08, -400, 0.05); },
  splash: () => { noise(0.5, 0.35, 1400, 0, 0.3); tone(300, 0.3, 'sine', 0.1, -200); },
  choo: () => { noise(0.25, 0.25, 900); noise(0.25, 0.25, 900, 0.35); tone(587, 0.4, 'triangle', 0.12, 0, 0.7); tone(740, 0.4, 'triangle', 0.12, 0, 0.7); },
  travel: () => { [392, 440, 494, 523].forEach((f, i) => tone(f, 0.16, 'triangle', 0.12, 0, i * 0.12)); },
};

// Gentle bagpipe-like drone (two detuned saws through a lowpass) for ambience.
export function startDrone() {
  stopMusic(); // no music on the board: Adam talks nearly every turn
  if (!ctx || !enabled || drone) return;
  const g = ctx.createGain(); g.gain.value = 0.0001;
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 520;
  const os = [110, 110.6, 165].map(fr => { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fr; o.connect(f); o.start(); return o; });
  f.connect(g); g.connect(master);
  g.gain.exponentialRampToValueAtTime(0.025, ctx.currentTime + 3);
  drone = { g, os };
}
export function stopDrone() {
  if (!drone || !ctx) return;
  const d = drone; drone = null;
  d.g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1);
  setTimeout(() => d.os.forEach(o => o.stop()), 1200);
}

// Storybook theme for the story reels: a slow harp-like arpeggio on a Scottish pentatonic scale over a soft drone.
let theme = null;
export function startTheme(mood = 'warm') {
  if (!ctx || !enabled || theme) return;
  const scale = mood === 'misty' ? [196, 220, 233, 294, 330, 392] : [262, 294, 330, 392, 440, 523, 587];
  const pattern = [0, 2, 4, 5, 4, 2, 1, 3, 5, 6, 5, 3];
  let i = 0;
  const g = ctx.createGain(); g.gain.value = 0.0001; g.connect(master);
  g.gain.exponentialRampToValueAtTime(0.5, ctx.currentTime + 2);
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 380; f.connect(g);
  const dr = [131, 196].map(fr => { const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = fr; const og = ctx.createGain(); og.gain.value = 0.05; o.connect(og); og.connect(f); o.start(); return o; });
  const pluck = () => {
    if (!ctx || !theme) return;
    const t = ctx.currentTime, fr = scale[pattern[i++ % pattern.length] % scale.length];
    const o = ctx.createOscillator(), og = ctx.createGain();
    o.type = 'triangle'; o.frequency.value = fr;
    og.gain.setValueAtTime(0.0001, t); og.gain.exponentialRampToValueAtTime(0.09, t + 0.02); og.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
    o.connect(og); og.connect(g); o.start(t); o.stop(t + 1.7);
  };
  theme = { g, dr, mood, timer: setInterval(pluck, 520) };
}
export function stopTheme() {
  if (!theme || !ctx) return;
  const th = theme; theme = null; clearInterval(th.timer);
  th.g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1);
  setTimeout(() => th.dr.forEach(o => o.stop()), 1200);
}
