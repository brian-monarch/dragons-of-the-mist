// Water boards (Stirling Bridge, Loch Lomond, the Fairy Pools, Eilean Donan): the land is lifted up as solid
// islands with earthy banks, and the water lies lower down as one living surface (ripples, sparkles, foam
// where it laps against the banks). One draw call for all the water, so it stays smooth on phones.
// All procedural: canvas textures and a small shader. The rules never look in here.
import { THREE, mat, mesh, boardTex } from './models.js';
import { COLS, ROWS, key } from '../engine/grid.js';

export const WATER_Y = -0.26;          // the water surface, below the land (land tops are at 0)
export const WADE_Y = -0.2;            // where a swimmer or boat sits in the water
const BED_Y = -0.62;                   // the loch bed / the bottom of the banks
const WET = new Set(['water', 'ford']);

export const isWaterBoard = (tiles) => tiles.some(t => t === 'water' || t === 'ford');
export const isWet = (t) => WET.has(t);

const FALL_VERT_SRC = /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

// ---------------------------------------------------------------- the mask: where the water is
// A small picture of the board (PX pixels a square): red = water (soft edged, for the foam line),
// green = deep water (very blurred, so the middle of a big loch is darker than the shallows).
const PX = 8;
function blur(src, w, h, r) {
  const tmp = new Float32Array(w * h), out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let s = 0, n = 0;
    for (let k = -r; k <= r; k++) { const xx = Math.min(w - 1, Math.max(0, x + k)); s += src[y * w + xx]; n++; }
    tmp[y * w + x] = s / n;
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let s = 0, n = 0;
    for (let k = -r; k <= r; k++) { const yy = Math.min(h - 1, Math.max(0, y + k)); s += tmp[yy * w + x]; n++; }
    out[y * w + x] = s / n;
  }
  return out;
}

// texture row 0 is the bottom of the plane (uv.y = 0), which is the near edge of the board: grid row 1
function paintMask(tex, tiles) {
  const w = COLS * PX, h = ROWS * PX;
  const base = new Float32Array(w * h);
  for (let gy = 0; gy < ROWS; gy++) for (let gx = 0; gx < COLS; gx++) {
    if (!WET.has(tiles[key(gx, gy)])) continue;
    for (let py = 0; py < PX; py++) for (let px = 0; px < PX; px++) base[(gy * PX + py) * w + gx * PX + px] = 1;
  }
  const soft = blur(base, w, h, 2), deep = blur(blur(base, w, h, 6), w, h, 6);
  const d = tex.image.data;
  for (let i = 0; i < w * h; i++) {
    d[i * 4] = Math.round(soft[i] * 255);
    d[i * 4 + 1] = Math.round(Math.min(soft[i], deep[i]) * 255);
    d[i * 4 + 2] = 0; d[i * 4 + 3] = 255;
  }
  tex.needsUpdate = true;
}

