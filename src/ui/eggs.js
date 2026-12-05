// Easter eggs: little secrets that do nothing to the game.
//   Poke Ember 5 times quickly: Ember sneezes (smoke and sparks as a baby, a flame when bigger).
//   A wee haggis hides at the edge of every board. Tap it and it scurries off. Find all 12 for a sticker.
//   24 to 26 December (or ?xmas in the address): snow falls and Ember wears a Santa hat.
import { THREE } from './models.js';
import { COLS, ROWS, key } from '../engine/grid.js';
import { audioCtx } from './audio.js';
import { burst } from './celebrate.js';
import { hasArt, makeStandee } from './art.js';

export const HAGGIS_TOTAL = 12;

// ---------------------------------------------------------------- Christmas
export function isChristmas(now = new Date()) {
  if (/[?&]xmas\b/.test(location.search)) return true;
  return now.getMonth() === 11 && now.getDate() >= 24 && now.getDate() <= 26;
}

export function startSnow() {
  if (document.getElementById('snow')) return;
  document.body.classList.add('xmas');
  const s = document.createElement('div');
  s.id = 'snow'; s.setAttribute('aria-hidden', 'true');
  let html = '';
  for (let i = 0; i < 36; i++) {
    const size = 4 + (i * 7) % 7, left = (i * 37) % 100, dur = 7 + (i * 13) % 8, delay = -((i * 3.7) % dur), drift = ((i * 29) % 60) - 30;
    html += `<i style="left:${left}vw;width:${size}px;height:${size}px;animation-duration:${dur}s;animation-delay:${delay}s;--drift:${drift}px;opacity:${0.55 + (i % 5) * 0.09}"></i>`;
  }
  s.innerHTML = html;
  document.body.appendChild(s);
}

// Hat tip positions on each Ember picture: x from the left and y from the top, as a share of the picture; w = brim width.
const HAT = { ember: [0.53, 0.11, 0.34], ember_small: [0.57, 0.1, 0.24], ember_big: [0.57, 0.12, 0.17] };
export function putSantaHat(ember) {
  if (!ember || ember.userData.santa) return;
  const ud = ember.userData, spot = HAT[ud.art];
  if (!spot || !ud.body) return;
  const W = ud.width, H = ud.height, bw = W * spot[2];
  const hat = new THREE.Group();
  const red = new THREE.MeshStandardMaterial({ color: '#d42a2a', roughness: 0.7 }), white = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9 });
  const cone = new THREE.Mesh(new THREE.ConeGeometry(bw * 0.42, bw * 0.95, 20), red);
  cone.position.set(bw * 0.12, bw * 0.48, 0); cone.rotation.z = -0.45;
  const brim = new THREE.Mesh(new THREE.TorusGeometry(bw * 0.42, bw * 0.11, 10, 28), white);
  brim.rotation.x = Math.PI / 2 - 0.25; brim.scale.set(1, 1, 0.8);
  const pom = new THREE.Mesh(new THREE.SphereGeometry(bw * 0.13, 14, 10), white);
  pom.position.set(bw * 0.5, bw * 0.82, 0);
  hat.add(cone, brim, pom);
  hat.position.set((spot[0] - 0.5) * W, H * (1 - spot[1]), 0.04);
  hat.rotation.z = 0.12;
  // the picture sits in body > breath > flip: put the hat in flip so it breathes and turns with Ember
  const flip = ud.body.children[0] && ud.body.children[0].children[0];
  (flip || ud.body).add(hat);
  ud.santa = hat;
}

