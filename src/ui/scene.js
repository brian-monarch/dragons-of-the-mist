// Three.js diorama: board, characters, highlights, effects. Knows nothing about rules beyond reading state.
import { THREE, mat, mesh, makeHero, makeEmber, makeMistwalker, makeRattlebones, makeVillager, makeGuard, makeEgg,
  makeLivingMap, makeTile, fogTexture, makeBrute, makeSleepDragon, makeUnicorn, makeKnot, makeBoat, makeHoof, makeDecoy, makeExit,
  makeHeatherPatch, makeLamp, makeChest, makePebble, makePoolStone,
  makeBanner, makeLever, roundedTileGeo, makePortcullis, makeRingStone, makeSpellStone, makeRuinWall, makeWaterGate, boardTex } from './models.js';
import { COLS, ROWS, LETTERS, key } from '../engine/grid.js';
import { FOES } from '../engine/index.js';
import { artIdFor, makeStandee, makeProp, propIdFor, releaseArt, BASE_FOE, BASE_BOSS, BASE_FRIEND } from './art.js';
import { isTrainBoard, makeTrainTile, buildTrain, makeFireStation } from './train.js';
import { MistLayer } from './mist.js';
import { mergeSquares, unmergeSquares } from './merge.js';
import { liftFor, buildSkirts } from './lift.js';
import { waterShared, isWaterBoard, isWet, buildWater, dressBridge, makeFord, makeFalls, tickFalls, tickFoam, WADE_Y, BANK_BOTTOM } from './water.js';

export class BoardScene {
  constructor(canvas) {
    this.canvas = canvas;
    this.pendingSpawn = new Set(); // foes the rules added that have not appeared on the board yet
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#e3ebe4');
    this.scene.fog = new THREE.Fog('#e3ebe4', 30, 50);
    this.camera = new THREE.PerspectiveCamera(34, 1, 0.1, 80);
    const hemi = this.hemi = new THREE.HemisphereLight('#fffaf0', '#9bb59a', 1.5);
    const sun = this.sun = new THREE.DirectionalLight('#fff3dc', 1.6);
    sun.position.set(-4, 10, 6);
    this.scene.add(hemi, sun);
    this.root = new THREE.Group();
    this.scene.add(this.root);
    this.tiles = new THREE.Group(); this.root.add(this.tiles);
    this.ents = new THREE.Group(); this.root.add(this.ents);
    this.fx = new THREE.Group(); this.root.add(this.fx);
    this.marks = new THREE.Group(); this.root.add(this.marks);
    this.goalG = new THREE.Group(); this.root.add(this.goalG); this.goalKey = '';
    this.mist = new MistLayer(); this.root.add(this.mist.group);
    // A piece taken off the board gives its shapes back to the graphics chip (shared shapes are kept).
    // Checked a moment later, so a piece that is only moved to another group is left alone.
    for (const g of [this.tiles, this.ents, this.fx, this.goalG]) g.addEventListener('childremoved', e => freeLater(e.child));
    this.heroObjs = []; this.foeObjs = new Map(); this.objObjs = new Map();
    this.tweens = []; this.updaters = new Set();
    this.margins = { top: 150, bottom: 170 };
    this.shake = 0; this.calm = false;
    this.clock = new THREE.Clock();
    this.raycaster = new THREE.Raycaster();
    this.ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this._decor();
    this.resize();
    window.addEventListener('resize', () => this.resize());
    // drawGate (set by the app): 0 = the board is hidden (story reel, map), so don't draw it at all;
    // n > 1 = something covers most of it (a card), so draw every nth frame. Animations still keep time.
    this.drawGate = null; this._n = 0;
    const loop = () => {
      this._raf = requestAnimationFrame(loop);
      const g = this.drawGate ? this.drawGate() : 1;
      if (g === 0 || (g > 1 && ++this._n % g)) { this._tick(); return; }
      this._frame();
    };
    loop();
    // iPhones can take the 3D drawing away (low memory, a long time in the background). Stop drawing and
    // let the app put up a friendly "tap to carry on" instead of a frozen board.
    canvas.addEventListener('webglcontextlost', e => {
      e.preventDefault();
      cancelAnimationFrame(this._raf); this.lost = true;
      if (this.onContextLost) this.onContextLost();
    });
  }

  // grid <-> world
  w(x, y) { return new THREE.Vector3(x - (COLS - 1) / 2, 0, -(y - (ROWS - 1) / 2)); }

  resize() {
    const W = window.innerWidth, H = window.innerHeight;
    this.renderer.setSize(W, H, false);
    this.camera.aspect = W / H;
    this.W = W; this.H = H;
    this.view = { z: 1, x: W / 2, y: H / 2 };
    this._fitBackdrop();
    this._frameCamera();
  }

  setMargins(top, bottom) { this.margins = { top, bottom }; this._frameCamera(); }

