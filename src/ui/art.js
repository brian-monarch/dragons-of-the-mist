// Painted character art shown as cardboard standees on the 3D board, and as faces on cards.
// Art lives in assets/art/ and is listed in art-manifest.js (written by tools/art/import.py).
// Any character without art keeps its procedural toy model, so art can arrive one batch at a time.
import { THREE, blobShadow, textBadge } from './models.js';
import { ART_MANIFEST } from './art-manifest.js';

const BASE = new URL('../../assets/art/', import.meta.url);
const TILT = 0.5; // lean back toward the camera (radians) so the picture is not squashed by the tilted view
const SCALE = 1.25; // painted pictures read smaller than chunky toy models, so stand them a little taller

export const hasArt = (id) => !!(id && ART_MANIFEST[id]);

// The full painted picture for a big card, or '' when there is none yet.
export function cardArtHTML(id, label = '') {
  if (!hasArt(id)) return '';
  return `<div class="card-art"><img src="${artURL(id)}" alt="${label}" decoding="async"></div>`;
}
export const artURL = (id, face = false) => new URL(`${id}${face ? '-face' : ''}.webp?v=${ART_MANIFEST[id].v}`, BASE).href;
// the board's copy: longest side 512 px (assets/art/small, made by tools/art/small_copies.py)
const boardURL = (id) => new URL(`small/${id}.webp?v=${ART_MANIFEST[id].v}`, BASE).href;

// The three lost villagers of Glencoe are three different people (falls back to the first one).
const lostVillager = (seed = 0) => { const id = ['villager', 'villager2', 'villager3'][seed % 3]; return hasArt(id) ? id : 'villager'; };

// Which art to use for a game piece, or null to keep the toy model.
export function artIdFor(kind, x = {}) {
  let id = null;
  if (kind === 'hero') id = x.id;
  else if (kind === 'foe') id = x.type;
  else if (kind === 'ember') id = x.stage === 'big' ? 'ember_big' : x.stage === 'small' ? 'ember_small' : 'ember';
  else if (kind === 'object') id = x.type === 'sleepdragon' ? x.dragon : x.type === 'trollfriend' ? 'grumbleguts' : x.type === 'gormfriend' ? 'gorm' : x.type === 'baby' ? 'ember' : x.type === 'lost' ? lostVillager(x.seed) : x.type;
  if (hasArt(id)) return id;
  if (kind === 'ember' && hasArt('ember')) return 'ember'; // a younger Ember stands in until the grown-up art lands
  return null;
}

// A round face for cards, buttons and the turn strip: the painted head on the cloak colour, as an <svg>
// so every place that already sizes the old SVG faces sizes this one too.
let _clip = 0;
export function faceSVG(id, color = '#8fb08a') {
  const m = ART_MANIFEST[id];
  if (!m || !m.face) return null;
  const c = `fc${++_clip}`;
  return `<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs><clipPath id="${c}"><circle cx="24" cy="24" r="23"/></clipPath></defs><circle cx="24" cy="24" r="23" fill="${color}"/><image href="${artURL(id, true)}" x="1" y="3" width="46" height="46" clip-path="url(#${c})" preserveAspectRatio="xMidYMid slice"/><circle cx="24" cy="24" r="22.2" fill="none" stroke="#fff" stroke-width="1.6"/></svg>`;
}

// ---------------------------------------------------------------- textures and tap masks

const _tex = new Map();
function texture(id) {
  if (_tex.has(id)) return _tex.get(id);
  const entry = { tex: null, mask: null };
  const tex = new THREE.TextureLoader().load(boardURL(id), (t) => { entry.mask = alphaMask(t.image); });
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.userData.art = id;
  entry.tex = tex;
  _tex.set(id, entry);
  return entry;
}

// Free the graphics memory of pictures the board no longer shows. The picture itself stays loaded, so if the
// character comes back it is simply sent to the graphics chip again (no download). keep: art ids still in use.
const ALWAYS = new Set(['villager', 'ember', 'ember_small', 'ember_big', 'haggis']); // can pop up at any moment
export function releaseArt(keep) {
  for (const [id, e] of _tex) if (!keep.has(id) && !ALWAYS.has(id) && e.tex.image) e.tex.dispose();
}

// A small copy of the picture's alpha so a tap on empty space around a character falls through to the board.
function alphaMask(img) {
  try {
    const N = 64, c = document.createElement('canvas'); c.width = c.height = N;
    const g = c.getContext('2d'); g.drawImage(img, 0, 0, N, N);
    const d = g.getImageData(0, 0, N, N).data, m = new Uint8Array(N * N);
    for (let i = 0; i < N * N; i++) m[i] = d[i * 4 + 3] > 60 ? 1 : 0;
    return { N, m };
  } catch { return null; }
}