// ---------------------------------------------------------------- little synth noises
function out() { const c = audioCtx(); return c && c.state === 'running' ? c : null; }
function note(f, d, type, v, t0 = 0, slide = 0) {
  const c = out(); if (!c) return;
  const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + t0;
  o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.linearRampToValueAtTime(f + slide, t + d);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + d + 0.05);
}
function hiss(d, v, f, t0 = 0) {
  const c = out(); if (!c) return;
  const len = Math.floor(c.sampleRate * d), buf = c.createBuffer(1, len, c.sampleRate), ch = buf.getChannelData(0);
  for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
  fl.type = 'bandpass'; fl.frequency.value = f; g.gain.value = v; s.buffer = buf; s.connect(fl); fl.connect(g); g.connect(c.destination); s.start(c.currentTime + t0);
}
const sounds = {
  poke(n) { note(700 + n * 90, 0.08, 'triangle', 0.12); },
  sneeze() { note(520, 0.16, 'sine', 0.12, 0, 120); note(660, 0.2, 'sine', 0.12, 0.2, 160); hiss(0.35, 0.5, 2200, 0.5); note(300, 0.2, 'triangle', 0.1, 0.5, -150);
    [1046, 1175, 1318, 1175, 1318].forEach((f, i) => note(f, 0.07, 'triangle', 0.07, 1.0 + i * 0.07)); },
  squeak() { note(1400, 0.08, 'sine', 0.12, 0, 500); note(1700, 0.08, 'sine', 0.1, 0.1, 400); },
  scurry() { for (let i = 0; i < 8; i++) hiss(0.04, 0.18, 3000, i * 0.07); },
};

// ---------------------------------------------------------------- Ember sneezes
let pokes = [];
// call on every board tap; returns nothing and never eats the tap
export function maybePokeEmber(scene, clientX, clientY) {
  const e = scene.ember;
  if (!e || !e.parent || e.userData.sneezing) return;
  if (!hitObject(scene, e, clientX, clientY)) return;
  const now = performance.now();
  pokes = pokes.filter(t => now - t < 3500); pokes.push(now);
  sounds.poke(pokes.length);
  const b = e.userData.body;
  if (b) scene.tween(0.2, k => { b.rotation.z = Math.sin(k * Math.PI * 3) * 0.2 * (1 - k); });
  if (pokes.length >= 5) { pokes = []; sneeze(scene, e); }
}

async function sneeze(scene, e) {
  e.userData.sneezing = true;
  const b = e.userData.body || e;
  sounds.sneeze();
  try {
    // ah... ah... (a big breath in)
    await scene.tween(0.45, k => b.scale.set(1 - k * 0.12, 1 + k * 0.18, 1));
    await scene.tween(0.15, k => b.rotation.x = -k * 0.25);
    // CHOO!
    const p = new THREE.Vector3(); e.getWorldPosition(p);
    p.y += (e.userData.height || 0.5) * 0.75;
    const big = e.userData.art !== 'ember';
    burst(scene, p, big ? ['#ff7a3a', '#ffb347', '#ffe08a'] : ['#cfd6da', '#ffffff', '#ffb347'], big ? 70 : 40, { up: 0.6, forward: 3.2, size: big ? 0.26 : 0.22 });
    scene.floatText(Math.round(p.x + (COLS - 1) / 2), Math.round(-p.z + (ROWS - 1) / 2), 'Achoo!', '#e0703a', p.y + 0.3);
    await scene.tween(0.12, k => { b.scale.set(0.88 + k * 0.32, 1.18 - k * 0.4, 1); b.rotation.x = -0.25 + k * 0.45; });
    await scene.tween(0.5, k => { b.scale.set(1.2 - k * 0.2, 0.78 + k * 0.22, 1); b.rotation.x = 0.2 * (1 - k); });
    // and a wee giggle
    await scene.tween(0.6, k => { b.rotation.z = Math.sin(k * Math.PI * 6) * 0.08; });
  } finally { b.scale.set(1, 1, 1); b.rotation.set(0, 0, 0); e.userData.sneezing = false; }
}

function hitObject(scene, obj, clientX, clientY) {
  const r = scene.canvas.getBoundingClientRect();
  const ndc = new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
  const rc = new THREE.Raycaster(); rc.setFromCamera(ndc, scene.camera);
  return rc.intersectObject(obj, true).length > 0;
}

