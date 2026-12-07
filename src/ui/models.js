// Procedural "Pixar-toy" models. Everything is built from simple rounded shapes so it stays tiny and fast on phones.
import * as THREE from '../../vendor/three-r170.module.min.js';
import { TILE_MANIFEST } from './tile-manifest.js';
import { mergeChildren } from './merge.js';

const matCache = new Map();
export function mat(color, o = {}) {
  const k = color + JSON.stringify(o);
  if (!matCache.has(k)) matCache.set(k, new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.62, metalness: 0.0 }, o)));
  return matCache.get(k);
}
const geoCache = new Map();
// shared shapes are marked keep: the scene frees every other shape when a piece leaves the board
function geo(name, make) { if (!geoCache.has(name)) { const g = make(); g.userData.keep = true; geoCache.set(name, g); } return geoCache.get(name); }

const SPHERE = () => geo('sphere', () => new THREE.SphereGeometry(1, 20, 16));
const SPHERE_LO = () => geo('spherelo', () => new THREE.SphereGeometry(1, 12, 10));
const CAPSULE = () => geo('capsule', () => new THREE.CapsuleGeometry(0.5, 0.6, 6, 14));
const CYL = () => geo('cyl', () => new THREE.CylinderGeometry(1, 1, 1, 16));
const CONE = () => geo('cone', () => new THREE.ConeGeometry(1, 1, 16));
const TORUS = () => geo('torus', () => new THREE.TorusGeometry(1, 0.22, 10, 20));
const BOX = () => geo('box', () => new THREE.BoxGeometry(1, 1, 1));

export function mesh(g, m, pos = [0, 0, 0], scale = [1, 1, 1], rot = [0, 0, 0]) {
  const o = new THREE.Mesh(g, m);
  o.position.set(...pos);
  if (typeof scale === 'number') o.scale.setScalar(scale); else o.scale.set(...scale);
  o.rotation.set(...rot);
  return o;
}

// Big cartoon eyes with highlights. Returns group facing +z.
function eyes(spread = 0.12, size = 0.085, y = 0, z = 0.0, sleepy = false) {
  const g = new THREE.Group();
  for (const sx of [-1, 1]) {
    const white = mesh(SPHERE(), mat('#ffffff', { roughness: 0.25 }), [sx * spread, y, z], [size, size * 1.15, size * 0.7]);
    const pupil = mesh(SPHERE(), mat('#20262b', { roughness: 0.2 }), [sx * spread, y - size * 0.05, z + size * 0.55], [size * 0.55, size * 0.65, size * 0.35]);
    const shine = mesh(SPHERE_LO(), mat('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.6 }), [sx * spread + size * 0.2, y + size * 0.3, z + size * 0.8], size * 0.18);
    g.add(white, pupil, shine);
    if (sleepy) {
      const lid = mesh(SPHERE(), mat('#8d9a93'), [sx * spread, y + size * 0.35, z + 0.01], [size * 1.08, size * 0.7, size * 0.78]);
      g.add(lid);
    }
  }
  return g;
}

export function blobShadow() {
  const tex = shadowTexture();
  const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0.5 });
  const s = new THREE.Mesh(geo('plane', () => new THREE.PlaneGeometry(1, 1)), m);
  s.rotation.x = -Math.PI / 2;
  s.position.y = 0.02;
  s.scale.setScalar(0.85);
  s.renderOrder = 1;
  return s;
}
let _shadowTex;
function shadowTexture() {
  if (_shadowTex) return _shadowTex;
  // made pixel by pixel, not on a canvas: some phone browsers sprinkle noise into canvas pictures
  _shadowTex = softTexture(64, (d) => { const k = Math.max(0, 1 - Math.max(0, d * 32 - 2) / 28); return [30, 45, 35, 0.55 * k]; });
  return _shadowTex;
}

// ---------------------------------------------------------------- heroes

const SKIN = { rory: '#ffd2b0', isla: '#f6c9a4', hamish: '#f2c19b', morag: '#ffdcc2', callum: '#f7cfae', flora: '#ffd9bd', angus: '#e8b48f', effie: '#f3c3a0' };
const HAIR = { rory: '#c4542a', isla: '#5a3a24', hamish: '#d38a3a', morag: '#e9e4d8', callum: '#3b2a1e', flora: '#e0a85a', angus: '#4a3426', effie: '#a8442a' };

export function makeHero(id, cloak) {
  const root = new THREE.Group();
  const body = new THREE.Group(); // bounces
  root.add(blobShadow(), body);
  const big = id === 'hamish' ? 1.18 : id === 'angus' || id === 'effie' ? 1.1 : 1;
  const cloakM = mat(cloak);
  // body
  const torso = mesh(CAPSULE(), cloakM, [0, 0.36 * big, 0], [0.62 * big, 0.55 * big, 0.55 * big]);
  body.add(torso);
  // feet
  for (const sx of [-1, 1]) body.add(mesh(SPHERE(), mat('#5a4636'), [sx * 0.11 * big, 0.06, 0.04], [0.09 * big, 0.06, 0.12]));
  // head
  const head = new THREE.Group();
  head.position.set(0, 0.78 * big, 0);
  head.rotation.x = -0.22; // look up toward the players
  head.add(mesh(SPHERE(), mat(SKIN[id]), [0, 0, 0], [0.27, 0.26, 0.25]));
  head.add(eyes(0.095, 0.07, 0.02, 0.2));
  head.add(mesh(SPHERE_LO(), mat('#f29b8f'), [0, -0.06, 0.24], [0.035, 0.03, 0.03])); // nose
  for (const sx of [-1, 1]) head.add(mesh(SPHERE_LO(), mat('#f6a3a0', { transparent: true, opacity: 0.6 }), [sx * 0.15, -0.06, 0.19], [0.05, 0.03, 0.02])); // cheeks
  body.add(head);
  // per-hero touches
  if (id === 'rory') {
    head.add(mesh(SPHERE(), mat(HAIR.rory), [0, 0.1, -0.02], [0.28, 0.2, 0.27]));
    for (let i = 0; i < 3; i++) head.add(mesh(CONE(), mat(HAIR.rory), [-0.08 + i * 0.08, 0.27, 0.06], [0.06, 0.14, 0.06], [0.4, 0, -0.3 + i * 0.3]));
    // aviator goggles on forehead
    for (const sx of [-1, 1]) head.add(mesh(TORUS(), mat('#7a5230'), [sx * 0.09, 0.14, 0.2], 0.055));
    head.add(mesh(BOX(), mat('#7a5230'), [0, 0.14, 0.12], [0.5, 0.03, 0.2]));
  }
  if (id === 'isla') {
    head.add(mesh(SPHERE(), mat(HAIR.isla), [0, 0.08, -0.04], [0.29, 0.22, 0.27]));
    for (const sx of [-1, 1]) head.add(mesh(SPHERE(), mat(HAIR.isla), [sx * 0.24, -0.08, -0.06], [0.07, 0.16, 0.07]));
    // rolled map on her back
    body.add(mesh(CYL(), mat('#f3e5c0'), [0.18, 0.5, -0.22], [0.06, 0.45, 0.06], [0, 0, 0.6]));
    // compass necklace
    body.add(mesh(CYL(), mat('#e8b64a', { metalness: 0.4, roughness: 0.3 }), [0, 0.52, 0.27], [0.07, 0.02, 0.07], [Math.PI / 2, 0, 0]));
  }
  if (id === 'hamish') {
    head.add(mesh(SPHERE(), mat(HAIR.hamish), [0, 0.13, -0.02], [0.27, 0.15, 0.26]));
    // big beard
    head.add(mesh(SPHERE(), mat(HAIR.hamish), [0, -0.17, 0.1], [0.2, 0.17, 0.15]));
    // tartan kilt band
    const kilt = mesh(CYL(), mat('#9c3b3b'), [0, 0.2, 0], [0.34 * big, 0.18, 0.31 * big]);
    body.add(kilt);
    body.add(mesh(CYL(), mat('#3f7d4e'), [0, 0.2, 0], [0.345 * big, 0.05, 0.315 * big]));
    // caber on back
    body.add(mesh(CYL(), mat('#a86b3c'), [-0.2, 0.62, -0.26], [0.06, 0.95, 0.06], [0, 0, -0.35]));
  }
  if (id === 'morag') {
    head.add(mesh(SPHERE(), mat(HAIR.morag), [0, 0.06, -0.05], [0.29, 0.24, 0.27]));
    const hat = mesh(CONE(), mat(cloak), [0, 0.38, -0.02], [0.24, 0.42, 0.24], [-0.15, 0, 0.1]);
    head.add(hat);
    head.add(mesh(CYL(), mat(cloak), [0, 0.18, 0], [0.34, 0.03, 0.34]));
    // rune staff
    body.add(mesh(CYL(), mat('#7a5230'), [0.32, 0.5, 0.05], [0.03, 0.95, 0.03]));
    const orb = mesh(SPHERE(), mat('#c8b4ff', { emissive: '#8a6bb8', emissiveIntensity: 0.8 }), [0.32, 1.0, 0.05], 0.07);
    body.add(orb);
    root.userData.orb = orb;
  }
  if (id === 'callum') {
    head.add(mesh(SPHERE(), mat(HAIR.callum), [0, 0.1, -0.03], [0.28, 0.19, 0.27]));
    head.add(mesh(SPHERE(), mat('#f2d24a'), [0, 0.2, 0], [0.3, 0.1, 0.3])); // yellow fishing cap
    body.add(mesh(SPHERE(), mat('#9aa3a8'), [0.25, 0.22, 0.2], [0.07, 0.03, 0.06])); // a flat skimming stone
  }
  if (id === 'flora') {
    head.add(mesh(SPHERE(), mat(HAIR.flora), [0, 0.06, -0.05], [0.3, 0.24, 0.28]));
    for (const sx of [-1, 1]) head.add(mesh(SPHERE(), mat(HAIR.flora), [sx * 0.22, -0.14, -0.08], [0.08, 0.18, 0.08]));
    for (let i = 0; i < 4; i++) head.add(mesh(SPHERE_LO(), mat('#b86bd0'), [-0.15 + i * 0.1, 0.24, 0.06], 0.045)); // heather crown
  }
  if (id === 'angus') {
    head.add(mesh(SPHERE(), mat(HAIR.angus), [0, 0.12, -0.03], [0.27, 0.15, 0.26]));
    head.add(mesh(CYL(), mat('#2b2b38'), [0, 0.22, 0], [0.28, 0.08, 0.28])); // glengarry cap
    const kilt = mesh(CYL(), mat('#2f5d9e'), [0, 0.2, 0], [0.34 * big, 0.18, 0.31 * big]);
    body.add(kilt);
    body.add(mesh(SPHERE(), mat('#6b4a8a'), [0.26, 0.56, -0.05], [0.13, 0.11, 0.1])); // bagpipe bag
    for (let i = 0; i < 3; i++) body.add(mesh(CYL(), mat('#2b2018'), [0.22 + i * 0.07, 0.8, -0.12], [0.022, 0.3, 0.022], [0.2, 0, -0.2 + i * 0.15]));
  }
  if (id === 'effie') {
    head.add(mesh(SPHERE(), mat(HAIR.effie), [0, 0.08, -0.05], [0.29, 0.21, 0.27]));
    head.add(mesh(SPHERE(), mat(HAIR.effie), [0, 0.02, -0.26], [0.12, 0.12, 0.12])); // bun
    body.add(mesh(BOX(), mat('#6a4a32'), [0, 0.34, 0.22], [0.46 * big, 0.42, 0.06])); // leather apron
    body.add(mesh(CYL(), mat('#7a5230'), [0.32, 0.45, 0.05], [0.03, 0.6, 0.03])); // hammer
    body.add(mesh(BOX(), mat('#5c6670', { metalness: 0.5, roughness: 0.4 }), [0.32, 0.78, 0.05], [0.2, 0.1, 0.12]));
  }
  // arms
  for (const sx of [-1, 1]) {
    const arm = mesh(CAPSULE(), cloakM, [sx * 0.29 * big, 0.42 * big, 0.02], [0.14, 0.2, 0.14], [0, 0, sx * 0.35]);
    arm.name = sx < 0 ? 'armL' : 'armR';
    body.add(arm);
    body.add(mesh(SPHERE_LO(), mat(SKIN[id]), [sx * 0.36 * big, 0.28 * big, 0.04], 0.065));
  }
  root.scale.setScalar(1.3);
  root.userData.body = body;
  root.userData.head = head;
  root.userData.kind = 'hero';
  root.userData.phase = Math.random() * 6;
  root.userData.update = (t) => {
    const p = t * 2.2 + root.userData.phase;
    body.position.y = Math.abs(Math.sin(p)) * 0.025;
    head.rotation.z = Math.sin(p * 0.5) * 0.05;
    if (root.userData.orb) root.userData.orb.material.emissiveIntensity = 0.6 + Math.sin(t * 3) * 0.3;
  };
  return root;
}

