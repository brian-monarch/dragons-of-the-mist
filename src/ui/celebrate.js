// The Victory Show: what plays on the board after a win, before the victory card.
// The sun breaks through and the Mist blows away, the dragon wakes, fireworks go up in its colours,
// everyone bounces, Ember flies a lap and ROARs. About 7 seconds; a tap skips to the card.
// It runs after the save is written, so nothing here can touch progress. Any glitch skips to the card.
import { THREE } from './models.js';
import { easeOutBack } from './scene.js';
import { audioCtx } from './audio.js';
import { artURL, hasArt } from './art.js';

const lerp = (a, b, k) => a + (b - a) * k;

// ---------------------------------------------------------------- sparks: one GPU particle system, no canvas textures
const MAXP = 1200;
let sparks = null, P = [], ticking = false, lastT = 0;
function sparkSystem(scene) {
  if (sparks) { if (sparks.parent !== scene.scene) scene.scene.add(sparks); return sparks; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MAXP * 3), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(MAXP * 3), 3));
  g.setAttribute('alpha', new THREE.BufferAttribute(new Float32Array(MAXP), 1));
  g.setAttribute('size', new THREE.BufferAttribute(new Float32Array(MAXP), 1));
  const m = new THREE.ShaderMaterial({
    uniforms: { scale: { value: 800 } },
    vertexShader: `attribute float alpha; attribute float size; attribute vec3 color; varying float vA; varying vec3 vC; uniform float scale;
      void main() { vA = alpha; vC = color; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = size * scale / -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying float vA; varying vec3 vC;
      void main() { float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard; float core = smoothstep(0.22, 0.0, d);
        gl_FragColor = vec4(mix(vC, vec3(1.0), core * 0.35), smoothstep(0.5, 0.1, d) * vA); }`,
    transparent: true, depthWrite: false, toneMapped: false,
  });
  sparks = new THREE.Points(g, m);
  sparks.frustumCulled = false; sparks.renderOrder = 30;
  scene.scene.add(sparks);
  sparks.userData.scene = scene;
  return sparks;
}
const tmpC = new THREE.Color();
function emit(x, y, z, vx, vy, vz, color, { life = 1.2, size = 0.22, g = 2.2, drag = 1.4 } = {}) {
  if (P.length >= MAXP) P.shift();
  tmpC.set(color);
  P.push({ x, y, z, vx, vy, vz, life, age: 0, r: tmpC.r, gg: tmpC.g, b: tmpC.b, s: size, g, drag });
  if (!ticking) { ticking = true; lastT = performance.now(); requestAnimationFrame(tick); }
}
function tick() {
  const now = performance.now(), dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
  const geo = sparks.geometry, pos = geo.attributes.position.array, col = geo.attributes.color.array, al = geo.attributes.alpha.array, sz = geo.attributes.size.array;
  for (let i = P.length - 1; i >= 0; i--) {
    const p = P[i]; p.age += dt;
    if (p.age >= p.life) { P.splice(i, 1); continue; }
    const d = Math.exp(-p.drag * dt);
    p.vx *= d; p.vy = p.vy * d - p.g * dt; p.vz *= d;
    p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
  }
  for (let i = 0; i < MAXP; i++) {
    const p = P[i];
    if (!p) { al[i] = 0; continue; }
    pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z;
    col[i * 3] = p.r; col[i * 3 + 1] = p.gg; col[i * 3 + 2] = p.b;
    const k = p.age / p.life;
    al[i] = (k < 0.1 ? k / 0.1 : 1 - (k - 0.1) / 0.9) * (0.75 + 0.25 * Math.sin(p.age * 40 + i));
    sz[i] = p.s;
  }
  for (const a of ['position', 'color', 'alpha', 'size']) geo.attributes[a].needsUpdate = true;
  const sc = sparks.userData.scene;
  sparks.material.uniforms.scale.value = sc.renderer.domElement.height * 1.1;
  if (P.length) requestAnimationFrame(tick); else { ticking = false; for (let i = 0; i < MAXP; i++) al[i] = 0; geo.attributes.alpha.needsUpdate = true; }
}

