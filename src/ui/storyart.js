// Painted-look backdrops for the story reels, drawn as inline SVG (no image files).
// Portrait 400×760 so a phone screen is filled; wide screens crop the sides (slice).
// backdropSVG(kind, time) → '<svg>...</svg>'. Kinds are the places of the story.

import { BACKDROP_MANIFEST } from './backdrop-manifest.js';

const W = 400, H = 760;

// Painted backdrops from Gemini (assets/story/<id>.webp) win over the drawn SVG when they exist.
// id = kind-time; near matches share one picture.
const ALIASES = { 'highlands-gold': 'highlands-day', 'edinburgh-dusk': 'edinburgh-night', 'deep-deep': 'deep-loch', 'deep-day': 'deep-loch', 'map-day': 'living-map', 'map-undefined': 'living-map' };
// pictures still to come from Brian: a near match stands in until they land
const STAND_IN = { 'lochness-day': 'highlands-day' };
// small: the 540x960 copy in assets/story/small/, for the board (it is only ever shown blurred there)
export function paintedBackdrop(kind, time, small = false) {
  let id = ALIASES[`${kind}-${time}`] || `${kind}-${time}`;
  if (!BACKDROP_MANIFEST[id] && STAND_IN[id]) id = STAND_IN[id];
  const m = BACKDROP_MANIFEST[id];
  return m ? new URL(`../../assets/story/${small ? 'small/' : ''}${id}.webp?v=${m.v}`, import.meta.url).href : null;
}

// tiny seeded random so every backdrop looks the same each time it is drawn
function rnd(seed) { let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }

const SKIES = {
  day:   ['#9fd0ea', '#d6ecf2', '#f3efd9'],
  gold:  ['#f2b66b', '#f7d79a', '#fdf1d0'],
  dusk:  ['#4b3f78', '#b9709a', '#f4b38a'],
  night: ['#141c3a', '#2b3768', '#53618f'],
  grey:  ['#8e979a', '#b7bdbc', '#d9dcd7'],
  deep:  ['#06213a', '#0b3d5c', '#1b6680'],
};

function defs(time) {
  const [a, b, c] = SKIES[time] || SKIES.day;
  return `<defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".55" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>
    <linearGradient id="water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5f93b5"/><stop offset="1" stop-color="#2f5d7c"/></linearGradient>
    <radialGradient id="glow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff6c8" stop-opacity=".95"/><stop offset=".4" stop-color="#ffd97a" stop-opacity=".5"/><stop offset="1" stop-color="#ffd97a" stop-opacity="0"/></radialGradient>
    <radialGradient id="pearl" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#e9e6f5"/><stop offset=".35" stop-color="#9b93b8" stop-opacity=".8"/><stop offset="1" stop-color="#6b6390" stop-opacity="0"/></radialGradient>
  </defs>`;
}