const VERT = /* glsl */`
varying vec2 vUv; varying vec2 vP;
void main() {
  vUv = uv;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vP = wp.xz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

const FRAG = /* glsl */`
precision mediump float;
uniform float uT; uniform sampler2D uMask; uniform vec3 uShallow; uniform vec3 uDeep; uniform float uNight;
varying vec2 vUv; varying vec2 vP;
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), u.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), u.x), u.y);
}
void main() {
  vec4 m = texture2D(uMask, vUv);
  float wet = m.r, deep = m.g;
  vec2 p = vP;
  // two layers of slow ripples drifting different ways
  float n1 = vnoise(p * 1.7 + vec2(uT * 0.22, uT * 0.15));
  float n2 = vnoise(p * 3.6 + vec2(-uT * 0.28, uT * 0.21));
  float wave = n1 * 0.6 + n2 * 0.4;
  vec3 col = mix(uShallow, uDeep, smoothstep(0.35, 0.95, deep));
  col *= 0.92 + wave * 0.16;
  // dancing light lines (caustics) in the shallows
  vec2 q = p * 2.4 + vec2(n2, n1) * 1.4;
  float c = abs(sin(q.x * 3.1 + uT * 0.9) + sin(q.y * 2.7 - uT * 0.7) + sin((q.x + q.y) * 1.9 + uT * 0.5));
  col += (1.0 - smoothstep(0.0, 0.35, c)) * 0.10 * (1.0 - deep * 0.6);
  // sparkles where the ripples crest
  float sp = smoothstep(0.80, 0.86, vnoise(p * 7.0 + vec2(uT * 0.6, -uT * 0.4)) * wave * 1.25);
  col += sp * mix(0.35, 0.2, uNight);
  // foam where the water laps the banks: a soft white edge that breathes in and out
  float shore = 1.0 - smoothstep(0.45, 0.92, wet);
  float lap = 0.55 + 0.45 * sin(uT * 1.4 + wave * 6.0);
  float foam = shore * smoothstep(0.25, 0.7, vnoise(p * 9.0 + vec2(uT * 0.5, uT * 0.3)) * 0.6 + lap * 0.5);
  col = mix(col, vec3(0.96, 0.99, 1.0), clamp(foam, 0.0, 1.0) * 0.85);
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;

// The see-through front of the water, where the board stops: dark at the bottom, light near the surface.
const SIDE_FRAG = /* glsl */`
precision mediump float;
uniform vec3 uShallow; uniform vec3 uDeep;
varying vec2 vUv;
void main() {
  gl_FragColor = vec4(mix(uDeep * 0.7, uShallow, smoothstep(0.0, 1.0, vUv.y)), 0.92);
  #include <colorspace_fragment>
}`;

// ---------------------------------------------------------------- the bank under a land square
let bankTex;
function bankTexture() {
  if (bankTex) return bankTex;
  const c = document.createElement('canvas'); c.width = 128; c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 64);
  gr.addColorStop(0, '#6e8a43'); gr.addColorStop(0.16, '#5c7038'); gr.addColorStop(0.2, '#7a5d3c'); gr.addColorStop(0.7, '#5e4630'); gr.addColorStop(1, '#3f3022');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 64);
  let s = 3; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 26; i++) { // pebbles and stones in the earth
    g.fillStyle = ['#8d8578', '#a39b8c', '#6f675c'][i % 3];
    g.beginPath(); g.ellipse(r() * 128, 18 + r() * 42, 3 + r() * 5, 2 + r() * 3, r(), 0, 7); g.fill();
  }
  g.fillStyle = '#7fa04f'; // grass hanging over the lip
  for (let x = 0; x < 128; x += 4) { const hgt = 4 + r() * 8; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 4, 0); g.lineTo(x + 2, hgt); g.fill(); }
  bankTex = new THREE.CanvasTexture(c);
  bankTex.colorSpace = THREE.SRGBColorSpace;
  bankTex.wrapS = THREE.RepeatWrapping;
  return bankTex;
}
let bankMat, stoneBankMat;
export function bankMaterial(stone = false) {
  bankMat ||= new THREE.MeshStandardMaterial({ map: bankTexture(), roughness: 1 });
  stoneBankMat ||= new THREE.MeshStandardMaterial({ color: '#8d877c', roughness: 0.95 });
  return stone ? stoneBankMat : bankMat;
}
export const BANK_BOTTOM = -0.62; // the banks of a water board go down to the loch bed

// A wooden bridge deck high over the water: posts down into the river, low rails on the open sides.
const G = {};
// the shapes in G are shared by every water board: mark them so the scene never frees them
export function waterShared() { for (const g of Object.values(G)) g.userData.keep = true; }
export function dressBridge(tile, tiles, x, y) {
  const post = mat('#6a4a2c', { roughness: 0.9 }), rail = mat('#8a6238', { roughness: 0.8 });
  G.post ||= new THREE.CylinderGeometry(0.05, 0.06, 0.62, 8); G.rail ||= new THREE.BoxGeometry(0.06, 0.05, 1.0); G.baluster ||= new THREE.BoxGeometry(0.05, 0.2, 0.05);
  const wetAt = (xx, yy) => xx < 0 || xx >= COLS || WET.has(tiles[key(xx, yy)]);
  for (const sx of [-1, 1]) {
    if (!wetAt(x + sx, y)) continue;
    for (const sz of [-1, 1]) tile.add(mesh(G.post, post, [sx * 0.42, -0.25, sz * 0.36]));
    tile.add(mesh(G.rail, rail, [sx * 0.45, 0.2, 0]));
    for (const sz of [-0.36, 0, 0.36]) tile.add(mesh(G.baluster, rail, [sx * 0.45, 0.1, sz]));
  }
}

