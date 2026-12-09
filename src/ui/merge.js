// Fewer draw calls: the board's squares never move, so their still, solid pieces are copied into one mesh per
// material (about 20 draws instead of about 200). The squares themselves stay in the scene, hidden, so a square
// that changes (a bridge falls, a wagon rolls away) can be shown again, changed, and the board merged afresh.
import * as THREE from '../../vendor/three-r170.module.min.js';

const _m = new THREE.Matrix4(), _inv = new THREE.Matrix4(), _n = new THREE.Matrix3(), _v = new THREE.Vector3();

// Which meshes of a square can be merged: solid (not see-through), not instanced, and not part of something
// that animates itself (a painted tree or prop standee, a waterfall).
function mergeable(o, top) {
  if (!o.isMesh || o.isInstancedMesh || !o.visible) return false;
  const ms = Array.isArray(o.material) ? o.material : [o.material];
  if (ms.some(m => m.transparent || m.isShaderMaterial)) return false;
  for (let p = o; p && p !== top.parent; p = p.parent) if (p.userData.update || p.userData.standee || !p.visible) return false;
  return true;
}

// tiles: the group holding the squares (each square a child with userData.gx). Returns the merged group.
export function mergeSquares(tiles) {
  tiles.updateMatrixWorld(true);
  _inv.copy(tiles.matrixWorld).invert();
  const byMat = new Map(); // material -> [{ geo, start, count, matrix }]
  const hidden = [];
  for (const sq of tiles.children) {
    if (sq.userData.gx == null || !sq.visible) continue;
    sq.traverse(o => {
      if (!mergeable(o, sq)) return;
      addParts(byMat, o, _m.multiplyMatrices(_inv, o.matrixWorld).clone());
      hidden.push(o);
    });
  }
  const out = buildMerged(byMat);
  for (const o of hidden) { o.visible = false; o.userData.mergedAway = true; }
  out.userData.hidden = hidden;
  return out;
}

function buildMerged(byMat) {
  const out = new THREE.Group();
  out.userData.merged = true;
  for (const [m, parts] of byMat) {
    let n = 0; for (const p of parts) n += p.count;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
    // painted vertex colours (the river's stepping stones): without them a vertexColors material draws black
    const col = m.vertexColors ? new Float32Array(n * 3).fill(1) : null;
    let k = 0;
    for (const p of parts) {
      const P = p.g.attributes.position, N = p.g.attributes.normal, U = p.g.attributes.uv, C = col && p.g.attributes.color, I = p.g.index;
      _n.getNormalMatrix(p.mat);
      for (let i = p.start; i < p.start + p.count; i++, k++) {
        const j = I ? I.getX(i) : i;
        _v.fromBufferAttribute(P, j).applyMatrix4(p.mat); pos[k * 3] = _v.x; pos[k * 3 + 1] = _v.y; pos[k * 3 + 2] = _v.z;
        if (N) { _v.fromBufferAttribute(N, j).applyMatrix3(_n).normalize(); nor[k * 3] = _v.x; nor[k * 3 + 1] = _v.y; nor[k * 3 + 2] = _v.z; }
        if (U) { uv[k * 2] = U.getX(j); uv[k * 2 + 1] = U.getY(j); }
        if (C) { col[k * 3] = C.getX(j); col[k * 3 + 1] = C.getY(j); col[k * 3 + 2] = C.getZ(j); }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    if (col) geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.computeBoundingSphere();
    out.add(new THREE.Mesh(geo, m));
  }
  return out;
}

function addParts(byMat, o, matrix) {
  const mats = Array.isArray(o.material) ? o.material : [o.material], g = o.geometry;
  const total = g.index ? g.index.count : g.attributes.position.count;
  const groups = g.groups.length && Array.isArray(o.material) ? g.groups : [{ start: 0, count: total, materialIndex: 0 }];
  for (const gr of groups) {
    const m = mats[gr.materialIndex || 0]; if (!m) continue;
    if (!byMat.has(m)) byMat.set(m, []);
    byMat.get(m).push({ g, start: gr.start, count: Math.min(gr.count, total - gr.start), mat: matrix });
  }
}

// A model built from many still pieces (a wall of stones, a train carriage): its direct child meshes become one
// mesh per material, in the same group, so they still move with it. skip: meshes that move on their own.
export function mergeChildren(group, skip = null) {
  const byMat = new Map(), take = [];
  for (const o of group.children) {
    if (skip && skip.has(o)) continue;
    if (!o.isMesh || o.isInstancedMesh || o.children.length || !o.visible || o.userData.update) continue;
    const ms = Array.isArray(o.material) ? o.material : [o.material];
    if (ms.some(m => m.transparent || m.isShaderMaterial)) continue;
    o.updateMatrix();
    addParts(byMat, o, o.matrix.clone());
    take.push(o);
  }
  if (take.length < 2) return group;
  for (const o of take) group.remove(o);
  const out = buildMerged(byMat);
  for (const m of [...out.children]) group.add(m);
  return group;
}

// Put the squares back on show (before one of them changes or moves) and drop the merged copy.
export function unmergeSquares(merged) {
  if (!merged) return;
  for (const o of merged.userData.hidden) { o.visible = true; o.userData.mergedAway = false; }
  if (merged.parent) merged.parent.remove(merged);
}
