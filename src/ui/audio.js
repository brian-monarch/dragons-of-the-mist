// All sound is synthesized with Web Audio: no files, works offline.
let ctx = null, master = null, enabled = true, drone = null;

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
  const old = ctx, hadDrone = !!drone, mood = theme && theme.mood;
  if (drone) { drone.os.forEach(o => { try { o.stop(); } catch {} }); drone = null; }
  if (theme) { clearInterval(theme.timer); theme = null; }
  ctx = null; clock = null; stuck = 0;
  try { old.onstatechange = null; Promise.resolve(old.close()).catch(() => {}); } catch {}
  build();
  if (hadDrone) startDrone();
  if (mood) startTheme(mood);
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

export function setSound(on) { enabled = on; if (master) master.gain.value = on ? 0.55 : 0; if (!on) stopDrone(); }
export function unlockAudio() {
  // iPhones mute Web Audio when the ring/silent switch is on silent (the narrator, music and sounds all go
  // through it). Saying this is "playback", like a video, makes it play anyway (Safari 17+).
  try { if (navigator.audioSession && navigator.audioSession.type !== 'playback') navigator.audioSession.type = 'playback'; } catch {}
  if (!ctx) { build(); if (!ctx) return; }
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

export const sfx = {
  tap: () => tone(660, 0.07, 'triangle', 0.15),
  step: () => tone(300 + Math.random() * 60, 0.06, 'triangle', 0.1),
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
  kazoo: () => { tone(330, 0.15, 'sawtooth', 0.1); tone(392, 0.15, 'sawtooth', 0.1, 0, 0.16); tone(370, 0.25, 'sawtooth', 0.1, -30, 0.32); },
  teamup: () => { [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, 0.25, 'triangle', 0.16, 0, i * 0.06)); noise(0.4, 0.2, 2000, 0.25); },
  highfive: () => { noise(0.05, 0.4, 2500); tone(880, 0.1, 'triangle', 0.15, 200, 0.03); },
  hatch: () => { noise(0.1, 0.3, 2000); noise(0.1, 0.3, 2400, 0.25); [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.3, 'sine', 0.16, 0, 0.5 + i * 0.09)); },
  victory: () => { const n = [523, 523, 659, 784, 659, 784, 1046]; n.forEach((f, i) => tone(f, 0.22, 'triangle', 0.2, 0, i * 0.14)); },
  retreat: () => { [392, 349, 330, 392].forEach((f, i) => tone(f, 0.3, 'sine', 0.15, 0, i * 0.2)); },
  turn: () => tone(740, 0.1, 'sine', 0.12, 120),
  splash: () => { noise(0.5, 0.35, 1400, 0, 0.3); tone(300, 0.3, 'sine', 0.1, -200); },
  choo: () => { noise(0.25, 0.25, 900); noise(0.25, 0.25, 900, 0.35); tone(587, 0.4, 'triangle', 0.12, 0, 0.7); tone(740, 0.4, 'triangle', 0.12, 0, 0.7); },
  travel: () => { [392, 440, 494, 523].forEach((f, i) => tone(f, 0.16, 'triangle', 0.12, 0, i * 0.12)); },
};

// Gentle bagpipe-like drone (two detuned saws through a lowpass) for ambience.
export function startDrone() {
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