// ---------------------------------------------------------------- Ember (baby dragon in aviator goggles)

export function makeEmber(stage = 'hatchling') {
  const root = new THREE.Group();
  const s = stage === 'big' ? 1.6 : stage === 'small' ? 1.2 : 0.8;
  const body = new THREE.Group();
  body.scale.setScalar(s);
  root.add(body);
  const orange = mat('#e0703a'), belly = mat('#ffc78f'), wing = mat('#c4542a', { side: THREE.DoubleSide });
  body.add(mesh(SPHERE(), orange, [0, 0.28, 0], [0.22, 0.2, 0.25]));
  body.add(mesh(SPHERE(), belly, [0, 0.25, 0.1], [0.16, 0.15, 0.16]));
  const head = new THREE.Group(); head.position.set(0, 0.52, 0.12); body.add(head);
  head.add(mesh(SPHERE(), orange, [0, 0, 0], [0.19, 0.17, 0.18]));
  head.add(mesh(SPHERE(), orange, [0, -0.04, 0.14], [0.11, 0.08, 0.1])); // snout
  for (const sx of [-1, 1]) head.add(mesh(SPHERE_LO(), mat('#5a2a14'), [sx * 0.04, -0.02, 0.23], 0.015));
  head.add(eyes(0.075, 0.06, 0.04, 0.13));
  for (const sx of [-1, 1]) head.add(mesh(CONE(), mat('#ffe3b0'), [sx * 0.08, 0.16, -0.04], [0.035, 0.1, 0.035], [-0.3, 0, sx * -0.3]));
  // aviator goggles
  for (const sx of [-1, 1]) head.add(mesh(TORUS(), mat('#7a5230'), [sx * 0.075, 0.1, 0.12], 0.045));
  head.add(mesh(BOX(), mat('#7a5230'), [0, 0.1, 0.02], [0.4, 0.025, 0.2]));
  const wings = [];
  for (const sx of [-1, 1]) {
    const w = new THREE.Group(); w.position.set(sx * 0.15, 0.38, -0.05);
    const shape = new THREE.Shape(); shape.moveTo(0, 0); shape.lineTo(0.32 * sx, 0.12); shape.lineTo(0.26 * sx, -0.06); shape.lineTo(0.14 * sx, -0.02); shape.lineTo(0, -0.06);
    w.add(new THREE.Mesh(new THREE.ShapeGeometry(shape), wing));
    w.rotation.y = sx * -0.4;
    body.add(w); wings.push(w);
  }
  body.add(mesh(CONE(), orange, [0, 0.18, -0.28], [0.07, 0.25, 0.07], [-1.9, 0, 0])); // tail
  root.userData.update = (t) => {
    body.position.y = 0.06 + Math.sin(t * 4) * 0.04;
    wings.forEach((w, i) => { w.rotation.z = Math.sin(t * 12) * 0.5 * (i ? -1 : 1); });
  };
  root.userData.head = head;
  return root;
}

// ---------------------------------------------------------------- foes

export function makeMistwalker(kind = 'mistwalker') {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(blobShadow(), body);
  const tint = kind === 'snowwalker' ? '#dfe6ee' : kind === 'bogwalker' ? '#8aa07c' : kind === 'wisp' ? '#8fb6e6' : kind === 'cairnie' ? '#8c8a78' : '#8fa3a6';
  const skin = mat(tint, { roughness: 0.9 });
  body.add(mesh(CAPSULE(), skin, [0, 0.36, 0], [0.5, 0.5, 0.45]));
  const head = new THREE.Group(); head.position.set(0, 0.72, 0.02); body.add(head);
  head.add(mesh(SPHERE(), skin, [0, 0, 0], [0.23, 0.22, 0.22]));
  head.add(eyes(0.085, 0.065, 0.03, 0.17, true));
  head.add(mesh(SPHERE_LO(), mat('#5c6663'), [0, -0.09, 0.19], [0.045, 0.05, 0.02])); // "O" mouth
  // droopy wisps on the head
  head.add(mesh(SPHERE_LO(), mat('#e8edf0', { transparent: true, opacity: 0.7 }), [0.05, 0.2, 0], [0.16, 0.06, 0.14]));
  if (kind === 'snowwalker') head.add(mesh(SPHERE(), mat('#ffffff'), [0, 0.18, 0], [0.2, 0.08, 0.2]));
  if (kind === 'bogwalker') head.add(mesh(CYL(), mat('#5d8159'), [0.1, 0.12, 0.05], [0.02, 0.2, 0.02], [0, 0, 0.8]));
  const arms = [];
  for (const sx of [-1, 1]) {
    const a = mesh(CAPSULE(), skin, [sx * 0.17, 0.48, 0.2], [0.11, 0.25, 0.11], [Math.PI / 2.2, 0, 0]);
    body.add(a); arms.push(a);
  }
  root.scale.setScalar(1.25);
  root.userData.body = body; root.userData.head = head; root.userData.kind = 'foe';
  root.userData.phase = Math.random() * 6;
  root.userData.update = (t) => {
    const p = t * 1.5 + root.userData.phase;
    body.rotation.z = Math.sin(p) * 0.08;
    head.rotation.x = 0.15 + Math.sin(p * 0.7) * 0.06;
    arms.forEach((a, i) => { a.rotation.x = Math.PI / 2.2 + Math.sin(p * 2 + i) * 0.12; });
  };
  return root;
}

