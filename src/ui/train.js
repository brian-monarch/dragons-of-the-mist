// The Dragon Express (Scenario 6): the board is the roof of a steam train racing over the Glenfinnan viaduct.
// All procedural: painted canvas textures and simple shapes. The rules never look in here.
//
// Layout of the train on the 7×9 grid (x = A..G, y = row 1..9 counted from 0):
//   rows 6-9  the engine (Puffer rides at D8, lamp at D9) with the tender at row 6 (coal + firebox at E6)
//   row 5     coupling: one plank walkway at D5
//   rows 3-4  the passenger carriage
//   row 2     coupling: walkway at D2
//   row 1     the treasure wagon (the chest at D1)
// Columns A and G are the open air beside the train: you look down past the wheels to the track rushing by.
import { THREE, mat, mesh, roundedTileGeo, fogTexture } from './models.js';
import { mergeChildren } from './merge.js';
import { COLS, ROWS } from '../engine/grid.js';

export const isTrainBoard = (state) => state.scenarioId === 6;

const carOf = (y) => (y >= 6 ? 'engine' : y === 5 ? 'tender' : y === 4 || y === 1 ? 'walk' : y >= 2 ? 'coach' : 'wagon');

// ---------------------------------------------------------------- canvas paint

function canvasTex(w, h, paint, { repeat = null } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  paint(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

// Roof tops. Seams run along the train (up the screen), never across it, so nothing reads as rows of seats.
const ROOF_PAINT = {
  engine(g, w, h) {
    g.fillStyle = '#2f5b47'; g.fillRect(0, 0, w, h);
    const gr = g.createLinearGradient(0, 0, w, 0);
    gr.addColorStop(0, 'rgba(0,0,0,.18)'); gr.addColorStop(0.5, 'rgba(255,255,255,.10)'); gr.addColorStop(1, 'rgba(0,0,0,.18)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#d9b45a'; // brass bands and rivets
    g.fillRect(0, h * 0.46, w, h * 0.06);
    for (let i = 0; i < 6; i++) for (const x of [w * 0.1, w * 0.9]) { g.beginPath(); g.arc(x, h * (0.1 + i * 0.16), 3.2, 0, 7); g.fill(); }
  },
  tender(g, w, h) {
    // iron floor plates of the coal tender (the coal itself is the heap at E6)
    g.fillStyle = '#3d4149'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#464b54';
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) g.fillRect(6 + i * w / 2, 6 + j * h / 2, w / 2 - 12, h / 2 - 12);
    g.fillStyle = '#2a2d33';
    for (let i = 0; i < 18; i++) { g.beginPath(); g.arc(8 + (i * 37) % (w - 16), 8 + (i * 53) % (h - 16), 3, 0, 7); g.fill(); }
    g.strokeStyle = '#d9b45a'; g.lineWidth = 5; g.strokeRect(3, 3, w - 6, h - 6);
  },
  coach(g, w, h) {
    g.fillStyle = '#c3ccd3'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(70,90,105,.35)'; g.lineWidth = 3;
    for (const x of [w * 0.34, w * 0.66]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(w * 0.08, 0, w * 0.08, h);
    g.fillStyle = 'rgba(70,90,105,.45)';
    for (let i = 0; i < 4; i++) for (const x of [w * 0.34, w * 0.66]) { g.beginPath(); g.arc(x, h * (0.12 + i * 0.25), 2.4, 0, 7); g.fill(); }
  },
  walk(g, w, h) {
    g.fillStyle = '#9b6c3e'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) {
      g.fillStyle = i % 2 ? '#a87a4a' : '#b3854f'; g.fillRect(i * w / 4 + 2, 0, w / 4 - 4, h);
      g.fillStyle = '#5d3f22'; g.fillRect(i * w / 4 + w / 8 - 2, h * 0.1, 4, 4); g.fillRect(i * w / 4 + w / 8 - 2, h * 0.86, 4, 4);
    }
  },
  wagon(g, w, h) {
    g.fillStyle = '#7a4e2a'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 5; i++) {
      g.fillStyle = ['#b98a55', '#c49a63', '#ad7f4c'][i % 3]; g.fillRect(i * w / 5 + 2, 0, w / 5 - 4, h);
    }
    g.strokeStyle = '#e0b84e'; g.lineWidth = 6; g.strokeRect(4, 4, w - 8, h - 8);
  },
};
const roofTex = new Map();
function roofMat(kind, x) {
  // the outer columns are shaded darker so the roof reads as gently curved
  const shade = [0.78, 0.8, 0.92, 1, 0.92, 0.8, 0.78][x];
  const k = kind + shade;
  if (!roofTex.has(k)) {
    if (!roofTex.has(kind)) { const t = canvasTex(128, 128, ROOF_PAINT[kind]); t.offset.set(0.5, 0.5); roofTex.set(kind, t); }
    roofTex.set(k, new THREE.MeshStandardMaterial({ map: roofTex.get(kind), color: new THREE.Color(shade, shade, shade), roughness: kind === 'engine' ? 0.5 : 0.85, metalness: kind === 'engine' ? 0.15 : 0 }));
  }
  return roofTex.get(k);
}

// A square of the train. The open air beside it is empty: the track and wheels show through.
export function makeTrainTile(terrain, x, y) {
  const g = new THREE.Group();
  if (terrain !== 'roof') return g;
  const kind = carOf(y);
  const side = mat(kind === 'engine' ? '#23443a' : kind === 'tender' ? '#1f2025' : kind === 'coach' ? '#8d9aa3' : '#6e4524', { roughness: 0.8 });
  g.add(mesh(geo('ttile', () => roundedTileGeo()), [roofMat(kind, x), side], [0, -0.11, 0], [1, 0.6, 1]));
  if (kind === 'walk') {
    // a plank bridge between the carriages, with brass handrails
    const brass = mat('#d9b45a', { metalness: 0.5, roughness: 0.35 });
    for (const sx of [-0.46, 0.46]) {
      g.add(mesh(BOX(), brass, [sx, 0.24, 0], [0.04, 0.04, 1.02]));
      for (const sz of [-0.42, 0.42]) g.add(mesh(BOX(), brass, [sx, 0.12, sz], [0.04, 0.24, 0.04]));
    }
  }
  return g;
}

const geoCache = new Map();
function geo(name, make) { if (!geoCache.has(name)) { const g = make(); g.userData.keep = true; geoCache.set(name, g); } return geoCache.get(name); }
const BOX = () => geo('box', () => new THREE.BoxGeometry(1, 1, 1));
const CYL = () => geo('cyl16', () => new THREE.CylinderGeometry(1, 1, 1, 18));

// ---------------------------------------------------------------- the train itself

const W = (x, y) => new THREE.Vector3(x - (COLS - 1) / 2, 0, -(y - (ROWS - 1) / 2));
const zTop = (y) => W(0, y).z - 0.5, zBot = (y) => W(0, y).z + 0.5; // north and south edge of a row

function endTex(kind) {
  return canvasTex(256, 64, (g, w, h) => {
    if (kind === 'coach') {
      g.fillStyle = '#2f5d46'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#efe2bd'; g.fillRect(0, h * 0.18, w, h * 0.42);
      g.fillStyle = '#d9b45a'; g.fillRect(0, h * 0.14, w, 3); g.fillRect(0, h * 0.62, w, 3);
      for (const x of [0.16, 0.34, 0.66, 0.84]) { g.fillStyle = '#ffd98a'; g.fillRect(w * x - 14, h * 0.24, 28, h * 0.3); }
      g.fillStyle = '#244a38'; g.fillRect(w * 0.44, h * 0.12, w * 0.12, h * 0.88);
      g.fillStyle = '#ffd98a'; g.fillRect(w * 0.46, h * 0.22, w * 0.08, h * 0.22);
    } else if (kind === 'tender') {
      g.fillStyle = '#26272c'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#d9b45a'; g.fillRect(0, 2, w, 3);
      g.strokeStyle = '#8a8d96'; g.lineWidth = 3;
      for (const x of [w * 0.47, w * 0.53]) { g.beginPath(); g.moveTo(x, 6); g.lineTo(x, h); g.stroke(); }
      for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(w * 0.47, 10 + i * 11); g.lineTo(w * 0.53, 10 + i * 11); g.stroke(); }
    } else {
      for (let i = 0; i < 4; i++) { g.fillStyle = ['#8a5a34', '#9b6a3f', '#7d5130', '#946238'][i]; g.fillRect(0, i * h / 4, w, h / 4); }
      g.fillStyle = '#e0b84e';
      g.beginPath(); const cx = w / 2, cy = h / 2;
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 9 : 22; g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); }
      g.fill();
    }
  });
}

