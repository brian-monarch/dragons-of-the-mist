// Celebration Lab: prototypes of win celebrations on the real board, real art and real sounds.
// Not part of the game. Each direction can be played on its own; "All together" chains the recommended set.
import { THREE } from '../src/ui/models.js';
import { BoardScene, easeOutBack } from '../src/ui/scene.js';
import { createGame, SCENARIOS, key, COLS, ROWS } from '../src/engine/index.js';
import { artIdFor, makeStandee, makeProp, artURL, BASE_FRIEND } from '../src/ui/art.js';
import { sfx, unlockAudio, audioCtx } from '../src/ui/audio.js';
import { speak, stop as stopVoice } from '../src/ui/narrator.js';
import { paintedBackdrop } from '../src/ui/storyart.js';
import { scenarioPlace } from '../src/ui/reels.js';
import { VICTORY_LINES } from '../src/ui/script.js';
import { ICON } from '../src/ui/icons.js';
import { playReel } from '../src/ui/storyreel.js';

const $ = id => document.getElementById(id);
const NAMES = ['Nolan', 'Chris'];

// three places to try it in: where the heroes stand at the win, which foes are left to pop
const PLACES = {
  2: { name: 'Stirling Bridge', dragon: 'bramble', color: ['#7fbf6a', '#e8b64a', '#c9f08f'], dragonAt: [2, 4], heroes: [[2, 2], [4, 2]], foes: [[1, 1], [5, 2]], ember: 'hatchling', medal: 'medalGold', sticker: ['Bridge Crosser', 'bridge'] },
  3: { name: 'Loch Lomond', dragon: 'thistle', color: ['#b48cf0', '#f3c6ff', '#e8b64a'], dragonAt: [3, 5], heroes: [[2, 3], [4, 3]], foes: [[1, 4], [5, 5]], ember: 'hatchling', medal: 'medalGold', sticker: ['Unicorn Friend', 'unicorn'] },
  5: { name: 'Ben Nevis', dragon: 'frost', color: ['#9fe3ff', '#ffffff', '#7fb8ff'], dragonAt: [3, 6], heroes: [[3, 4], [5, 4]], foes: [[1, 3], [6, 5]], ember: 'small', medal: 'medalSilver', sticker: ['Snow Climber', 'star'] },
};
let placeId = 3;

// ---------------------------------------------------------------- the board
const scene = new BoardScene($('board'));
scene.setMargins(64, 230);
let state = null, extras = [];
let run = 0; // bumps on every reset, so an old sequence stops

function reset() {
  const url = resetBoard();
  // resolves once the painted backdrop is on screen (so light and tint changes stick)
  return new Promise(res => { const t0 = performance.now(); const chk = () => { const m = scene.bg && scene.bg.material.uniforms.map.value; if (!url || (m && m.image && m.image.src === url) || performance.now() - t0 > 2500) res(); else setTimeout(chk, 40); }; chk(); });
}

function resetBoard() {
  run++;
  stopVoice();
  for (const e of extras) e.parent && e.parent.remove(e);
  extras = [];
  closeCard();
  $('fxlayer').innerHTML = '';
  const P = PLACES[placeId];
  state = createGame({ scenario: SCENARIOS[placeId], heroes: [{ id: 'rory', cloak: '#d9643a', name: NAMES[0] }, { id: 'hamish', cloak: '#3f7d4e', name: NAMES[1] }], seed: 7 });
  state.heroes.forEach((h, i) => { [h.x, h.y] = P.heroes[i]; });
  state.foes = state.foes.slice(0, 2);
  state.foes.forEach((f, i) => { [f.x, f.y] = P.foes[i]; });
  state.objects = state.objects.filter(o => o.type === 'sleepdragon');
  state.objects.forEach(o => { delete o.hiddenUntil; delete o.underwater; [o.x, o.y] = P.dragonAt; });
  state.fog = state.fog.map(() => false);
  state.ember = P.ember;
  scene.timeScale = 1;
  scene.build(state);
  const place = scenarioPlace(placeId);
  scene.setPlace(place && paintedBackdrop(place.bg, place.time), place && place.time);
  scene.setMistLevel(2);
  scene.resetView(false);
  $('placeName').textContent = P.name;
  $('bag').classList.remove('show'); $('bag-n').textContent = '0';
  return place && paintedBackdrop(place.bg, place.time);
}