// ---------------------------------------------------------------- the wee haggis
// Hand-placed spots, if a board needs one: { scenarioId: [x, y, cornerX, cornerY] }. Others pick a quiet edge square.
const HAGGIS_SPOTS = {};
const NO_HAGGIS = new Set(['water', 'deep', 'gap', 'tree', 'falls']);

export function haggisSpot(state) {
  if (HAGGIS_SPOTS[state.scenarioId]) return HAGGIS_SPOTS[state.scenarioId];
  const busy = new Set([...state.heroes, ...state.foes, ...state.objects].map(o => key(o.x, o.y)));
  const L = COLS - 1, B = ROWS - 1, mid = Math.floor(COLS / 2);
  // the near side edges first (nothing tall stands in front of them), then further back, then the near edge
  const cands = [[L, 1, 1, 0], [0, 2, -1, 0], [L, 3, 1, 0], [0, 1, -1, 0], [L, 2, 1, 0], [0, 3, -1, 0],
    [L, 4, 1, 0], [0, 4, -1, 0], [1, 0, 0, -1], [L - 1, 0, 0, -1], [L, 5, 1, 0], [0, 5, -1, 0]];
  // the same board always hides it in the same place, but each board picks differently
  const start = (state.scenarioId * 5) % 6;
  const order = [...cands.slice(start, 6), ...cands.slice(0, start), ...cands.slice(6)];
  for (const c of order) {
    const t = state.tiles[key(c[0], c[1])];
    // not on anyone's square, and nobody standing just in front of it (tall pictures would hide it)
    const front = c[1] > 0 ? busy.has(key(c[0], c[1] - 1)) : false;
    if (!NO_HAGGIS.has(t) && !busy.has(key(c[0], c[1])) && !front) return c;
  }
  return null;
}

function makeHaggis() {
  // the painted haggis, once its picture is in (tools/art batch "haggis"); until then a little toy one
  if (hasArt('haggis')) {
    const st = makeStandee('haggis', { kind: 'friend', bare: true, scale: 0.75 });
    const hit = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false }));
    hit.position.y = 0.2; st.add(hit);
    st.userData.hit = hit;
    return st;
  }
  const g = new THREE.Group();
  const fur = new THREE.MeshStandardMaterial({ color: '#8a5a32', roughness: 1, flatShading: true });
  const furD = new THREE.MeshStandardMaterial({ color: '#6b4226', roughness: 1, flatShading: true });
  const belly = new THREE.MeshStandardMaterial({ color: '#d9b98a', roughness: 1 });
  const white = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3 });
  const black = new THREE.MeshBasicMaterial({ color: '#1e1a16' });
  const tartan = new THREE.MeshStandardMaterial({ color: '#2f6f4a', roughness: 0.8 });
  const red = new THREE.MeshStandardMaterial({ color: '#c0392b', roughness: 0.8 });
  const body = new THREE.Group(); g.add(body);
  const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 1), fur); b.scale.set(1.15, 0.9, 1); b.position.y = 0.17; body.add(b);
  const bl = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), belly); bl.position.set(0, 0.14, 0.1); bl.scale.set(1, 0.9, 0.5); body.add(bl);
  // shaggy tufts
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; const t = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.09, 5), furD); t.position.set(Math.cos(a) * 0.15, 0.24 + Math.sin(i) * 0.02, Math.sin(a) * 0.12 - 0.02); t.rotation.set(Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9); body.add(t); }
  // big googly eyes
  for (const s of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), white); e.position.set(s * 0.06, 0.24, 0.12); body.add(e);
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), black); p.position.set(s * 0.06 + s * 0.006, 0.235, 0.16); body.add(p);
  }
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), new THREE.MeshStandardMaterial({ color: '#3a2a20' })); nose.position.set(0, 0.19, 0.17); body.add(nose);
  // a wee tartan bonnet
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.035, 16), tartan); cap.position.set(0.02, 0.32, 0); cap.rotation.z = -0.25; body.add(cap);
  const capPom = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), red); capPom.position.set(0.03, 0.35, 0); body.add(capPom);
  // legs: the left ones shorter, for running round hills (everybody knows that)
  for (const [x, z, h] of [[-0.08, 0.06, 0.05], [-0.08, -0.06, 0.05], [0.08, 0.06, 0.09], [0.08, -0.06, 0.09]]) {
    const l = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, h, 6), furD); l.position.set(x, h / 2, z); body.add(l);
  }
  body.rotation.z = 0.1;
  // a generous invisible tap target (a kid's fingertip is bigger than a haggis)
  const hit = new THREE.Mesh(new THREE.SphereGeometry(0.34, 8, 6), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false }));
  hit.position.y = 0.2; g.add(hit);
  g.userData.body = body; g.userData.hit = hit;
  return g;
}