function wheelTex(color) {
  return canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#1d1e22'; g.fillRect(0, 0, w, h);
    g.fillStyle = color; g.beginPath(); g.arc(64, 64, 58, 0, 7); g.fill();
    g.fillStyle = '#1d1e22'; g.beginPath(); g.arc(64, 64, 46, 0, 7); g.fill();
    g.strokeStyle = color; g.lineWidth = 7;
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.beginPath(); g.moveTo(64, 64); g.lineTo(64 + Math.cos(a) * 50, 64 + Math.sin(a) * 50); g.stroke(); }
    g.fillStyle = '#d9b45a'; g.beginPath(); g.arc(64, 64, 11, 0, 7); g.fill();
  });
}

// The track: gravel and sleepers that scroll past, so the train is clearly moving.
function trackTex() {
  return canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#8a8274'; g.fillRect(0, 0, w, h);
    seed = 3;
    for (let i = 0; i < 300; i++) { g.fillStyle = ['#7a7365', '#9d9584', '#847c6d'][i % 3]; g.fillRect(rnd() * w, rnd() * h, 3, 3); }
    g.fillStyle = '#6e5a44';
    for (let i = 0; i < 4; i++) g.fillRect(6, i * h / 4 + 10, w - 12, h / 14);
  }, { repeat: [1, 1] });
}