// a puff of sparks from a point (used by the easter eggs): forward = towards the camera
export function burst(sc, p, colors, n, { up = 1, forward = 0, size = 0.22 } = {}) {
  sparkSystem(sc);
  for (let i = 0; i < n; i++) {
    const a = (Math.random() - 0.5) * 1.6;
    emit(p.x, p.y, p.z, Math.sin(a) * 1.6 + (Math.random() - 0.5), up * (0.5 + Math.random() * 1.5), forward * (0.6 + Math.random() * 0.6) + (Math.random() - 0.5), colors[i % colors.length], { life: 0.9, size, g: 0.8, drag: 2.2 });
  }
}

// ---------------------------------------------------------------- synth stings (Web Audio, like every sound in the game)
let muted = false;
function out() { const c = audioCtx(); return !muted && c && c.state === 'running' ? c : null; }
function note(f, d, type = 'triangle', v = 0.16, t0 = 0, slide = 0) {
  const c = out(); if (!c) return;
  const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + t0;
  o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.linearRampToValueAtTime(f + slide, t + d);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + d + 0.05);
}
function hiss(d, v, f, t0 = 0, sweep = 0) {
  const c = out(); if (!c) return;
  const len = Math.floor(c.sampleRate * d), buf = c.createBuffer(1, len, c.sampleRate), ch = buf.getChannelData(0);
  for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime + t0;
  fl.type = 'bandpass'; fl.frequency.setValueAtTime(f, t); if (sweep) fl.frequency.exponentialRampToValueAtTime(Math.max(60, f + sweep), t + d);
  g.gain.value = v; s.buffer = buf; s.connect(fl); fl.connect(g); g.connect(c.destination); s.start(t);
}
// each dragon gets its own little tune
const TUNES = {
  ember: [[523, 0], [659, .12], [784, .24], [1046, .38, .5]],
  bramble: [[262, 0], [330, .16], [392, .32], [523, .5, .5]],
  thistle: [[659, 0], [784, .1], [988, .2], [784, .3], [1175, .42, .45]],
  corrie: [[784, 0], [988, .14], [1175, .28], [1568, .44, .6]],
  frost: [[1568, 0], [1319, .12], [1760, .24], [2093, .38, .6]],
  puffer: [[392, 0], [392, .12], [523, .24], [659, .36], [784, .5, .5]],
  selkie: [[587, 0], [740, .16], [880, .32], [1175, .5, .6]],
  granite: [[196, 0], [247, .18], [294, .36], [392, .56, .6]],
  ailsa: [[440, 0], [554, .18], [659, .36], [880, .56, .7]],
  stonewing: [[220, 0], [330, .18], [440, .36], [660, .56, .7]],
  // the finale: a gentle loch song that climbs into a big finish
  nessie: [[392, 0], [494, .2], [587, .4], [784, .6], [988, .8], [1175, 1.0, .9]],
};
export const stings = {
  fanfare(dragon) { for (const [f, t, d = 0.22] of TUNES[dragon] || TUNES.ember) { note(f, d, 'triangle', 0.17, t); note(f / 2, d, 'sine', 0.1, t); } },
  whoosh() { hiss(0.55, 0.22, 800, 0, 2600); },
  bang() { hiss(0.7, 0.45, 300); note(70, 0.4, 'sine', 0.28, 0, -30); hiss(0.9, 0.1, 5000, 0.1); },
  sweep() { hiss(2.0, 0.16, 400, 0, 3000); [392, 494, 587, 784, 988].forEach((f, i) => note(f, 0.6, 'sine', 0.08, 0.5 + i * 0.16)); },
  roar() { hiss(0.9, 0.4, 500, 0, -300); note(110, 0.8, 'sawtooth', 0.11, 0, -40); note(165, 0.7, 'sawtooth', 0.06, 0.05, -50); },
  thud() { note(90, 0.25, 'sine', 0.38, 0, -40); hiss(0.15, 0.28, 1200); },
  peel() { hiss(0.18, 0.13, 3000, 0, 2000); },
};

// ---------------------------------------------------------------- moves
const bodyOf = o => o.userData.body || o;