// Put the haggis on this board (unless it was already found here). Returns the haggis group or null.
export function placeHaggis(scene, state, found) {
  if (scene.haggis) { scene.haggis.parent && scene.haggis.parent.remove(scene.haggis); scene.haggis = null; }
  if (found && found[state.scenarioId]) return null;
  const spot = haggisSpot(state); if (!spot) return null;
  const [x, y, cx, cy] = spot;
  const h = makeHaggis();
  const p = scene.w(x, y);
  h.position.set(p.x + cx * 0.42, scene.baseY(x, y), p.z - cy * 0.42);
  if (!h.userData.standee) h.scale.setScalar(1.5);
  h.rotation.y = -cx * 0.5;
  scene.fx.add(h);
  scene.haggis = h;
  // mostly hiding in the grass; now and then it pops up for a look around
  const body = h.userData.body;
  let t0 = 2 + Math.random() * 3;
  const own = h.userData.update;
  h.userData.update = t => {
    if (own) own(t);
    if (h.userData.gone) return;
    const k = (t + t0) % 7;
    const up = k < 1.4 ? Math.sin(Math.min(1, k / 0.25) * Math.PI / 2) * (k > 1.15 ? (1.4 - k) / 0.25 : 1) : 0;
    body.position.y = -0.2 + up * 0.2;
    body.rotation.y = up > 0.9 ? Math.sin(t * 6) * 0.5 : 0;
  };
  scene.updaters.add(h);
  return h;
}

// call on every board tap; returns true when the tap found the haggis (and so is used up)
export function maybeFindHaggis(scene, clientX, clientY, onFound) {
  const h = scene.haggis;
  if (!h || h.userData.gone || !h.parent) return false;
  const r = scene.canvas.getBoundingClientRect();
  const ndc = new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
  const rc = new THREE.Raycaster(); rc.setFromCamera(ndc, scene.camera);
  if (!rc.intersectObject(h, true).length) return false;
  h.userData.gone = true;
  scurry(scene, h);
  onFound();
  return true;
}

async function scurry(scene, h) {
  const body = h.userData.body;
  sounds.squeak();
  await scene.tween(0.25, k => { body.position.y = -0.2 + Math.sin(k * Math.PI) * 0.45 + k * 0.2; body.rotation.y = k * Math.PI * 2; });
  sounds.scurry();
  const p0 = h.position.clone(), dir = new THREE.Vector3(Math.sign(p0.x) || 1, 0, 0);
  await scene.tween(0.8, k => { h.position.copy(p0).addScaledVector(dir, k * 4); body.position.y = Math.abs(Math.sin(k * Math.PI * 8)) * 0.08; body.rotation.z = Math.sin(k * Math.PI * 8) * 0.2; });
  scene.updaters.delete(h);
  if (h.parent) h.parent.remove(h);
  if (scene.haggis === h) scene.haggis = null;
}

// what the narrator says (keep in step with tools/voice/collect.mjs)
export function haggisLine(n) {
  let s = `You found the wee haggis! That's ${n} of ${HAGGIS_TOTAL}.`;
  if (n >= HAGGIS_TOTAL) s += ' Every wee haggis is found! You earned the Haggis Hunter sticker.';
  return s;
}