  _frameCamera() {
    const { W, H } = this; if (!W) return;
    const tilt = 56 * Math.PI / 180;
    const dir = new THREE.Vector3(0, Math.sin(tilt), Math.cos(tilt));
    const target = new THREE.Vector3(0, 0, 0.35);
    const usableH = Math.max(200, H - this.margins.top - this.margins.bottom);
    const corners = [];
    const hx = COLS / 2 + 0.1, hz = ROWS / 2 + 0.1;
    for (const [x, z] of [[-hx, -hz], [hx, -hz], [-hx, hz], [hx, hz]]) { corners.push(new THREE.Vector3(x, 0, z), new THREE.Vector3(x, 0.9, z)); }
    let lo = 6, hi = 60, d = 20;
    this.camera.clearViewOffset();
    for (let i = 0; i < 26; i++) {
      d = (lo + hi) / 2;
      this.camera.position.copy(target).addScaledVector(dir, d);
      this.camera.lookAt(target);
      this.camera.updateMatrixWorld(); this.camera.updateProjectionMatrix();
      let minX = 1, maxX = -1, minY = 1, maxY = -1;
      for (const c of corners) { const p = c.clone().project(this.camera); minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y); }
      const wpx = (maxX - minX) / 2 * W, hpx = (maxY - minY) / 2 * H;
      const fits = wpx <= W * 0.97 && hpx <= usableH;
      if (fits) hi = d; else lo = d;
      this._bbox = { minY, maxY };
    }
    d = hi;
    this.camera.position.copy(target).addScaledVector(dir, d);
    this.camera.lookAt(target);
    this.camera.updateMatrixWorld(); this.camera.updateProjectionMatrix();
    // center the board in the usable region
    let minY = 1, maxY = -1;
    for (const c of corners) { const p = c.clone().project(this.camera); minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y); }
    const boardCenterPx = (1 - (minY + maxY) / 2) / 2 * H;
    const wantPx = this.margins.top + usableH / 2;
    this._baseDy = boardCenterPx - wantPx;
    this._applyView();
    this.basePos = this.camera.position.clone();
    this.camDist = d;
    this.setMistLevel(this.mistLevel || 0);
  }

  // ---------------------------------------------------------------- zoom and pan (pinch, drag, wheel)
  // A 2D zoom of the picture, like the Living Map: the camera shows a smaller window of the same view.
  // view.x/y = the point of the full picture (in screen pixels) that sits in the middle of the screen.
  _applyView() {
    const { W, H } = this; if (!W) return;
    const v = this.view || (this.view = { z: 1, x: W / 2, y: H / 2 });
    const z = v.z, w = W / z, h = H / z;
    // keep the window inside the picture, so the board can't be lost off the screen
    v.x = Math.min(W - w / 2, Math.max(w / 2, v.x)); v.y = Math.min(H - h / 2, Math.max(h / 2, v.y));
    this.camera.setViewOffset(W, H, v.x - w / 2, (this._baseDy || 0) + v.y - h / 2, w, h);
    this.camera.updateProjectionMatrix();
  }
  get zoomed() { return !!this.view && this.view.z > 1.01; }
  // zoom by factor f, keeping the point under the finger (sx, sy in screen pixels) where it is
  zoomAt(f, sx, sy) {
    const v = this.view || (this.view = { z: 1, x: this.W / 2, y: this.H / 2 });
    const z2 = Math.min(2.6, Math.max(1, v.z * f));
    const px = v.x + (sx - this.W / 2) / v.z, py = v.y + (sy - this.H / 2) / v.z; // picture point under the finger
    v.x = px - (sx - this.W / 2) / z2; v.y = py - (sy - this.H / 2) / z2; v.z = z2;
    if (z2 <= 1.001) { v.x = this.W / 2; v.y = this.H / 2; }
    this._applyView();
  }
  panBy(dx, dy) { if (!this.view) return; this.view.x -= dx / this.view.z; this.view.y -= dy / this.view.z; this._applyView(); }
  resetView(animate = true) {
    const v = this.view; if (!v) return;
    if (!animate) { this.view = { z: 1, x: this.W / 2, y: this.H / 2 }; this._applyView(); return; }
    const z0 = v.z, x0 = v.x, y0 = v.y;
    return this.tween(0.3, k => { v.z = z0 + (1 - z0) * k; v.x = x0 + (this.W / 2 - x0) * k; v.y = y0 + (this.H / 2 - y0) * k; this._applyView(); });
  }

  _decor() {
    // big misty ground and a rocky plinth under the board
    const ground = mesh(new THREE.CircleGeometry(40, 40), mat('#a9c49f', { roughness: 1 }), [0, -0.7, 0], 1, [-Math.PI / 2, 0, 0]);
    this.scene.add(ground);
    this.decor = [ground];
    // the board stands on an old mossy stone plinth (painted texture when there is one)
    const stoneTex = boardTex('tex-plinth', { repeat: [7, 0.85] });
    const plinthM = stoneTex ? new THREE.MeshStandardMaterial({ color: '#e6e1d6', map: stoneTex, roughness: 1 }) : mat('#9aa391', { roughness: 1 });
    const plinth = this.plinth = mesh(new THREE.BoxGeometry(COLS + 0.6, 0.9, ROWS + 0.6), plinthM, [0, -0.57, 0]);
    this.scene.add(plinth);
    const rockM = mat('#8f9888', { flatShading: true, roughness: 1 });
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2, r = 7.5 + (i % 3);
      if (Math.sin(a) > 0.35) continue; // keep the near side (bottom of the screen) clear
      const rock = mesh(new THREE.DodecahedronGeometry(0.5 + (i % 4) * 0.2, 0), rockM, [Math.cos(a) * r, -0.6, Math.sin(a) * r * 1.2], 1, [i, i * 2, 0]);
      this.scene.add(rock); this.decor.push(rock);
    }
    const treeM1 = mat('#5d8f57'), treeM2 = mat('#4f7d4a'), trunk = mat('#7a5230');
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + 0.2, r = 8 + (i % 4) * 1.2;
      const t = new THREE.Group();
      t.add(mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.6), trunk, [0, 0.3, 0]));
      t.add(mesh(new THREE.ConeGeometry(0.6, 1.3, 10), i % 2 ? treeM1 : treeM2, [0, 1.1, 0]));
      t.position.set(Math.cos(a) * r, -0.7, Math.sin(a) * r * 1.25);
      this.scene.add(t); this.decor.push(t);
    }
    // drifting mist puffs around the edges
    this.mistPuffs = [];
    const fm = new THREE.SpriteMaterial({ map: fogTexture(), transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false });
    for (let i = 0; i < 14; i++) {
      const s = new THREE.Sprite(fm.clone());
      const a = Math.random() * Math.PI * 2, r = 5 + Math.random() * 3;
      s.position.set(Math.cos(a) * r, 0.4 + Math.random() * 0.6, Math.sin(a) * r);
      s.scale.setScalar(3 + Math.random() * 2);
      s.userData.speed = 0.05 + Math.random() * 0.08; s.userData.a = a; s.userData.r = r;
      this.scene.add(s); this.mistPuffs.push(s);
    }
    this.mistLevel = 0;
  }

  // Where each foe will go and who it will bump on the Mist creatures' turn (from previewFoes in the engine):
  // a trail of soft footprints, and a pulsing ring with the dice count under the hero it will bump.
  showIntents(list) {
    if (!this.intents) { this.intents = new THREE.Group(); this.scene.add(this.intents); }
    while (this.intents.children.length) this.intents.remove(this.intents.children[0]); // all shared: nothing to free
    if (!list || !list.length) return;
    // footprints and the target ring share one shape and one material each: redrawn on every tap, they allocate nothing
    const stepM = MARK_MAT.step ||= new THREE.MeshBasicMaterial({ color: '#b39ddb', transparent: true, opacity: 0.75, depthWrite: false });
    const stepG = MARK_GEO.step ||= new THREE.CircleGeometry(0.09, 12);
    MARK_GEO.target ||= new THREE.RingGeometry(0.5, 0.6, 40);
    MARK_MAT.target ||= new THREE.MeshBasicMaterial({ color: '#ff5a3c', transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide });
    for (const it of list) {
      const pts = [it.from, ...it.path];
      for (let i = 1; i < pts.length; i++) {
        const a = this.w(pts[i - 1][0], pts[i - 1][1]), b = this.w(pts[i][0], pts[i][1]);
        for (const t of [0.35, 0.7, 1]) {
          const m = new THREE.Mesh(stepG, stepM); m.rotation.x = -Math.PI / 2;
          m.position.set(a.x + (b.x - a.x) * t, 0.05 + this.baseY(pts[i][0], pts[i][1]), a.z + (b.z - a.z) * t);
          if (t === 1) m.scale.setScalar(1.7);
          this.intents.add(m);
        }
      }
      if (it.target != null) {
        const h = this.heroObjs[it.target];
        if (!h) continue;
        const ring = new THREE.Mesh(MARK_GEO.target, MARK_MAT.target);
        ring.rotation.x = -Math.PI / 2; ring.position.set(h.position.x, h.position.y + 0.06, h.position.z);
        ring.userData.pulse = true;
        this.intents.add(ring);
        // how many Mist dice it will throw, beside the foe's last step
        const end = pts[pts.length - 1], p = this.w(end[0], end[1]);
        const nd = it.dice ?? it.bump ?? 0;
        const lab = textSprite(`${nd} ${nd === 1 ? 'die' : 'dice'}`, '#f4efff', 52, '#56497a');
        lab.position.set(p.x + 0.32, 0.55, p.z + 0.1); lab.scale.multiplyScalar(0.55);
        this.intents.add(lab);
      }
    }
  }

  // Scenario 9's baby dragons: a baby nobody leads yet wears the gold "come here" ring; a baby following a hero wears a
  // ring in that hero's cloak colour and their name above its head, so you can always see whose baby it is.
  _babyTag(o, ob, state) {
    const h = ob.leader != null ? state.heroes[ob.leader] : null;
    const want = h ? h.name + h.cloak : 'free';
    if (o.userData.tagKey === want) return;
    if (o.userData.tag) { o.remove(o.userData.tag); o.userData.tag = null; }
    o.userData.tagKey = want;
    const k = 1 / (o.scale.x || 1);
    const g = new THREE.Group(); g.scale.setScalar(k);
    MARK_GEO.lead ||= new THREE.RingGeometry(0.36, 0.48, 40);
    const color = h ? h.cloak : '#ffc22e';
    const mat = MARK_MAT['lead' + color] ||= new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, depthWrite: false, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(MARK_GEO.lead, mat); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.09; ring.renderOrder = 18;
    if (!h) ring.userData.pulse = true; // nobody leads it yet: a pulsing gold ring says "walk next to me"
    g.add(ring);
    if (h) {
      const lab = textSprite(h.name, '#ffffff', 60, color); lab.material.depthTest = false; lab.scale.setScalar(0.4); lab.position.y = 0.95; lab.renderOrder = 25;
      g.add(lab);
    }
    o.add(g); o.userData.tag = g;
    (this.babyRings ||= new Set()).add(g);
  }

  // Where each following baby will waddle when the hero whose turn it is ends their turn (previewFollowers in the
  // engine): footprints in that hero's cloak colour, ending in a bigger paw where it will stand.
  showFollows(list, state) {
    if (!this.follows) { this.follows = new THREE.Group(); this.scene.add(this.follows); }
    while (this.follows.children.length) this.follows.remove(this.follows.children[0]);
    if (!list || !list.length) return;
    const stepG = MARK_GEO.fstep ||= new THREE.CircleGeometry(0.1, 12);
    for (const it of list) {
      if (!it.path.length) continue;
      const cloak = state.heroes[it.leader].cloak;
      const m0 = MARK_MAT['fstep' + cloak] ||= new THREE.MeshBasicMaterial({ color: cloak, transparent: true, opacity: 0.85, depthWrite: false });
      const pts = [it.from, ...it.path];
      for (let i = 1; i < pts.length; i++) {
        const a = this.w(pts[i - 1][0], pts[i - 1][1]), b = this.w(pts[i][0], pts[i][1]);
        for (const t of [0.5, 1]) {
          const m = new THREE.Mesh(stepG, m0); m.rotation.x = -Math.PI / 2;
          m.position.set(a.x + (b.x - a.x) * t, 0.06 + this.baseY(pts[i][0], pts[i][1]), a.z + (b.z - a.z) * t);
          if (t === 1 && i === pts.length - 1) {
            // where it will stand: a ring in the hero's colour, like the one round the baby
            MARK_GEO.lead ||= new THREE.RingGeometry(0.36, 0.48, 40);
            const ring = new THREE.Mesh(MARK_GEO.lead, MARK_MAT['lead' + cloak] ||= new THREE.MeshBasicMaterial({ color: cloak, transparent: true, opacity: 0.95, depthWrite: false, side: THREE.DoubleSide }));
            ring.rotation.x = -Math.PI / 2; ring.position.copy(m.position); ring.userData.pulse = true; ring.renderOrder = 18;
            this.follows.add(ring);
            continue;
          }
          this.follows.add(m);
        }
      }
    }
  }

  // The scenario's own painted place stands behind the board, softened so the board stays the star.
  // url: a story backdrop (assets/story); time tints the light (day, dusk, night). No url = the plain meadow.
  setPlace(url, time = 'day') {
    const LIGHT = { day: ['#fffaf0', '#9bb59a', 1.5, '#fff3dc', 1.6], gold: ['#fff1d8', '#b0a882', 1.5, '#ffe2b0', 1.6],
      dusk: ['#ffe6dc', '#8e86a8', 1.45, '#ffd0b0', 1.5], night: ['#dfe6ff', '#6f7da0', 1.35, '#e6ecff', 1.35],
      deep: ['#d4f2f0', '#3d6e74', 1.4, '#c4ecff', 1.3] };
    const [sky, gnd, hi, sunC, sunI] = LIGHT[time] || LIGHT.day;
    this.hemi.color.set(sky); this.hemi.groundColor.set(gnd); this.hemi.intensity = hi;
    this.sun.color.set(sunC); this.sun.intensity = sunI;
    this._placeUrl = url; this._placeTime = time;
    if (this.water) this.water.userData.setTime(time);
    if (!url) { if (this.bg) this.bg.visible = false; this.scene.background = new THREE.Color('#e3ebe4'); this.scene.fog.color.set('#e3ebe4'); this.decor.forEach(d => { d.visible = true; }); return; }
    this.decor.forEach(d => { d.visible = false; }); // no flash of the plain rocks while the painting loads
    const img = new Image();
    img.onload = () => {
      if (this._placeUrl !== url) return;
      // The painting itself goes to the GPU and is softened there (a blurry, far-away mip level). It is never
      // drawn through a canvas: Safari's privacy protection sprinkles coloured speckles into canvas pictures.
      const tex = new THREE.Texture(img);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true;
      tex.needsUpdate = true;
      // the overall colour, for the distance haze (a tiny sample; any speckle averages out)
      try {
        const c = document.createElement('canvas'); c.width = 16; c.height = 16;
        const g = c.getContext('2d'); g.drawImage(img, 0, 0, 16, 16);
        const px = g.getImageData(0, 0, 16, 16).data;
        let r = 0, gg = 0, b = 0, n = 0;
        for (let i = 0; i < px.length; i += 4) { r += px[i]; gg += px[i + 1]; b += px[i + 2]; n++; }
        this.scene.fog.color.setRGB(r / n / 255, gg / n / 255, b / n / 255, THREE.SRGBColorSpace);
      } catch { /* keep the old haze colour */ }
      this._setBackdrop(tex, time);
      this.scene.background = null;
      this.decor.forEach(d => { d.visible = false; });
      this._fitBackdrop();
    };
    img.src = url;
  }

  // A full-screen picture drawn behind everything (the 540x960 board copy): blurred by sampling small mip levels (several taps, so it is
  // smooth, not blocky), lightened by day and darkened at night.
  _setBackdrop(tex, time) {
    if (!this.bg) {
      const u = { map: { value: null }, rep: { value: new THREE.Vector2(1, 1) }, off: { value: new THREE.Vector2() }, tint: { value: new THREE.Vector4(1, 1, 1, 0) } };
      const m = new THREE.ShaderMaterial({
        uniforms: u, depthTest: false, depthWrite: false, toneMapped: false,
        vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.999, 1.0); }',
        fragmentShader: `precision mediump float; uniform sampler2D map; uniform vec2 rep; uniform vec2 off; uniform vec4 tint; varying vec2 vUv;
          void main() {
            vec2 uv = vUv * rep + off; vec2 d = vec2(0.012, 0.008);
            vec4 c = texture2D(map, uv, 4.0) * 0.4 + (texture2D(map, uv + d, 4.0) + texture2D(map, uv - d, 4.0) + texture2D(map, uv + vec2(d.x, -d.y), 4.0) + texture2D(map, uv + vec2(-d.x, d.y), 4.0)) * 0.15;
            gl_FragColor = vec4(mix(c.rgb, tint.rgb, tint.a), 1.0);
            #include <colorspace_fragment>
          }`,
      });
      this.bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m);
      this.bg.frustumCulled = false; this.bg.renderOrder = -1000;
      this.scene.add(this.bg);
    }
    const u = this.bg.material.uniforms;
    if (u.map.value) u.map.value.dispose();
    u.map.value = tex;
    if (time === 'night') u.tint.value.set(10 / 255, 16 / 255, 34 / 255, 0.18); else u.tint.value.set(1, 1, 1, 0.1);
    this.bg.visible = true;
  }

  // cover the screen with the backdrop (crop, never stretch), like CSS background-size: cover
  _fitBackdrop() {
    const u = this.bg && this.bg.material.uniforms;
    const t = u && u.map.value;
    if (!t || !t.image || !this.W) return;
    const a = t.image.width / t.image.height, s = this.W / this.H;
    if (s < a) { u.rep.value.set(s / a, 1); u.off.value.set((1 - s / a) / 2, 0); }
    else { u.rep.value.set(1, a / s); u.off.value.set(0, (1 - a / s) / 2); }
  }

  setMistLevel(n) {
    this.mistLevel = n;
    const k = n / 8;
    const d = this.camDist || 20;
    this.scene.fog.near = d + 2 - k * 5; this.scene.fog.far = d + 22 - k * 8;
    for (const s of this.mistPuffs) { s.material.opacity = 0.35 + k * 0.5; s.userData.r = Math.max(3.6, s.userData.r0 ?? (s.userData.r0 = s.userData.r)) - k * 1.6; }
  }

  // ---------------------------------------------------------------- build from state
  build(state) {
    this.clear();
    // the Dragon Express: no stone plinth, the board is the roof of a moving train
    this.trainMode = isTrainBoard(state);
    this.plinth.visible = !this.trainMode;
    if (this.trainMode) { this.train = buildTrain(); this.tiles.add(this.train); }
    // water boards: the land stands up as islands with earthy banks, the water lies lower as one living surface
    this.terrain = state.tiles.slice();
    this.waterMode = !this.trainMode && isWaterBoard(state.tiles);
    this.plinth.position.y = this.waterMode ? -1.07 : -0.57;
    if (this.waterMode) { this.water = buildWater(this.terrain, this._placeTime); waterShared(); this.tiles.add(this.water); }
    this.liftFn = liftFor(state);
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const t = this._tile(state.tiles[key(x, y)], x, y);
      t.position.copy(this.w(x, y)); t.position.y = this.lift(x, y);
      t.userData.gx = x; t.userData.gy = y;
      this.tiles.add(t);
    }
    this._skirts();
    this._labels();
    this._merge();
    // under Loch Ness: bubbles drift up from the loch floor
    if (state.scenarioId === 12) { const b = makeBubbles(); this.tiles.add(b); this.updaters.add(b); }
    this.mist.set(state.fog || {}, true);
    state.heroes.forEach((h, i) => {
      const art = artIdFor('hero', h);
      const o = art ? makeStandee(art, { base: h.cloak, kind: 'hero' }) : makeHero(h.id, h.cloak);
      o.position.copy(this.w(h.x, h.y)); o.position.y = this.baseY(h.x, h.y);
      this.ents.add(o); this.heroObjs[i] = o;
    });
    this.sync(state);
    // pictures this board doesn't use give back their graphics memory (they are re-sent if they come back)
    const used = new Set();
    this.scene.traverse(o => { const m = o.material; if (m && !Array.isArray(m) && m.map && m.map.userData && m.map.userData.art) used.add(m.map.userData.art); });
    for (const st of state.heroes) used.add(st.id);
    releaseArt(used);
  }

  // the squares' still, solid pieces drawn as a handful of meshes (see merge.js)
  _merge() { this._unmerge(); this.merged = mergeSquares(this.tiles); this.tiles.add(this.merged); }
  _unmerge() { if (this.merged) { unmergeSquares(this.merged); this.merged = null; } }

  clear() {
    this.merged = null; // removed (and freed) with the rest of the squares
    for (const g of [this.tiles, this.ents, this.fx, this.marks, this.goalG]) while (g.children.length) g.remove(g.children[0]);
    this.goalKey = '';
    this.heroObjs = []; this.foeObjs.clear(); this.objObjs.clear(); this.ember = null;
    this.mist.set(null, true);
    if (this.water) this.water.userData.dispose();
    if (this.skirts) this.skirts.userData.dispose();
    this.skirts = null;
    this.train = null; this.trainMode = false; this.peek = null; this.water = null; this.waterMode = false; this.liftFn = null;
  }

  // raised ground (see lift.js): how high this square's top is
  lift(x, y) { return this.liftFn && this.terrain ? this.liftFn(x, y, this.terrain[key(x, y)]) : 0; }

  // how high a piece stands on this square: swimmers and boats sit down in the water
  baseY(x, y) { return this.lift(x, y) + this._wade(x, y); }
  _wade(x, y) { return this.waterMode && this.terrain && isWet(this.terrain[key(x, y)]) && this.terrain[key(x, y)] !== 'ford' ? WADE_Y : 0; }

  _labels() {
    // cream letters with a dark outline: readable on grass, snow, water and stone alike
    const mk = (txt, x, z, size = 0.58, color = '#fff6dc', y = 0) => {
      const sp = textSprite(txt, color, 64, '#2a3328');
      sp.position.set(x, 0.05 + y, z); sp.scale.setScalar(size);
      sp.renderOrder = 10; // drawn after the mist, so the letters and numbers always show
      this.tiles.add(sp);
    };
    for (let x = 0; x < COLS; x++) { const p = this.w(x, 0); mk(LETTERS[x], p.x, p.z + 0.72); }
    for (let y = 0; y < ROWS; y++) { const p = this.w(0, y); mk(String(y + 1), p.x - 0.7, p.z, 0.58, '#fff6dc', this.lift(0, y)); }
  }

  sync(state) {
    const fog = state.fog || {};
    const fogged = (x, y) => !!fog[key(x, y)];
    // the mist over hidden squares (fades softly when a square is cleared)
    this.mist.set(fog);
    // foes
    const alive = new Set();
    for (const f of state.foes) {
      if (f.hp <= 0) continue;
      alive.add(f.uid);
      let o = this.foeObjs.get(f.uid);
      if (!o && this.pendingSpawn.has(f.uid)) continue; // arrives later in the events being played
      if (!o) {
        o = makeFoe(f.type);
        o.position.copy(this.w(f.x, f.y));
        this.ents.add(o); this.foeObjs.set(f.uid, o);
      }
      if (!o.userData.moving) { o.position.copy(this.w(f.x, f.y)); o.position.y = this.baseY(f.x, f.y); }
      o.userData.uid = f.uid;
      o.userData.sleeping = !!f.asleep;
      o.visible = !(f.lurk && fogged(f.x, f.y));
      if (f.elite && !o.userData.eliteHalo) { const h = makeEliteHalo(); o.add(h); o.userData.eliteHalo = h; }
      if (f.glow && !o.userData.glowRing) { const p = makePebble(); p.position.y = 0.9; p.scale.setScalar(1.3); o.add(p); o.userData.glowRing = p; }
    }
    for (const [uid, o] of this.foeObjs) if (!alive.has(uid) && !o.userData.dying) { this.ents.remove(o); this.foeObjs.delete(uid); }
    // objects
    const live = new Set();
    for (const ob of state.objects) {
      if (ob.gone) continue;
      live.add(ob.id);
      let o = this.objObjs.get(ob.id);
      if (!o) {
        o = makeObject(ob);
        if (!o) continue;
        o.position.copy(this.w(ob.x, ob.y));
        o.position.y = this.baseY(ob.x, ob.y);
        if (ob.type === 'guard') o.position.y = 0.95;
        this.ents.add(o); this.objObjs.set(ob.id, o);
      }
      if (!o.userData.moving && !o.userData.dying) { const p = this.w(ob.x, ob.y); o.position.x = p.x; o.position.z = p.z; }
      if (ob.type === 'treasure') {
        o.userData.ready = true; o.userData.treasure = true;
        // a secret chest is invisible, but a tiny twinkle gives sharp eyes a clue (an Easter egg to find)
        if (ob.hidden && !fogged(ob.x, ob.y)) {
          if (!o.userData.glint) { const g = textSprite('✨', '#fff3b0', 64); g.scale.multiplyScalar(0.5); g.position.y = 0.35; g.userData.glint = true; this.fx.add(g); o.userData.glint = g; }
          const p = this.w(ob.x, ob.y); o.userData.glint.position.x = p.x; o.userData.glint.position.z = p.z; o.userData.glint.visible = true;
        } else if (o.userData.glint) { this.fx.remove(o.userData.glint); o.userData.glint = null; }
      }
      if (ob.type === 'egg') o.userData.wobble = 0.3 + (state.flags.hatch || 0) * 0.5;
      if (ob.type === 'sorcha') o.userData.free = !!ob.free;
      if (ob.type === 'lost') { o.userData.found = !!ob.found; o.userData.scared = !!ob.scared; }
      let vis = !fogged(ob.x, ob.y) || (ob.type === 'lost' && ob.found); // a found villager stays in sight, even walking into the fog
      if (ob.hidden) vis = state.phase === 'quest' && state.quest && state.quest.showObjects === ob.type;
      if (ob.hiddenUntil) vis = vis && (ob.hiddenUntil === 'woken' ? !!state.flags.woken : !!state.twisted);
      if (ob.type === 'lamp') { o.userData.lit = !!ob.lit; o.userData.ready = !!ob.use; }
      if (ob.type === 'coal') { o.userData.ready = !!ob.use; o.userData.fed = state.flags.fedRound === state.round; }
      if (ob.type === 'poolstone') { o.userData.flipped = !!ob.flipped; o.userData.ready = !!ob.use; }
      if (ob.type === 'banner') {
        const near = (u) => Math.abs(u.x - ob.x) + Math.abs(u.y - ob.y) === 1;
        o.userData.tug = state.foes.some(f => f.hp > 0 && near(f)); // any foe next to it stops it flying
      }
      if (ob.type === 'lever') { o.userData.ready = !!ob.use; o.userData.down = !!(state.objects.find(x => x.type === 'portcullis') || {}).closed; }
      if (ob.type === 'portcullis') o.userData.closed = !!ob.closed;
      if (ob.type === 'heatherpatch' || ob.type === 'knot') o.userData.ready = !!ob.use; // things to pick or untie wear the gold ring
      if (ob.type === 'ringstone') { o.userData.lit = !!ob.lit; o.userData.next = !!ob.use; }
      if (ob.type === 'baby') this._babyTag(o, ob, state);
      if (ob.type === 'egg' && state.scenarioId === 9) {
        // a carried egg rides in the hero's arms
        const carried = state.heroes.some(h => h.carrying === ob.id);
        if (!o.userData.moving) { o.position.y = carried ? 0.75 : 0; o.scale.setScalar(carried ? 0.5 : 0.75); }
      }
      o.visible = vis;
    }
    for (const [id, o] of this.objObjs) if (!live.has(id) && !o.userData.dying) { if (o.userData.glint) { this.fx.remove(o.userData.glint); o.userData.glint = null; } this.ents.remove(o); this.objObjs.delete(id); }
    // heroes
    state.heroes.forEach((h, i) => { const o = this.heroObjs[i]; if (o && !o.userData.moving) { o.position.copy(this.w(h.x, h.y)); o.position.y = this.baseY(h.x, h.y); } });
    if (this.train) {
      // the next Mistwalker is already on its way up the ladder: a misty one peeks over the edge
      const at = this.train.userData.setClimb(state.phase === 'over' || state.phase === 'quest' ? null : state.flags.climbAt);
      if (at && !this.peek) {
        this.peek = makeFoe('mistwalker');
        this.peek.traverse(c => { if (c.material && c.material.map) { c.material = c.material.clone(); c.material.transparent = true; c.material.opacity = 0.6; } });
        this.peek.children.slice(0, 3).forEach(c => { c.visible = false; });
        this.peek.scale.setScalar(0.8); this.fx.add(this.peek);
        const base = this.peek.userData.update;
        this.peek.userData.update = (t) => { if (base) base(t); this.peek.position.y = -0.62 + Math.sin(t * 2.2) * 0.07; };
      }
      if (this.peek) { this.peek.visible = !!at; if (at) { this.peek.position.x = at.x; this.peek.position.z = at.z; } }
      this.train.userData.speed = state.flags.fedRound === state.round ? 1.3 : 0.7;
    }
    // Ember rides with the young hero once hatched
    if (state.ember !== 'egg' && !this.ember) this.attachEmber(state);
    this.setMistLevel(state.mist);
  }

  clearFog(x, y) { this.mist.clear(x, y); }

  // A square of ground, with a painted tree, standing stone or boulder on it when there is one.
  _tile(terrain, x, y) {
    if (this.trainMode && (terrain === 'roof' || terrain === 'gap')) return makeTrainTile(terrain, x, y);
    if (terrain === 'falls') {
      // a real waterfall pouring down a rock face (it opens into the secret path later)
      const t = makeTile('cobble', x, y, { bare: true });
      const f = makeFalls(x, y); t.add(f); this.updaters.add(f);
      return t;
    }
    if (this.waterMode) {
      if (terrain === 'water') return new THREE.Group(); // the water surface is drawn once for the whole board
      if (terrain === 'ford') return makeFord(x, y);
    }
    const prop = propIdFor(terrain);
    const t = makeTile(terrain, x, y, { bare: !!prop });
    if (prop) {
      const p = makeProp(prop, { scale: terrain === 'crag' ? 1.2 : 1 });
      p.position.set(((x * 7 + y * 3) % 5 - 2) * 0.03, 0, 0);
      p.userData.update(0); // props on squares never move, so face the camera once
      t.add(p);
    }
    if (this.waterMode && terrain === 'bridge') dressBridge(t, this.terrain, x, y);
    return t;
  }

  // The earthy banks (water boards) and rock faces (raised ground) under the squares, all in a couple of draw calls.
  _skirts() {
    if (this.skirts) { this.tiles.remove(this.skirts); this.skirts.userData.dispose(); this.skirts = null; }
    if (!this.waterMode && !this.liftFn) return;
    const list = [];
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const t = this.terrain[key(x, y)], lift = this.lift(x, y), p = this.w(x, y);
      const built = t === 'cobble' || t === 'wall';
      if (this.waterMode) {
        if (isWet(t) || t === 'bridge') continue;
        list.push({ x: p.x, z: p.z, top: lift - 0.16, bottom: BANK_BOTTOM, kind: built ? 'stone' : 'earth' });
      } else if (lift > 0) list.push({ x: p.x, z: p.z, top: lift - 0.16, bottom: -0.2, kind: built ? 'masonry' : 'rock' });
    }
    this.skirts = buildSkirts(list);
    this.tiles.add(this.skirts);
  }

  setTile(x, y, terrain) {
    if (this.terrain) this.terrain[key(x, y)] = terrain;
    if (this.water) this.water.userData.setTiles(this.terrain);
    if (this.skirts) this._skirts();
    this._unmerge();
    const old = this.tiles.children.find(t => t.userData.gx === x && t.userData.gy === y);
    if (old) this.tiles.remove(old);
    const t = this._tile(terrain, x, y);
    t.position.copy(this.w(x, y)); t.position.y = this.lift(x, y); t.userData.gx = x; t.userData.gy = y;
    t.scale.setScalar(0.01);
    this.tiles.add(t);
    const gen = this._mergeGen = (this._mergeGen || 0) + 1;
    this.tween(0.35, k => t.scale.setScalar(Math.max(0.01, k)), easeOutBack).then(() => { if (gen === this._mergeGen && t.parent) this._merge(); });
  }

  // wake a sleeping dragon on victory
  async wakeDragon() {
    for (const o of this.objObjs.values()) if (o.userData.isDragon) {
      o.visible = true; o.userData.awake = true;
      this.puff(Math.round(o.position.x + (COLS - 1) / 2), Math.round(-o.position.z + (ROWS - 1) / 2), ['#ffffff', '#e8b64a', '#c8b4ff']);
    }
    await this.wait(0.6);
  }

  attachEmber(state) {
    const host = this.heroObjs[0];
    const art = artIdFor('ember', { stage: state.ember });
    if (art) {
      // a small standee without its own base, riding at the hero's shoulder
      this.ember = makeStandee(art, { kind: 'friend', scale: state.ember === 'hatchling' ? 1 : 0.7 });
      this.ember.children.slice(0, 3).forEach(c => { c.visible = false; }); // no shadow or base while riding
    } else {
      this.ember = makeEmber(state.ember);
      this.ember.scale.setScalar(0.85);
    }
    if (host.userData.mount) host.userData.mount(this.ember);
    else { this.ember.position.set(0.32, 0.55, -0.05); host.add(this.ember); }
    if (this.onEmber) this.onEmber(this.ember); // e.g. the Christmas hat
  }

  // ---------------------------------------------------------------- highlights
  clearMarks() {
    while (this.marks.children.length) { const m = this.marks.children[0]; this.marks.remove(m); if (m.isInstancedMesh) m.dispose(); }
  }

  markTiles(list, kind = 'move') {
    const colors = { danger: '#5fb3ff', move: '#ffffff', quest: '#c8b4ff', attack: '#e2506b', target: '#e8b64a', hint: '#e8b64a', path: '#e8b64a', warm: '#ff6a1a', cold: '#2f86e0' };
    // geometry and one material per kind are shared, so redrawing the marks every tap allocates nothing on the GPU
    if (!MARK_GEO.disc) { MARK_GEO.disc = new THREE.CircleGeometry(0.33, 28); MARK_GEO.ring = new THREE.RingGeometry(0.28, 0.4, 28); }
    const g = kind === 'move' || kind === 'danger' || kind === 'warm' || kind === 'cold' ? MARK_GEO.disc : MARK_GEO.ring; // ripples: solid, easy to see
    const mm = MARK_MAT[kind] || (MARK_MAT[kind] = new THREE.MeshBasicMaterial({ color: colors[kind], transparent: true, opacity: kind === 'move' ? 0.62 : 0.9, depthWrite: false, depthTest: false }));
    if (kind === 'move') {
      // every glowing circle in two draws (disc + its dark teal rim), however far the hero can walk:
      // a long glide used to cost two draw calls per square
      if (!list.length) return;
      MARK_GEO.rim ||= new THREE.RingGeometry(0.31, 0.39, 32);
      MARK_MAT.rim ||= new THREE.MeshBasicMaterial({ color: '#17607d', transparent: true, opacity: 0.92, depthWrite: false, depthTest: false });
      const disc = new THREE.InstancedMesh(g, mm, list.length), rim = new THREE.InstancedMesh(MARK_GEO.rim, MARK_MAT.rim, list.length);
      const o = new THREE.Object3D(); o.rotation.x = -Math.PI / 2;
      list.forEach(([x, y], i) => {
        o.position.copy(this.w(x, y)); o.position.y = 0.04 + this.baseY(x, y); o.updateMatrix(); disc.setMatrixAt(i, o.matrix);
        o.position.y += 0.001; o.updateMatrix(); rim.setMatrixAt(i, o.matrix);
      });
      disc.renderOrder = 20; rim.renderOrder = 21; // drawn over the standees, so a square behind a tall character still shows its circle
      disc.frustumCulled = rim.frustumCulled = false; // the instances spread over the board, not around the mesh's origin
      this.marks.add(disc, rim);
      return;
    }
    for (const [x, y] of list) {
      const m = new THREE.Mesh(g, mm);
      m.renderOrder = 20; // drawn over the standees, so a square behind a tall character still shows its circle
      m.rotation.x = -Math.PI / 2;
      m.position.copy(this.w(x, y)); m.position.y = 0.04 + this.baseY(x, y);
      m.userData.pulse = true;
      m.userData.gx = x; m.userData.gy = y;
      this.marks.add(m);
    }
  }

  // The finish square: the tile itself turns to gold tartan (gold, cream and a fine red line), and it glows
  // gently, shown only when reaching it is all that is left.
  // Returns true when the squares changed to something new (so the app can say so once).
  setGoalSquares(list = []) {
    const k = list.map(p => p.join(',')).join(' ');
    if (k === this.goalKey) return false;
    this.goalKey = k;
    while (this.goalG.children.length) this.goalG.remove(this.goalG.children[0]);
    if (!MARK_MAT.goldTop) {
      const tex = goldTartan();
      MARK_MAT.goldTop = new THREE.MeshStandardMaterial({ map: tex, color: '#ffffff', emissive: '#ffbf3a', emissiveIntensity: 0.25, metalness: 0.35, roughness: 0.45 });
      MARK_MAT.goldSide = new THREE.MeshStandardMaterial({ color: '#d99a1c', emissive: '#a86a00', emissiveIntensity: 0.25, metalness: 0.5, roughness: 0.4 });
      MARK_GEO.goldTile = roundedTileGeo();
    }
    for (const [x, y] of list) {
      const p = this.w(x, y), by = this.baseY(x, y);
      // a gold tile laid exactly over the square's own tile, a hair taller so it covers it
      const t = new THREE.Mesh(MARK_GEO.goldTile, [MARK_MAT.goldTop, MARK_MAT.goldSide]);
      t.position.set(p.x, by - 0.11 + 0.012, p.z); t.scale.set(1.012, 1, 1.012);
      this.goalG.add(t);
    }
    return list.length > 0;
  }

  markArrows(hx, hy, dirs) {
    const D = { N: [0, 1, 0], S: [0, -1, Math.PI], E: [1, 0, -Math.PI / 2], W: [-1, 0, Math.PI / 2] };
    for (const d of dirs) {
      const [dx, dy, rot] = D[d];
      if (!MARK_GEO.arrow) {
        const shape = new THREE.Shape();
        shape.moveTo(0, 0.32); shape.lineTo(0.28, -0.05); shape.lineTo(0.1, -0.05); shape.lineTo(0.1, -0.3); shape.lineTo(-0.1, -0.3); shape.lineTo(-0.1, -0.05); shape.lineTo(-0.28, -0.05);
        MARK_GEO.arrow = new THREE.ShapeGeometry(shape);
        MARK_MAT.arrow = new THREE.MeshBasicMaterial({ color: '#e8b64a', transparent: true, opacity: 0.95, depthWrite: false, depthTest: false, side: THREE.DoubleSide });
      }
      const m = new THREE.Mesh(MARK_GEO.arrow, MARK_MAT.arrow);
      m.renderOrder = 20;
      m.rotation.x = -Math.PI / 2; m.rotation.z = rot;
      m.position.copy(this.w(hx + dx, hy + dy)); m.position.y = 0.08 + this.baseY(hx + dx, hy + dy);
      m.userData.pulse = true; m.userData.dir = d;
      this.marks.add(m);
    }
  }

  // Whose turn it is: the active hero gets a gold ring and a bobbing arrow. While choosing where to walk,
  // everyone else turns see-through so nobody hides a square.
  setFocus(slot = -1, dimOthers = false) {
    const active = slot >= 0 ? this.heroObjs[slot] : null;
    for (const o of this.ents.children) {
      o.userData.active = o === active;
      // a treasure chest, and the thing to use next (it has a gold ring), always shine
      o.userData.dim = dimOthers && o !== active && !o.userData.treasure && !o.userData.ready && !o.userData.next;
    }
  }

  // The Mist creature whose turn it is: a glowing red ring that follows it around the board. null clears it.
  spotlight(obj) {
    if (!this.spot) {
      const g = new THREE.Group();
      const disc = new THREE.Mesh(new THREE.CircleGeometry(0.46, 36), new THREE.MeshBasicMaterial({ color: '#ff5a3c', transparent: true, opacity: 0.28, depthWrite: false }));
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.44, 0.56, 40), new THREE.MeshBasicMaterial({ color: '#ff5a3c', transparent: true, opacity: 0.95, depthWrite: false, side: THREE.DoubleSide }));
      for (const m of [disc, ring]) { m.rotation.x = -Math.PI / 2; m.renderOrder = 19; g.add(m); }
      g.userData.ring = ring;
      this.spot = g; this.scene.add(g);
    }
    this.spotObj = obj || null;
    this.spot.visible = !!obj;
  }
  _spotFrame(t) {
    if (!this.spot || !this.spotObj) return;
    const o = this.spotObj, gx = Math.round(o.position.x + (COLS - 1) / 2), gy = Math.round(-o.position.z + (ROWS - 1) / 2);
    this.spot.position.set(o.position.x, this.baseY(gx, gy) + 0.06, o.position.z);
    this.spot.userData.ring.scale.setScalar(1 + Math.sin(t * 6) * 0.08);
    this.spot.visible = o.visible !== false && !!o.parent;
  }

  // ---------------------------------------------------------------- picking
  screenOf(x, y) {
    const p = this.w(x, y).project(this.camera);
    return { x: (p.x + 1) / 2 * this.W, y: (1 - p.y) / 2 * this.H };
  }

  // Returns the ground square under the finger, plus any characters the finger touched (which may stand on
  // a different square because they are tall and the camera is tilted). The game decides which one makes sense.
  pick(clientX, clientY) {
    const r = this.canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.camera);
    const alts = [];
    const hits = this.raycaster.intersectObjects(this.ents.children, true);
    for (const h of hits) {
      let o = h.object; while (o && o.parent !== this.ents) o = o.parent;
      if (o && o.visible) {
        const gx = Math.round(o.position.x + (COLS - 1) / 2), gy = Math.round(-o.position.z + (ROWS - 1) / 2);
        if (gx >= 0 && gy >= 0 && gx < COLS && gy < ROWS && !alts.some(a => a.x === gx && a.y === gy)) alts.push({ x: gx, y: gy });
      }
    }
    const p = new THREE.Vector3();
    let ground = null;
    // raised boards: try the highest ground first, so a tap lands on the top of a raised square
    const levels = this.liftFn ? [...new Set(this.terrain.map((t, i) => this.lift(i % COLS, Math.floor(i / COLS))))].sort((a, b) => b - a) : [0];
    for (const lv of levels) {
      this.ground.constant = -lv;
      if (!this.raycaster.ray.intersectPlane(this.ground, p)) continue;
      const gx = Math.round(p.x + (COLS - 1) / 2), gy = Math.round(-p.z + (ROWS - 1) / 2);
      if (gx >= 0 && gy >= 0 && gx < COLS && gy < ROWS && (this.lift(gx, gy) >= lv - 1e-6 || lv === levels[levels.length - 1])) { ground = { x: gx, y: gy }; break; }
    }
    this.ground.constant = 0;
    if (!ground && !alts.length) return null;
    const first = ground || alts[0];
    return { x: first.x, y: first.y, ground, alts };
  }

  // ---------------------------------------------------------------- animation helpers
  tween(dur, fn, ease = easeInOut) {
    return new Promise(res => this.tweens.push({ t0: performance.now(), dur: dur * 1000 * (this.timeScale ?? 1), fn, ease, res }));
  }
  wait(s) { return this.tween(s, () => {}); }

  // onStep(i, last) runs as the piece lands on each square (for footstep sounds)
  async walk(obj, path, speed = 0.18, onStep = null) {
    obj.userData.moving = true;
    for (let i = 0; i < path.length; i++) {
      const [x, y] = path[i];
      const from = obj.position.clone(), to = this.w(x, y);
      const ang = Math.atan2(to.x - from.x, to.z - from.z);
      obj.rotation.y = ang;
      const y0 = from.y, y1 = this.baseY(x, y);
      await this.tween(speed, k => { obj.position.lerpVectors(from, to, k); obj.position.y = y0 + (y1 - y0) * k + Math.sin(k * Math.PI) * 0.18; });
      if (onStep) onStep(i, i === path.length - 1);
    }
    const last = path[path.length - 1];
    obj.position.y = last ? this.baseY(last[0], last[1]) : 0;
    obj.userData.moving = false;
    this.faceCamera(obj);
  }

  faceCamera(obj) {
    const from = obj.rotation.y;
    let to = 0; // models face +z, which is toward the camera
    let d = ((to - from + Math.PI) % (Math.PI * 2)) - Math.PI; if (d < -Math.PI) d += Math.PI * 2;
    this.tween(0.25, k => { obj.rotation.y = from + d * k; });
  }

  async lunge(obj, tx, ty) {
    const from = obj.position.clone(), to = this.w(tx, ty);
    obj.rotation.y = Math.atan2(to.x - from.x, to.z - from.z);
    await this.tween(0.12, k => obj.position.lerpVectors(from, from.clone().lerp(to, 0.4), k));
    await this.tween(0.16, k => obj.position.lerpVectors(from.clone().lerp(to, 0.4), from, k));
    this.faceCamera(obj);
  }

  async squash(obj) {
    const body = obj.userData.body || obj;
    await this.tween(0.08, k => body.scale.set(1 + k * 0.25, 1 - k * 0.3, 1 + k * 0.25));
    await this.tween(0.2, k => body.scale.set(1.25 - k * 0.25, 0.7 + k * 0.3, 1.25 - k * 0.25), easeOutBack);
  }

  async hop(obj, n = 1, h = 0.5) {
    const y0 = obj.position.y;
    for (let i = 0; i < n; i++) await this.tween(0.32, k => { obj.position.y = y0 + Math.sin(k * Math.PI) * h; obj.rotation.y += 0.2; });
    obj.position.y = y0;
  }

  async dance(obj, style) {
    const body = obj.userData.body || obj, y0 = obj.position.y;
    if (style === 'spin') await this.tween(0.9, k => { obj.rotation.y = k * Math.PI * 4; obj.position.y = y0 + Math.sin(k * Math.PI * 2) * 0.3; });
    else await this.tween(1.0, k => { body.rotation.z = Math.sin(k * Math.PI * 6) * 0.35; obj.position.y = y0 + Math.abs(Math.sin(k * Math.PI * 4)) * 0.35; });
    body.rotation.z = 0; obj.position.y = y0;
  }

  floatText(x, y, text, color = '#e2506b', h = 1.2, size = 0.7) {
    const sp = textSprite(text, color, 72, true);
    sp.position.copy(this.w(x, y)); sp.position.y = h;
    sp.scale.setScalar(size);
    this.fx.add(sp);
    this.tween(1.0, k => { sp.position.y = h + k * 0.8; sp.material.opacity = 1 - k * k; }).then(() => this.fx.remove(sp));
  }

  async puff(x, y, colors = ['#e2506b', '#e8b64a', '#4f86a8', '#8fb08a', '#8a6bb8']) {
    const parts = [];
    const c = this.w(x, y);
    MARK_GEO.puff ||= new THREE.SphereGeometry(0.08, 8, 6);
    for (let i = 0; i < 14; i++) {
      const m = mesh(MARK_GEO.puff, new THREE.MeshBasicMaterial({ color: colors[i % colors.length], transparent: true }), [c.x, 0.5, c.z]);
      m.userData.v = new THREE.Vector3((Math.random() - 0.5) * 2.4, Math.random() * 2 + 0.6, (Math.random() - 0.5) * 2.4);
      this.fx.add(m); parts.push(m);
    }
    await this.tween(0.6, k => { for (const m of parts) { m.position.addScaledVector(m.userData.v, 0.016); m.userData.v.y -= 0.08; m.material.opacity = 1 - k; } });
    for (const m of parts) { this.fx.remove(m); m.material.dispose(); }
  }

  async fireLine(fromX, fromY, tiles, color = '#ff8a3a') {
    const start = this.w(fromX, fromY); start.y = 0.7;
    const balls = [];
    MARK_GEO.fireball ||= new THREE.SphereGeometry(0.16, 10, 8);
    for (let i = 0; i < 10; i++) {
      const b = mesh(MARK_GEO.fireball, new THREE.MeshBasicMaterial({ color: i % 2 ? color : '#ffd35a', transparent: true }), [start.x, start.y, start.z]);
      this.fx.add(b); balls.push(b);
    }
    const end = tiles.length ? this.w(...tiles[tiles.length - 1]) : start.clone(); end.y = 0.5;
    await this.tween(0.45, k => balls.forEach((b, i) => {
      const kk = Math.max(0, Math.min(1, k * 1.4 - i * 0.04));
      b.position.lerpVectors(start, end, kk); b.position.y += Math.sin(i * 2 + k * 20) * 0.08;
      b.scale.setScalar(1 + kk * 0.8); b.material.opacity = 1 - kk * 0.6;
    }), t => t);
    await this.tween(0.2, k => balls.forEach(b => { b.material.opacity *= 0.8; }));
    for (const b of balls) { this.fx.remove(b); b.material.dispose(); }
  }

  async arc(obj, toX, toY, h = 2.5, dur = 0.9) {
    obj.userData.moving = true;
    const from = obj.position.clone(), to = this.w(toX, toY), y1 = this.baseY(toX, toY);
    await this.tween(dur, k => { obj.position.lerpVectors(from, to, k); obj.position.y = from.y + (y1 - from.y) * k + Math.sin(k * Math.PI) * h; });
    obj.position.y = y1; obj.userData.moving = false;
  }

  // Gorm's giant snowball: it flies in a high, spinning arc (growing as it falls, its shadow growing under it),
  // then goes SPLAT: a burst of snow chunks, a ring of snow rolling out over the splash squares, a white splat on each.
  async snowball(from, at, tiles, big = false) {
    MARK_GEO.snow ||= new THREE.IcosahedronGeometry(1, 1);
    MARK_GEO.chunk ||= new THREE.IcosahedronGeometry(1, 0);
    MARK_GEO.shadow ||= new THREE.CircleGeometry(1, 28);
    MARK_GEO.wave ||= new THREE.RingGeometry(0.82, 1, 48);
    const R = big ? 0.78 : 0.6;
    const start = this.w(from[0], from[1]); start.y = this.baseY(from[0], from[1]) + 1.7;
    const end = this.w(at[0], at[1]); end.y = this.baseY(at[0], at[1]) + R * 0.7;
    const snowM = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#cfe6f5', emissiveIntensity: 0.35, roughness: 0.9, flatShading: true });
    const ball = new THREE.Mesh(MARK_GEO.snow, snowM); ball.position.copy(start); ball.scale.setScalar(R * 0.5);
    const shM = new THREE.MeshBasicMaterial({ color: '#16324a', transparent: true, opacity: 0, depthWrite: false });
    const sh = new THREE.Mesh(MARK_GEO.shadow, shM); sh.rotation.x = -Math.PI / 2; sh.position.set(end.x, this.baseY(at[0], at[1]) + 0.09, end.z); sh.renderOrder = 18;
    this.fx.add(ball, sh);
    const trail = [];
    const H = big ? 4.8 : 4.0, dur = big ? 1.05 : 0.9;
    let lastPuff = 0;
    await this.tween(dur, k => {
      ball.position.lerpVectors(start, end, k); ball.position.y += Math.sin(k * Math.PI) * H;
      ball.scale.setScalar(R * (0.5 + 0.5 * k)); ball.rotation.x = k * 9; ball.rotation.z = k * 5;
      sh.scale.setScalar(0.15 + k * R * 2.2); shM.opacity = 0.1 + k * 0.4;
      if (k - lastPuff > 0.08 && trail.length < 12) { // little snow crumbs falling off as it flies
        lastPuff = k;
        const c = new THREE.Mesh(MARK_GEO.chunk, new THREE.MeshBasicMaterial({ color: '#eef7ff', transparent: true }));
        c.position.copy(ball.position); c.scale.setScalar(0.05 + Math.random() * 0.05); this.fx.add(c); trail.push(c);
      }
      for (const c of trail) { c.position.y -= 0.02; c.material.opacity *= 0.95; }
    }, t => t * t * (3 - 2 * t) * 0.35 + t * 0.65);
    this.fx.remove(ball, sh); shM.dispose();
    for (const c of trail) { this.fx.remove(c); c.material.dispose(); }

    // SPLAT
    this.shakeCam(big ? 0.6 : 0.42);
    const g0 = this.baseY(at[0], at[1]) + 0.1;
    const parts = [];
    const n = this.calm ? 16 : big ? 64 : 48;
    for (let i = 0; i < n; i++) {
      const c = new THREE.Mesh(MARK_GEO.chunk, snowM);
      c.position.set(end.x, g0 + 0.2, end.z); c.scale.setScalar(0.08 + Math.random() * (big ? 0.16 : 0.12));
      const a = Math.random() * Math.PI * 2, sp = 1.2 + Math.random() * (big ? 3.2 : 2.4);
      c.userData.v = new THREE.Vector3(Math.cos(a) * sp, 2.2 + Math.random() * 3, Math.sin(a) * sp);
      c.userData.spin = (Math.random() - 0.5) * 0.6;
      this.fx.add(c); parts.push(c);
    }
    const waveM = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide });
    const wave = new THREE.Mesh(MARK_GEO.wave, waveM); wave.rotation.x = -Math.PI / 2; wave.position.set(end.x, g0, end.z); wave.renderOrder = 19;
    this.fx.add(wave);
    const splats = tiles.map(([x, y], i) => {
      const m = new THREE.Mesh(MARK_GEO.shadow, new THREE.MeshBasicMaterial({ color: i ? '#e4f2fb' : '#ffffff', transparent: true, opacity: 0.95, depthWrite: false }));
      const p = this.w(x, y); m.rotation.x = -Math.PI / 2; m.rotation.z = Math.random() * 6; m.position.set(p.x, this.baseY(x, y) + 0.1, p.z); m.renderOrder = 18;
      m.userData.r = i ? 0.42 : 0.56; m.userData.d = i ? 0.06 + Math.hypot(x - at[0], y - at[1]) * 0.07 : 0;
      this.fx.add(m); return m;
    });
    const reach = big ? 2.0 : 1.55;
    this.floatText(at[0], at[1], 'SPLAT!', '#1f6fd0', 1.8, big ? 1.5 : 1.25);
    await this.tween(1.1, k => {
      for (const c of parts) {
        c.position.addScaledVector(c.userData.v, 0.016); c.userData.v.y -= 0.16;
        if (c.position.y < g0) { c.position.y = g0; c.userData.v.y *= -0.35; c.userData.v.x *= 0.6; c.userData.v.z *= 0.6; }
        c.rotation.x += c.userData.spin; c.rotation.y += c.userData.spin;
      }
      const kw = Math.min(1, k * 2.2);
      wave.scale.setScalar(0.3 + kw * reach); waveM.opacity = 0.9 * (1 - kw);
      for (const m of splats) {
        const kk = Math.max(0, Math.min(1, (k - m.userData.d) * 6));
        m.scale.set(m.userData.r * (0.3 + 0.7 * kk) * 1.15, m.userData.r * (0.3 + 0.7 * kk), 1);
        m.material.opacity = 0.95 * (k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3);
      }
    }, t => t);
    for (const c of parts) this.fx.remove(c);
    this.fx.remove(wave); waveM.dispose();
    for (const m of splats) { this.fx.remove(m); m.material.dispose(); }
    snowM.dispose();
  }

  shakeCam(s = 0.25) { if (!this.calm) this.shake = s; }

  async popFoe(uid, seed = 0) {
    const o = this.foeObjs.get(uid);
    if (!o) return;
    o.userData.dying = true;
    const pos = o.position.clone();
    await this.tween(0.15, k => o.scale.setScalar(1 + k * 0.3));
    this.ents.remove(o); this.foeObjs.delete(uid);
    const gx = Math.round(pos.x + (COLS - 1) / 2), gy = Math.round(-pos.z + (ROWS - 1) / 2);
    this.puff(gx, gy);
    const va = artIdFor('object', { type: 'villager' });
    const v = va ? makeStandee(va, { kind: 'friend', base: BASE_FRIEND }) : makeVillager(seed);
    v.position.copy(pos); v.rotation.y = 0;
    this.ents.add(v);
    this.tween(1.6, k => { v.position.y = k < 0.2 ? Math.sin(k / 0.2 * Math.PI) * 0.4 : 0; v.scale.setScalar(k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1); }).then(() => this.ents.remove(v));
    await this.wait(0.4);
  }

  // ---------------------------------------------------------------- Dragon Express moves

  // A Mistwalker climbs up the side of the carriage and swings onto the roof; an ogre drops from a tree.
  async climbAboard(uid, x, y, drop = false) {
    const o = this.foeObjs.get(uid); if (!o) return;
    const p = this.w(x, y);
    o.userData.moving = true;
    if (drop) {
      await this.tween(0.5, k => { o.position.set(p.x, (1 - k * k) * 4, p.z); });
      this.shakeCam(0.4); this.puff(x, y, ['#c9c2b2', '#ffffff', '#8a6bb8']);
    } else {
      const side = x < 3 ? -1 : 1;
      o.position.set(p.x + side * 0.85, -1.1, p.z);
      await this.tween(0.75, k => { o.position.y = -1.1 + k * 1.25; o.rotation.z = Math.sin(k * 18) * 0.12; o.position.x = p.x + side * (0.85 - k * 0.15); });
      await this.tween(0.3, k => { o.position.set(p.x + side * 0.7 * (1 - k), 0.15 + Math.sin(k * Math.PI) * 0.3 - k * 0.15, p.z); o.rotation.z = 0; });
    }
    o.position.copy(p); o.rotation.z = 0; o.userData.moving = false;
  }

  // Bonk! Off the edge it goes, tumbling down past the wheels and left behind on the track.
  async fallOff(uid, push = 1) {
    const o = this.foeObjs.get(uid); if (!o) return;
    o.userData.dying = true; o.userData.moving = true;
    const from = o.position.clone();
    const gx = from.x + (COLS - 1) / 2, side = gx < 3 ? -1 : gx > 3 ? 1 : (Math.random() < 0.5 ? -1 : 1);
    const out = Math.max(0.9, (side < 0 ? from.x + 3.5 : 3.5 - from.x) + 0.6) * push;
    await this.tween(1.25, k => {
      const a = Math.min(1, k / 0.3), b = Math.max(0, (k - 0.3) / 0.7);
      o.position.set(from.x + side * out * a, from.y + Math.sin(a * Math.PI * 0.6) * 0.5 - b * b * 3.2, from.z + b * b * 3.5);
      o.rotation.z = -side * k * 5;
      o.scale.setScalar(1 - b * 0.5);
    });
    this.ents.remove(o); this.foeObjs.delete(uid);
  }

  // Shovel! The firebox flares up.
  feedFire(x, y) {
    for (const o of this.objObjs.values()) { const p = this.w(x, y); if (Math.abs(o.position.x - p.x) < 0.1 && Math.abs(o.position.z - p.z) < 0.1) { o.userData.flare = 1; o.userData.fed = true; } }
    if (this.train) this.train.userData.speed = 1.3;
  }

  // Clunk! The back wagon (its squares and the wagon under them) rolls away down the track, and its squares become open air.
  async uncouple(tiles) {
    if (!this.train) return;
    this._unmerge(); this._mergeGen = (this._mergeGen || 0) + 1;
    const ks = new Set(tiles.map(([x, y]) => `${x},${y}`));
    const old = this.tiles.children.filter(t => ks.has(`${t.userData.gx},${t.userData.gy}`));
    const z0 = old.map(t => t.position.z), wagon = this.train.userData.wagon;
    await this.tween(2.4, k => { const dz = k * k * 9; old.forEach((t, i) => { t.position.z = z0[i] + dz; t.position.y = -k * 0.3; }); wagon.position.z = dz; wagon.position.y = -k * 0.3; });
    for (const [x, y] of tiles) this.setTile(x, y, 'gap');
  }

  async removeFoe(uid) {
    const o = this.foeObjs.get(uid); if (!o) return;
    o.userData.dying = true;
    const gx = Math.round(o.position.x + (COLS - 1) / 2), gy = Math.round(-o.position.z + (ROWS - 1) / 2);
    this.puff(gx, gy, ['#c3cbd2', '#ffffff', '#8a6bb8']);
    await this.tween(0.4, k => { o.scale.setScalar(1 - k); o.rotation.y += 0.3; });
    this.ents.remove(o); this.foeObjs.delete(uid);
  }

  // ---------------------------------------------------------------- frame
  // move the tweens on without drawing (a hidden board must not hold up an animation someone is waiting for)
  _tick() {
    const now = performance.now();
    for (let i = this.tweens.length - 1; i >= 0; i--) {
      const tw = this.tweens[i];
      const k = Math.min(1, (now - tw.t0) / tw.dur);
      tw.fn(tw.ease(k));
      if (k >= 1) { this.tweens.splice(i, 1); tw.res(); }
    }
  }

  _frame() {
    for (const c of this.fx.children) if (c.userData.glint) { const t = performance.now() / 1000 + c.id; c.material.opacity = 0.35 + 0.65 * Math.max(0, Math.sin(t * 2.2)); c.position.y = 0.35 + Math.sin(t * 1.3) * 0.06; }
    if (this.intents) { const k = 0.85 + Math.sin(performance.now() / 260) * 0.15; for (const c of this.intents.children) if (c.userData.pulse) c.scale.setScalar(k); }
    if (this.follows || this.babyRings) {
      const k = 0.85 + Math.sin(performance.now() / 260) * 0.15;
      if (this.follows) for (const c of this.follows.children) if (c.userData.pulse) c.scale.setScalar(k);
      if (this.babyRings) for (const g of this.babyRings) { if (!g.parent) { this.babyRings.delete(g); continue; } const r = g.children[0]; if (r.userData.pulse) r.scale.setScalar(k); }
    }
    const t = this.clock.getElapsedTime();
    this._tick();
    this.ents.traverse(o => { if (o.userData.update) o.userData.update(t); });
    if (this.train) this.train.userData.update(t);
    if (this.water) this.water.userData.update(t);
    tickFalls(t); tickFoam(t);
    for (const u of this.updaters) { if (u.parent && u.parent.parent) u.userData.update(t); else this.updaters.delete(u); }
    this.mist.update(t, Math.min(0.1, t - (this._lastT ?? t))); this._lastT = t;
    if (this.peek && this.peek.visible) this.peek.userData.update(t);
    if (this.ember && this.ember.userData.update) this.ember.userData.update(t);
    for (const m of this.marks.children) if (m.userData.pulse) m.material.opacity = 0.6 + Math.sin(t * 5) * 0.3;
    this._spotFrame(t);
    if (this.goalG.children.length && !this.calm) { const k = Math.sin(t * 2.4); MARK_MAT.goldTop.emissiveIntensity = 0.28 + k * 0.14; MARK_MAT.goldSide.emissiveIntensity = 0.28 + k * 0.14; }
    for (const s of this.mistPuffs) {
      s.userData.a += s.userData.speed * 0.01;
      s.position.x = Math.cos(s.userData.a) * s.userData.r;
      s.position.z = Math.sin(s.userData.a) * s.userData.r * 1.15;
    }
    if (this.shake > 0.001 && this.basePos) {
      this.camera.position.set(this.basePos.x + (Math.random() - 0.5) * this.shake, this.basePos.y + (Math.random() - 0.5) * this.shake, this.basePos.z);
      this.shake *= 0.88;
    } else if (this.basePos) this.camera.position.copy(this.basePos);
    this.renderer.render(this.scene, this.camera);
    this.frames = (this.frames || 0) + 1;
    this.lastCalls = this.renderer.info.render.calls;
  }
}