export function makeRattlebones() {
  const root = makeMistwalker('mistwalker');
  const body = root.userData.body, head = root.userData.head;
  body.scale.set(1.0, 1.3, 1.0);
  body.children[0].material = mat('#8f98a8', { roughness: 0.8 });
  // tricorn hat
  const hat = new THREE.Group(); hat.position.set(0, 0.2, 0);
  hat.add(mesh(CYL(), mat('#2f2a3a'), [0, 0, 0], [0.3, 0.05, 0.3]));
  hat.add(mesh(CYL(), mat('#2f2a3a'), [0, 0.08, 0], [0.17, 0.14, 0.17]));
  hat.add(mesh(SPHERE_LO(), mat('#e8b64a'), [0, 0.06, 0.18], 0.04));
  head.add(hat);
  // kazoo
  head.add(mesh(CONE(), mat('#e8b64a', { metalness: 0.5, roughness: 0.3 }), [0.04, -0.1, 0.3], [0.035, 0.18, 0.035], [Math.PI / 2, 0, 0]));
  root.userData.boss = true;
  return root;
}

export function makeVillager(seed = 0) {
  const colors = ['#e2506b', '#4f86a8', '#e8b64a', '#8a6bb8', '#3f7d4e', '#e0703a'];
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);
  const c = colors[seed % colors.length];
  body.add(mesh(CAPSULE(), mat(c), [0, 0.3, 0], [0.42, 0.42, 0.4]));
  const head = new THREE.Group(); head.position.set(0, 0.62, 0); body.add(head);
  head.add(mesh(SPHERE(), mat('#ffd2b0'), [0, 0, 0], [0.2, 0.19, 0.19]));
  head.add(eyes(0.07, 0.05, 0.02, 0.15));
  head.add(mesh(TORUS(), mat('#2c3a30'), [0, -0.07, 0.16], [0.04, 0.03, 0.03], [0, 0, Math.PI]));
  const arm = mesh(CAPSULE(), mat(c), [0.2, 0.55, 0], [0.09, 0.2, 0.09]);
  body.add(arm);
  root.userData.update = (t) => { arm.rotation.z = -0.4 + Math.sin(t * 10) * 0.5; body.position.y = Math.abs(Math.sin(t * 5)) * 0.06; };
  return root;
}

export function makeGuard() {
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(blobShadow(), body);
  body.add(mesh(CAPSULE(), mat('#36598f'), [0, 0.36, 0], [0.5, 0.5, 0.45]));
  const head = new THREE.Group(); head.position.set(0, 0.72, 0); body.add(head);
  head.add(mesh(SPHERE(), mat('#f2c19b'), [0, 0, 0], [0.22, 0.21, 0.21]));
  head.add(eyes(0.08, 0.06, 0.02, 0.16));
  head.add(mesh(CYL(), mat('#2c3a30'), [0, 0.2, 0], [0.18, 0.3, 0.18])); // bearskin hat
  head.add(mesh(SPHERE(), mat('#2c3a30'), [0, 0.35, 0], [0.18, 0.1, 0.18]));
  body.add(mesh(CYL(), mat('#cfd6dc', { metalness: 0.6, roughness: 0.3 }), [0.3, 0.6, 0.05], [0.02, 0.9, 0.02])); // pike
  root.userData.update = (t) => { body.position.y = Math.sin(t * 1.3) * 0.01; };
  return root;
}

// ---------------------------------------------------------------- objects

export function makeEgg() {
  const root = new THREE.Group();
  const inner = new THREE.Group(); root.add(blobShadow(), inner);
  // nest
  inner.add(mesh(TORUS(), mat('#b08a5a', { roughness: 1 }), [0, 0.06, 0], [0.32, 0.32, 0.5], [Math.PI / 2, 0, 0]));
  const egg = mesh(SPHERE(), mat('#f6ead0', { roughness: 0.4 }), [0, 0.32, 0], [0.22, 0.3, 0.22]);
  inner.add(egg);
  const spots = [[0.12, 0.42, 0.14], [-0.14, 0.3, 0.12], [0.02, 0.2, 0.2], [-0.05, 0.5, -0.15]];
  for (const [x, y, z] of spots) inner.add(mesh(SPHERE_LO(), mat('#e0703a'), [x, y, z], 0.05));
  const glow = new THREE.PointLight('#ffb070', 0.8, 2.2);
  glow.position.set(0, 0.5, 0);
  inner.add(glow);
  root.userData.wobble = 0.3;
  root.userData.update = (t) => {
    const w = root.userData.wobble;
    inner.rotation.z = Math.sin(t * 6) * 0.12 * w;
    inner.rotation.x = Math.cos(t * 4.7) * 0.06 * w;
    glow.intensity = 0.6 + Math.sin(t * 3) * 0.3;
  };
  return root;
}

export function makeLivingMap() {
  const root = new THREE.Group();
  const inner = new THREE.Group(); root.add(blobShadow(), inner);
  const paper = mesh(BOX(), mat('#f3e5c0', { emissive: '#f3d58a', emissiveIntensity: 0.25 }), [0, 0.5, 0], [0.5, 0.02, 0.38]);
  inner.add(paper);
  for (const sx of [-1, 1]) inner.add(mesh(CYL(), mat('#d9c08a'), [sx * 0.26, 0.5, 0], [0.04, 0.4, 0.04], [Math.PI / 2, 0, 0]));
  inner.add(mesh(SPHERE_LO(), mat('#e2506b'), [0.05, 0.52, 0.04], 0.035));
  root.userData.update = (t) => {
    inner.position.y = Math.sin(t * 2.5) * 0.12 + 0.1;
    inner.rotation.y = t * 1.2;
    inner.rotation.z = Math.sin(t * 3) * 0.2;
  };
  return root;
}


// ---------------------------------------------------------------- big friendly foes (troll, ogres)