const sky = () => `<rect width="${W}" height="${H}" fill="url(#sky)"/>`;
function stars(seed = 3, n = 40) {
  const r = rnd(seed); let s = '';
  for (let i = 0; i < n; i++) s += `<circle class="twinkle" style="animation-delay:${(r() * 3).toFixed(2)}s" cx="${(r() * W).toFixed(0)}" cy="${(r() * H * 0.45).toFixed(0)}" r="${(0.6 + r() * 1.4).toFixed(1)}" fill="#fff"/>`;
  return s;
}
const sun = (x, y, r = 34, c = '#fff3c4') => `<circle cx="${x}" cy="${y}" r="${r * 2.6}" fill="url(#glow)"/><circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const moon = (x, y) => `<circle cx="${x}" cy="${y}" r="70" fill="url(#glow)" opacity=".5"/><circle cx="${x}" cy="${y}" r="24" fill="#f6f1da"/><circle cx="${x + 9}" cy="${y - 5}" r="20" fill="#2b3768" opacity=".25"/>`;

// a soft ridge line of mountains
function ridge(seed, baseY, amp, color, peaks = 5, snow = false) {
  const r = rnd(seed); const pts = [];
  const step = W / peaks;
  for (let i = -1; i <= peaks + 1; i++) {
    pts.push([i * step + r() * step * 0.4, baseY - amp * (0.45 + r() * 0.55)]);
    pts.push([i * step + step * 0.5 + r() * step * 0.3, baseY - amp * (0.05 + r() * 0.25)]);
  }
  let d = `M-20 ${H} L-20 ${baseY}`;
  for (const [x, y] of pts) d += ` L${x.toFixed(0)} ${y.toFixed(0)}`;
  d += ` L${W + 20} ${baseY} L${W + 20} ${H} Z`;
  let caps = '';
  if (snow) for (let i = 0; i < pts.length; i += 2) {
    const [x, y] = pts[i]; if (y > baseY - amp * 0.55) continue;
    caps += `<path d="M${x - 16} ${y + 20} L${x} ${y} L${x + 16} ${y + 20} L${x + 7} ${y + 15} L${x} ${y + 22} L${x - 8} ${y + 15} Z" fill="#f7fbff" opacity=".92"/>`;
  }
  return `<path d="${d}" fill="${color}"/>${caps}`;
}
// rolling hills (smooth)
function hills(seed, baseY, amp, color) {
  const r = rnd(seed); let d = `M-20 ${H} L-20 ${baseY}`;
  let x = -20;
  while (x < W + 20) { const nx = x + 80 + r() * 70; d += ` Q${(x + nx) / 2} ${baseY - amp * (0.4 + r() * 0.8)} ${nx} ${baseY}`; x = nx; }
  return `<path d="${d} L${W + 40} ${H} Z" fill="${color}"/>`;
}
function water(y, h = H - y, tint = 'url(#water)') {
  let s = `<rect x="0" y="${y}" width="${W}" height="${h}" fill="${tint}"/>`;
  const r = rnd(y);
  for (let i = 0; i < 14; i++) { const yy = y + 10 + r() * (h - 20), xx = r() * W; s += `<path class="shimmer" style="animation-delay:${(r() * 2).toFixed(1)}s" d="M${xx} ${yy} h${18 + r() * 30}" stroke="#d9eef7" stroke-width="2" stroke-linecap="round" opacity=".5"/>`; }
  return s;
}
function heather(seed, y0, y1, n = 30) {
  const r = rnd(seed); let s = '';
  for (let i = 0; i < n; i++) s += `<circle cx="${(r() * W).toFixed(0)}" cy="${(y0 + r() * (y1 - y0)).toFixed(0)}" r="${(2 + r() * 4).toFixed(1)}" fill="${r() < 0.7 ? '#9b72c4' : '#c39be0'}" opacity=".85"/>`;
  return s;
}
function pines(seed, y, n, color = '#2f4a37', scale = 1) {
  const r = rnd(seed); let s = '';
  for (let i = 0; i < n; i++) {
    const x = r() * W, h = (26 + r() * 22) * scale;
    s += `<path d="M${x} ${y - h} L${x + h * 0.32} ${y} L${x - h * 0.32} ${y} Z" fill="${color}"/>`;
  }
  return s;
}
function castle(x, y, s = 1, lit = false, col = '#6f6a73') {
  const win = lit ? '#ffd97a' : '#3b3640';
  const g = `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M-120 0 Q-80 -60 -20 -70 Q60 -80 120 0 Z" fill="#5c5560"/>
    <rect x="-80" y="-130" width="150" height="70" fill="${col}"/>
    <rect x="-95" y="-170" width="34" height="110" fill="${col}"/><rect x="45" y="-160" width="34" height="100" fill="${col}"/>
    <rect x="-20" y="-150" width="40" height="90" fill="${col}"/>
    ${[-95, -86, -77, -68].map(xx => `<rect x="${xx}" y="-178" width="6" height="9" fill="${col}"/>`).join('')}
    ${[45, 54, 63, 72].map(xx => `<rect x="${xx}" y="-168" width="6" height="9" fill="${col}"/>`).join('')}
    ${[-20, -11, -2, 7, 14].map(xx => `<rect x="${xx}" y="-158" width="5" height="9" fill="${col}"/>`).join('')}
    <rect x="-84" y="-150" width="8" height="14" rx="4" fill="${win}"/><rect x="56" y="-140" width="8" height="14" rx="4" fill="${win}"/>
    <rect x="-6" y="-130" width="10" height="16" rx="5" fill="${win}"/><rect x="-50" y="-110" width="9" height="14" rx="4" fill="${win}"/><rect x="25" y="-108" width="9" height="14" rx="4" fill="${win}"/>
    <path d="M-3 -150 v-26 l18 6 -18 6" fill="#e0703a" stroke="#4a4048" stroke-width="2"/>
  </g>`;
  return g;
}
function ruin(x, y, s = 1) {
  return `<g transform="translate(${x} ${y}) scale(${s})" fill="#7b7470">
    <path d="M-70 0 L-70 -90 L-60 -90 L-60 -100 L-50 -100 L-50 -84 L-30 -84 L-30 -120 L-20 -120 L-20 -128 L-6 -128 L-6 -112 L0 -112 L0 -60 L20 -60 L20 -70 L28 -64 L40 -64 L40 0 Z"/>
    <rect x="-56" y="-70" width="8" height="14" rx="4" fill="#3c3a40"/><rect x="-22" y="-100" width="8" height="14" rx="4" fill="#3c3a40"/>
  </g>`;
}
function bridgeArches(y, color = '#8a7a6a') {
  let s = `<rect x="-10" y="${y - 26}" width="${W + 20}" height="70" fill="${color}"/>`;
  for (let i = 0; i < 5; i++) s += `<path d="M${i * 90 - 10} ${y + 45} L${i * 90 - 10} ${y + 20} A36 36 0 0 1 ${i * 90 + 62} ${y + 20} L${i * 90 + 62} ${y + 45} Z" fill="url(#water)"/>`;
  for (let i = 0; i < 20; i++) s += `<rect x="${i * 21}" y="${y - 34}" width="10" height="9" fill="${color}"/>`;
  return s;
}
function viaduct(y) {
  let s = `<path d="M-20 ${y} Q200 ${y - 40} 420 ${y}" stroke="#8d7f73" stroke-width="22" fill="none"/>`;
  for (let i = 0; i < 9; i++) { const x = 8 + i * 48; const top = y - 18 - Math.sin((x / W) * Math.PI) * 30 + 12; s += `<rect x="${x}" y="${top}" width="12" height="${H}" fill="#8d7f73"/>`; }
  return s;
}
function stonesRing(cx, cy) {
  let s = `<ellipse cx="${cx}" cy="${cy}" rx="150" ry="40" fill="#6d8a5b" opacity=".5"/>`;
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2, x = cx + Math.cos(a) * 140, yy = cy + Math.sin(a) * 34, h = 46 + (i % 3) * 14;
    s += `<path d="M${x - 11} ${yy} L${x - 9} ${yy - h} Q${x} ${yy - h - 8} ${x + 9} ${yy - h} L${x + 11} ${yy} Z" fill="#7e8580" stroke="#5f6662" stroke-width="2"/>`;
  }
  return s;
}
function waterfall(x, y0, y1) {
  return `<rect x="${x}" y="${y0}" width="26" height="${y1 - y0}" fill="#dcefff" opacity=".85"/><rect class="shimmer" x="${x + 6}" y="${y0}" width="4" height="${y1 - y0}" fill="#fff"/><ellipse cx="${x + 13}" cy="${y1}" rx="34" ry="9" fill="#fff" opacity=".7"/>`;
}
function bubbles(seed, n = 18) {
  const r = rnd(seed); let s = '';
  for (let i = 0; i < n; i++) s += `<circle class="rise" style="animation-delay:${(r() * 6).toFixed(1)}s" cx="${(r() * W).toFixed(0)}" cy="${(300 + r() * 450).toFixed(0)}" r="${(2 + r() * 5).toFixed(1)}" fill="none" stroke="#bfe6f5" stroke-width="1.5" opacity=".6"/>`;
  return s;
}
function weeds(seed) {
  const r = rnd(seed); let s = '';
  for (let i = 0; i < 12; i++) { const x = r() * W, h = 80 + r() * 140; s += `<path class="sway" style="animation-delay:${(r() * 3).toFixed(1)}s;transform-origin:${x}px ${H}px" d="M${x} ${H} q${-14 + r() * 28} ${-h / 2} 0 ${-h}" stroke="#2f6b5a" stroke-width="7" fill="none" stroke-linecap="round"/>`; }
  return s;
}
function parchment() {
  return `<rect width="${W}" height="${H}" fill="#e9dcb8"/><rect x="14" y="14" width="${W - 28}" height="${H - 28}" rx="18" fill="none" stroke="#b79b62" stroke-width="3" stroke-dasharray="10 7"/>
    <path d="M70 520 C120 430 160 470 190 380 S260 260 300 200" stroke="#b0874c" stroke-width="4" stroke-dasharray="3 12" stroke-linecap="round" fill="none"/>
    <path d="M60 120 q40-30 80 0 t80 0" stroke="#c9b48a" stroke-width="3" fill="none"/>`;
}

// Each kind returns the painted layers (sky drawn separately so time of day can change)
const KINDS = {
  alba: (t) => `${t === 'night' ? stars(5) + moon(310, 120) : sun(300, 150, 36)}${ridge(11, 380, 160, '#8aa4b8', 4, true)}${ridge(12, 450, 120, '#6f8d72', 5)}${water(470, 90)}${hills(13, 600, 90, '#7fa36a')}${castle(110, 600, 0.55, t === 'night')}${hills(14, 700, 70, '#5d8159')}${heather(15, 640, 760, 60)}`,
  highlands: (t) => `${t === 'night' ? stars(7) + moon(90, 110) : sun(90, 170, 30)}${ridge(21, 400, 230, '#7f93ad', 4, true)}${ridge(22, 500, 170, '#5f7d6a', 5, true)}${hills(23, 640, 110, '#58784f')}${pines(24, 660, 12)}${hills(25, 740, 60, '#46663f')}${heather(26, 690, 760, 30)}`,
  edinburgh: (t) => `${t === 'night' || t === 'dusk' ? stars(31, 50) + moon(320, 110) : sun(320, 140, 28)}${ridge(32, 520, 60, '#5b6680', 7)}${castle(200, 560, 1.05, t !== 'day')}<path d="M-20 760 L-20 560 Q80 520 200 560 Q320 600 420 540 L420 760Z" fill="#4f5a58"/>${hills(33, 720, 50, '#3f5a44')}`,
  lochness: (t) => `${t === 'night' ? stars(41) + moon(290, 120) : sun(290, 170, 30)}${ridge(42, 420, 140, '#6c7f96', 4)}${ridge(43, 460, 90, '#56715d', 6)}${water(460)}${ruin(320, 500, 0.9)}<path d="M-20 520 Q60 490 150 520 L150 760 L-20 760Z" fill="#3e5a40"/>${pines(44, 540, 5, '#26392a')}`,
  deep: () => `<rect width="${W}" height="${H}" fill="url(#sky)"/><path d="M0 0 L120 0 L60 400 Z" fill="#9fd8ef" opacity=".08"/><path d="M180 0 L280 0 L230 420 Z" fill="#9fd8ef" opacity=".07"/>${bubbles(51)}<path d="M-20 760 Q80 640 200 690 Q320 740 420 650 L420 760Z" fill="#0a2a33"/>${weeds(52)}`,
  stirling: (t) => `${sun(80, 150, 30)}${ridge(61, 420, 120, '#7c93a6', 5)}${hills(62, 470, 60, '#6f9a62')}${castle(310, 450, 0.42)}${water(500)}${bridgeArches(560)}<path d="M-20 760 L-20 690 Q200 660 420 700 L420 760Z" fill="#5d8159"/>`,
  lomond: (t) => `${sun(300, 160, 30)}${ridge(71, 410, 170, '#7e95b0', 4, true)}${ridge(72, 470, 100, '#5e8467', 5)}${water(470)}<ellipse cx="120" cy="540" rx="70" ry="16" fill="#4f7a4a"/>${pines(73, 540, 4, '#2f4a37', 0.8)}<ellipse cx="300" cy="610" rx="50" ry="12" fill="#4f7a4a"/><path d="M-20 760 L-20 680 Q200 640 420 690 L420 760Z" fill="#6f9a62"/>${heather(74, 690, 760, 40)}`,
  glencoe: (t) => `${ridge(81, 420, 330, '#5d6f80', 3)}${ridge(82, 560, 260, '#4c6656', 3)}${waterfall(250, 330, 560)}${hills(83, 660, 80, '#58784f')}${hills(84, 760, 60, '#46663f')}${heather(85, 680, 760, 30)}`,
  bennevis: (t) => `${sun(80, 140, 26)}${ridge(91, 520, 420, '#8ea4bb', 2, true)}${ridge(92, 600, 200, '#6c8598', 4, true)}<path d="M80 760 L170 600 L120 560 L220 470 L180 430 L250 360" stroke="#ece6d6" stroke-width="5" stroke-dasharray="4 8" fill="none"/>${hills(93, 760, 80, '#e9f2f6')}`,
  glenfinnan: (t) => `${sun(320, 150, 28)}${ridge(101, 400, 180, '#7e95b0', 4, true)}${ridge(102, 470, 110, '#5f7d6a', 5)}${water(560)}${viaduct(470)}${hills(103, 760, 70, '#58784f')}`,
  skye: (t) => `${sun(80, 130, 26)}${ridge(111, 380, 260, '#3e4a5c', 6)}${hills(112, 520, 80, '#5f8a5a')}<ellipse cx="120" cy="600" rx="70" ry="20" fill="#5cc6d9"/><ellipse cx="290" cy="560" rx="56" ry="16" fill="#69d0e0"/><ellipse cx="220" cy="690" rx="90" ry="24" fill="#4fb8cf"/>${waterfall(178, 560, 680)}`,
  donan: (t) => `${sun(80, 160, 28)}${ridge(121, 420, 150, '#7e95b0', 4, true)}${water(470)}<rect x="0" y="545" width="190" height="16" fill="#8a7a6a"/>${castle(270, 560, 0.6)}<ellipse cx="270" cy="562" rx="110" ry="16" fill="#5d7055"/>`,
  cairngorms: (t) => `${t === 'night' ? stars(131) + moon(300, 110) : sun(300, 140, 26)}${ridge(132, 440, 160, '#c5d4e2', 3, true)}${ridge(133, 540, 110, '#dfe8ef', 4)}${hills(134, 680, 80, '#f2f6f8')}<ellipse cx="200" cy="640" rx="90" ry="28" fill="#8a6a4a"/><ellipse cx="200" cy="632" rx="70" ry="18" fill="#a5845e"/>`,
  clava: (t) => `${t === 'night' ? stars(141, 60) + moon(80, 110) : sun(80, 160, 26)}${hills(142, 480, 80, '#6d8a6a')}${pines(143, 500, 10, '#2f4a37')}${hills(144, 760, 30, '#6f9a62')}${stonesRing(200, 640)}`,
  map: () => parchment(),
};

// grey: 0..1 how much the Mist has drained the colour (done with a CSS filter on the stage)
export function backdropSVG(kind = 'alba', time = 'day') {
  const img = paintedBackdrop(kind, time);
  if (img) return `<img class="rp-img" src="${img}" alt="" draggable="false">`;
  const paint = KINDS[kind] || KINDS.alba;
  const skyTime = kind === 'deep' ? 'deep' : time;
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${defs(skyTime)}${kind === 'map' ? '' : sky()}${paint(time)}</svg>`;
}