const MARK_GEO = {}, MARK_MAT = {};

// Give a removed piece's own shapes back to the graphics chip. Shared shapes (marked keep, or in MARK_GEO) stay;
// sprites all share three.js's one quad. Pictures are handled by releaseArt.
function freeLater(obj) {
  queueMicrotask(() => {
    if (obj.parent) return; // it was only moved
    for (const g of Object.values(MARK_GEO)) g.userData.keep = true;
    obj.traverse(o => { if (!o.isSprite && o.geometry && !o.geometry.userData.keep) o.geometry.dispose(); });
  });
}

// Little bubbles rising through the water of the finale board (one draw call).
function makeBubbles() {
  const n = 46, g = new THREE.Group();
  MARK_GEO.bubble ||= new THREE.SphereGeometry(0.05, 8, 6);
  const im = new THREE.InstancedMesh(MARK_GEO.bubble, new THREE.MeshBasicMaterial({ color: '#e8fbff', transparent: true, opacity: 0.55, depthWrite: false }), n);
  const seeds = Array.from({ length: n }, (_, i) => [((i * 37) % 70) / 10 - 3.5, ((i * 53) % 90) / 10 - 4.5, (i * 0.137) % 1, 0.6 + ((i * 29) % 10) / 10]);
  const m4 = new THREE.Matrix4();
  g.add(im);
  g.userData.update = (t) => {
    seeds.forEach(([x, z, ph, sp], i) => {
      const k = (t * 0.12 * sp + ph) % 1;
      const s = 0.6 + sp * 0.6;
      m4.makeScale(s, s, s); m4.setPosition(x + Math.sin(t * 1.5 + i) * 0.08, 0.1 + k * 3.2, z);
      im.setMatrixAt(i, m4);
    });
    im.instanceMatrix.needsUpdate = true;
  };
  return g;
}