export function makeBrute(kind = 'ogre') {
  const C = {
    grumbleguts: { skin: '#7d9a5a', cloth: '#7a5230', s: 1.55, hat: 'tuft' },
    ogre: { skin: '#a3a65e', cloth: '#8a6b4a', s: 1.15 },
    mudge: { skin: '#b7a05e', cloth: '#4f86a8', s: 1.3, hat: 'cap' },
    fudge: { skin: '#a89a62', cloth: '#9c3b3b', s: 1.3, hat: 'cap' },
    bogroot: { skin: '#8d9a52', cloth: '#5d3f6a', s: 1.7, hat: 'crown' },
  }[kind] || { skin: '#a3a65e', cloth: '#8a6b4a', s: 1.15 };
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(blobShadow(), body);
  const skin = mat(C.skin, { roughness: 0.85 });
  body.add(mesh(SPHERE(), skin, [0, 0.34, 0], [0.36, 0.34, 0.32]));          // round belly
  body.add(mesh(CYL(), mat(C.cloth), [0, 0.2, 0], [0.37, 0.18, 0.33]));       // shorts
  for (const sx of [-1, 1]) body.add(mesh(SPHERE(), skin, [sx * 0.15, 0.05, 0.05], [0.12, 0.07, 0.15]));
  const head = new THREE.Group(); head.position.set(0, 0.72, 0.04); body.add(head);
  head.add(mesh(SPHERE(), skin, [0, 0, 0], [0.22, 0.2, 0.2]));
  head.add(mesh(SPHERE(), skin, [0, -0.03, 0.19], [0.08, 0.07, 0.07]));       // big nose
  head.add(eyes(0.085, 0.055, 0.06, 0.15));
  for (const sx of [-1, 1]) head.add(mesh(SPHERE_LO(), skin, [sx * 0.22, 0.02, 0], [0.05, 0.09, 0.04])); // ears
  head.add(mesh(BOX(), mat('#fffaf0'), [0.05, -0.12, 0.16], [0.04, 0.05, 0.02]));   // tooth
  if (C.hat === 'tuft') for (let i = 0; i < 3; i++) head.add(mesh(CONE(), mat('#5a6b3a'), [-0.06 + i * 0.06, 0.22, 0], [0.04, 0.12, 0.04], [0, 0, -0.3 + i * 0.3]));
  if (C.hat === 'cap') head.add(mesh(SPHERE(), mat(C.cloth), [0, 0.12, -0.02], [0.2, 0.12, 0.2]));
  if (C.hat === 'crown') {
    head.add(mesh(CYL(), mat('#e8b64a', { metalness: 0.5, roughness: 0.3 }), [0, 0.2, 0], [0.16, 0.08, 0.16]));
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; head.add(mesh(CONE(), mat('#e8b64a', { metalness: 0.5, roughness: 0.3 }), [Math.cos(a) * 0.13, 0.29, Math.sin(a) * 0.13], [0.035, 0.09, 0.035])); }
  }
  const arms = [];
  for (const sx of [-1, 1]) { const a = mesh(CAPSULE(), skin, [sx * 0.36, 0.38, 0.05], [0.16, 0.3, 0.16], [0, 0, sx * 0.5]); body.add(a); arms.push(a); }
  if (kind === 'ogre' || kind === 'bogroot') body.add(mesh(CYL(), mat('#7a5230'), [0.44, 0.4, 0.12], [0.05, 0.5, 0.05], [0.4, 0, -0.3])); // club
  const zz = textBadge('z');
  zz.position.set(0.25, 1.15, 0); zz.visible = false; root.add(zz);
  root.scale.setScalar(C.s);
  root.userData.body = body; root.userData.head = head; root.userData.kind = 'foe'; root.userData.zz = zz;
  root.userData.phase = Math.random() * 6;
  root.userData.update = (t) => {
    const p = t * 1.2 + root.userData.phase;
    if (root.userData.sleeping) { body.rotation.z = 0.1; head.rotation.x = 0.35; body.scale.y = 1 + Math.sin(p * 1.5) * 0.04; zz.position.y = 1.1 + (t % 2) * 0.15; zz.material.opacity = 1 - (t % 2) / 2; }
    else { body.rotation.z = Math.sin(p) * 0.06; head.rotation.x = Math.sin(p * 0.7) * 0.05; body.scale.y = 1; }
    zz.visible = !!root.userData.sleeping;
    arms.forEach((a, i) => { a.rotation.x = Math.sin(p * 2 + i) * 0.15; });
  };
  return root;
}

// little floating text badge (Zzz etc.)
const badgeTex = new Map(); // one picture per letter, shared by every piece that wears it
export function textBadge(txt) {
  let tex = badgeTex.get(txt);
  if (!tex) {
    const c = document.createElement('canvas'); c.width = 64; c.height = 64;
    const g = c.getContext('2d'); g.font = '900 48px ui-rounded, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 6; g.strokeStyle = '#fff'; g.strokeText(txt, 32, 34); g.fillStyle = '#4f86a8'; g.fillText(txt, 32, 34);
    tex = new THREE.CanvasTexture(c); badgeTex.set(txt, tex);
  }
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  sp.scale.setScalar(0.3);
  return sp;
}

// ---------------------------------------------------------------- Act 1 objects

// A sleeping dragon curled up like a cat. root.userData.wake() plays the wake-up.
export function makeSleepDragon(color = '#5d8f57') {
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(blobShadow(), body);
  const skin = mat(color, { roughness: 0.6 });
  const dark = mat(new THREE.Color(color).multiplyScalar(0.75).getStyle());
  body.add(mesh(SPHERE(), skin, [0, 0.22, 0], [0.36, 0.22, 0.3]));
  body.add(mesh(TORUS(), skin, [0, 0.1, 0], [0.34, 0.3, 0.5], [Math.PI / 2, 0, 0.6])); // curled tail
  const head = new THREE.Group(); head.position.set(0.22, 0.22, 0.2); body.add(head);
  head.add(mesh(SPHERE(), skin, [0, 0, 0], [0.16, 0.13, 0.17]));
  head.add(mesh(SPHERE(), skin, [0.02, -0.03, 0.12], [0.1, 0.07, 0.09]));
  for (const sx of [-1, 1]) head.add(mesh(BOX(), mat('#2c3a30'), [sx * 0.06, 0.03, 0.15], [0.06, 0.012, 0.01])); // closed eyes
  for (const sx of [-1, 1]) head.add(mesh(CONE(), mat('#ffe3b0'), [sx * 0.07, 0.13, -0.04], [0.03, 0.08, 0.03], [-0.4, 0, 0]));
  for (let i = 0; i < 4; i++) body.add(mesh(CONE(), dark, [-0.2 + i * 0.12, 0.42, -0.05], [0.04, 0.1, 0.04]));
  const wing = mesh(SPHERE(), dark, [-0.05, 0.36, -0.12], [0.24, 0.06, 0.16], [0.3, 0, 0.2]);
  body.add(wing);
  const zz = textBadge('z'); zz.position.set(0.3, 0.7, 0.2); root.add(zz);
  root.userData.body = body;
  root.userData.update = (t) => {
    if (root.userData.awake) { body.position.y = Math.abs(Math.sin(t * 5)) * 0.2; wing.rotation.z = Math.sin(t * 14) * 0.6; zz.visible = false; return; }
    body.scale.y = 1 + Math.sin(t * 1.6) * 0.05;
    zz.position.y = 0.6 + (t % 2) * 0.2; zz.material.opacity = 1 - (t % 2) / 2;
  };
  return root;
}

export function makeUnicorn() {
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(blobShadow(), body);
  const w = mat('#ffffff', { roughness: 0.4 });
  body.add(mesh(CAPSULE(), w, [0, 0.42, 0], [0.42, 0.42, 0.42], [Math.PI / 2, 0, 0]));
  for (const [x, z] of [[-0.12, 0.2], [0.12, 0.2], [-0.12, -0.2], [0.12, -0.2]]) body.add(mesh(CYL(), w, [x, 0.16, z], [0.05, 0.32, 0.05]));
  const head = new THREE.Group(); head.position.set(0, 0.72, 0.3); body.add(head);
  head.add(mesh(SPHERE(), w, [0, 0, 0], [0.15, 0.17, 0.2], [0.4, 0, 0]));
  head.add(eyes(0.08, 0.05, 0.04, 0.1));
  head.add(mesh(CONE(), mat('#e8b64a', { metalness: 0.4, roughness: 0.3 }), [0, 0.2, 0.06], [0.035, 0.22, 0.035], [0.3, 0, 0]));
  const mane = ['#e8a0c8', '#c8b4ff', '#9fd0ea'];
  for (let i = 0; i < 3; i++) body.add(mesh(SPHERE(), mat(mane[i]), [0, 0.74 - i * 0.1, 0.1 - i * 0.12], [0.06, 0.1, 0.08]));
  body.add(mesh(SPHERE(), mat(mane[0]), [0, 0.45, -0.38], [0.07, 0.16, 0.07], [0.6, 0, 0]));
  const net = mesh(SPHERE(), new THREE.MeshBasicMaterial({ color: '#7a5230', wireframe: true, transparent: true, opacity: 0.8 }), [0, 0.45, 0], [0.48, 0.48, 0.55]);
  root.add(net); root.userData.net = net;
  root.userData.body = body;
  root.userData.update = (t) => { head.rotation.x = Math.sin(t * 1.5) * 0.08; if (root.userData.free) { net.visible = false; body.position.y = Math.abs(Math.sin(t * 4)) * 0.15; } };
  return root;
}

export function makeKnot() {
  const root = new THREE.Group();
  root.add(mesh(CYL(), mat('#7a5230'), [0, 0.3, 0], [0.05, 0.6, 0.05]));                 // stake
  root.add(mesh(TORUS(), mat('#c9a26a', { roughness: 1 }), [0, 0.35, 0], [0.13, 0.13, 0.13], [Math.PI / 2, 0, 0]));
  root.add(mesh(TORUS(), mat('#b08a5a', { roughness: 1 }), [0, 0.43, 0], [0.11, 0.11, 0.11], [Math.PI / 2.4, 0.4, 0]));
  const glow = mesh(geo('ring', () => new THREE.RingGeometry(0.3, 0.4, 24)), new THREE.MeshBasicMaterial({ color: '#e8b64a', transparent: true, opacity: 0.7, depthWrite: false }), [0, 0.03, 0], 1, [-Math.PI / 2, 0, 0]);
  root.add(glow);
  root.userData.update = (t) => { glow.material.opacity = 0.4 + Math.sin(t * 4) * 0.3; };
  return root;
}