async function jellyHop(sc, obj, h = 0.6, spin = false) {
  const b = bodyOf(obj), y0 = obj.position.y, r0 = obj.rotation.y;
  try {
    await sc.tween(0.09, k => b.scale.set(1 + k * 0.22, 1 - k * 0.28, 1));
    await sc.tween(0.26, k => { b.scale.set(lerp(1.22, 0.86, k), lerp(0.72, 1.2, k), 1); obj.position.y = y0 + Math.sin(k * Math.PI / 2) * h; if (spin) obj.rotation.y = r0 + k * Math.PI; });
    await sc.tween(0.22, k => { b.scale.set(lerp(0.86, 1, k), lerp(1.2, 1, k), 1); obj.position.y = y0 + Math.cos(k * Math.PI / 2) * h; if (spin) obj.rotation.y = r0 + Math.PI + k * Math.PI; });
    obj.position.y = y0; obj.rotation.y = r0;
    await sc.tween(0.07, k => b.scale.set(1 + k * 0.25, 1 - k * 0.3, 1));
    await sc.tween(0.22, k => b.scale.set(lerp(1.25, 1, k), lerp(0.7, 1, k), 1), easeOutBack);
  } finally { b.scale.set(1, 1, 1); obj.position.y = y0; obj.rotation.y = r0; }
}

async function sway(sc, obj, dur = 1.2) {
  const b = bodyOf(obj);
  try { await sc.tween(dur, k => { b.rotation.z = Math.sin(k * Math.PI * 4) * 0.22; b.scale.set(1 + Math.sin(k * Math.PI * 8) * 0.04, 1 - Math.sin(k * Math.PI * 8) * 0.05, 1); }); }
  finally { b.rotation.z = 0; b.scale.set(1, 1, 1); }
}

async function rocket(sc, x, z, colors, n, live) {
  const y1 = 2.4 + Math.random();
  let y = 0.3;
  stings.whoosh();
  await sc.tween(0.55, k => { y = lerp(0.3, y1, 1 - (1 - k) * (1 - k)); if (live()) emit(x, y, z, (Math.random() - 0.5) * 0.3, -0.4, (Math.random() - 0.5) * 0.3, '#ffe2a0', { life: 0.45, size: 0.13, g: 1 }); });
  if (!live()) return;
  stings.bang();
  for (let i = 0; i < n; i++) {
    const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, s = Math.sqrt(1 - u * u), sp = 3.6 + Math.random() * 0.8;
    emit(x, y1, z, Math.cos(a) * s * sp, u * sp + 0.6, Math.sin(a) * s * sp, colors[i % colors.length], { life: 1.4 + Math.random() * 0.5, size: 0.3 + Math.random() * 0.1, g: 1.4, drag: 1.7 });
  }
}

function overlay() {
  let el = document.getElementById('fxlayer');
  if (!el) { el = document.createElement('div'); el.id = 'fxlayer'; el.setAttribute('aria-hidden', 'true'); document.body.appendChild(el); }
  return el;
}

// The sun breaks through: rays, the mist blows off the board, the light turns gold.
async function mistClears(sc, calm) {
  if (!calm) { const r = document.createElement('div'); r.className = 'sunrays'; overlay().appendChild(r); setTimeout(() => r.remove(), 3600); }
  stings.sweep();
  sc.mist.set(null);
  const hemi = sc.hemi, sun = sc.sun, tint = sc.bg && sc.bg.visible && sc.bg.material.uniforms.tint.value;
  const h0 = hemi.color.clone(), hi0 = hemi.intensity, s0 = sun.color.clone(), si0 = sun.intensity;
  const t0 = tint ? tint.clone() : null;
  const gold = new THREE.Color('#fff1d8'), sunGold = new THREE.Color('#ffd89a');
  const m0 = sc.mistLevel || 0;
  for (const s of sc.mistPuffs) { s.userData.rBlow = s.userData.r; s.userData.oBlow = s.material.opacity; }
  await sc.tween(calm ? 1.0 : 1.8, k => {
    sc.setMistLevel(m0 * (1 - k));
    hemi.color.copy(h0).lerp(gold, k); hemi.intensity = lerp(hi0, Math.max(hi0, 1.7), k);
    sun.color.copy(s0).lerp(sunGold, k); sun.intensity = lerp(si0, Math.max(si0, 2.0), k);
    if (tint) tint.set(lerp(t0.x, 1, k), lerp(t0.y, 0.86, k), lerp(t0.z, 0.58, k), lerp(t0.w, 0.16, k));
    for (const s of sc.mistPuffs) { s.userData.r = s.userData.rBlow + k * 9; s.material.opacity = s.userData.oBlow * (1 - k); }
  });
}