// ---------------------------------------------------------------- helpers
const alive = r => r === run;
const wait = s => scene.wait(s);
const tween = (d, fn, ease) => scene.tween(d, fn, ease);
const lerp = (a, b, k) => a + (b - a) * k;
const dragonObj = () => [...scene.objObjs.values()].find(o => o.userData.isDragon);
const bodyOf = o => o.userData.body || o;

// a cartoon hop: squash down, stretch up, squash on landing, spring back
async function jellyHop(obj, h = 0.6, spin = false) {
  const b = bodyOf(obj), y0 = obj.position.y, r0 = obj.rotation.y;
  await tween(0.09, k => b.scale.set(1 + k * 0.22, 1 - k * 0.28, 1));
  await tween(0.26, k => { b.scale.set(lerp(1.22, 0.86, k), lerp(0.72, 1.2, k), 1); obj.position.y = y0 + Math.sin(k * Math.PI / 2) * h; if (spin) obj.rotation.y = r0 + k * Math.PI; });
  await tween(0.22, k => { b.scale.set(lerp(0.86, 1, k), lerp(1.2, 1, k), 1); obj.position.y = y0 + Math.cos(k * Math.PI / 2) * h; if (spin) obj.rotation.y = r0 + Math.PI + k * Math.PI; });
  obj.position.y = y0; obj.rotation.y = r0;
  await tween(0.07, k => b.scale.set(1 + k * 0.25, 1 - k * 0.3, 1));
  await tween(0.22, k => b.scale.set(lerp(1.25, 1, k), lerp(0.7, 1, k), 1), easeOutBack);
}

async function sway(obj, dur = 1.4) {
  const b = bodyOf(obj);
  await tween(dur, k => { b.rotation.z = Math.sin(k * Math.PI * 4) * 0.22; b.scale.set(1 + Math.sin(k * Math.PI * 8) * 0.04, 1 - Math.sin(k * Math.PI * 8) * 0.05, 1); });
  b.rotation.z = 0; b.scale.set(1, 1, 1);
}