// Stepping stones poking up out of the water: one big, flat-topped, mossy boulder a hero can stand on, a couple
// of wee ones beside it, darker and wet where the water laps, and a ring of foam that breathes around them.
// Each square's stones are shaped by its own position, so no two look the same.
function hash(n) { return (Math.sin(n * 127.1 + 311.7) * 43758.5453) % 1; }
function rockGeo(seed, rx, rz, top, bottom, detail = 3) {
  const g = new THREE.IcosahedronGeometry(1, detail);
  const p = g.attributes.position, v = new THREE.Vector3();
  const a = [1, 2, 3, 4].map(i => Math.abs(hash(seed + i)) * 6.283);
  const col = new Float32Array(p.count * 3), uv = new Float32Array(p.count * 2);
  const dry = new THREE.Color('#fbf6ec'), dark = new THREE.Color('#d9d1c0'), wet = new THREE.Color('#8a857a');
  const moss = new THREE.Color('#b9cf74'), moss2 = new THREE.Color('#93b158'), weed = new THREE.Color('#6f9466'), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    // lumpy, a bit squarish: a few slow waves round the stone and a little fine grit
    const ang = Math.atan2(v.z, v.x);
    const lump = 1 + 0.13 * Math.sin(ang * 2 + a[0]) + 0.08 * Math.sin(ang * 3 + a[1]) + 0.05 * Math.sin(v.y * 5 + a[2])
      + 0.03 * Math.sin(v.x * 11 + v.z * 9 + a[3]);
    let x = v.x * rx * lump, z = v.z * rz * lump;
    let y = bottom + (v.y + 1) / 2 * (top - bottom + 0.1);
    // a worn flat top, gently domed, with soft rounded shoulders
    const flat = top - 0.015 * (x * x + z * z) / (rx * rx);
    if (y > flat) { const k = Math.min(1, (y - flat) / 0.1); y = flat; x *= 1 - k * 0.12; z *= 1 - k * 0.12; }
    p.setXYZ(i, x, y, z);
    uv[i * 2] = x * 1.4 + 0.5 + hash(seed) * 0.3; uv[i * 2 + 1] = z * 1.4 + 0.5 + (v.y > 0.6 ? 0 : y * 1.2);
    // colour: dry stone with darker cracks, moss creeping over the top edges, wet and weedy where the water laps
    const n = 0.5 + 0.5 * Math.sin(x * 23 + a[0]) * Math.sin(z * 19 + a[1]);
    c.copy(dry).lerp(dark, 0.25 + n * 0.35);
    const up = v.y;
    const mossy = Math.max(0, Math.sin(ang * 2 + a[2]) * 0.6 + Math.sin(ang * 5 + a[3]) * 0.4);
    if (up > 0.15 && mossy > 0.45) c.lerp(n > 0.5 ? moss : moss2, Math.min(0.75, (mossy - 0.45) * 2.5) * Math.min(1, (up - 0.15) * 3));
    const wl = WATER_Y + 0.07;
    if (y < wl) c.lerp(wet, Math.min(1, (wl - y) / 0.07));
    if (y < WATER_Y + 0.02 && y > WATER_Y - 0.06) c.lerp(weed, 0.35);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}
