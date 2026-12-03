// Procedural "Pixar-toy" models. Everything is built from simple rounded shapes so it stays tiny and fast on phones.
import * as THREE from '../../vendor/three-r170.module.min.js';

const matCache = new Map();
export function mat(color, o = {}) {
  const k = color + JSON.stringify(o);
  if (!matCache.has(k)) matCache.set(k, new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.62, metalness: 0.0 }, o)));
  return matCache.get(k);
}
const geoCache = new Map();
function geo(name, make) { if (!geoCache.has(name)) geoCache.set(name, make()); return geoCache.get(name); }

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

function blobShadow() {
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
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(32, 32, 2, 32, 32, 30);
  r.addColorStop(0, 'rgba(30,45,35,0.55)'); r.addColorStop(1, 'rgba(30,45,35,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  _shadowTex = new THREE.CanvasTexture(c);
  return _shadowTex;
}

// ---------------------------------------------------------------- heroes

const SKIN = { rory: '#ffd2b0', isla: '#f6c9a4', hamish: '#f2c19b', morag: '#ffdcc2' };
const HAIR = { rory: '#c4542a', isla: '#5a3a24', hamish: '#d38a3a', morag: '#e9e4d8' };

export function makeHero(id, cloak) {
  const root = new THREE.Group();
  const body = new THREE.Group(); // bounces
  root.add(blobShadow(), body);
  const big = id === 'hamish' ? 1.18 : 1;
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
  const tint = kind === 'snowwalker' ? '#dfe6ee' : kind === 'bogwalker' ? '#8aa07c' : '#8fa3a6';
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
};

export function makeTile(terrain, x, y) {
  const g = new THREE.Group();
  const cols = TERRAIN_COLORS[terrain] || TERRAIN_COLORS.grass;
  const c = cols[(x * 7 + y * 13) % cols.length];
  const h = terrain === 'water' ? 0.12 : 0.22;
  const base = mesh(geo('tile', () => roundedTileGeo()), mat(c, { roughness: terrain === 'water' ? 0.2 : 0.85, transparent: terrain === 'water', opacity: terrain === 'water' ? 0.9 : 1 }), [0, -h / 2 + (terrain === 'water' ? -0.06 : 0), 0], [1, h / 0.22, 1]);
  g.add(base);
  if (terrain === 'wall') {
    g.add(mesh(BOX(), mat('#b3ab9a', { roughness: 0.95 }), [0, 0.32, 0], [0.92, 0.64, 0.92]));
    for (const [dx, dz] of [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]]) g.add(mesh(BOX(), mat('#c2baa8'), [dx, 0.72, dz], [0.24, 0.18, 0.24]));
  }
  if (terrain === 'tree') {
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
  if (terrain === 'stone') {
    g.add(mesh(BOX(), mat('#8e9a94', { roughness: 0.9 }), [0, 0.5, 0], [0.34, 1.0, 0.22], [0, 0.3, 0.05]));
  }
  if (terrain === 'crag') g.add(mesh(geo('rock', () => new THREE.DodecahedronGeometry(0.45, 0)), mat('#8d887d', { flatShading: true }), [0, 0.25, 0], [1, 0.8, 1]));
  if (terrain === 'cobble' && (x + y) % 3 === 0) g.add(mesh(SPHERE_LO(), mat('#c9c2b2'), [0.25, 0.01, -0.2], [0.12, 0.03, 0.1]));
  if (terrain === 'grass' && (x * 3 + y) % 4 === 0) {
    for (let i = 0; i < 3; i++) g.add(mesh(CONE(), mat('#7faa6e'), [-0.25 + i * 0.12, 0.06, 0.25], [0.03, 0.14, 0.03]));
  }
  return g;
}

function roundedTileGeo() {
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
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  for (let i = 0; i < 6; i++) {
    const x = 34 + Math.random() * 60, y = 34 + Math.random() * 60, r = 26 + Math.random() * 22;
    const rg = g.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, 'rgba(255,255,255,0.55)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = rg; g.fillRect(0, 0, 128, 128);
  }
  _fogTex = new THREE.CanvasTexture(c);
  return _fogTex;
}

export { THREE };