// ---------------------------------------------------------------- sparks (one GPU particle system, no canvas textures)
const MAXP = 1400;
const sparkGeo = new THREE.BufferGeometry();
const pPos = new Float32Array(MAXP * 3), pCol = new Float32Array(MAXP * 3), pA = new Float32Array(MAXP), pS = new Float32Array(MAXP);
sparkGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
sparkGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
sparkGeo.setAttribute('alpha', new THREE.BufferAttribute(pA, 1));
sparkGeo.setAttribute('size', new THREE.BufferAttribute(pS, 1));
const sparkMat = new THREE.ShaderMaterial({
  uniforms: { scale: { value: 300 } },
  vertexShader: `attribute float alpha; attribute float size; attribute vec3 color; varying float vA; varying vec3 vC; uniform float scale;
    void main() { vA = alpha; vC = color; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = size * scale / -mv.z; gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `varying float vA; varying vec3 vC;
    void main() { float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard; float core = smoothstep(0.22, 0.0, d); float a = smoothstep(0.5, 0.1, d) * vA;
      gl_FragColor = vec4(mix(vC, vec3(1.0), core * 0.35), a); }`,
  transparent: true, depthWrite: false, blending: THREE.NormalBlending, toneMapped: false,
});
const sparks = new THREE.Points(sparkGeo, sparkMat);
sparks.frustumCulled = false; sparks.renderOrder = 30;
scene.scene.add(sparks);
const P = []; // live particles {x,y,z,vx,vy,vz,life,age,c,s,g,drag}
const tmpC = new THREE.Color();
function emit(x, y, z, vx, vy, vz, color, { life = 1.2, size = 0.22, g = 2.2, drag = 1.4 } = {}) {
  if (P.length >= MAXP) P.shift();
  tmpC.set(color);
  P.push({ x, y, z, vx, vy, vz, life, age: 0, r: tmpC.r, gg: tmpC.g, b: tmpC.b, s: size, g, drag });
}
let lastT = performance.now();
function tickSparks() {
  const now = performance.now(), dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
  for (let i = P.length - 1; i >= 0; i--) {
    const p = P[i]; p.age += dt;
    if (p.age >= p.life) { P.splice(i, 1); continue; }
    const d = Math.exp(-p.drag * dt);
    p.vx *= d; p.vy = p.vy * d - p.g * dt; p.vz *= d;
    p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
  }
  for (let i = 0; i < MAXP; i++) {
    const p = P[i];
    if (!p) { pA[i] = 0; continue; }
    pPos[i * 3] = p.x; pPos[i * 3 + 1] = p.y; pPos[i * 3 + 2] = p.z;
    pCol[i * 3] = p.r; pCol[i * 3 + 1] = p.gg; pCol[i * 3 + 2] = p.b;
    const k = p.age / p.life;
    pA[i] = (k < 0.1 ? k / 0.1 : 1 - (k - 0.1) / 0.9) * (0.75 + 0.25 * Math.sin(p.age * 40 + i));
    pS[i] = p.s;
  }
  sparkGeo.attributes.position.needsUpdate = sparkGeo.attributes.color.needsUpdate = sparkGeo.attributes.alpha.needsUpdate = sparkGeo.attributes.size.needsUpdate = true;
  sparkMat.uniforms.scale.value = scene.renderer.domElement.height * 1.1;
  requestAnimationFrame(tickSparks);
}
tickSparks();

// one firework: a rising rocket with a trail, then a round burst in the dragon's colours
async function rocket(x, z, colors, r) {
  const y1 = 2.4 + Math.random() * 1.0;
  let y = 0.3;
  firework.whoosh();
  await tween(0.55, k => { y = lerp(0.3, y1, 1 - (1 - k) * (1 - k)); emit(x, y, z, (Math.random() - 0.5) * 0.3, -0.4, (Math.random() - 0.5) * 0.3, '#ffe2a0', { life: 0.45, size: 0.13, g: 1 }); });
  if (!alive(r)) return;
  firework.bang();
  const n = 150;
  for (let i = 0; i < n; i++) {
    const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, s = Math.sqrt(1 - u * u), sp = 3.6 + Math.random() * 0.8;
    emit(x, y1, z, Math.cos(a) * s * sp, u * sp + 0.6, Math.sin(a) * s * sp, colors[i % colors.length], { life: 1.4 + Math.random() * 0.5, size: 0.3 + Math.random() * 0.1, g: 1.4, drag: 1.7 });
  }
}

// ---------------------------------------------------------------- synth stings (Web Audio, like every sound in the game)
const firework = {
  out() { const c = audioCtx(); return c && c.state === 'running' ? c : null; },
  note(f, d, type = 'triangle', v = 0.16, t0 = 0, slide = 0) {
    const c = this.out(); if (!c) return;
    const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + t0;
    o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.linearRampToValueAtTime(f + slide, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + d + 0.05);
  },
  hiss(d, v, f, t0 = 0, sweep = 0) {
    const c = this.out(); if (!c) return;
    const len = Math.floor(c.sampleRate * d), buf = c.createBuffer(1, len, c.sampleRate), ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime + t0;
    fl.type = 'bandpass'; fl.frequency.setValueAtTime(f, t); if (sweep) fl.frequency.exponentialRampToValueAtTime(f + sweep, t + d);
    g.gain.value = v; s.buffer = buf; s.connect(fl); fl.connect(g); g.connect(c.destination); s.start(t);
  },
  whoosh() { this.hiss(0.55, 0.25, 800, 0, 2600); },
  bang() { this.hiss(0.7, 0.5, 300); this.note(70, 0.4, 'sine', 0.3, 0, -30); this.hiss(0.9, 0.12, 5000, 0.1); },
  // each dragon gets its own little tune
  fanfare(dragon) {
    const T = { bramble: [[262, 0], [330, .16], [392, .32], [523, .5, .5]], thistle: [[659, 0], [784, .1], [988, .2], [784, .3], [1175, .42, .45]], frost: [[1568, 0], [1319, .12], [1760, .24], [2093, .38, .6]] }[dragon] || [[523, 0], [659, .14], [784, .28], [1046, .42, .5]];
    for (const [f, t, d = 0.22] of T) { this.note(f, d, 'triangle', 0.17, t); this.note(f / 2, d, 'sine', 0.1, t); }
  },
  sweep() { this.hiss(2.0, 0.18, 400, 0, 3000); [392, 494, 587, 784, 988].forEach((f, i) => this.note(f, 0.6, 'sine', 0.08, 0.6 + i * 0.18)); },
  roar() { this.hiss(0.9, 0.45, 500, 0, -300); this.note(110, 0.8, 'sawtooth', 0.12, 0, -40); this.note(165, 0.7, 'sawtooth', 0.07, 0.05, -50); },
  thud() { this.note(90, 0.25, 'sine', 0.4, 0, -40); this.hiss(0.15, 0.3, 1200); },
  coin(i) { this.note(1318 + (i % 4) * 110, 0.12, 'triangle', 0.08, 0); this.note(1975 + (i % 3) * 120, 0.18, 'sine', 0.05, 0.05); },
  peel() { this.hiss(0.18, 0.15, 3000, 0, 2000); },
};

// ---------------------------------------------------------------- 1. Mist clears
async function mistClears(r) {
  const P = PLACES[placeId], st = state;
  // start under the Mist: thick mist, grey light, a drained backdrop
  scene.setMistLevel(8);
  const fog = st.fog.map((_, i) => { const x = i % COLS, y = Math.floor(i / COLS); return !st.heroes.some(h => Math.abs(h.x - x) + Math.abs(h.y - y) <= 1) && Math.random() < 0.55; });
  scene.mist.set(fog, true);
  const tint = scene.bg && scene.bg.material.uniforms.tint.value;
  const hemi = scene.hemi, sun = scene.sun;
  const from = { hc: hemi.color.clone(), hi: hemi.intensity, sc: sun.color.clone(), si: sun.intensity };
  hemi.color.set('#b9c2d0'); hemi.intensity = 0.85; sun.color.set('#c9d0dc'); sun.intensity = 0.55;
  if (tint) tint.set(0.6, 0.64, 0.7, 0.62);
  await wait(0.7); if (!alive(r)) return;
  // the last foes pop into villagers
  await popFoes(r); if (!alive(r)) return;
  // then the sun breaks through and the mist blows away
  firework.sweep();
  rays(true);
  scene.mist.set(st.fog.map(() => false));
  const gold = { hc: new THREE.Color('#fff1d8'), sc: new THREE.Color('#ffd89a') };
  const grey = { hc: hemi.color.clone(), sc: sun.color.clone() };
  for (const s of scene.mistPuffs) s.userData.r1 = s.userData.r;
  await tween(2.2, k => {
    scene.setMistLevel(8 * (1 - k));
    hemi.color.copy(grey.hc).lerp(gold.hc, k); hemi.intensity = lerp(0.85, 1.75, k);
    sun.color.copy(grey.sc).lerp(gold.sc, k); sun.intensity = lerp(0.55, 2.1, k);
    if (tint) tint.set(lerp(0.62, 1, k), lerp(0.66, 0.86, k), lerp(0.72, 0.55, k), lerp(0.62, 0.16, k));
    for (const s of scene.mistPuffs) { s.userData.r = s.userData.r1 + k * 9; s.material.opacity = 0.6 * (1 - k); }
  });
  if (!alive(r)) return;
  await wakeDragon(r);
  scene._restoreLight = from;
}

function rays(on) {
  let el = $('rays');
  if (!el) { el = document.createElement('div'); el.id = 'rays'; $('fxlayer').appendChild(el); }
  el.classList.toggle('on', on);
}

async function popFoes(r) {
  for (const f of [...state.foes]) {
    const o = scene.foeObjs.get(f.uid); if (!o) continue;
    sfx.pop();
    const pos = o.position.clone();
    await tween(0.12, k => o.scale.setScalar(1 + k * 0.3));
    scene.ents.remove(o); scene.foeObjs.delete(f.uid);
    scene.puff(f.x, f.y);
    const v = makeStandee(artIdFor('object', { type: 'villager' }), { kind: 'friend', base: BASE_FRIEND });
    v.position.copy(pos); scene.ents.add(v); extras.push(v);
    jellyHop(v, 0.5);
    await wait(0.25); if (!alive(r)) return;
  }
  state.foes = [];
}

async function wakeDragon(r) {
  const d = dragonObj(); if (!d) return;
  const P = PLACES[placeId];
  // a golden ring rolls out from the dragon as it wakes
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.55, 48), new THREE.MeshBasicMaterial({ color: P.color[0], transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.copy(d.position); ring.position.y += 0.1; scene.fx.add(ring); extras.push(ring);
  await scene.wakeDragon();
  sfx.hatch();
  for (let i = 0; i < 60; i++) { const a = Math.random() * Math.PI * 2; emit(d.position.x, 0.6, d.position.z, Math.cos(a) * 2.2, 1.5 + Math.random() * 2, Math.sin(a) * 2.2, P.color[i % 3], { life: 1.1, size: 0.18 }); }
  tween(1.2, k => { ring.scale.setScalar(1 + k * 5); ring.material.opacity = 1 - k; }).then(() => scene.fx.remove(ring));
  await jellyHop(d, 0.5);
}

// ---------------------------------------------------------------- 2. Board party: fireworks + dance
async function boardParty(r, { skipIntro = false } = {}) {
  const P = PLACES[placeId];
  if (!skipIntro) { await popFoes(r); if (!alive(r)) return; await wakeDragon(r); if (!alive(r)) return; }
  firework.fanfare(P.dragon);
  const spots = [[-1.8, 0.4], [1.7, -0.6], [0, 1.4], [-1.1, -1.6], [1.6, 1.8]];
  spots.forEach(([x, z], i) => setTimeout(() => alive(r) && rocket(x, z, P.color, r), i * 420));
  await dance(r);
}

async function dance(r) {
  const [a, b] = scene.heroObjs, d = dragonObj(), vs = extras.filter(e => e.userData && e.userData.body);
  // take turns, then everyone together with a spin
  await jellyHop(a, 0.55); if (!alive(r)) return;
  await jellyHop(b, 0.55); if (!alive(r)) return;
  const all = [a, b, d, ...vs].filter(Boolean);
  await Promise.all(all.map((o, i) => wait(i * 0.08).then(() => jellyHop(o, 0.7, o === a || o === b))));
  if (!alive(r)) return;
  await Promise.all(all.map(o => sway(o, 1.2)));
}

// ---------------------------------------------------------------- 3. Ember's victory lap
async function emberLap(r) {
  const e = scene.ember; if (!e) return;
  const parent = e.parent, keep = { p: e.position.clone(), q: e.quaternion.clone(), s: e.scale.clone() };
  scene.fx.attach(e);
  const start = e.position.clone();
  const R = 2.6, cy = 2.2;
  sfx.spark();
  // up and around the board, leaving a trail of sparks
  await tween(0.45, k => { e.position.set(lerp(start.x, R, k), lerp(start.y, cy, k), lerp(start.z, 0, k)); e.scale.copy(keep.s).multiplyScalar(lerp(1, 1.5, k)); });
  await tween(2.2, k => {
    const a = k * Math.PI * 2;
    e.position.set(Math.cos(a) * R, cy + Math.sin(a * 2) * 0.5, -Math.sin(a) * R * 1.2 - 0.8 * Math.sin(a / 2));
    bodyOf(e).rotation.z = Math.sin(a * 3) * 0.25;
    if (Math.random() < 0.9) emit(e.position.x, e.position.y - 0.1, e.position.z, (Math.random() - 0.5) * 0.4, -0.3, (Math.random() - 0.5) * 0.4, ['#ffb347', '#ffd166', '#ff7a3a'][Math.floor(Math.random() * 3)], { life: 0.8, size: 0.16, g: 0.6 });
  });
  if (!alive(r)) return;
  // hover over the middle and ROAR
  await tween(0.35, k => { e.position.lerp(new THREE.Vector3(0, 2.4, -0.5), k); bodyOf(e).rotation.z *= 1 - k; });
  firework.roar(); scene.shakeCam(0.35); roarText();
  const ep = e.position.clone();
  for (let i = 0; i < 140; i++) { const a = (Math.random() - 0.5) * 1.1; emit(ep.x, ep.y, ep.z + 0.1, Math.sin(a) * 3.5, -0.6 + Math.random() * 1.6, 3 + Math.random() * 2, ['#ff7a3a', '#ffb347', '#ffe08a', '#ff5a2a'][i % 4], { life: 0.9, size: 0.26, g: -0.6, drag: 2.2 }); }
  await tween(0.5, k => bodyOf(e).scale.setScalar(1 + Math.sin(k * Math.PI) * 0.35));
  await wait(0.4);
  // and home to the young hero's shoulder
  const back = new THREE.Vector3(); parent.localToWorld(back.copy(keep.p)); scene.fx.worldToLocal(back);
  const p0 = e.position.clone();
  await tween(0.6, k => { e.position.lerpVectors(p0, back, k); e.position.y += Math.sin(k * Math.PI) * 0.6; e.scale.copy(keep.s).multiplyScalar(lerp(1.5, 1, k)); });
  parent.add(e); e.position.copy(keep.p); e.quaternion.copy(keep.q); e.scale.copy(keep.s);
}

function roarText() {
  const t = document.createElement('div'); t.className = 'roar'; t.textContent = 'ROAR!';
  $('fxlayer').appendChild(t); setTimeout(() => t.remove(), 1400);
}

// ---------------------------------------------------------------- 4. Victory card show (page layer)
function cannons() {
  const colors = ['#e2506b', '#e8b64a', '#4f86a8', '#8fb08a', '#8a6bb8', '#e0703a', '#fff6dc'];
  const W = innerWidth, H = innerHeight, layer = $('fxlayer');
  for (const side of [0, 1]) for (let i = 0; i < 42; i++) {
    const c = document.createElement('i'); c.className = 'conf' + (i % 3 === 0 ? ' long' : '');
    c.style.background = colors[(i + side) % colors.length];
    layer.appendChild(c);
    const x0 = side ? W + 10 : -10, y0 = H - 40;
    const ang = (side ? 180 - 58 : 58) * Math.PI / 180 + (Math.random() - 0.5) * 0.5, sp = H * (0.95 + Math.random() * 0.55);
    const vx = Math.cos(ang) * sp * 0.55, vy = -Math.sin(ang) * sp, g = H * 1.6, T = 2.2 + Math.random() * 0.8, spin = (Math.random() * 6 - 3) * 360;
    const frames = [];
    for (let s = 0; s <= 14; s++) {
      const t = s / 14 * T, drag = 1 - Math.exp(-1.6 * t);
      const x = x0 + vx * drag / 1.6 + Math.sin(t * 6 + i) * 14, y = y0 + vy * drag / 1.6 + 0.5 * g * t * t * 0.45;
      frames.push({ transform: `translate3d(${x}px,${y}px,0) rotate(${spin * s / 14}deg) rotateX(${s * 70 + i * 13}deg)`, opacity: s > 11 ? (14 - s) / 3 : 1 });
    }
    const anim = c.animate(frames, { duration: T * 1000, delay: Math.random() * 180 + side * 60, easing: 'linear', fill: 'both' });
    anim.onfinish = () => c.remove();
  }
}

function closeCard() { const s = $('card'); s.classList.remove('show'); }

async function victoryCard(r) {
  const P = PLACES[placeId];
  const line = VICTORY_LINES[placeId];
  const names = `${NAMES[0]} and ${NAMES[1]}`;
  $('card-title').textContent = 'Full Victory!';
  $('card-text').textContent = `${names} did it together! ${line}`;
  $('card-medal').innerHTML = ICON[P.medal];
  const st = [[P.sticker[0], P.sticker[1]], [`${P.dragon[0].toUpperCase() + P.dragon.slice(1)} card`, 'card'], ['Ember sparks', 'dragon']];
  $('card-stickers').innerHTML = st.map(([n, ic], i) => `<div class="stk" style="--i:${i}"><div class="stk-pic">${i === 1 ? `<img src="${artURL(P.dragon)}" alt="">` : ICON[ic] || ICON.star}</div><span>${n}</span></div>`).join('');
  const s = $('card');
  s.classList.remove('show', 'stamped'); void s.offsetWidth;
  s.classList.add('show');
  cannons(); sfx.victory();
  speak($('card-text').textContent);
  await new Promise(res => setTimeout(res, 650)); if (!alive(r)) return;
  s.classList.add('stamped'); firework.thud();
  s.querySelector('.sheet').animate([{ transform: 'translateY(0)' }, { transform: 'translateY(6px) rotate(-.6deg)' }, { transform: 'translateY(-2px) rotate(.4deg)' }, { transform: 'none' }], { duration: 260 });
  const ks = [...s.querySelectorAll('.stk')];
  for (let i = 0; i < ks.length; i++) {
    await new Promise(res => setTimeout(res, 380)); if (!alive(r)) return;
    ks[i].classList.add('in'); firework.peel();
  }
}

// ---------------------------------------------------------------- 5. Treasure burst
async function treasureBurst(r) {
  const [a, b] = state.heroes;
  const cx = (a.x + b.x) / 2, cy = Math.max(a.y, b.y) - 1.4;
  const w = scene.w(cx, cy);
  const chest = makeProp('prop_chest', { scale: 1.1 });
  chest.position.copy(w); scene.ents.add(chest); extras.push(chest);
  const body = bodyOf(chest);
  await tween(0.3, k => { chest.position.y = (1 - k) * 2.5; }, k => k * k);
  sfx.block();
  // rattle, rattle... POP
  for (let i = 0; i < 3; i++) { await tween(0.16, k => { body.rotation.z = Math.sin(k * Math.PI * 2) * 0.18; }); await wait(0.12); if (!alive(r)) return; }
  await tween(0.1, k => body.scale.set(1 + k * 0.2, 1 - k * 0.25, 1));
  await tween(0.25, k => body.scale.set(lerp(1.2, 1, k), lerp(0.75, 1, k), 1), easeOutBack);
  firework.bang();
  for (let i = 0; i < 90; i++) { const a2 = Math.random() * Math.PI * 2; emit(w.x, 0.6, w.z, Math.cos(a2) * 0.8, 3 + Math.random() * 2.5, Math.sin(a2) * 0.8, ['#ffd166', '#fff1b8', '#e8b64a'][i % 3], { life: 1.4, size: 0.2, g: 3.4 }); }
  // coins spray out, then fly up into the treasure bag
  const coinGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.03, 20);
  const coinMat = new THREE.MeshStandardMaterial({ color: '#f2c14e', metalness: 0.7, roughness: 0.3, emissive: '#6a4a00' });
  const coins = [];
  for (let i = 0; i < 12; i++) {
    const m = new THREE.Mesh(coinGeo, coinMat); m.position.set(w.x, 0.6, w.z); m.rotation.x = Math.PI / 2;
    scene.fx.add(m); extras.push(m);
    const a2 = (i / 12) * Math.PI * 2;
    coins.push({ m, vx: Math.cos(a2) * 1.6, vz: Math.sin(a2) * 1.2, vy: 3.2 + Math.random() });
  }
  await tween(0.75, k => { for (const c of coins) { const t = k * 0.75; c.m.position.set(w.x + c.vx * t, 0.6 + c.vy * t - 4.5 * t * t, w.z + c.vz * t); c.m.rotation.y += 0.3; } });
  if (!alive(r)) return;
  $('bag').classList.add('show');
  const bag = $('bag').getBoundingClientRect();
  let n = 0;
  coins.forEach((c, i) => setTimeout(() => {
    if (!alive(r)) return;
    const p = c.m.position.clone().project(scene.camera), rect = scene.canvas.getBoundingClientRect();
    const sx = rect.left + (p.x + 1) / 2 * rect.width, sy = rect.top + (1 - p.y) / 2 * rect.height;
    scene.fx.remove(c.m);
    const d = document.createElement('i'); d.className = 'coin'; $('fxlayer').appendChild(d);
    const tx = bag.left + bag.width / 2, ty = bag.top + bag.height / 2;
    d.animate([{ transform: `translate(${sx}px,${sy}px) scale(1)` }, { transform: `translate(${lerp(sx, tx, 0.5)}px,${Math.min(sy, ty) - 60}px) scale(1.3)` }, { transform: `translate(${tx}px,${ty}px) scale(.6)` }], { duration: 650, easing: 'ease-in' }).onfinish = () => {
      d.remove(); n++; $('bag-n').textContent = n; firework.coin(i);
      $('bag').animate([{ transform: 'scale(1)' }, { transform: 'scale(1.18)' }, { transform: 'scale(1)' }], { duration: 160 });
    };
  }, i * 70));
  await wait(1.8); if (!alive(r)) return;
  toast(`${ICON.item_coin || ICON.coin}<b>Shiny Coin!</b><span>Ember gets 2 sparks next time.</span>`);
}

function toast(html) {
  const t = document.createElement('div'); t.className = 'toast'; t.innerHTML = html;
  $('fxlayer').appendChild(t); setTimeout(() => t.remove(), 3200);
  sfx.spark();
}

// ---------------------------------------------------------------- 6. Storybook moment (where a video would go)
async function storybook(r) {
  const P = PLACES[placeId], place = scenarioPlace(placeId);
  const panels = [{
    bg: place.bg, time: place.time, cam: 'in', kicker: 'Victory!',
    cast: [
      { art: P.dragon, x: 54, y: 42, h: 17, anim: 'fly' },
      { art: 'rory', x: 27, y: 68, h: 20, anim: 'pop', delay: 0.5 },
      { art: 'hamish', x: 73, y: 68, h: 23, anim: 'pop', delay: 0.8, flip: true },
      { art: P.ember === 'small' ? 'ember_small' : 'ember', x: 30, y: 40, h: 8, anim: 'fly', delay: 1.1 },
    ],
    fx: ['confetti', 'sparkle', 'hearts'],
    text: `${NAMES[0]} and ${NAMES[1]} did it together! ${VICTORY_LINES[placeId]}`,
    final: 'Onward!',
  }];
  await playReel(panels, {});
}

// ---------------------------------------------------------------- all together (the recommended set)
async function allTogether(r) {
  await mistClears(r); if (!alive(r)) return;
  const P = PLACES[placeId];
  firework.fanfare(P.dragon);
  [[-1.8, 0.4], [1.7, -0.6], [0, 1.4], [-1.1, -1.6]].forEach(([x, z], i) => setTimeout(() => alive(r) && rocket(x, z, P.color, r), 200 + i * 450));
  await Promise.all([emberLap(r), wait(0.3).then(() => dance(r))]);
  if (!alive(r)) return;
  await wait(0.3);
  await victoryCard(r);
}

// ---------------------------------------------------------------- the menu
const DIRS = [
  { id: 'all', name: 'All together', tag: 'My pick', fn: allTogether, line: 'Mist clears, fireworks, dance, Ember\'s lap, then the victory card. About 9 seconds.' },
  { id: 'mist', name: 'The Mist clears', tag: 'Recommended', fn: mistClears, line: 'Foes pop, sunlight breaks through, the mist blows away and the dragon wakes in gold.' },
  { id: 'party', name: 'Board party', tag: 'Recommended', fn: r => boardParty(r), line: 'Fireworks in the dragon\'s colours and a squash-and-stretch dance.' },
  { id: 'ember', name: 'Ember\'s victory lap', tag: 'Recommended', fn: emberLap, line: 'Ember flies a loop over the board with a spark trail, then ROARs.' },
  { id: 'card', name: 'Victory card show', tag: 'Recommended', fn: victoryCard, line: 'Confetti cannons, a medal that stamps down, stickers that pop in, the narrator cheers.' },
  { id: 'chest', name: 'Treasure burst', tag: 'Maybe', fn: treasureBurst, line: 'A chest drops in, rattles, bursts, and coins fly into your treasure bag.' },
  { id: 'story', name: 'Storybook moment', tag: 'Where a video would go', fn: storybook, line: 'A full-screen painted scene. A Gemini or Viggle clip would play here instead.' },
];

function buildMenu() {
  $('dirs').innerHTML = DIRS.map((d, i) => `<article class="dir${i === 0 ? ' pick' : ''}" data-id="${d.id}">
    <div class="dir-top"><span class="dir-n">${i === 0 ? '★' : i}</span><span class="dir-tag">${d.tag}</span></div>
    <h3>${d.name}</h3><p>${d.line}</p>
    <button class="play" data-play="${d.id}">▶ Play</button></article>`).join('');
  $('dirs').addEventListener('click', e => {
    const b = e.target.closest('[data-play]'); if (!b) return;
    play(b.dataset.play);
  });
}

let playing = false, current = null;
// a tap on the board during the show skips straight to the victory card
$('board').addEventListener('pointerdown', () => {
  if (!playing || current !== 'all') return;
  const r = ++run; current = null; rays(false);
  victoryCard(r);
});
async function play(id) {
  current = id;
  unlockAudio();
  const d = DIRS.find(x => x.id === id);
  await reset();
  await new Promise(res => setTimeout(res, 250));
  const r = run;
  playing = true; document.body.classList.add('playing');
  try { await d.fn(r); } catch (err) { console.error(err); }
  if (alive(r)) { playing = false; document.body.classList.remove('playing'); }
}

$('places').addEventListener('click', e => {
  const b = e.target.closest('[data-place]'); if (!b) return;
  placeId = +b.dataset.place;
  for (const x of document.querySelectorAll('[data-place]')) x.classList.toggle('on', x === b);
  reset();
});
$('card-again').onclick = () => { closeCard(); reset(); };
$('btn-notes').onclick = () => $('notes').classList.add('show');
$('notes-close').onclick = () => $('notes').classList.remove('show');
$('prev').onclick = () => $('dirs').scrollBy({ left: -$('dirs').clientWidth * 0.8, behavior: 'smooth' });
$('next').onclick = () => $('dirs').scrollBy({ left: $('dirs').clientWidth * 0.8, behavior: 'smooth' });

buildMenu();
reset();
window.__lab = { play, reset, scene, get state() { return state; } };