let fordStoneMat, foamMat;
const foamU = { uT: { value: 0 } };
const FOAM_FRAG = /* glsl */`
precision mediump float;
uniform float uT;
varying vec2 vUv;
void main() {
  vec2 d = vUv - 0.5;
  float r = length(d) * 2.0, a = atan(d.y, d.x);
  float wob = 0.05 * sin(a * 5.0 + uT * 1.3) + 0.03 * sin(a * 11.0 - uT * 2.1);
  float ring = smoothstep(0.52 + wob, 0.62 + wob, r) * (1.0 - smoothstep(0.7 + wob, 0.98, r));
  float breathe = 0.65 + 0.35 * sin(uT * 1.7 - r * 6.0);
  float flecks = 0.5 + 0.5 * sin(a * 23.0 + sin(a * 7.0) * 2.0 + uT * 0.6);
  gl_FragColor = vec4(vec3(1.0), ring * breathe * (0.45 + 0.35 * flecks));
}`;
export function makeFord(x, y) {
  const g = new THREE.Group();
  const ct = boardTex('tex-crag', { repeat: [1, 1] });
  fordStoneMat ||= new THREE.MeshStandardMaterial({ vertexColors: true, map: ct || null, color: ct ? '#ffffff' : '#ffffff', roughness: 0.92 });
  foamMat ||= new THREE.ShaderMaterial({ uniforms: foamU, vertexShader: FALL_VERT_SRC, fragmentShader: FOAM_FRAG, transparent: true, depthWrite: false, toneMapped: false });
  const seed = x * 17 + y * 31;
  // the big stone you stand on (its top is level with the land, so heroes stand at the same height)
  const big = new THREE.Mesh(G['ford' + seed] ||= rockGeo(seed, 0.4, 0.36, 0.0, -0.5), fordStoneMat);
  big.rotation.y = hash(seed + 9) * 3; g.add(big);
  // a couple of wee stones poking up beside it
  const spots = [[0.43, 0.36], [-0.44, 0.33], [0.4, -0.4], [-0.42, -0.38]];
  for (let i = 0; i < 2; i++) {
    const [sx, sz] = spots[Math.floor(Math.abs(hash(seed + i * 5)) * 4 + i * 2) % 4];
    const s = 0.07 + Math.abs(hash(seed + i * 3 + 1)) * 0.04;
    const sm = new THREE.Mesh(G['fordS' + seed + i] ||= rockGeo(seed + 40 + i, s, s * 0.85, WATER_Y + 0.05 + s * 0.3, WATER_Y - 0.15, 2), fordStoneMat);
    sm.position.set(sx, 0, sz); sm.rotation.y = i * 2; g.add(sm);
  }
  // foam lapping round the big stone
  const foam = new THREE.Mesh(G.fordFoam ||= new THREE.PlaneGeometry(1.15, 1.08), foamMat);
  foam.rotation.x = -Math.PI / 2; foam.position.y = WATER_Y + 0.004; foam.renderOrder = 2; g.add(foam);
  return g;
}
export function tickFoam(t) { foamU.uT.value = t; }

// ---------------------------------------------------------------- the water itself
export function buildWater(tiles, time = 'day') {
  const root = new THREE.Group();
  const w = COLS * PX, h = ROWS * PX;
  const maskTex = new THREE.DataTexture(new Uint8Array(w * h * 4), w, h, THREE.RGBAFormat);
  maskTex.magFilter = THREE.LinearFilter; maskTex.minFilter = THREE.LinearFilter;
  paintMask(maskTex, tiles);
  const shallow = new THREE.Color(), deep = new THREE.Color();
  const uniforms = { uT: { value: 0 }, uMask: { value: maskTex }, uShallow: { value: shallow }, uDeep: { value: deep }, uNight: { value: 0 } };
  const surf = new THREE.Mesh(G.surf ||= new THREE.PlaneGeometry(COLS, ROWS), new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: FRAG, toneMapped: false }));
  surf.rotation.x = -Math.PI / 2;
  surf.position.y = WATER_Y;
  root.add(surf);
  // the front and sides of the water body where the board stops, square by square, so the loch has depth
  // (land squares at the edge show their own earthy bank instead)
  const sideM = new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: SIDE_FRAG, transparent: true, toneMapped: false });
  const sh = WATER_Y - BED_Y, sideGeo = G.side ||= new THREE.PlaneGeometry(1, sh), sides = [];
  const edge = (gx, gy, px, pz, rot) => {
    const s = new THREE.Mesh(sideGeo, sideM);
    s.position.set(px, BED_Y + sh / 2, pz); s.rotation.y = rot; s.userData.k = key(gx, gy);
    root.add(s); sides.push(s);
  };
  for (let gx = 0; gx < COLS; gx++) edge(gx, 0, gx - (COLS - 1) / 2, ROWS / 2, 0);
  for (let gy = 0; gy < ROWS; gy++) {
    edge(0, gy, -COLS / 2, -(gy - (ROWS - 1) / 2), -Math.PI / 2);
    edge(COLS - 1, gy, COLS / 2, -(gy - (ROWS - 1) / 2), Math.PI / 2);
  }
  const showSides = (tl) => { for (const s of sides) s.visible = WET.has(tl[s.userData.k]); };
  showSides(tiles);
  // the loch bed under it all
  root.add(mesh(G.bed ||= new THREE.BoxGeometry(COLS + 0.02, 0.1, ROWS + 0.02), mat('#2e4a4a', { roughness: 1 }), [0, BED_Y - 0.05, 0]));
  root.userData.update = (t) => { uniforms.uT.value = t; };
  root.userData.setTime = (tm) => {
    const n = tm === 'night';
    shallow.set(n ? '#3f7f9a' : tm === 'dusk' ? '#5fa7b5' : '#5cc2c6');
    deep.set(n ? '#12304e' : tm === 'dusk' ? '#235173' : '#1d5f88');
    uniforms.uNight.value = n ? 1 : 0;
  };
  root.userData.setTime(time);
  root.userData.setTiles = (tl) => { paintMask(maskTex, tl); showSides(tl); };
  root.userData.dispose = () => { maskTex.dispose(); surf.material.dispose(); sideM.dispose(); };
  return root;
}