export function makeBoat() {
  const root = new THREE.Group();
  const hull = mat('#a86b3c');
  root.add(mesh(SPHERE(), hull, [0, 0.08, 0], [0.32, 0.16, 0.46]));
  root.add(mesh(BOX(), mat('#c9a26a'), [0, 0.16, 0], [0.5, 0.03, 0.7]));
  root.add(mesh(CYL(), mat('#7a5230'), [0, 0.6, 0], [0.025, 0.9, 0.025]));
  const sail = new THREE.Shape(); sail.moveTo(0, 0); sail.lineTo(0, 0.7); sail.lineTo(0.4, 0.05);
  root.add(mesh(new THREE.ShapeGeometry(sail), mat('#fffaf0', { side: THREE.DoubleSide }), [0.02, 0.3, 0], 1, [0, Math.PI / 2, 0]));
  root.userData.update = (t) => { root.rotation.z = Math.sin(t * 1.5) * 0.06; root.position.y = Math.sin(t * 1.2) * 0.03; };
  return root;
}

export function makeHoof() {
  const root = new THREE.Group();
  root.add(mesh(TORUS(), mat('#8a6bb8', { emissive: '#8a6bb8', emissiveIntensity: 0.4 }), [0, 0.03, 0], [0.16, 0.16, 0.12], [-Math.PI / 2, 0, 0]));
  return root;
}

export function makeDecoy() {
  // a wobbly stone that looks safe but isn't
  const root = new THREE.Group();
  root.add(mesh(geo('rock', () => new THREE.DodecahedronGeometry(0.45, 0)), mat('#8f9888', { flatShading: true }), [0, 0.02, 0], [0.55, 0.22, 0.5]));
  root.userData.update = (t) => { root.rotation.z = Math.sin(t * 2 + root.id) * 0.06; };
  return root;
}

export function makeExit() {
  const root = new THREE.Group();
  root.add(mesh(CYL(), mat('#7a5230'), [0, 0.45, 0], [0.04, 0.9, 0.04]));
  root.add(mesh(BOX(), mat('#e8b64a'), [0.12, 0.78, 0], [0.4, 0.16, 0.04], [0, 0, -0.1]));
  root.add(mesh(CONE(), mat('#e8b64a'), [0.36, 0.76, 0], [0.09, 0.12, 0.04], [0, 0, -Math.PI / 2]));
  return root;
}

export function makeFogPuff() {
  const g = new THREE.Group();
  const m = new THREE.SpriteMaterial({ map: fogTexture(), transparent: true, opacity: 0.95, depthWrite: false, color: '#f4f7f5', toneMapped: false });
  for (let i = 0; i < 2; i++) {
    const s = new THREE.Sprite(m);
    s.position.set((i - 0.5) * 0.3, 0.35 + i * 0.2, (i - 0.5) * 0.2);
    s.scale.setScalar(1.6);
    g.add(s);
  }
  g.userData.mat = m;
  return g;
}

// ---------------------------------------------------------------- Act 2 objects

const glowRing = (color) => mesh(geo('ring', () => new THREE.RingGeometry(0.3, 0.4, 24)), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.7, depthWrite: false }), [0, 0.03, 0], 1, [-Math.PI / 2, 0, 0]);

export function makeHeatherPatch() {
  const root = new THREE.Group();
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9, r = 0.08 + (i % 3) * 0.08;
    root.add(mesh(CONE(), mat(i % 2 ? '#9b6fc9' : '#c79be6', { roughness: 1 }), [Math.cos(a) * r, 0.16, Math.sin(a) * r], [0.07, 0.3, 0.07]));
  }
  const glow = glowRing('#c79be6'); root.add(glow);
  root.userData.update = (t) => { glow.material.opacity = 0.35 + Math.sin(t * 3) * 0.3; root.rotation.y = Math.sin(t) * 0.1; };
  return root;
}

export function makeCoal() {
  const root = new THREE.Group();
  root.add(mesh(CYL(), mat('#5a4a3a'), [0, 0.14, 0], [0.32, 0.28, 0.32]));
  root.add(mesh(TORUS(), mat('#8a6a3a', { metalness: 0.5 }), [0, 0.28, 0], [0.32, 0.32, 0.2], [Math.PI / 2, 0, 0]));
  const lumps = [];
  for (let i = 0; i < 5; i++) {
    const m = mesh(geo('rock', () => new THREE.DodecahedronGeometry(0.45, 0)), mat('#2a2a2e', { flatShading: true, emissive: '#ff6a2a', emissiveIntensity: 0.15 }), [Math.cos(i * 1.3) * 0.14, 0.32 + (i % 2) * 0.06, Math.sin(i * 1.3) * 0.14], 0.16);
    root.add(m); lumps.push(m);
  }
  const glow = glowRing('#ff9a4a'); root.add(glow);
  root.userData.update = (t) => { glow.visible = !!root.userData.ready; glow.material.opacity = 0.4 + Math.sin(t * 4) * 0.3; };
  return root;
}

export function makeLamp() {
  const root = new THREE.Group();
  root.add(mesh(CYL(), mat('#3a3a42', { metalness: 0.5 }), [0, 0.4, 0], [0.04, 0.8, 0.04]));
  root.add(mesh(BOX(), mat('#3a3a42', { metalness: 0.5 }), [0, 0.86, 0], [0.22, 0.04, 0.22]));
  const glass = mesh(SPHERE(), mat('#fff3c4', { transparent: true, opacity: 0.6, emissive: '#ffd27a', emissiveIntensity: 0 }), [0, 0.96, 0], [0.13, 0.15, 0.13]);
  root.add(glass);
  root.add(mesh(CONE(), mat('#3a3a42', { metalness: 0.5 }), [0, 1.16, 0], [0.16, 0.12, 0.16]));
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: fogTexture(), color: '#ffd27a', transparent: true, opacity: 0, depthWrite: false }));
  halo.position.set(0, 0.96, 0); halo.scale.setScalar(1.4); root.add(halo);
  root.userData.update = (t) => {
    const lit = !!root.userData.lit;
    glass.material.emissiveIntensity = lit ? 1.4 + Math.sin(t * 6) * 0.2 : 0;
    halo.material.opacity = lit ? 0.8 : (root.userData.ready ? 0.25 + Math.sin(t * 4) * 0.2 : 0);
  };
  return root;
}

export function makeChest() {
  const root = new THREE.Group();
  root.add(blobShadow());
  root.add(mesh(BOX(), mat('#8a5a2e'), [0, 0.18, 0], [0.5, 0.34, 0.36]));
  root.add(mesh(CYL(), mat('#9c6a38'), [0, 0.35, 0], [0.18, 0.5, 0.18], [0, 0, Math.PI / 2]));
  root.add(mesh(BOX(), mat('#e8b64a', { metalness: 0.6, roughness: 0.3 }), [0, 0.3, 0.19], [0.08, 0.1, 0.02]));
  for (const sx of [-1, 1]) root.add(mesh(BOX(), mat('#e8b64a', { metalness: 0.6, roughness: 0.3 }), [sx * 0.18, 0.25, 0], [0.04, 0.42, 0.38]));
  const spark = textBadge('✦'); spark.position.set(0.2, 0.62, 0); root.add(spark);
  root.userData.update = (t) => { spark.material.opacity = 0.5 + Math.sin(t * 3) * 0.5; };
  return root;
}

export function makePebble(color = '#7fd1d8') {
  const root = new THREE.Group();
  const p = mesh(SPHERE(), mat(color, { emissive: color, emissiveIntensity: 0.6, roughness: 0.2 }), [0, 0.16, 0], [0.14, 0.1, 0.12]);
  root.add(p, glowRing(color));
  root.userData.update = (t) => { p.position.y = 0.16 + Math.sin(t * 3) * 0.04; p.rotation.y = t; };
  return root;
}

// A flat standing stone at the edge of a fairy pool. Flipping it shows its painted symbol.
const SYMBOL_GLYPH = { fish: '🐟', shell: '🐚', moon: '🌙', star: '⭐', heart: '💖' };
export function makePoolStone(symbol) {
  const root = new THREE.Group();
  root.add(blobShadow());
  const slab = new THREE.Group(); root.add(slab);
  slab.add(mesh(geo('rock', () => new THREE.DodecahedronGeometry(0.45, 0)), mat('#9aa3a8', { flatShading: true }), [0, 0.12, 0], [0.7, 0.28, 0.6]));
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#e8f4f6'; g.beginPath(); g.arc(64, 64, 58, 0, Math.PI * 2); g.fill();
  g.font = '76px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(SYMBOL_GLYPH[symbol] || '?', 64, 70);
  const face = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  face.position.set(0, 0.62, 0); face.scale.setScalar(0.5); face.visible = false; root.add(face);
  const glow = glowRing('#9fd0ea'); root.add(glow);
  root.userData.update = (t) => {
    face.visible = !!root.userData.flipped;
    face.position.y = 0.62 + Math.sin(t * 2) * 0.04;
    glow.visible = !!root.userData.ready;
    glow.material.opacity = 0.4 + Math.sin(t * 4) * 0.3;
  };
  return root;
}