export function buildTrain() {
  const root = new THREE.Group();
  const wheels = [], rods = [];
  const green = mat('#2f5d46', { roughness: 0.6 }), dark = mat('#1f2a26', { roughness: 0.8 }), black = mat('#22232a', { roughness: 0.55, metalness: 0.2 });
  const brass = mat('#d9b45a', { metalness: 0.5, roughness: 0.35 }), red = mat('#b8402f', { roughness: 0.55 });
  const wood = mat('#7d5130', { roughness: 0.85 });

  // the viaduct: a long stone deck far below the roof, with the track (gravel, sleepers, rails) running down the middle
  const LEN = 15;
  const stone = mat('#a99f8c', { roughness: 1 });
  root.add(mesh(BOX(), stone, [0, -1.36, 0.5], [7.3, 0.3, LEN]));
  const track = trackTex();
  track.repeat.set(1, LEN / 1.2);
  root.add(mesh(BOX(), new THREE.MeshStandardMaterial({ map: track, roughness: 1 }), [0, -1.2, 0.5], [6.3, 0.04, LEN]));
  const steel = mat('#d4d7dd', { metalness: 0.6, roughness: 0.3 });
  for (const sx of [-2.8, 2.8]) root.add(mesh(BOX(), steel, [sx, -1.15, 0.5], [0.09, 0.07, LEN]));
  const wall = mat('#8f8676', { roughness: 1 }), cap = mat('#a39a88', { roughness: 1 });
  for (const sx of [-3.72, 3.72]) {
    root.add(mesh(BOX(), wall, [sx, -1.12, 0.5], [0.2, 0.3, LEN]));
    root.add(mesh(BOX(), cap, [sx, -0.95, 0.5], [0.26, 0.05, LEN]));
  }

  // car bodies under the roof squares
  const body = (z0, z1, kind) => {
    const g = new THREE.Group();
    const len = z1 - z0, zc = (z0 + z1) / 2;
    const sideM = kind === 'wagon' ? wood : kind === 'tender' || kind === 'engine' ? (kind === 'engine' ? green : black) : green;
    const endM = new THREE.MeshStandardMaterial({ map: endTex(kind === 'engine' ? 'tender' : kind), roughness: 0.7 });
    g.add(mesh(BOX(), [sideM, sideM, dark, dark, endM, sideM], [0, -0.42, zc], [4.96, 0.66, len - 0.04]));
    // footboard, buffers on the back
    g.add(mesh(BOX(), black, [0, -0.8, zc], [5.1, 0.08, len - 0.1]));
    for (const sx of [-1.7, 1.7]) {
      g.add(mesh(CYL(), black, [sx, -0.6, z1 + 0.12], [0.08, 0.24, 0.08], [Math.PI / 2, 0, 0]));
      g.add(mesh(CYL(), brass, [sx, -0.6, z1 + 0.25], [0.15, 0.04, 0.15], [Math.PI / 2, 0, 0]));
    }
    g.add(mesh(BOX(), black, [0, -0.86, zc], [5.6, 0.1, len - 0.3])); // the frame the wheels hang on
    // wheels peeking out beside the train: they spin while it runs
    const big = kind === 'engine';
    const wt = new THREE.MeshStandardMaterial({ map: wheelTex(big ? '#c0392b' : '#3a3d45'), roughness: 0.5 });
    const r = big ? 0.3 : 0.2, n = big ? 3 : Math.max(2, Math.round(len / 1.2));
    const zs = big ? [z0 + 0.6, z0 + 1.35, z0 + 2.1] : Array.from({ length: n }, (_, i) => z0 + 0.4 + i * (len - 0.8) / Math.max(1, n - 1));
    for (const sx of [-2.8, 2.8]) for (const wz of zs) {
      const wh = mesh(CYL(), [black, wt, wt], [sx, -1.1 + r, wz], [r, 0.1, r], [0, 0, Math.PI / 2]);
      g.add(wh); wheels.push({ m: wh, r });
    }
    if (big) for (const sx of [-2.88, 2.88]) {
      const rod = mesh(BOX(), mat('#c9ccd2', { metalness: 0.6, roughness: 0.3 }), [sx, -1.1 + r, (zs[0] + zs[2]) / 2], [0.05, 0.06, zs[2] - zs[0] + 0.1]);
      rod.userData.base = rod.position.clone(); g.add(rod); rods.push({ m: rod, r: r * 0.5 });
    }
    mergeChildren(g, new Set([...wheels.map(w => w.m), ...rods.map(r => r.m)])); // the wheels and rods turn: keep them apart
    root.add(g);
    return g;
  };
  body(zTop(8), zBot(6), 'engine');
  body(zTop(5), zBot(5), 'tender');
  body(zTop(3), zBot(2), 'coach');
  const wagon = body(zTop(0), zBot(0), 'wagon');
  // a red lamp on the back of the last wagon
  const tail = mesh(geo('tailLamp', () => new THREE.SphereGeometry(1, 12, 10)), mat('#ff5a3c', { emissive: '#ff3a1c', emissiveIntensity: 1.2 }), [1.9, -0.25, zBot(0) + 0.05], 0.09);
  wagon.add(tail);
  // the coupling chains under the plank walkways
  const coupler = (zA, zB) => { const g = new THREE.Group(); g.add(mesh(BOX(), black, [0, -0.62, (zA + zB) / 2], [0.16, 0.12, zB - zA + 0.4])); root.add(g); return g; };
  coupler(zBot(5), zTop(3));
  wagon.add(coupler(zBot(2), zTop(0)));

  // the front of the engine: smokebox, chimney and a red buffer beam, poking out past row 9
  const front = new THREE.Group(); root.add(front);
  const fz = zTop(8);
  front.add(mesh(CYL(), black, [0, -0.32, fz - 0.4], [0.72, 0.8, 0.72], [Math.PI / 2, 0, 0]));
  front.add(mesh(CYL(), brass, [0, -0.32, fz - 0.8], [0.74, 0.05, 0.74], [Math.PI / 2, 0, 0]));
  front.add(mesh(CYL(), black, [0, 0.18, fz - 0.45], [0.2, 0.62, 0.2]));
  front.add(mesh(CYL(), mat('#b87333', { metalness: 0.5, roughness: 0.35 }), [0, 0.52, fz - 0.45], [0.27, 0.1, 0.27]));
  front.add(mesh(BOX(), red, [0, -0.78, fz - 0.9], [4.2, 0.26, 0.16]));
  for (const sx of [-1.6, 1.6]) front.add(mesh(CYL(), brass, [sx, -0.78, fz - 1.05], [0.15, 0.05, 0.15], [Math.PI / 2, 0, 0]));

  mergeChildren(front); mergeChildren(root);
  // steam: soft puffs from the chimney that drift back over the train
  const puffs = [];
  const pm = new THREE.SpriteMaterial({ map: fogTexture(), transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false });
  for (let i = 0; i < 7; i++) { const s = new THREE.Sprite(pm.clone()); s.visible = false; root.add(s); puffs.push({ s, age: 9 }); }
  const chimney = new THREE.Vector3(0, 0.62, fz - 0.45);
  let nextPuff = 0, last = 0, roll = 0, boost = 0;

  // a ladder hooked over the edge where the next Mistwalker will climb up (the scene adds a misty one peeking)
  const hands = new THREE.Group(); hands.visible = false; root.add(hands);
  const ladderM = mat('#8a5a34', { roughness: 0.8 });
  for (const lz of [-0.2, 0.2]) {
    hands.add(mesh(BOX(), ladderM, [0, -0.55, lz], [0.05, 1.2, 0.05]));
    hands.add(mesh(BOX(), ladderM, [-0.12, 0.06, lz], [0.26, 0.05, 0.05]));
  }
  for (let i = 0; i < 5; i++) hands.add(mesh(BOX(), ladderM, [0, -1.05 + i * 0.24, 0], [0.04, 0.04, 0.44]));
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: fogTexture(), color: '#b9a8ff', transparent: true, opacity: 0.8, depthWrite: false }));
  glow.scale.setScalar(1.4); glow.position.set(0.1, -0.7, 0); hands.add(glow);
  const wisp = glow;

  root.userData = {
    wagon, wheels,
    speed: 1,
    // a big CHUFF: the train surges and the chimney blows a fat puff
    boost() { boost = 1.6; nextPuff = 0; },
    setClimb(spot) {
      if (!spot) { hands.visible = false; return; }
      const [x, y] = spot, p = W(x, y), side = x < 3 ? -1 : 1;
      hands.visible = true;
      hands.position.set(p.x + side * 0.56, 0, p.z);
      hands.scale.x = side > 0 ? -1 : 1;
      return new THREE.Vector3(p.x + side * 0.75, 0, p.z);
    },
    climbSide: (x) => (x < 3 ? -1 : 1),
    update(t) {
      const dt = Math.min(0.05, t - last); last = t;
      boost = Math.max(0, boost - dt);
      const v = this.speed * (1 + boost * 1.5);
      roll += v * dt;
      track.offset.y = (roll / 1.2) % 1;
      for (const w of wheels) w.m.rotation.x = -roll / w.r;
      for (const r of rods) { const a = -roll / 0.3; r.m.position.set(r.m.userData.base.x, r.m.userData.base.y + Math.sin(a) * r.r, r.m.userData.base.z + Math.cos(a) * r.r); }
      wisp.material.opacity = 0.5 + Math.sin(t * 2.3) * 0.25;
      if (t > nextPuff) {
        const p = puffs.find(q => q.age > 1.8) || puffs[0];
        p.age = 0; p.big = boost > 0.5 ? 1.6 : 1; p.s.visible = true; p.s.position.copy(chimney);
        nextPuff = t + (boost > 0 ? 0.25 : 0.7 / Math.max(0.3, this.speed));
      }
      for (const p of puffs) {
        if (!p.s.visible) continue;
        p.age += dt;
        const k = p.age / 1.8;
        if (k >= 1) { p.s.visible = false; continue; }
        p.s.position.set(chimney.x + Math.sin(p.age * 3) * 0.1, chimney.y + k * 0.9, chimney.z + k * 2.6);
        p.s.scale.setScalar((0.5 + k * 1.6) * p.big);
        p.s.material.opacity = 0.85 * (1 - k);
      }
    },
  };
  return root;
}