// ---------------------------------------------------------------- a waterfall (Glencoe's secret path)
// White water pouring down a rock face, with a frothy splash at the bottom. One shared, animated material.
const FALL_FRAG = /* glsl */`
precision mediump float;
uniform float uT;
varying vec2 vUv;
float h11(float x) { return fract(sin(x * 91.7) * 43758.5); }
void main() {
  float col = floor(vUv.x * 14.0);
  float speed = 0.9 + h11(col) * 0.6;
  float streak = fract(vUv.y * (2.0 + h11(col + 3.0) * 2.0) + uT * speed + h11(col + 7.0));
  float s = smoothstep(0.0, 0.25, streak) * (1.0 - smoothstep(0.55, 1.0, streak));
  vec3 c = mix(vec3(0.55, 0.78, 0.9), vec3(0.97, 0.99, 1.0), s * 0.8 + (1.0 - vUv.y) * 0.25);
  float edge = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x);
  gl_FragColor = vec4(c, 0.9 * edge);
  #include <colorspace_fragment>
}`;
const FALL_VERT = FALL_VERT_SRC;
const fallU = { uT: { value: 0 } };
let fallMat;
export function tickFalls(t) { fallU.uT.value = t; }
export function makeFalls(x, y) {
  fallMat ||= new THREE.ShaderMaterial({ uniforms: fallU, vertexShader: FALL_VERT, fragmentShader: FALL_FRAG, transparent: true, depthWrite: false, toneMapped: false });
  const g = new THREE.Group();
  // a rocky ledge as high as a giant's knee; the stream runs along its top and pours off the front
  const ct = boardTex('tex-crag', { repeat: [1, 1] });
  const rock = ct ? new THREE.MeshStandardMaterial({ color: '#cfc9bd', map: ct, roughness: 1 }) : mat('#7d786f', { roughness: 1 });
  g.add(mesh(G.ledge ||= new THREE.BoxGeometry(0.99, 0.9, 0.99), rock, [0, 0.45, 0]));
  const top = new THREE.Mesh(G.stream ||= new THREE.PlaneGeometry(0.62, 0.99), fallMat);
  top.rotation.x = -Math.PI / 2; top.position.set(0, 0.905, 0);
  const front = new THREE.Mesh(G.sheet ||= new THREE.PlaneGeometry(0.62, 0.9), fallMat);
  front.position.set(0, 0.45, 0.5);
  g.add(top, front);
  // froth where it lands
  const froth = mat('#ffffff', { roughness: 0.6, transparent: true, opacity: 0.85 });
  G.froth ||= new THREE.SphereGeometry(0.12, 10, 8);
  const puffs = [];
  for (let i = 0; i < 3; i++) { const p = mesh(G.froth, froth, [-0.2 + i * 0.2, 0.05, 0.52], [1, 0.5, 0.7]); g.add(p); puffs.push(p); }
  g.userData.update = (t) => { puffs.forEach((p, i) => { const k = 0.85 + Math.sin(t * 5 + i * 1.7 + x + y) * 0.2; p.scale.set(k, 0.5 * k, 0.7 * k); }); };
  return g;
}