const _plane = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
// Every standee shares these shapes, sized by scaling, so a new board makes no new shapes.
const keep = g => { g.userData.keep = true; return g; };
keep(_plane);
const SH = {
  disc: keep(new THREE.CylinderGeometry(1, 1.06, 0.07, 32)),
  rim: keep(new THREE.TorusGeometry(1, 0.035, 6, 40)),
  ring: keep(new THREE.RingGeometry(1.12, 1.5, 40)),
  ready: keep(new THREE.RingGeometry(0.34, 0.46, 40)),
  net: keep(new THREE.SphereGeometry(1, 10, 8)),
};
const arrowShape = new THREE.Shape();
arrowShape.moveTo(0, -0.2); arrowShape.lineTo(0.22, 0.04); arrowShape.lineTo(0.09, 0.04); arrowShape.lineTo(0.09, 0.22);
arrowShape.lineTo(-0.09, 0.22); arrowShape.lineTo(-0.09, 0.04); arrowShape.lineTo(-0.22, 0.04);
SH.arrow = keep(new THREE.ShapeGeometry(arrowShape));
const _hits = [];
function maskedRaycast(entry) {
  return function (raycaster, out) {
    _hits.length = 0;
    THREE.Mesh.prototype.raycast.call(this, raycaster, _hits);
    for (const h of _hits) {
      const mk = entry.mask;
      if (!mk || !h.uv) { out.push(h); continue; }
      const u = this.parent.scale.x < 0 ? 1 - h.uv.x : h.uv.x; // the flip group mirrors the picture
      const x = Math.min(mk.N - 1, Math.max(0, Math.floor(u * mk.N)));
      const y = Math.min(mk.N - 1, Math.max(0, Math.floor((1 - h.uv.y) * mk.N)));
      // a little forgiveness: accept if any neighbour is solid
      let hit = false;
      for (let dy = -2; dy <= 2 && !hit; dy++) for (let dx = -2; dx <= 2 && !hit; dx++) {
        const xx = x + dx, yy = y + dy;
        if (xx >= 0 && yy >= 0 && xx < mk.N && yy < mk.N && mk.m[yy * mk.N + xx]) hit = true;
      }
      if (hit) out.push(h);
    }
  };
}

// ---------------------------------------------------------------- the standee