// Elite Mist creatures (tougher than their usual selves) stand in a shimmering gold halo with gold sparks circling
// their feet, so you can tell them apart from the ordinary ones at a glance. Shared shapes: no allocation per foe.
const ELITE = {};
function makeEliteHalo() {
  if (!ELITE.ring) {
    ELITE.glowGeo = new THREE.CircleGeometry(0.5, 40);
    ELITE.ringGeo = new THREE.RingGeometry(0.43, 0.56, 48);
    ELITE.edgeGeo = new THREE.RingGeometry(0.56, 0.61, 48);
    ELITE.sparkGeo = new THREE.OctahedronGeometry(0.085);
    // ordinary blending (not additive): it has to show on snow and pale stone too
    ELITE.glow = new THREE.MeshBasicMaterial({ color: '#ffbf1f', transparent: true, opacity: 0.45, depthWrite: false });
    ELITE.ring = new THREE.MeshBasicMaterial({ color: '#ffb000', transparent: true, opacity: 1, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
    ELITE.edge = new THREE.MeshBasicMaterial({ color: '#6b3f00', transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide });
    ELITE.spark = new THREE.MeshBasicMaterial({ color: '#ffd23a', toneMapped: false });
  }
  const g = new THREE.Group();
  const glow = new THREE.Mesh(ELITE.glowGeo, ELITE.glow), ring = new THREE.Mesh(ELITE.ringGeo, ELITE.ring), edge = new THREE.Mesh(ELITE.edgeGeo, ELITE.edge);
  glow.rotation.x = ring.rotation.x = edge.rotation.x = -Math.PI / 2;
  glow.position.y = 0.02; ring.position.y = 0.08; edge.position.y = 0.079; glow.renderOrder = 17; ring.renderOrder = 18; edge.renderOrder = 18;
  g.add(glow, edge, ring);
  const sparks = [0, 1, 2].map(() => { const m = new THREE.Mesh(ELITE.sparkGeo, ELITE.spark); g.add(m); return m; });
  g.userData.update = (t) => {
    const k = Math.sin(t * 3 + g.id);
    ring.scale.setScalar(1 + k * 0.04); edge.scale.setScalar(1 + k * 0.04);
    glow.material.opacity = 0.35 + Math.max(0, Math.sin(t * 2.2)) * 0.2;
    sparks.forEach((m, i) => { const a = t * 1.4 + i * 2.094; m.position.set(Math.cos(a) * 0.52, 0.16 + Math.sin(t * 3 + i) * 0.06, Math.sin(a) * 0.52); m.rotation.y = t * 3; });
  };
  return g;
}

function makeFoe(type) {
  if (type === 'ruinwall') return makeRuinWall();
  const art = artIdFor('foe', { type });
  if (art) { const o = makeStandee(art, { kind: 'foe', base: FOES[type] && FOES[type].boss ? BASE_BOSS : BASE_FOE }); if (FOES[type] && FOES[type].boss) o.userData.boss = true; return o; }
  if (type === 'rattlebones') return makeRattlebones();
  if (['grumbleguts', 'ogre', 'mudge', 'fudge', 'bogroot'].includes(type)) return makeBrute(type);
  return makeMistwalker(type);
}

function makeObject(ob) {
  const art = artIdFor('object', ob);
  if (art) {
    const o = makeStandee(art, { kind: 'friend', base: BASE_FRIEND, scale: ob.type === 'trollfriend' ? 1.15 : ob.type === 'baby' ? 0.55 : 1 });
    if (ob.type === 'sleepdragon') o.userData.isDragon = true;
    return o;
  }
  const prop = propIdFor(ob.type);
  if (ob.type === 'coal') return makeFireStation();
  if (prop) {
    const o = makeProp(prop, { scale: ob.type === 'banner' ? 1.1 : ob.type === 'decoy' ? 0.72 : 1 });
    if (ob.type === 'decoy') o.userData.decoy = true;
    return o;
  }
  switch (ob.type) {
    case 'egg': return makeEgg();
    case 'livingmap': return makeLivingMap();
    case 'guard': return makeGuard();
    case 'sleepdragon': { const d = makeSleepDragon(ob.color); d.userData.isDragon = true; return d; }
    case 'sorcha': return makeUnicorn();
    case 'knot': return makeKnot();
    case 'boat': return makeBoat();
    case 'hoof': return makeHoof();
    case 'decoy': return makeDecoy();
    case 'exit': return makeExit();
    case 'heatherpatch': return makeHeatherPatch();
    case 'coal': return makeFireStation();
    case 'lamp': return makeLamp();
    case 'chest': return makeChest();
    case 'pebble': return makePebble();
    case 'poolstone': return makePoolStone(ob.symbol);
    case 'banner': { const b = makeBanner(); b.scale.setScalar(1.5); return b; }
    case 'lever': return makeLever();
    case 'portcullis': return makePortcullis();
    case 'ringstone': { const r = makeRingStone(); r.scale.setScalar(1.35); return r; }
    case 'fergusstone': return makeSpellStone();
    case 'watergate': return makeWaterGate();
    case 'baby': { const e = makeEmber('hatchling'); e.scale.setScalar(0.7); return e; }
    case 'trollfriend': { const t = makeBrute('grumbleguts'); t.scale.setScalar(1.3); return t; }
    case 'lost': {
      const v = makeVillager(ob.seed || 0);
      const base = v.userData.update;
      v.userData.update = (t) => { if (v.userData.found && !v.userData.scared) base(t); else if (v.userData.scared) v.rotation.z = Math.sin(t * 30) * 0.05; };
      return v;
    }
    default: return null;
  }
}

export function easeInOut(k) { return k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; }
export function easeOutBack(k) { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); }

const texCache = new Map();
export function textSprite(text, color = '#2c3a30', px = 64, outline = false) {
  const k = text + color + px + outline;
  let tex = texCache.get(k);
  if (!tex) {
    const c = document.createElement('canvas');
    const g = c.getContext('2d');
    g.font = `900 ${px}px ui-rounded, "Nunito", "Trebuchet MS", sans-serif`;
    const w = Math.ceil(g.measureText(text).width) + 24;
    c.width = Math.max(w, px + 24); c.height = px + 24;
    g.font = `900 ${px}px ui-rounded, "Nunito", "Trebuchet MS", sans-serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    if (outline) { g.lineJoin = 'round'; g.lineWidth = px / (outline === true ? 7 : 4.5); g.strokeStyle = outline === true ? '#ffffff' : outline; g.strokeText(text, c.width / 2, c.height / 2); }
    g.fillStyle = color; g.fillText(text, c.width / 2, c.height / 2);
    tex = new THREE.CanvasTexture(c); tex.userData = { aspect: c.width / c.height };
    texCache.set(k, tex);
  }
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  sp.center.set(0.5, 0.5);
  const s = sp.scale; const a = tex.userData.aspect;
  sp.scale.set(a, 1, 1);
  sp.scale.setScalar = (v) => { s.set(v * a, v, 1); return s; };
  return sp;
}

// A gold tartan, made pixel by pixel (no canvas: Safari speckles canvas pictures). Warp and weft share one
// sett of stripes, woven in a 2-over-2 twill, so it reads as real cloth even small.
let _goldTartan;
function goldTartan() {
  if (_goldTartan) return _goldTartan;
  const C = { g: [242, 190, 64], d: [196, 132, 24], c: [255, 240, 196], r: [178, 46, 38], b: [150, 96, 18] };
  const sett = ['g', 'g', 'g', 'g', 'g', 'g', 'd', 'd', 'd', 'd', 'c', 'd', 'd', 'd', 'd', 'g', 'g', 'g', 'g', 'g', 'g', 'b', 'b', 'r', 'b', 'b'];
  const n = 2 * sett.length, size = 4 * n; // the sett mirrored, each thread 4 pixels wide
  const stripe = i => { const j = Math.floor(i / 4) % n; return sett[j < sett.length ? j : n - 1 - j]; };
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const warp = ((x + y) >> 1) % 2 === 0;
    const a = C[stripe(x)], b = C[stripe(y)], c = warp ? a : b, o = (y * size + x) * 4;
    // where warp and weft cross they blend a little, as woven cloth does
    for (let k = 0; k < 3; k++) data[o + k] = Math.round(c[k] * 0.78 + (warp ? b : a)[k] * 0.22);
    data[o + 3] = 255;
  }
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
  t.repeat.set(1.3, 1.3); t.anisotropy = 4; t.needsUpdate = true;
  return (_goldTartan = t);
}
