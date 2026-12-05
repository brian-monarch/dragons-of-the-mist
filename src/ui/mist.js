// Soft, cloudy mist over the board (Glencoe's fog, and anywhere else squares are hidden in the Mist).
// Three thin layers of slowly flowing cloud, stacked so the mist has body. Each square's mist fades in and
// out smoothly when it is cleared. Three draw calls in all, however many squares are misty.
import { THREE } from './models.js';
import { COLS, ROWS, key } from '../engine/grid.js';

const PX = 4; // mask pixels per square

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
uniform float uT; uniform sampler2D uMask; uniform float uLayer; uniform float uAlpha; uniform vec3 uTint;
varying vec2 vUv; varying vec2 vP;
float h21(vec2 p) { p = fract(p * vec2(234.34, 435.345)); p += dot(p, p + 34.23); return fract(p.x * p.y); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), u.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm2(vec2 p) { return 0.5 * vnoise(p) + 0.25 * vnoise(p * 2.03 + vec2(1.7, 9.2)); }
float fbm(vec2 p) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { s += a * vnoise(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; }
  return s;
}
void main() {
  // nothing to draw on a clear square (most of the board, most of the time): skip the cloud maths
  vec2 inUv = clamp(vUv, 0.0, 1.0);
  if (texture2D(uMask, inUv).r < 0.004 && texture2D(uMask, inUv + vec2(0.02, 0.0)).r < 0.004 && texture2D(uMask, inUv - vec2(0.02, 0.0)).r < 0.004) discard;
  float t = uT * (0.05 + uLayer * 0.02);
  vec2 p = vP * (0.55 + uLayer * 0.18) + vec2(uLayer * 3.1, uLayer * 1.3);
  // the mist flows slowly across the board, curling as it goes
  vec2 warp = vec2(fbm2(p + vec2(t, t * 0.6)), fbm2(p + vec2(4.3 - t * 0.7, 1.9 + t))) * 1.33;
  float cloud = fbm(p * 1.3 + warp * 1.6 + vec2(t * 1.5, -t));
  // the misty squares, with wobbly cloud edges instead of square ones
  float m = texture2D(uMask, vUv + (warp - 0.5) * 0.035).r;
  float body = smoothstep(0.28, 0.72, cloud + m * 0.35 - 0.1);
  // a soft spill just past the board's edge, then nothing
  vec2 e = smoothstep(vec2(-0.05), vec2(0.03), vUv) * smoothstep(vec2(1.05), vec2(0.97), vUv);
  float a = m * e.x * e.y * mix(0.45, 1.0, body) * uAlpha;
  // soft light on the tops of the billows, a cool shade underneath
  vec3 col = mix(uTint * 0.82, vec3(1.0), smoothstep(0.35, 0.8, cloud));
  gl_FragColor = vec4(col, a);
  #include <colorspace_fragment>
}`;

export class MistLayer {
  constructor() {
    this.group = new THREE.Group();
    const w = COLS * PX, h = ROWS * PX;
    this.tex = new THREE.DataTexture(new Uint8Array(w * h * 4), w, h, THREE.RGBAFormat);
    this.tex.magFilter = THREE.LinearFilter; this.tex.minFilter = THREE.LinearFilter;
    this.val = new Float32Array(COLS * ROWS); this.goal = new Float32Array(COLS * ROWS);
    this.uniforms = [];
    const geo = new THREE.PlaneGeometry(COLS + 0.6, ROWS + 0.6);
    // the mask is drawn for the board itself: the extra rim maps outside it and stays clear
    const sx = COLS / (COLS + 0.6), sy = ROWS / (ROWS + 0.6);
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) - 0.5) / sx + 0.5, (uv.getY(i) - 0.5) / sy + 0.5);
    this.tex.wrapS = this.tex.wrapT = THREE.ClampToEdgeWrapping;
    [[0.18, 0.7], [0.5, 0.6], [0.85, 0.45]].forEach(([y, alpha], i) => {
      const u = { uT: { value: 0 }, uMask: { value: this.tex }, uLayer: { value: i }, uAlpha: { value: alpha }, uTint: { value: new THREE.Color('#c9d3e0') } };
      const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, toneMapped: false }));
      m.rotation.x = -Math.PI / 2; m.position.y = y; m.renderOrder = 4 + i;
      this.group.add(m); this.uniforms.push(u);
    });
    this.dirty = true;
    this.group.visible = false;
  }

  // fog: the engine's fog flags (by square key). instant: no fade (a fresh board)
  set(fog, instant = false) {
    let any = false;
    for (let i = 0; i < COLS * ROWS; i++) { this.goal[i] = fog && fog[i] ? 1 : 0; if (instant) this.val[i] = this.goal[i]; any = any || this.goal[i] > 0 || this.val[i] > 0.01; }
    this.dirty = true;
    this.group.visible = any;
  }

  clear(x, y) { this.goal[key(x, y)] = 0; }

  update(t, dt) {
    if (!this.group.visible) return;
    let moving = false, any = false;
    for (let i = 0; i < this.val.length; i++) {
      const d = this.goal[i] - this.val[i];
      if (Math.abs(d) > 0.002) { this.val[i] += Math.sign(d) * Math.min(Math.abs(d), dt * 1.6); moving = true; }
      else this.val[i] = this.goal[i];
      if (this.val[i] > 0.01) any = true;
    }
    if (moving || this.dirty) this._paint();
    this.dirty = false;
    for (const u of this.uniforms) u.uT.value = t;
    if (!any && !moving) this.group.visible = false;
  }

  _paint() {
    const w = COLS * PX, d = this.tex.image.data;
    for (let gy = 0; gy < ROWS; gy++) for (let gx = 0; gx < COLS; gx++) {
      const v = Math.round(this.val[key(gx, gy)] * 255);
      for (let py = 0; py < PX; py++) for (let px = 0; px < PX; px++) {
        const i = ((gy * PX + py) * w + gx * PX + px) * 4;
        d[i] = v; d[i + 3] = 255;
      }
    }
    this.tex.needsUpdate = true;
  }
}