// root (moved and turned by the scene) → base + shadow, face (always turned to the camera)
//   → tilt → body (squash target) → breath (idle) → flip (mirrors when walking left) → picture
export function makeStandee(id, { base = '#8fb08a', kind = 'foe', scale = 1, bare = false, flat = false } = {}) {
  const m = ART_MANIFEST[id];
  const entry = texture(id);
  let H = m.size * scale * SCALE, W = H * m.w / m.h;
  const maxW = (m.maxW || 1.35) * scale * SCALE;
  if (W > maxW) { H *= maxW / W; W = maxW; }

  const root = new THREE.Group();
  const shadow = blobShadow(); shadow.scale.setScalar(Math.max(0.7, Math.min(1.5, W * 0.95)));
  root.add(shadow);
  // a little painted base, like a board-game standee
  const baseR = Math.min(0.42, Math.max(0.26, W * 0.33));
  const baseM = new THREE.MeshStandardMaterial({ color: new THREE.Color(base).lerp(new THREE.Color('#ffffff'), 0.12), roughness: 0.55 });
  const disc = new THREE.Mesh(SH.disc, baseM);
  disc.position.y = 0.035; disc.scale.set(baseR, 1, baseR);
  const rim = new THREE.Mesh(SH.rim, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.7 }));
  rim.rotation.x = -Math.PI / 2; rim.position.y = 0.072; rim.scale.set(baseR * 1.02, baseR * 1.02, 0.012 / 0.035); // a thin white line, as before
  if (!bare) root.add(disc, rim);
  else shadow.scale.multiplyScalar(0.85);

  const face = new THREE.Group(); root.add(face);
  const tilt = new THREE.Group(); tilt.position.y = bare ? 0.02 : 0.07; tilt.rotation.x = -TILT; face.add(tilt);
  // flat pieces (a hoofprint) lie on the ground instead of standing up
  if (flat) { tilt.rotation.x = -Math.PI / 2; tilt.position.set(0, 0.03, H / 2); shadow.visible = false; }
  const body = new THREE.Group(); tilt.add(body);
  const breath = new THREE.Group(); body.add(breath);
  const flip = new THREE.Group(); breath.add(flip);
  const matl = new THREE.MeshBasicMaterial({ map: entry.tex, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide, toneMapped: false });
  const pic = new THREE.Mesh(_plane, matl);
  pic.scale.set(W, H, 1);
  pic.raycast = maskedRaycast(entry);
  // Paint back to front by where the piece stands on the board (nearer the camera = drawn later, on top), so
  // overlapping pictures always stack the same way instead of flickering as they breathe and sway. Set while drawing,
  // so it is used from the next frame on (that also covers the trees and boulders that never update).
  pic.onBeforeRender = () => { const mw = root.matrixWorld.elements; pic.renderOrder = (mw[14] + 20) * 0.01 + mw[12] * 1e-5; };
  flip.add(pic);

  // turn marker: a gold ring on the ground and an arrow bobbing over the head (shown only for the active hero)
  const ring = new THREE.Mesh(SH.ring, new THREE.MeshBasicMaterial({ color: '#ffd166', transparent: true, opacity: 0.95, depthWrite: false, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.08; ring.renderOrder = 19; ring.visible = false; root.add(ring);
  const ringK = baseR; // the ring geometry is sized for a radius of 1
  const arrow = new THREE.Mesh(SH.arrow, new THREE.MeshBasicMaterial({ color: '#ffc23d', transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide }));
  arrow.renderOrder = 21; arrow.visible = false; arrow.scale.setScalar(1.35); face.add(arrow);
  const arrowY = 0.07 + H * Math.cos(TILT) + 0.38, arrowZ = -H * Math.sin(TILT);
  arrow.position.set(0, arrowY, arrowZ); arrow.rotation.x = -TILT * 0.5;

  const zz = textBadge('z'); zz.position.set(W * 0.35, H * 0.95, 0.1); zz.visible = false; tilt.add(zz);

  Object.assign(root.userData, { body, kind, standee: true, art: id, phase: (id.length * 1.7) % 6, height: H, width: W });
  // where a rider (Ember) sits, in root space: in front of the leaning picture at shoulder height
  root.userData.mount = (child, side = 1) => {
    const y = 0.07 + H * 0.62 * Math.cos(TILT);
    const z = -H * 0.62 * Math.sin(TILT) + 0.12;
    child.position.set(side * W * 0.38, y, z);
    face.add(child);
  };
  let facing = 1, wasAsleep = null;
  root.userData.update = (t) => {
    // turn the picture to the camera whatever the scene does to the root (walk, lunge, hop, spin)
    let yaw = 0; for (let p = root; p; p = p.parent) yaw += p.rotation.y;
    face.rotation.y = -yaw;
    if (root.userData.moving) { const s = Math.sin(root.rotation.y); if (s < -0.3) facing = -1; else if (s > 0.3) facing = 1; }
    flip.scale.x += (facing - flip.scale.x) * 0.25;
    const p = t * 2.1 + root.userData.phase;
    const asleep = !!(root.userData.sleeping || (root.userData.isDragon && !root.userData.awake));
    if (asleep !== wasAsleep) { matl.color.set(asleep ? '#c3cad3' : '#ffffff'); zz.visible = asleep; wasAsleep = asleep; }
    if (asleep) {
      breath.scale.set(1, 1 + Math.sin(p * 0.6) * 0.025, 1); breath.rotation.z = 0.06; breath.position.y = 0;
      zz.position.y = H * 0.9 + (t % 2) * 0.2; zz.material.opacity = 1 - (t % 2) / 2;
    } else if (root.userData.isDragon || root.userData.free) {
      breath.position.y = Math.abs(Math.sin(t * 5)) * 0.14; breath.rotation.z = Math.sin(t * 5) * 0.05; breath.scale.set(1, 1, 1);
    } else if (kind === 'prop') {
      breath.scale.set(1, 1, 1); breath.rotation.z = root.userData.tug ? -0.18 + Math.sin(t * 8) * 0.04 : 0; breath.position.y = 0;
    } else {
      // idle: a gentle breathe and sway; foes sway a little more, like they are shuffling
      const sway = kind === 'foe' ? 0.05 : 0.025;
      breath.scale.set(1 - Math.sin(p) * 0.012, 1 + Math.sin(p) * 0.022, 1);
      breath.rotation.z = Math.sin(p * 0.5) * sway; breath.position.y = 0;
    }
    if (root.userData.wobble) breath.rotation.z = Math.sin(t * 6) * 0.12 * root.userData.wobble;
    if (net) net.visible = !root.userData.free;
    const on = !!root.userData.active;
    ring.visible = arrow.visible = on;
    if (on) {
      const k = Math.sin(t * 4);
      ring.scale.setScalar(ringK * (1 + k * 0.08)); ring.material.opacity = 0.7 + k * 0.25;
      arrow.position.y = arrowY + Math.abs(k) * 0.12;
    }
    // painted props (banner, lever, gate, stones...) stay easy to read when the others fade for a move
    const op = root.userData.dim ? (kind === 'prop' ? 0.78 : 0.45) : 1;
    if (matl.opacity !== op) { matl.opacity = op; matl.alphaTest = op < 1 ? 0.2 : 0.35; matl.depthWrite = op === 1; matl.needsUpdate = true; }
  };
  // Sorcha starts tangled in a net until the heroes free her
  let net = null;
  if (id === 'sorcha') {
    net = new THREE.Mesh(SH.net, new THREE.MeshBasicMaterial({ color: '#7a5230', wireframe: true, transparent: true, opacity: 0.8 }));
    net.scale.set(W * 0.55, H * 0.5, 0.35); net.position.y = H * 0.45;
    body.add(net);
  }
  return root;
}

// Base colours: heroes stand on their cloak colour, foes on misty slate, friends on sage, bosses on gold.
export const BASE_FOE = '#5e6b72', BASE_BOSS = '#c99a3a', BASE_FRIEND = '#8fb08a';

// ---------------------------------------------------------------- painted props

// Which painted prop stands in for a board object or a square's decoration, if its picture exists.
const PROP_OF = { livingmap: 'prop_map', knot: 'prop_knot', boat: 'prop_boat', hoof: 'prop_hoof', decoy: 'prop_boulder',
  exit: 'prop_signpost', heatherpatch: 'prop_heather', coal: 'prop_coal', lamp: 'prop_lamp', chest: 'prop_chest',
  pebble: 'prop_pebble', banner: 'prop_banner', lever: 'prop_lever', portcullis: 'prop_portcullis', ringstone: 'prop_ringstone',
  fergusstone: 'prop_spellstone', treasure: 'prop_chest', tree: 'prop_tree', stone: 'prop_standingstone', crag: 'prop_boulder' };
// second looks: shown while the flag on userData is true
const PROP_ALT = { prop_lamp: ['lit', 'prop_lamp_lit'], prop_lever: ['down', 'prop_lever_down'], prop_ringstone: ['lit', 'prop_ringstone_lit'] };
export const propIdFor = (type) => (hasArt(PROP_OF[type]) ? PROP_OF[type] : null);

// A painted prop on the board: a bare standee (no base disc) that does not breathe. It can swap to a second look
// (a lamp that is lit), pulse a gold ring when it is the thing to use next, wobble (the fake stepping stone),
// or lift and fade (an open portcullis).
export function makeProp(id, { scale = 1 } = {}) {
  const o = makeStandee(id, { kind: 'prop', bare: true, scale, flat: id === 'prop_hoof' });
  const pic = o.userData.body.children[0].children[0].children[0];
  const ud = o.userData;
  const alt = PROP_ALT[id] && hasArt(PROP_ALT[id][1]) ? PROP_ALT[id] : null;
  const ready = new THREE.Mesh(SH.ready, new THREE.MeshBasicMaterial({ color: '#ffd166', transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide }));
  ready.rotation.x = -Math.PI / 2; ready.position.y = 0.05; ready.visible = false; o.add(ready);
  const base = ud.update;
  let shown = null;
  ud.update = (t) => {
    base(t);
    if (alt) {
      const want = ud[alt[0]] ? alt[1] : id;
      if (want !== shown) { pic.material.map = texture(want).tex; pic.material.needsUpdate = true; shown = want; }
    }
    const on = !!(ud.ready || ud.next);
    ready.visible = on;
    if (on) { const k = Math.sin(t * 4); ready.scale.setScalar(1 + k * 0.1); ready.material.opacity = 0.55 + k * 0.3; }
    if (id === 'prop_boulder' && ud.decoy) ud.body.rotation.z = Math.sin(t * 2 + o.id) * 0.06;
    if (id === 'prop_portcullis') {
      const up = ud.closed === false ? 1 : 0;
      ud.lift = (ud.lift || 0) + (up - (ud.lift || 0)) * 0.12;
      ud.body.position.y = ud.lift * ud.height * 0.75;
      ud.dim = ud.lift > 0.5;
    }
  };
  return o;
}