// ---------------------------------------------------------------- Act 2 finale and Act 3 objects

// The Clan Banner on a tall pole. userData.tug shakes it when a foe is pulling at it.
export function makeBanner() {
  const root = new THREE.Group();
  root.add(blobShadow());
  root.add(mesh(CYL(), mat('#6b5a48'), [0, 0.75, 0], [0.035, 1.5, 0.035]));
  root.add(mesh(SPHERE_LO(), mat('#e8b64a', { metalness: 0.5, roughness: 0.3 }), [0, 1.52, 0], 0.06));
  const flag = new THREE.Group(); flag.position.set(0.02, 1.3, 0); root.add(flag);
  const c = document.createElement('canvas'); c.width = 64; c.height = 40;
  const g = c.getContext('2d');
  g.fillStyle = '#2f6b3f'; g.fillRect(0, 0, 64, 40);
  g.fillStyle = '#9c3b3b'; for (let i = 0; i < 64; i += 16) g.fillRect(i, 0, 6, 40);
  for (let j = 0; j < 40; j += 14) g.fillRect(0, j, 64, 5);
  g.fillStyle = 'rgba(232,182,74,0.8)'; for (let i = 8; i < 64; i += 16) g.fillRect(i, 0, 2, 40);
  const cloth = mesh(new THREE.PlaneGeometry(0.62, 0.38, 6, 1), new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(c), side: THREE.DoubleSide, roughness: 0.9 }), [0.31, 0, 0]);
  flag.add(cloth);
  const pos = cloth.geometry.attributes.position, base = pos.array.slice();
  root.userData.update = (t) => {
    const tug = root.userData.tug ? 1 : 0;
    for (let i = 0; i < pos.count; i++) { const x = base[i * 3]; pos.array[i * 3 + 2] = Math.sin(t * 5 + x * 9) * 0.06 * (x + 0.31); }
    pos.needsUpdate = true;
    flag.position.y = 1.3 - tug * 0.35 + Math.sin(t * 20) * 0.02 * tug;
    root.rotation.z = Math.sin(t * 18) * 0.04 * tug;
  };
  return root;
}

export function makeLever() {
  const root = new THREE.Group();
  root.add(mesh(BOX(), mat('#8e877a', { roughness: 0.95 }), [0, 0.18, 0], [0.42, 0.36, 0.3]));
  const arm = new THREE.Group(); arm.position.set(0, 0.36, 0); root.add(arm);
  arm.add(mesh(CYL(), mat('#6b5a48'), [0, 0.25, 0], [0.04, 0.5, 0.04]));
  arm.add(mesh(SPHERE(), mat('#9c3b3b', { roughness: 0.4 }), [0, 0.52, 0], 0.08));
  const glow = mesh(geo('ring', () => new THREE.RingGeometry(0.3, 0.4, 24)), new THREE.MeshBasicMaterial({ color: '#e8b64a', transparent: true, opacity: 0.7, depthWrite: false }), [0, 0.03, 0], 1, [-Math.PI / 2, 0, 0]);
  root.add(glow);
  root.userData.update = (t) => {
    const down = !!root.userData.down;
    arm.rotation.z += ((down ? -0.9 : 0.6) - arm.rotation.z) * 0.15;
    glow.visible = !!root.userData.ready;
    glow.material.opacity = 0.4 + Math.sin(t * 4) * 0.3;
  };
  return root;
}

// The castle gate: an iron grille that slides down when the lever is pulled.
export function makePortcullis() {
  const root = new THREE.Group();
  for (const sx of [-1, 1]) root.add(mesh(BOX(), mat('#a8a194', { roughness: 0.95 }), [sx * 0.42, 0.55, 0], [0.16, 1.1, 0.5]));
  root.add(mesh(BOX(), mat('#a8a194', { roughness: 0.95 }), [0, 1.15, 0], [1, 0.2, 0.5]));
  const grille = new THREE.Group(); root.add(grille);
  const iron = mat('#3a3a42', { metalness: 0.5, roughness: 0.5 });
  for (let i = -2; i <= 2; i++) grille.add(mesh(BOX(), iron, [i * 0.14, 0.5, 0], [0.04, 1.0, 0.04]));
  for (let j = 0; j < 4; j++) grille.add(mesh(BOX(), iron, [0, 0.15 + j * 0.25, 0], [0.7, 0.04, 0.04]));
  for (let i = -2; i <= 2; i++) grille.add(mesh(CONE(), iron, [i * 0.14, -0.04, 0], [0.03, 0.08, 0.03], [Math.PI, 0, 0]));
  root.userData.update = () => {
    const goal = root.userData.closed ? 0 : 0.95;
    grille.position.y += (goal - grille.position.y) * 0.18;
  };
  return root;
}

// A tall standing stone of the ring. userData.lit = dragon fire on top; userData.next = the one to light.
export function makeRingStone() {
  const root = new THREE.Group();
  root.add(blobShadow());
  const stone = mesh(BOX(), mat('#a3aca5', { roughness: 0.95, flatShading: true }), [0, 0.55, 0], [0.4, 1.1, 0.3], [0, 0.2, 0.04]);
  root.add(stone);
  root.add(mesh(SPHERE_LO(), mat('#6f8f5f', { roughness: 1 }), [0.08, 0.2, 0.12], [0.14, 0.08, 0.06]));
  const flame = new THREE.Group(); flame.position.y = 1.18; root.add(flame);
  flame.add(mesh(CONE(), mat('#e0703a', { emissive: '#e0703a', emissiveIntensity: 1.2 }), [0, 0.12, 0], [0.12, 0.3, 0.12]));
  flame.add(mesh(CONE(), mat('#ffc35a', { emissive: '#ffc35a', emissiveIntensity: 1.4 }), [0, 0.1, 0], [0.07, 0.2, 0.07]));
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: fogTexture(), color: '#ffb070', transparent: true, opacity: 0, depthWrite: false }));
  halo.position.set(0, 1.0, 0); halo.scale.setScalar(1.3); root.add(halo);
  const ring = mesh(geo('ring', () => new THREE.RingGeometry(0.3, 0.4, 24)), new THREE.MeshBasicMaterial({ color: '#e8b64a', transparent: true, opacity: 0.7, depthWrite: false }), [0, 0.03, 0], 1, [-Math.PI / 2, 0, 0]);
  root.add(ring);
  root.userData.update = (t) => {
    const lit = !!root.userData.lit;
    flame.visible = lit;
    flame.scale.set(1, 1 + Math.sin(t * 9) * 0.15, 1);
    halo.material.opacity = lit ? 0.7 + Math.sin(t * 5) * 0.15 : 0;
    stone.material = lit ? mat('#e8c27a', { roughness: 0.8, flatShading: true, emissive: '#e0703a', emissiveIntensity: 0.45 }) : mat('#a3aca5', { roughness: 0.95, flatShading: true });
    ring.visible = !!root.userData.next;
    ring.material.opacity = 0.4 + Math.sin(t * 4) * 0.3;
  };
  return root;
}

// The centre stone with someone asleep inside it: a faint glow and floating z's.
export function makeSpellStone() {
  const root = new THREE.Group();
  root.add(blobShadow());
  root.add(mesh(BOX(), mat('#6c7b70', { roughness: 0.95, flatShading: true }), [0, 0.42, 0], [0.62, 0.84, 0.44]));
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: fogTexture(), color: '#c8b4ff', transparent: true, opacity: 0.5, depthWrite: false }));
  glow.position.set(0, 0.5, 0); glow.scale.setScalar(1.2); root.add(glow);
  const zz = textBadge('z'); zz.position.set(0.25, 1.0, 0.2); root.add(zz);
  root.userData.update = (t) => { glow.material.opacity = 0.35 + Math.sin(t * 2) * 0.15; zz.position.y = 0.95 + (t % 2) * 0.2; zz.material.opacity = 1 - (t % 2) / 2; };
  return root;
}