async function wakeDragon(sc, colors, sparkN) {
  const d = [...sc.objObjs.values()].find(o => o.userData.isDragon);
  await sc.wakeDragon();
  if (!d) return null;
  const wp = new THREE.Vector3(); d.getWorldPosition(wp);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.55, 48), new THREE.MeshBasicMaterial({ color: colors[0], transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.set(wp.x, wp.y + 0.1, wp.z); sc.scene.add(ring);
  for (let i = 0; i < sparkN; i++) { const a = Math.random() * Math.PI * 2; emit(wp.x, wp.y + 0.6, wp.z, Math.cos(a) * 2.2, 1.5 + Math.random() * 2, Math.sin(a) * 2.2, colors[i % colors.length], { life: 1.1, size: 0.18 }); }
  sc.tween(1.2, k => { ring.scale.setScalar(1 + k * 5); ring.material.opacity = 1 - k; }).finally(() => { sc.scene.remove(ring); ring.geometry.dispose(); ring.material.dispose(); });
  return d;
}

// Ember leaves the young hero's shoulder, flies a lap with a spark trail, ROARs and flies home.
async function emberLap(sc, calm) {
  const e = sc.ember; if (!e || !e.parent) return;
  const parent = e.parent, keep = { p: e.position.clone(), q: e.quaternion.clone(), s: e.scale.clone() };
  sc.scene.attach(e);
  try {
    const start = e.position.clone(), R = 2.6, cy = 2.2;
    await sc.tween(0.45, k => { e.position.set(lerp(start.x, R, k), lerp(start.y, cy, k), lerp(start.z, 0, k)); e.scale.copy(keep.s).multiplyScalar(lerp(1, 1.5, k)); });
    await sc.tween(2.0, k => {
      const a = k * Math.PI * 2;
      e.position.set(Math.cos(a) * R, cy + Math.sin(a * 2) * 0.5, -Math.sin(a) * R * 1.2 - 0.8 * Math.sin(a / 2));
      bodyOf(e).rotation.z = Math.sin(a * 3) * 0.25;
      if (Math.random() < 0.8) emit(e.position.x, e.position.y - 0.1, e.position.z, (Math.random() - 0.5) * 0.4, -0.3, (Math.random() - 0.5) * 0.4, ['#ffb347', '#ffd166', '#ff7a3a'][Math.floor(Math.random() * 3)], { life: 0.8, size: 0.16, g: 0.6 });
    });
    const hover = new THREE.Vector3(0, 2.4, -0.5);
    await sc.tween(0.35, k => { e.position.lerp(hover, k); bodyOf(e).rotation.z *= 1 - k; });
    stings.roar(); sc.shakeCam(0.3);
    if (!calm) { const t = document.createElement('div'); t.className = 'roar-word'; t.textContent = 'ROAR!'; overlay().appendChild(t); setTimeout(() => t.remove(), 1400); }
    const ep = e.position.clone();
    for (let i = 0; i < (calm ? 40 : 120); i++) { const a = (Math.random() - 0.5) * 1.1; emit(ep.x, ep.y, ep.z + 0.1, Math.sin(a) * 3.5, -0.6 + Math.random() * 1.6, 3 + Math.random() * 2, ['#ff7a3a', '#ffb347', '#ffe08a', '#ff5a2a'][i % 4], { life: 0.9, size: 0.26, g: -0.6, drag: 2.2 }); }
    await sc.tween(0.5, k => bodyOf(e).scale.setScalar(1 + Math.sin(k * Math.PI) * 0.35));
    await sc.wait(0.3);
    const back = parent.localToWorld(keep.p.clone());
    const p0 = e.position.clone();
    await sc.tween(0.55, k => { e.position.lerpVectors(p0, back, k); e.position.y += Math.sin(k * Math.PI) * 0.6; e.scale.copy(keep.s).multiplyScalar(lerp(1.5, 1, k)); });
  } finally {
    parent.add(e); e.position.copy(keep.p); e.quaternion.copy(keep.q); e.scale.copy(keep.s);
    bodyOf(e).rotation.z = 0; bodyOf(e).scale.set(1, 1, 1);
  }
}

// ---------------------------------------------------------------- the show
// firework colours for each dragon (bright enough to read on a day sky)
export const DRAGON_COLORS = {
  ember: ['#ff8a3a', '#ffd166', '#fff1b8'], bramble: ['#7fbf6a', '#c9f08f', '#e8b64a'], thistle: ['#b48cf0', '#f3c6ff', '#e8b64a'],
  corrie: ['#ffffff', '#bfe3ff', '#e8b64a'], frost: ['#9fe3ff', '#ffffff', '#7fb8ff'], puffer: ['#ff7a3a', '#ffd166', '#cfd6dc'],
  selkie: ['#7fd1d8', '#ffffff', '#4f86a8'], granite: ['#e8b64a', '#ffffff', '#b9c2b0'], ailsa: ['#ff5a2a', '#ffb347', '#ffe08a'],
  stonewing: ['#cfe3d0', '#e8b64a', '#ffffff'], nessie: ['#7fd1d8', '#ffd166', '#c8b4ff'],
};
// opts: { dragon: scenario dragon id, colors: [3 colours], calm }
export async function victoryShow(sc, { dragon = 'ember', calm = false } = {}) {
  const colors = DRAGON_COLORS[dragon] || DRAGON_COLORS.ember;
  sparkSystem(sc);
  muted = false;
  let skipped = false;
  const live = () => !skipped;
  const speed = sc.timeScale ?? 1;
  const skip = () => {
    if (skipped) return;
    skipped = true; muted = true;
    sc.timeScale = 0.001; // every board tween finishes at once
  };
  const onTap = () => skip();
  window.addEventListener('pointerdown', onTap, true);
  const run = async () => {
    await mistClears(sc, calm);
    if (!live()) return;
    await wakeDragon(sc, colors, calm ? 20 : 60);
    if (!live()) return;
    stings.fanfare(dragon);
    const spots = calm ? [[0, 0.4]] : [[-1.8, 0.4], [1.7, -0.6], [0, 1.4], [-1.1, -1.6]];
    spots.forEach(([x, z], i) => setTimeout(() => live() && rocket(sc, x, z, colors, calm ? 60 : 150, live), 150 + i * 450));
    const d = [...sc.objObjs.values()].find(o => o.userData.isDragon && o.visible);
    const [a, b] = sc.heroObjs;
    const dance = async () => {
      await jellyHop(sc, a, 0.55); if (!live()) return;
      await jellyHop(sc, b, 0.55); if (!live()) return;
      const all = [a, b, d].filter(Boolean);
      await Promise.all(all.map((o, i) => sc.wait(i * 0.08).then(() => jellyHop(sc, o, 0.7, o !== d))));
      if (!live()) return;
      await Promise.all(all.map(o => sway(sc, o, 1.1)));
    };
    await Promise.all([calm ? Promise.resolve() : emberLap(sc, calm), sc.wait(0.3).then(dance)]);
  };
  try { await run(); } catch (err) { console.warn('victory show skipped', err); }
  finally {
    window.removeEventListener('pointerdown', onTap, true);
    sc.timeScale = speed;
    muted = false;
  }
  return { skipped };
}

// ---------------------------------------------------------------- the victory card: confetti cannons, medal stamp, stickers pop in
function cannons(calm) {
  const colors = ['#e2506b', '#e8b64a', '#4f86a8', '#8fb08a', '#8a6bb8', '#e0703a', '#fff6dc'];
  const W = innerWidth, H = innerHeight, layer = overlay(), per = calm ? 8 : 40;
  for (const side of [0, 1]) for (let i = 0; i < per; i++) {
    const c = document.createElement('i'); c.className = 'cannon-bit' + (i % 3 === 0 ? ' long' : '');
    c.style.background = colors[(i + side) % colors.length];
    layer.appendChild(c);
    const x0 = side ? W + 10 : -10, y0 = H - 40;
    const ang = (side ? 122 : 58) * Math.PI / 180 + (Math.random() - 0.5) * 0.5, sp = H * (0.95 + Math.random() * 0.55);
    const vx = Math.cos(ang) * sp * 0.55, vy = -Math.sin(ang) * sp, g = H * 0.72, T = 2.2 + Math.random() * 0.8, spin = (Math.random() * 6 - 3) * 360;
    const frames = [];
    for (let s = 0; s <= 14; s++) {
      const t = s / 14 * T, drag = 1 - Math.exp(-1.6 * t);
      frames.push({ transform: `translate3d(${x0 + vx * drag / 1.6 + Math.sin(t * 6 + i) * 14}px,${y0 + vy * drag / 1.6 + 0.5 * g * t * t}px,0) rotate(${spin * s / 14}deg) rotateX(${s * 70 + i * 13}deg)`, opacity: s > 11 ? (14 - s) / 3 : 1 });
    }
    const an = c.animate(frames, { duration: T * 1000, delay: Math.random() * 180 + side * 60, easing: 'linear', fill: 'both' });
    an.onfinish = () => c.remove();
  }
}

// Call right after the outcome sheet is shown. badge: the medal element; stickers: the sticker elements in order.
export function animateVictoryCard(sheet, badge, stickers, { calm = false } = {}) {
  try {
    cannons(calm);
    badge.classList.remove('stamp'); badge.classList.add('pre'); void badge.offsetWidth;
    stickers.forEach(s => s.classList.add('stk-wait'));
    setTimeout(() => {
      badge.classList.remove('pre'); badge.classList.add('stamp'); stings.thud();
      if (!calm) sheet.animate([{ transform: 'none' }, { transform: 'translateY(6px) rotate(-.6deg)' }, { transform: 'translateY(-2px) rotate(.4deg)' }, { transform: 'none' }], { duration: 260 });
    }, 450);
    stickers.forEach((s, i) => setTimeout(() => { s.classList.remove('stk-wait'); s.classList.add('stk-in'); stings.peel(); }, 850 + i * 320));
  } catch { badge.classList.remove('pre'); stickers.forEach(s => s.classList.remove('stk-wait')); }
}

// A boss turns back into their true self (after each scenario win): the misty picture in a swirl of purple mist,
// a gold burst, then the freed picture and their thank-you. Tap skips. say(text) narrates; resolves when done.
export async function freedShow({ misty, freed, name, line, calm = false, say = null }) {
  const host = document.createElement('div');
  host.className = 'freed-show' + (calm ? ' calm' : '');
  const pic = (id, cls) => hasArt(id) ? `<img class="${cls}" src="${artURL(id)}" alt="">` : `<span class="${cls} fs-blank">?</span>`;
  host.innerHTML = `<div class="fs-ring"><i class="fs-mist m1"></i><i class="fs-mist m2"></i><i class="fs-mist m3"></i>${pic(misty, 'fs-from')}<i class="fs-burst"></i>${pic(freed, 'fs-to')}</div>
    <p class="fs-name">${name}</p><p class="fs-line"></p><p class="fs-hint">Tap to go on</p>`;
  document.body.appendChild(host);
  let done = false, resolveIt;
  const p = new Promise(r => { resolveIt = r; });
  const end = () => { if (done) return; done = true; host.classList.add('out'); setTimeout(() => { host.remove(); resolveIt(); }, 350); };
  host.addEventListener('pointerdown', () => { if (host.classList.contains('changed')) end(); else { host.classList.add('changed'); } });
  try { stings.sweep(); } catch { /* no audio */ }
  setTimeout(() => {
    if (done) return;
    host.classList.add('changed');
    try { stings.roar && stings.fanfare('ember'); } catch { /* no audio */ }
    host.querySelector('.fs-line').textContent = line;
    const spoken = say ? say(line) : null;
    Promise.resolve(spoken).then(() => setTimeout(end, 1400));
    setTimeout(end, 9000); // never hold the victory card for long
  }, calm ? 900 : 1900);
  return p;
}
