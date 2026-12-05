// Raised ground: some boards stand parts of the board up on rock, so you can see where you are at a glance
// (like the Dragon Express standing above the track). The rules never look in here: a raised square plays
// exactly like a flat one.
//   Scenario 1, Edinburgh Castle: the castle courtyard and walls stand on the Castle Rock, above the grassy
//     slopes where the Mistwalkers climb.
//   Scenario 11, Urquhart Castle: the courtyard stands up on its rocky point in the loch.
//   Scenario 5, Ben Nevis: the mountain rises in two steps, foothills, slopes and the snowy summit.
import { THREE, boardTex } from './models.js';
import { bankMaterial } from './water.js';

export function liftFor(state) {
  if (state.scenarioId === 1) return (x, y, t) => (t === 'cobble' || t === 'wall' ? 0.22 : 0);
  if (state.scenarioId === 11) return (x, y, t) => (y >= 7 && t !== 'water' ? 0.22 : 0);
  if (state.scenarioId === 5) return (x, y) => (y >= 6 ? 0.44 : y >= 3 ? 0.22 : 0);
  return null;
}

let mats;
function cliffMat(kind) {
  if (!mats) {
    const stone = boardTex('tex-plinth', { repeat: [1, 0.35] });
    mats = {
      masonry: new THREE.MeshStandardMaterial({ color: stone ? '#d8d2c4' : '#a49c8c', map: stone, roughness: 1 }),
      rock: new THREE.MeshStandardMaterial({ color: '#8e8a84', roughness: 1, flatShading: true }),
    };
  }
  return mats[kind] || mats.rock;
}

// All the rock faces and earthy banks of a board in one go: one instanced box per kind of face, so a board
// full of raised squares still costs only a draw call or two. entries: [{ x, z, top, bottom, kind }]
const UNIT = new THREE.BoxGeometry(1, 1, 1);
export function buildSkirts(entries) {
  const g = new THREE.Group();
  const byKind = new Map();
  for (const e of entries) { if (e.top - e.bottom < 0.01) continue; if (!byKind.has(e.kind)) byKind.set(e.kind, []); byKind.get(e.kind).push(e); }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), pos = new THREE.Vector3(), scl = new THREE.Vector3();
  for (const [kind, list] of byKind) {
    const material = kind === 'earth' ? bankMaterial(false) : kind === 'stone' ? bankMaterial(true) : cliffMat(kind);
    const im = new THREE.InstancedMesh(UNIT, material, list.length);
    list.forEach((e, i) => { pos.set(e.x, (e.top + e.bottom) / 2, e.z); scl.set(0.985, e.top - e.bottom, 0.985); m4.compose(pos, q, scl); im.setMatrixAt(i, m4); });
    im.instanceMatrix.needsUpdate = true;
    g.add(im);
  }
  g.userData.dispose = () => { for (const c of g.children) c.dispose(); };
  return g;
}