// A crumbly stone in the old castle wall at Urquhart: a broken-down stump of the wall around it, pale and cracked,
// with fallen stones at its foot and a gold ring pulsing under it, so a child can see at once which bit to bonk.
export function makeRuinWall() {
  const root = new THREE.Group();
  const stoneM = mat('#e6d8b8', { roughness: 0.9, flatShading: true });
  const body = new THREE.Group(); root.add(body);
  // a lower, jagged stump: three uneven pale blocks, the top one knocked askew
  body.add(mesh(BOX(), stoneM, [0, 0.2, 0], [0.74, 0.4, 0.7]));
  body.add(mesh(BOX(), mat('#d8c9a6', { roughness: 0.9, flatShading: true }), [-0.16, 0.5, -0.05], [0.38, 0.22, 0.52], [0, 0.1, 0.12]));
  body.add(mesh(BOX(), stoneM, [0.2, 0.47, 0.08], [0.3, 0.16, 0.44], [0.15, -0.2, -0.22]));
  // big dark cracks on the faces the camera sees
  const crack = mat('#3a3028', { roughness: 1 });
  for (const [x, y, rz, w] of [[-0.16, 0.3, 0.9, 0.26], [0.0, 0.18, -0.7, 0.24], [0.17, 0.08, 0.9, 0.2], [0.26, 0.3, -0.5, 0.16]]) {
    body.add(mesh(BOX(), crack, [x * 0.85, y, 0.355], [w, 0.045, 0.02], [0, 0, rz]));
    body.add(mesh(BOX(), crack, [0.375, y, -x * 0.85], [0.02, 0.045, w], [rz, 0, 0]));
  }
  body.add(mesh(SPHERE_LO(), mat('#7d9a5f', { roughness: 1 }), [-0.3, 0.42, 0.34], [0.14, 0.05, 0.07]));
  for (const [x, z, r] of [[0.38, 0.42, 0.11], [-0.4, 0.44, 0.09], [0.12, 0.5, 0.08], [0.46, -0.1, 0.07]]) root.add(mesh(geo('rock', () => new THREE.DodecahedronGeometry(0.45, 0)), mat('#d9ccb0', { flatShading: true }), [x, 0.04, z], [r * 2, r * 1.4, r * 2]));
  const ring = mesh(geo('ruinring', () => new THREE.RingGeometry(0.4, 0.48, 32)), new THREE.MeshBasicMaterial({ color: '#ffd166', transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide }), [0, 0.03, 0], 1, [-Math.PI / 2, 0, 0]);
  root.add(ring);
  root.userData.update = (t) => {
    const k = Math.sin(t * 4);
    ring.scale.setScalar(1 + k * 0.05); ring.material.opacity = 0.6 + k * 0.3;
  };
  mergeChildren(body); mergeChildren(root); // a dozen still stones and cracks: a few draws instead of twenty
  return root;
}

// The water gate of Urquhart: an old stone arch over steps going down into the loch, with a glowing doorway.
export function makeWaterGate() {
  const root = new THREE.Group();
  const stone = mat('#bdb3a0', { roughness: 0.95, flatShading: true });
  for (const sx of [-1, 1]) root.add(mesh(BOX(), stone, [sx * 0.38, 0.5, -0.25], [0.18, 1.0, 0.24]));
  root.add(mesh(BOX(), stone, [0, 1.06, -0.25], [0.98, 0.18, 0.26]));
  root.add(mesh(BOX(), mat('#c9bfab', { roughness: 0.95 }), [0, 1.2, -0.25], [0.3, 0.12, 0.26]));
  const door = mesh(BOX(), mat('#7fc8d8', { transparent: true, opacity: 0.55, emissive: '#7fd1d8', emissiveIntensity: 0.6 }), [0, 0.48, -0.26], [0.58, 0.94, 0.04]);
  root.add(door);
  for (let i = 0; i < 3; i++) root.add(mesh(BOX(), mat('#a89e8a', { roughness: 1 }), [0, 0.02 + i * 0.01, 0.12 - i * 0.14], [0.6 - i * 0.04, 0.04, 0.14]));
  root.userData.update = (t) => { door.material.opacity = 0.45 + Math.sin(t * 2.4) * 0.15; };
  return root;
}

// ---------------------------------------------------------------- terrain

export const TERRAIN_COLORS = {
  grass: ['#9cc488', '#94bd80', '#a5cb91'],
  cobble: ['#e2d9c4', '#d9cfb8', '#e8e0cd'],
  heather: ['#b49ad0', '#a98fc8'],
  bog: ['#8f7b5c', '#866f52'],
  water: ['#7fb0cf'],
  ice: ['#dcecf5'],
  bridge: ['#b08a5a'],
  wall: ['#bfb8a8'],
  stone: ['#a9c79a'],
  crag: ['#9a958a'],
  tree: ['#a9c79a'],
  ford: ['#7fb0cf'],
  falls: ['#7fb0cf'],
  snow: ['#f4f8fb', '#eaf1f6', '#f8fbfd'],
  roof: ['#a8473a', '#9c4034'],
  gap: ['#5b6b52'],
  seabed: ['#5f8f8c', '#588783', '#66968f'],
};

// Painted ground (assets/tiles, made with tools/art/textures.mjs). Squares without a picture keep their colour.
const TEX_OF = { grass: 'tex-grass', stone: 'tex-grass', tree: 'tex-grass', path: 'tex-grass', floor: 'tex-flagstone',
  cobble: 'tex-cobble', heather: 'tex-heather', bog: 'tex-bog', water: 'tex-water', ford: 'tex-water', falls: 'tex-water',
  ice: 'tex-ice', snow: 'tex-snow', bridge: 'tex-bridge', wall: 'tex-flagstone', crag: 'tex-crag', roof: 'tex-roof', gap: 'tex-gap', seabed: 'tex-bog' };
const NO_TURN = new Set(['tex-bridge', 'tex-roof', 'tex-water']); // planks, roof panels and ripples run one way
const texCache = new Map();
let texLoader;
export function boardTex(id, { turn = 0, repeat = null } = {}) {
  const m = TILE_MANIFEST[id];
  if (!m) return null;
  const k = `${id}|${turn}|${repeat}`;
  if (!texCache.has(k)) {
    texLoader ||= new THREE.TextureLoader();
    const t = texLoader.load(new URL(`../../assets/tiles/${id}.webp?v=${m.v}`, import.meta.url).href);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
    else { t.offset.set(0.5, 0.5); t.center.set(0, 0); t.rotation = turn * Math.PI / 2; }
    texCache.set(k, t);
  }
  return texCache.get(k);
}
// Textured materials get their own cache: mat() keys on JSON, which a texture cannot be turned into.
const texMatCache = new Map();
function texMat(key, color, map, o = {}) {
  const k = `${key}|${color}|${JSON.stringify(o)}`;
  if (!texMatCache.has(k)) texMatCache.set(k, new THREE.MeshStandardMaterial(Object.assign({ color, map, roughness: 0.9, metalness: 0 }, o)));
  return texMatCache.get(k);
}
// The top of a square: the tile's cap UVs run -0.5..0.5, so the picture is shifted to fill it once.
function topMat(terrain, x, y, o = {}) {
  const id = TEX_OF[terrain];
  if (!id || !TILE_MANIFEST[id]) return null;
  const turn = NO_TURN.has(id) ? ((x + y) % 2) * 2 : (x * 3 + y * 7) % 4;
  return texMat(`${id}|${turn}`, TINT_OF[terrain] || '#ffffff', boardTex(id, { turn }), o);
}
// the loch floor borrows the bog's mud, tinted deep green-blue
const TINT_OF = { seabed: '#b8e4dc' };