// ---------------------------------------------------------------- the firebox + coal

// Puffer's firebox, with the coal heap right in front of it: shovel coal in and the fire roars.
// userData.fed: fire roaring this round. userData.flare: a burst after a shovelful.
export function makeFireStation() {
  const g = new THREE.Group();
  const iron = mat('#5b3426', { roughness: 0.55, metalness: 0.25 }), brass = mat('#d9b45a', { metalness: 0.5, roughness: 0.35 });
  const sooty = mat('#2b2a2e', { roughness: 0.6 });
  const box = new THREE.Group(); box.position.set(-0.12, 0, -0.2); g.add(box);
  box.add(mesh(BOX(), iron, [0, 0.3, 0], [0.62, 0.6, 0.46]));
  box.add(mesh(CYL(), iron, [0, 0.6, 0], [0.31, 0.46, 0.31], [Math.PI / 2, 0, 0]));
  box.add(mesh(CYL(), sooty, [0.18, 0.92, -0.06], [0.07, 0.5, 0.07]));
  box.add(mesh(BOX(), brass, [0, 0.04, 0], [0.68, 0.06, 0.52]));
  box.add(mesh(BOX(), brass, [0, 0.62, 0.02], [0.64, 0.04, 0.5]));
  // the open door: a brass frame and a glowing mouth of fire
  box.add(mesh(BOX(), brass, [0, 0.34, 0.235], [0.46, 0.4, 0.03]));
  const glowM = new THREE.MeshBasicMaterial({ color: '#ff8a2a', toneMapped: false });
  box.add(mesh(BOX(), glowM, [0, 0.34, 0.25], [0.36, 0.3, 0.02]));
  const flameM = [new THREE.MeshBasicMaterial({ color: '#ffe066', toneMapped: false }), new THREE.MeshBasicMaterial({ color: '#ff7a2a', toneMapped: false })];
  const flames = [];
  for (let i = 0; i < 3; i++) {
    const f = mesh(geo('flame', () => new THREE.ConeGeometry(1, 1, 10)), flameM[i % 2], [(i - 1) * 0.1, 0.34, 0.27], [0.06, 0.18, 0.02]);
    box.add(f); flames.push(f);
  }
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: fogTexture(), color: '#ffb35a', transparent: true, opacity: 0.7, depthWrite: false, toneMapped: false }));
  halo.position.set(0, 0.4, 0.4); halo.scale.setScalar(0.9); box.add(halo);
  // the coal heap, right beside the door, with a shovel stuck in it
  const heap = new THREE.Group(); heap.position.set(0.22, 0, 0.2); heap.scale.setScalar(1.35); g.add(heap);
  const lump = geo('lump', () => new THREE.DodecahedronGeometry(1, 0));
  const coalM = [mat('#1d1e22', { flatShading: true, roughness: 0.5 }), mat('#33343b', { flatShading: true, roughness: 0.4, metalness: 0.2 })];
  seed = 5;
  for (let i = 0; i < 16; i++) {
    const a = rnd() * 6.28, r = rnd() * 0.2, y = 0.05 + (0.2 - r) * 0.7 + rnd() * 0.04;
    heap.add(mesh(lump, coalM[i % 2], [Math.cos(a) * r, y, Math.sin(a) * r], 0.06 + rnd() * 0.04, [rnd() * 3, rnd() * 3, 0]));
  }
  const wood = mat('#9b6c3e'), steel = mat('#aeb3bb', { metalness: 0.6, roughness: 0.35 });
  const shovel = new THREE.Group(); shovel.position.set(0.05, 0.15, 0); shovel.rotation.set(0.15, 0, -0.35); heap.add(shovel);
  shovel.add(mesh(CYL(), wood, [0, 0.3, 0], [0.025, 0.5, 0.025]));
  shovel.add(mesh(BOX(), steel, [0, 0.0, 0], [0.16, 0.14, 0.03]));
  shovel.add(mesh(BOX(), wood, [0, 0.56, 0], [0.12, 0.03, 0.03]));
  // an orange ring when the fire needs feeding this round (the lamp's ring is gold: two different jobs)
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.36, 0.47, 40), new THREE.MeshBasicMaterial({ color: '#ff7a2a', transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05; g.add(ring);
  g.userData.update = (t) => {
    const ud = g.userData;
    ring.visible = !!ud.ready;
    if (ud.ready) { const k = Math.sin(t * 4); ring.scale.setScalar(1 + k * 0.1); ring.material.opacity = 0.55 + k * 0.3; }
    ud.flare = Math.max(0, (ud.flare || 0) - 0.02);
    const k = (ud.fed ? 1 : 0.3) + ud.flare * 1.5;
    flames.forEach((f, i) => { const h = 0.08 + k * 0.17 + Math.sin(t * 13 + i * 2) * 0.04 * k; f.scale.set(0.05 + k * 0.03, h, 0.02); f.position.y = 0.24 + h / 2; });
    glowM.color.set(ud.fed || ud.flare > 0 ? '#ff9a2a' : '#7a3420');
    halo.material.opacity = Math.min(1, 0.1 + k * 0.45 + Math.sin(t * 7) * 0.05);
    halo.scale.setScalar(0.5 + k * 0.6);
    shovel.rotation.z = -0.35 - ud.flare * 0.6;
  };
  return g;
}