export function makeTile(terrain, x, y, { bare = false } = {}) {
  const g = new THREE.Group();
  const cols = TERRAIN_COLORS[terrain] || TERRAIN_COLORS.grass;
  const c = cols[(x * 7 + y * 13) % cols.length];
  const wet = terrain === 'water' || terrain === 'ford' || terrain === 'falls';
  if (terrain === 'gap') {
    // the open air between carriages: heather rushing past far below
    const side = mat('#4d6a45', { roughness: 1 }), top = topMat('gap', x, y);
    g.add(mesh(geo('tile', () => roundedTileGeo()), top ? [top, side] : side, [0, -0.1, 0], [1, 0.3, 1]));
    if (top) return g;
    for (let i = 0; i < 3; i++) g.add(mesh(BOX(), mat('#8fb08a', { roughness: 1 }), [((x * 3 + y * 5 + i * 7) % 5 - 2) * 0.16, -0.03, -0.3 + i * 0.3], [0.34, 0.01, 0.03]));
    return g;
  }
  const h = wet ? 0.12 : 0.22;
  const sideM = mat(c, { roughness: wet ? 0.2 : 0.85, transparent: wet, opacity: wet ? 0.9 : 1 });
  const topM = topMat(terrain, x, y, wet ? { roughness: 0.25, transparent: true, opacity: 0.94 } : {});
  const base = mesh(geo('tile', () => roundedTileGeo()), topM ? [topM, sideM] : sideM, [0, -h / 2 + (wet ? -0.06 : 0), 0], [1, h / 0.22, 1]);
  g.add(base);
  if (terrain === 'wall') {
    const wallTex = boardTex('tex-plinth', { repeat: [1, 0.7] });
    g.add(mesh(BOX(), wallTex ? texMat('wall', '#e8e2d6', wallTex, { roughness: 0.95 }) : mat('#b3ab9a', { roughness: 0.95 }), [0, 0.32, 0], [0.92, 0.64, 0.92]));
    for (const [dx, dz] of [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]]) g.add(mesh(BOX(), mat('#c2baa8'), [dx, 0.72, dz], [0.24, 0.18, 0.24]));
  }
  if (!bare && terrain === 'tree') {
    g.add(mesh(CYL(), mat('#7a5230'), [0, 0.2, 0], [0.08, 0.4, 0.08]));
    g.add(mesh(CONE(), mat('#4f7d4a'), [0, 0.62, 0], [0.34, 0.6, 0.34]));
    g.add(mesh(CONE(), mat('#5d8f57'), [0, 0.92, 0], [0.26, 0.45, 0.26]));
  }
  if (terrain === 'heather') {
    for (let i = 0; i < 5; i++) {
      const a = i * 1.3 + x, r = 0.2 + (i % 2) * 0.12;
      g.add(mesh(SPHERE_LO(), mat(i % 2 ? '#9b6fc9' : '#b98ad9', { roughness: 1 }), [Math.cos(a) * r, 0.06, Math.sin(a) * r], [0.13, 0.1, 0.13]));
    }
  }
  if (!bare && terrain === 'stone') {
    g.add(mesh(BOX(), mat('#8e9a94', { roughness: 0.9 }), [0, 0.5, 0], [0.34, 1.0, 0.22], [0, 0.3, 0.05]));
  }
  if (terrain === 'ford') {
    for (const [dx, dz] of [[-0.18, -0.16], [0.18, 0.14], [0.05, -0.05]]) g.add(mesh(geo('rock', () => new THREE.DodecahedronGeometry(0.45, 0)), mat('#c9c2b2', { flatShading: true }), [dx, 0.0, dz], [0.42, 0.2, 0.4]));
  }
  if (terrain === 'falls') {
    g.add(mesh(BOX(), mat('#9fd0ea', { transparent: true, opacity: 0.75, emissive: '#cfe8f5', emissiveIntensity: 0.3 }), [0, 0.6, 0], [0.9, 1.2, 0.5]));
    g.add(mesh(SPHERE_LO(), mat('#ffffff', { transparent: true, opacity: 0.7 }), [0, 0.05, 0.3], [0.45, 0.12, 0.2]));
  }
  if (terrain === 'snow' && !topM && (x * 5 + y) % 3 === 0) g.add(mesh(SPHERE_LO(), mat('#ffffff', { roughness: 0.9 }), [0.2, 0.02, -0.18], [0.22, 0.07, 0.18]));
  if (terrain === 'roof') {
    g.add(mesh(CYL(), mat('#b8574a', { roughness: 0.7 }), [0, 0.02, 0], [0.5, 0.96, 0.08], [0, 0, Math.PI / 2]));
    if (x === 0 || x === 6) g.add(mesh(BOX(), mat('#e8b64a', { metalness: 0.4, roughness: 0.4 }), [x === 0 ? -0.44 : 0.44, 0.06, 0], [0.05, 0.05, 0.96]));
  }
  if (terrain === 'bridge' && !topM) for (let i = -1; i <= 1; i++) g.add(mesh(BOX(), mat('#9c7648'), [0, 0.02, i * 0.3], [0.94, 0.04, 0.22]));
  if (terrain === 'bog' && !topM) g.add(mesh(SPHERE_LO(), mat('#6d5a3e', { roughness: 0.3 }), [0.1, 0.01, 0.1], [0.25, 0.02, 0.2]));
  if (!bare && terrain === 'crag') { const ct = boardTex('tex-crag', { repeat: [1, 1] }); g.add(mesh(geo('rock', () => new THREE.DodecahedronGeometry(0.45, 0)), ct ? texMat('crag', '#d8d4cc', ct, { flatShading: true }) : mat('#8d887d', { flatShading: true }), [0, 0.25, 0], [1, 0.8, 1])); }
  if (terrain === 'seabed') {
    // the floor of the loch: tinted mud, swaying weed and the odd pale pebble
    if ((x * 5 + y * 3) % 4 === 0) for (let i = 0; i < 3; i++) g.add(mesh(CONE(), mat(i % 2 ? '#3f7a5a' : '#4f8f62', { roughness: 1 }), [-0.22 + i * 0.13, 0.16, 0.2 - i * 0.05], [0.05, 0.34 + i * 0.06, 0.05], [0, 0, (i - 1) * 0.25]));
    if ((x * 3 + y * 7) % 5 === 1) g.add(mesh(SPHERE_LO(), mat('#d8d0bc', { roughness: 0.8 }), [0.22, 0.02, -0.18], [0.09, 0.04, 0.07]));
  }
  if (terrain === 'cobble' && !topM && (x + y) % 3 === 0) g.add(mesh(SPHERE_LO(), mat('#c9c2b2'), [0.25, 0.01, -0.2], [0.12, 0.03, 0.1]));
  if (terrain === 'grass' && !topM && (x * 3 + y) % 4 === 0) {
    for (let i = 0; i < 3; i++) g.add(mesh(CONE(), mat('#7faa6e'), [-0.25 + i * 0.12, 0.06, 0.25], [0.03, 0.14, 0.03]));
  }
  return g;
}

export function roundedTileGeo() {
  const s = 0.47, r = 0.12;
  const sh = new THREE.Shape();
  sh.moveTo(-s + r, -s); sh.lineTo(s - r, -s); sh.quadraticCurveTo(s, -s, s, -s + r);
  sh.lineTo(s, s - r); sh.quadraticCurveTo(s, s, s - r, s); sh.lineTo(-s + r, s);
  sh.quadraticCurveTo(-s, s, -s, s - r); sh.lineTo(-s, -s + r); sh.quadraticCurveTo(-s, -s, -s + r, -s);
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.22, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2, curveSegments: 4 });
  g.rotateX(-Math.PI / 2);
  g.translate(0, -0.11, 0);
  return g;
}

// soft fog puff sprite texture
let _fogTex;
export function fogTexture() {
  if (_fogTex) return _fogTex;
  // a soft round cloud: overlapping puffs that fade smoothly to nothing. Computed pixel by pixel instead of
  // painted on a canvas, because some phone browsers (Safari's privacy protection) add coloured speckles
  // to canvas pictures, which made the mist look grainy.
  let sd = 11; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  const blobs = [];
  for (let i = 0; i < 22; i++) {
    const a = r() * Math.PI * 2, d = r() * 52;
    blobs.push([128 + Math.cos(a) * d, 132 + Math.sin(a) * d * 0.7, 40 + r() * 46]);
  }
  const N = 128, sc = 256 / N;
  const data = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const px = (x + 0.5) * sc, py = (y + 0.5) * sc;
    let keep = 1; // "over" compositing of each puff
    for (const [bx, by, br] of blobs) {
      const t = Math.hypot(px - bx, py - by) / br;
      if (t >= 1) continue;
      const a = t < 0.45 ? 0.22 - (0.10 * t / 0.45) : 0.12 * (1 - (t - 0.45) / 0.55);
      keep *= 1 - a;
    }
    const e = Math.hypot(px - 128, py - 128), edge = e <= 60 ? 1 : Math.max(0, 1 - (e - 60) / 67);
    const i = (y * N + x) * 4;
    data[i] = data[i + 1] = data[i + 2] = 255;
    data[i + 3] = Math.round((1 - keep) * edge * 255);
  }
  _fogTex = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  _fogTex.magFilter = _fogTex.minFilter = THREE.LinearFilter;
  _fogTex.colorSpace = THREE.SRGBColorSpace;
  _fogTex.needsUpdate = true;
  return _fogTex;
}

// A small round texture computed pixel by pixel. fn(distance from centre, 0..1 at the rim) -> [r, g, b, alpha 0..1]
function softTexture(N, fn) {
  const data = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const d = Math.hypot(x + 0.5 - N / 2, y + 0.5 - N / 2) / (N / 2);
    const [cr, cg, cb, ca] = fn(d), i = (y * N + x) * 4;
    data[i] = cr; data[i + 1] = cg; data[i + 2] = cb; data[i + 3] = Math.round(Math.max(0, Math.min(1, ca)) * 255);
  }
  const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

export { THREE };
