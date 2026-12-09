// The Living Map: an inline-SVG Scotland with the 12 places. Colour comes back to each place you save.
import { PLACES, ACT_OF, available } from '../engine/campaign.js';

import { SCOTLAND, NEIGHBOURS } from './mapdata.js';
import { hasArt, artURL } from './art.js';
import { paintedIconURL } from './icons.js';

// Painted storybook Scotland. Coastline from Natural Earth (tools/map/build-map.py); same projection here.
const W = 360, H = 480;
const proj = (lon, lat) => [(lon + 7.9) * 54.5, (59.45 - lat) * 100];
const P = (lon, lat) => proj(lon, lat).map(n => n.toFixed(1)).join(' ');

// The dragon you wake at each place (its painted face is the map marker).
const DRAGON = { 1: 'ember', 2: 'bramble', 3: 'thistle', 4: 'corrie', 5: 'frost', 6: 'puffer', 7: 'selkie', 8: 'granite', 9: 'ailsa', 10: 'stonewing', 11: 'ember_big', 12: 'nessie' };
const TRAIL = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const STONES = ['#e0703a', '#f3e6c8', '#3f8f8a', '#c4543a', '#e8b64a', '#f3e6c8'];

// small painted landmarks: [lon, lat, svg drawn around 0,0]
const LANDMARKS = [
  [-3.08, 58.66, '<g><rect x="-3" y="-16" width="6" height="16" fill="#fff"/><rect x="-3" y="-12" width="6" height="3" fill="#d9483b"/><rect x="-3" y="-6" width="6" height="3" fill="#d9483b"/><path d="M-4 -16h8l-4 -5z" fill="#d9483b"/><circle cy="-17" r="1.6" fill="#ffe27a"/><rect x="4" y="-6" width="8" height="6" fill="#f3efe4"/><path d="M3 -6h10l-5 -4z" fill="#6b4d3a"/></g>'],
  [-3.2, 55.86, '<g><path d="M-14 0h28l-3 -4h-22z" fill="#8a8a86"/><rect x="-10" y="-14" width="20" height="10" fill="#c9b79a"/><rect x="-12" y="-19" width="6" height="15" fill="#b9a688"/><rect x="6" y="-19" width="6" height="15" fill="#b9a688"/><path d="M-12 -19h6v-2h-6zM6 -19h6v-2h-6z" fill="#8f7d62"/><rect x="-2" y="-10" width="4" height="6" rx="2" fill="#5a4636"/></g>'],
  [-3.86, 56.2, '<g><path d="M-12 0q12 -12 24 0" fill="none" stroke="#9a9286" stroke-width="5"/><path d="M-12 0q12 -12 24 0" fill="none" stroke="#c9c1b3" stroke-width="2"/></g>'],
  [-5.33, 56.94, '<g><path d="M-16 0h32v-4h-32z" fill="#b9a688"/><path d="M-14 -4q4 6 8 0q4 6 8 0q4 6 8 0q4 6 8 0" fill="none" stroke="#8f7d62" stroke-width="1.5"/><rect x="-12" y="-11" width="8" height="5" rx="1" fill="#3a3f4a"/><rect x="-3" y="-10" width="7" height="4" rx="1" fill="#9c3b3b"/><rect x="5" y="-10" width="7" height="4" rx="1" fill="#9c3b3b"/><circle cx="-10" cy="-15" r="2.5" fill="#fff" opacity=".85"/></g>'],
  [-4.0, 57.56, '<g fill="#9aa097" stroke="#6f756c" stroke-width=".8"><rect x="-9" y="-10" width="4" height="10" rx="1.5"/><rect x="-2" y="-13" width="4" height="13" rx="1.5"/><rect x="5" y="-9" width="4" height="9" rx="1.5"/></g>'],
  [-4.9, 57.95, '<g><ellipse cx="0" cy="-5" rx="7" ry="4.5" fill="#b0693a"/><circle cx="7" cy="-7" r="3.2" fill="#b0693a"/><path d="M5 -10l-2 -2M9 -10l2 -2" stroke="#efe3c8" stroke-width="1.4"/><path d="M-5 -1v3M-2 -1v3M2 -1v3M5 -1v3" stroke="#6b3f22" stroke-width="1.6"/><path d="M-6 -8q6 -3 12 0" stroke="#d58a52" stroke-width="2" fill="none"/></g>'],
  [-3.2, 56.75, '<g><ellipse cx="0" cy="-5" rx="6" ry="4" fill="#b0693a"/><circle cx="-6" cy="-7" r="2.8" fill="#b0693a"/><path d="M-8 -10l-2 -2M-4 -10l2 -2" stroke="#efe3c8" stroke-width="1.3"/><path d="M-3 -1v3M0 -1v3M3 -1v3" stroke="#6b3f22" stroke-width="1.5"/></g>'],
];
const TREES = [[-3.75, 57.05], [-3.55, 57.12], [-3.9, 57.15], [-3.4, 57.0], [-4.45, 56.25], [-4.25, 56.3], [-2.7, 57.25], [-5.4, 56.45], [-3.0, 55.55], [-3.6, 55.4], [-4.2, 55.25], [-2.9, 56.5]];
const HILLS = [[-5.0, 58.2], [-4.5, 58.05], [-5.3, 57.7], [-4.7, 57.6], [-5.1, 57.15], [-4.0, 56.95], [-3.6, 56.85], [-4.4, 56.55], [-5.6, 56.75], [-3.3, 57.3], [-4.9, 56.25], [-3.3, 55.45], [-4.5, 55.15]];
// sea friends: [x, y, svg]
const SEA = [
  [52, 330, '<g><path d="M-12 0q0 -9 11 -9q9 0 12 6l6 -4v9l-6 -3q-4 6 -12 6q-11 0 -11 -5z" fill="#4c7fa8"/><circle cx="-6" cy="-4" r="1.3" fill="#fff"/><path d="M-2 -10q1 -5 -2 -8M0 -10q3 -4 4 -7" stroke="#cfe8f5" stroke-width="1.2" fill="none"/></g>'],
  [330, 120, '<g><path d="M-12 0q0 -9 11 -9q9 0 12 6l6 -4v9l-6 -3q-4 6 -12 6q-11 0 -11 -5z" fill="#4c7fa8"/><circle cx="-6" cy="-4" r="1.3" fill="#fff"/></g>'],
  [76, 66, '<g transform="scale(1.3)"><ellipse cx="0" cy="2" rx="12" ry="4" fill="#8a8f86"/><ellipse cx="-4" cy="-4" rx="3" ry="5" fill="#2c3a30"/><ellipse cx="-4" cy="-3" rx="1.8" ry="3.2" fill="#fff"/><path d="M-4 -9l3 1l-3 1z" fill="#e8743a"/><ellipse cx="5" cy="-3" rx="3" ry="5" fill="#2c3a30"/><ellipse cx="5" cy="-2" rx="1.8" ry="3.2" fill="#fff"/><path d="M5 -8l3 1l-3 1z" fill="#e8743a"/></g>'],
  [132, 132, '<g><path d="M-10 -3h20l-4 6h-12z" fill="#c4543a"/><rect x="-6" y="-9" width="9" height="6" fill="#f3efe4"/><rect x="0" y="-15" width="1.5" height="12" fill="#6b4d3a"/></g>'],
  [318, 300, '<g><path d="M-10 -3h20l-4 6h-12z" fill="#3a6b9a"/><rect x="-5" y="-9" width="9" height="6" fill="#f3efe4"/><circle cx="-2" cy="-13" r="2.2" fill="#fff" opacity=".8"/></g>'],
];

// Painted decorations (assets/icons/painted/map-*.webp) replace the drawn ones as they arrive.
// w: drawn width in map units; the picture stands on the point, like the drawn one did.
const painted = (id, w, flip = false) => {
  const url = paintedIconURL(id);
  return url ? `<image href="${url}" x="${-w / 2}" y="${-w * 0.92}" width="${w}" height="${w}" preserveAspectRatio="xMidYMid meet"${flip ? ' transform="scale(-1 1)"' : ''}/>` : null;
};
[['map-lighthouse', 24], ['map-city', 32], ['map-wheel', 26], ['map-viaduct', 38], ['map-stones', 26], ['map-cow', 20], ['map-cow', 20, true]]
  .forEach(([id, w, f], i) => { const g = painted(id, w, f); if (g) LANDMARKS[i][2] = g; });
[['map-whale', 34], ['map-whale', 28, true], ['map-puffins', 30], ['map-fishboat', 24], ['map-fishboat', 22, true]]
  .forEach(([id, w, f], i) => { const g = painted(id, w, f); if (g) SEA[i][2] = g; });

// Towns and cities: [name, lon, lat, tier, 'l' to put the name on the left]. Tier 1 shows from a little zoom, tier 2 when zoomed in close.
const TOWNS = [
  ['Glasgow', -4.25, 55.86, 1], ['Aberdeen', -2.10, 57.15, 1], ['Dundee', -2.97, 56.46, 1], ['Inverness', -4.22, 57.48, 1, 'l'],
  ['Perth', -3.43, 56.40, 1], ['Fort William', -5.11, 56.82, 1, 'l'], ['Oban', -5.47, 56.41, 2], ['Ullapool', -5.16, 57.90, 2], ['Thurso', -3.52, 58.59, 2],
  ['Wick', -3.09, 58.44, 2], ['Portree', -6.19, 57.41, 2], ['Ayr', -4.63, 55.46, 2], ['Dumfries', -3.61, 55.07, 2], ['Stornoway', -6.39, 58.21, 2],
  ['Kirkwall', -2.96, 58.98, 2], ['Aviemore', -3.83, 57.19, 2], ['Pitlochry', -3.73, 56.70, 2], ['Elgin', -3.32, 57.65, 2], ['Mallaig', -5.83, 57.00, 2],
  ['Peterhead', -1.78, 57.50, 2], ['St Andrews', -2.80, 56.34, 2], ['Galashiels', -2.81, 55.62, 2], ['Stranraer', -5.03, 54.90, 2],
  ['Campbeltown', -5.61, 55.43, 2], ['Fort Augustus', -4.68, 57.14, 2, 'l'], ['Braemar', -3.40, 57.01, 2], ['Dingwall', -4.43, 57.60, 2],
];
// Main roads (no names), as lon/lat waypoints.
const ROADS = [
  [[-4.25, 55.86], [-3.95, 55.90], [-3.55, 55.92], [-3.19, 55.95]],
  [[-4.25, 55.86], [-4.05, 55.98], [-3.94, 56.12]],
  [[-3.19, 55.95], [-3.55, 55.98], [-3.94, 56.12], [-3.62, 56.30], [-3.43, 56.40], [-3.55, 56.58], [-3.73, 56.70], [-4.05, 56.85], [-4.20, 56.98], [-3.83, 57.19], [-3.95, 57.35], [-4.22, 57.48], [-4.43, 57.60], [-4.05, 57.81], [-3.66, 58.12], [-3.37, 58.28], [-3.52, 58.59]],
  [[-3.37, 58.28], [-3.09, 58.44]],
  [[-3.19, 55.95], [-3.40, 56.00], [-3.40, 56.20], [-3.43, 56.40]],
  [[-3.43, 56.40], [-3.20, 56.43], [-2.97, 56.46], [-2.55, 56.60], [-2.30, 56.85], [-2.10, 57.15], [-1.95, 57.35], [-1.78, 57.50]],
  [[-2.10, 57.15], [-2.45, 57.30], [-2.80, 57.48], [-3.32, 57.65], [-3.80, 57.58], [-4.22, 57.48]],
  [[-4.25, 55.86], [-4.55, 55.95], [-4.65, 56.05], [-4.70, 56.20], [-4.62, 56.39], [-4.75, 56.55], [-5.10, 56.68], [-5.11, 56.82], [-4.95, 56.95], [-4.79, 57.06], [-4.68, 57.14], [-4.48, 57.33], [-4.22, 57.48]],
  [[-4.62, 56.39], [-5.05, 56.42], [-5.47, 56.41]],
  [[-5.11, 56.82], [-5.43, 56.87], [-5.83, 57.00]],
  [[-4.79, 57.06], [-5.15, 57.15], [-5.52, 57.27], [-5.71, 57.28], [-5.90, 57.24], [-6.05, 57.32], [-6.19, 57.41]],
  [[-4.43, 57.60], [-4.69, 57.62], [-5.00, 57.75], [-5.16, 57.90]],
  [[-4.25, 55.86], [-3.90, 55.60], [-3.60, 55.35], [-3.35, 55.12], [-3.06, 54.99]],
  [[-3.19, 55.95], [-2.95, 55.80], [-2.81, 55.62], [-2.79, 55.42], [-2.93, 54.95]],
  [[-3.19, 55.95], [-2.52, 56.00], [-2.00, 55.77]],
  [[-4.25, 55.86], [-4.45, 55.65], [-4.63, 55.46], [-4.85, 55.20], [-5.03, 54.90]],
  [[-5.03, 54.90], [-4.40, 54.90], [-3.61, 55.07], [-3.06, 54.99]],
  [[-4.70, 56.20], [-5.07, 56.23], [-5.43, 56.04], [-5.55, 55.70], [-5.61, 55.43]],
  [[-3.43, 56.40], [-3.34, 56.59], [-3.40, 57.01], [-3.05, 57.05], [-2.60, 57.10], [-2.10, 57.15]],
];
// Named sights, shown with a small icon and label when zoomed in: [name, lon, lat, icon]
const SIGHTS = [
  ['Forth Bridge', -3.39, 56.00, 'bridge'], ['Old Man of Hoy', -3.44, 58.88, 'stack'], ['Dunnottar Castle', -2.20, 56.95, 'castle'],
  ['Balmoral', -3.23, 57.04, 'castle'], ['The Kelpies', -3.75, 56.02, 'horse'], ['Neist Point', -6.79, 57.42, 'light'],
  ['Callanish Stones', -6.75, 58.20, 'stones'], ["John o' Groats", -3.07, 58.64, 'light'], ['Falls of Foyers', -4.49, 57.25, 'falls'],
  ['Loch Ness', -4.62, 57.22, 'loch'], ['Fairy Pools', -6.25, 57.25, 'falls'], ['Culzean Castle', -4.79, 55.35, 'castle'],
];
const SIGHT_ICON = {
  bridge: '<path d="M-6 1q3 -6 6 0q3 -6 6 0" fill="none" stroke="#c4543a" stroke-width="1.6"/>',
  castle: '<path d="M-4 1v-5h1.5v1h1v-1h3v1h1v-1h1.5v5z" fill="#b9a688" stroke="#6b5a42" stroke-width=".5"/>',
  stack: '<path d="M-1.5 1l.5 -7h2l.5 7z" fill="#b0693a" stroke="#6b3f22" stroke-width=".5"/>',
  light: '<path d="M-1.4 1l.5 -6h1.8l.5 6z" fill="#fff" stroke="#d9483b" stroke-width=".7"/><circle cy="-5.6" r="1" fill="#ffe27a"/>',
  horse: '<path d="M-3 1l1 -5l2 -2l2 1l-1 1l-1 0l0 5z" fill="#8d9aa6" stroke="#4d5a66" stroke-width=".5"/>',
  stones: '<path d="M-4 1v-4h1.5v4zM-.8 1v-5.5h1.6v5.5zM2.5 1v-3.5h1.5v3.5z" fill="#9aa097" stroke="#6f756c" stroke-width=".4"/>',
  falls: '<path d="M-2 -5v6M0 -5v6M2 -5v6" stroke="#5aa6cf" stroke-width="1.1"/>',
  loch: '<path d="M-4 0q2 -2 4 0t4 0" fill="none" stroke="#2f78a8" stroke-width="1.1"/>',
  peak: '<path d="M-4.5 1l4.5 -7l4.5 7z" fill="#7d8f74" stroke="#4d5f45" stroke-width=".5"/><path d="M-1.6 -3.5l1.6 -2.5l1.6 2.5l-1.6 -.6z" fill="#fff"/>',
};

function roadsSVG() {
  const d = ROADS.map(r => 'M' + r.map(([lo, la]) => P(lo, la)).join('L')).join('');
  return `<g class="lm-roads" fill="none" stroke-linejoin="round" stroke-linecap="round"><path d="${d}" class="lm-road-case"/><path d="${d}" class="lm-road"/></g>`;
}
// Cities and sights stay the same size on screen while the map zooms (the .lm-k group is scaled by 1/zoom).
function townsSVG() {
  let s = '';
  for (const [name, lo, la, tier, side] of TOWNS) {
    const [x, y] = proj(lo, la);
    const lab = side === 'l' ? 'x="-4" text-anchor="end"' : 'x="4"';
    s += `<g class="lm-town t${tier}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><g class="lm-k"><circle r="${tier === 1 ? 2.8 : 2}" class="lm-dot"/><text ${lab} y="3" class="lm-town-label">${name}</text></g></g>`;
  }
  for (const [name, lo, la, ic] of SIGHTS) {
    const [x, y] = proj(lo, la);
    s += `<g class="lm-sight" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><g class="lm-k">${SIGHT_ICON[ic]}<text y="9" text-anchor="middle" class="lm-sight-label">${name}</text></g></g>`;
  }
  return s;
}

function waves() {
  let s = '', seed = 7;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 46; i++) {
    const x = rnd() * W, y = rnd() * H;
    s += `<path d="M${x.toFixed(0)} ${y.toFixed(0)}q3 -3 6 0t6 0t6 0"/>`;
  }
  return `<g fill="none" stroke="#cfe9f4" stroke-width="1.2" stroke-linecap="round" opacity=".55" clip-path="url(#lm-sea)">${s}</g>`;
}

function banner() {
  const letters = 'SCOTLAND'.split(''), cols = ['#e0703a', '#3f8f8a', '#c4543a', '#e8b64a', '#5d8f57', '#3f86b8', '#8a6bb8', '#e0703a'];
  const t = letters.map((c, i) => `<tspan fill="${cols[i]}">${c}</tspan>`).join('');
  return `<g transform="translate(100 30)"><path d="M-92 -13h184l-8 13l8 13h-184l8 -13z" fill="#f3e2bd" stroke="#a8844e" stroke-width="1.4"/><path d="M-84 -13v26M84 -13v26" stroke="#d9c194" stroke-width="1"/><text y="7" text-anchor="middle" class="lm-banner">${t}</text></g>`;
}

const tree = (x, y) => `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><rect x="-.8" y="-2" width="1.6" height="3" fill="#6b4d3a"/><path d="M0 -11l4.5 9h-9z" fill="#2f6b3e"/><path d="M0 -14l3.5 7h-7z" fill="#3d7f4b"/></g>`;
const hill = (x, y) => `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><path d="M-11 0q6 -12 11 -12q5 0 11 12z" fill="#7aa152"/><path d="M0 -12q5 0 11 12h-7q-1 -8 -4 -12z" fill="#5f8a40"/><path d="M-3 -10q3 -3 6 0l-3 2z" fill="#eef3ec" opacity=".9"/></g>`;

// Stepping-stone trail between two places, as a gentle curve.
function trail(a, b, lit, k0) {
  const [ax, ay] = placeXY(a), [bx, by] = placeXY(b);
  const mx = (ax + bx) / 2 + (by - ay) * 0.18, my = (ay + by) / 2 - (bx - ax) * 0.18;
  const len = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.floor((len - 30) / 13));
  let s = '';
  for (let i = 1; i <= n; i++) {
    const t = 0.5 + (i - (n + 1) / 2) * (13 / Math.max(len, 1));
    if (t <= 0.12 || t >= 0.88) continue;
    const x = (1 - t) * (1 - t) * ax + 2 * (1 - t) * t * mx + t * t * bx, y = (1 - t) * (1 - t) * ay + 2 * (1 - t) * t * my + t * t * by;
    const c = lit ? STONES[(k0 + i) % STONES.length] : '#eef0ea';
    s += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${((i * 37) % 24) - 12})"><rect class="lm-km" x="-4.5" y="-3.6" width="9" height="7.2" rx="2.4" fill="${c}" stroke="${lit ? '#6b4d3a' : '#8f998f'}" stroke-width=".7"/></g>`;
  }
  return s;
}

const VEHICLE = {
  1: { name: 'Highland cow cart', svg: '<g><rect x="-11" y="-9" width="16" height="9" rx="2" fill="#a86b3c"/><circle cx="-7" cy="1" r="4" fill="#5a4636"/><circle cx="2" cy="1" r="4" fill="#5a4636"/><ellipse cx="11" cy="-6" rx="6" ry="4" fill="#c9a26a"/><circle cx="16" cy="-10" r="3" fill="#c9a26a"/></g>' },
  2: { name: 'Dragon Express train', svg: '<g><rect x="-13" y="-11" width="20" height="11" rx="3" fill="#3a3f4a"/><rect x="5" y="-16" width="9" height="16" rx="2" fill="#9c3b3b"/><rect x="-11" y="-17" width="5" height="7" fill="#3a3f4a"/><circle cx="-8" cy="1" r="3.5" fill="#2c3a30"/><circle cx="1" cy="1" r="3.5" fill="#2c3a30"/><circle cx="10" cy="1" r="3.5" fill="#2c3a30"/><circle cx="-9" cy="-22" r="4" fill="#fff" opacity=".8"/></g>' },
  3: { name: 'little red biplane', svg: '<g><ellipse cx="0" cy="-6" rx="13" ry="4" fill="#e2506b"/><rect x="-4" y="-16" width="5" height="20" rx="2" fill="#c4542a"/><rect x="-3" y="-15" width="16" height="3" rx="1.5" fill="#c4542a" transform="rotate(90 -1 -6)" opacity="0"/><path d="M-13 -6l-5-5v10z" fill="#c4542a"/><circle cx="14" cy="-6" r="2.5" fill="#e8b64a"/></g>' },
  4: { name: 'boat', svg: '<g><path d="M-13 -4h26l-5 7h-16z" fill="#a86b3c"/><rect x="-1" y="-20" width="2" height="16" fill="#7a5230"/><path d="M1 -19l10 13h-10z" fill="#fffaf0"/></g>' },
};
// painted vehicles replace the drawn ones when they exist (the picture faces right, like the drawn ones)
for (const [n, id] of [[1, 'vehicle-cart'], [2, 'vehicle-train'], [3, 'vehicle-plane'], [4, 'vehicle-boat']]) {
  const url = paintedIconURL(id);
  if (url) VEHICLE[n].svg = `<image href="${url}" x="-24" y="-38" width="48" height="48" preserveAspectRatio="xMidYMid meet"/>`;
}
export function vehicleFor(toId) { return toId === 7 ? VEHICLE[3] : toId === 12 ? VEHICLE[4] : VEHICLE[ACT_OF[toId]] || VEHICLE[1]; }

// Under Loch Ness sits right next to Urquhart, so nudge its marker down the loch to keep both tappable.
// Some places are only a few pixels apart, so markers are nudged apart a little (directions between them still hold).
const NUDGE = { 4: [5, 9], 5: [9, -5], 6: [-9, -1], 10: [8, -6], 12: [-5, 7] };
export function placeXY(id) {
  const p = PLACES[id], [x, y] = id === 12 ? proj(-4.85, 57.08) : proj(p.lon, p.lat), [dx, dy] = NUDGE[id] || [0, 0];
  return [x + dx, y + dy];
}

// Build the map SVG. progress: campaign progress. opts.highlight: ids to pulse.
export function mapSVG(progress, { highlight = null } = {}) {
  const open = highlight || available(progress);
  const done = progress.done || {};
  const mist = progress.worldMist || 0;
  const land = SCOTLAND.join('');
  let s = `<svg class="living-map" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="The Living Map of Scotland">
  <defs>
    <linearGradient id="lm-seag" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4f9cc4"/><stop offset="1" stop-color="#3b84ad"/></linearGradient>
    <linearGradient id="lm-landg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#93c062"/><stop offset="1" stop-color="#76a84e"/></linearGradient>
    <filter id="lm-soft"><feGaussianBlur stdDeviation="7"/></filter>
    <clipPath id="lm-land"><path d="${land}"/></clipPath>
    <linearGradient id="lm-fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4592bb" stop-opacity="0"/><stop offset="1" stop-color="#4592bb"/></linearGradient>
    <clipPath id="lm-sea"><rect width="${W}" height="${H}"/></clipPath>
    <mask id="lm-clear"><rect width="${W}" height="${H}" fill="#fff"/>${Object.keys(done).map(id => { const [x, y] = placeXY(+id); return `<circle cx="${x}" cy="${y}" r="46" fill="#000" filter="url(#lm-soft)"/>`; }).join('')}</mask>
    ${TRAIL.map(id => `<clipPath id="lm-face${id}"><circle r="13"/></clipPath>`).join('')}
  </defs>
  <rect width="${W}" height="${H}" fill="#4592bb"/>
  ${waves()}
  <g fill="#9cc79a" stroke="#6f8f6a" stroke-width="1" opacity=".85">${NEIGHBOURS.map(d => `<path d="${d}"/>`).join('')}</g>
  <rect y="${H - 46}" width="${W}" height="46" fill="url(#lm-fade)"/>
  <path d="${land}" fill="none" stroke="#9fd6ea" stroke-width="7" stroke-linejoin="round" opacity=".8"/>
  <path d="${land}" fill="url(#lm-landg)" stroke="#3f6b35" stroke-width="1.1" stroke-linejoin="round"/>
  <g clip-path="url(#lm-land)">`;
  for (const [lo, la] of HILLS) { const [x, y] = proj(lo, la); const ph = painted('map-hill', 26); s += ph ? `<g transform="translate(${x.toFixed(1)} ${(y + 3).toFixed(1)})">${ph}</g>` : hill(x, y); }
  // lochs and rivers
  s += `<path d="M${P(-4.8, 57.1)}L${P(-4.25, 57.45)}" stroke="#5aa6cf" stroke-width="5" stroke-linecap="round"/>`;
  s += `<ellipse cx="${proj(-4.62, 56.12)[0]}" cy="${proj(-4.62, 56.12)[1]}" rx="3.5" ry="11" fill="#5aa6cf"/>`;
  s += `<path d="M${P(-3.9, 56.95)}Q${P(-3.3, 56.75)} ${P(-3.45, 56.45)}T${P(-3.1, 56.38)}" stroke="#6bb2d6" stroke-width="1.6" fill="none"/>`;
  s += `<path d="M${P(-3.7, 57.1)}Q${P(-3.1, 57.4)} ${P(-2.1, 57.15)}" stroke="#6bb2d6" stroke-width="1.6" fill="none"/>`;
  for (const [lo, la] of TREES) { const [x, y] = proj(lo, la); const pp = painted('map-pines', 20); s += pp ? `<g transform="translate(${x.toFixed(1)} ${(y + 6).toFixed(1)})">${pp}</g>` : tree(x - 4, y) + tree(x + 4, y + 2) + tree(x, y + 5); }
  s += `</g>`;
  s += roadsSVG();
  // the Mist: a grey veil and clouds that clear around every saved place
  s += `<g mask="url(#lm-clear)"><path d="${land}" fill="#dfe5e1" opacity="${0.32 + mist * 0.06}"/><g opacity="${0.35 + mist * 0.08}" filter="url(#lm-soft)">`;
  for (let i = 0; i < 10; i++) s += `<ellipse cx="${40 + (i * 79) % 300}" cy="${90 + (i * 53) % 360}" rx="${36 + (i % 3) * 12}" ry="15" fill="#ffffff"/>`;
  s += `</g></g>`;
  for (const [lo, la, g] of LANDMARKS) { const [x, y] = proj(lo, la); s += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><g class="lm-km">${g}</g></g>`; }
  // Nessie peeking out of Loch Ness
  { const [x, y] = proj(-4.62, 57.24); s += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(.55)"><path d="M-10 0q4 -9 8 0M2 0q4 -8 8 0" fill="#3f8f8a"/><path d="M12 0q0 -14 6 -16q5 -1 6 3l-3 1q-2 -2 -4 0q-2 3 -1 12z" fill="#3f8f8a"/><circle cx="20" cy="-14" r="1" fill="#1f2a24"/></g>`; }
  for (const [x, y, g] of SEA) s += `<g transform="translate(${x} ${y})"><g class="lm-km">${g}</g></g>`;
  s += `<g class="lm-towns">${townsSVG()}</g>`;
  // the stepping-stone trail
  s += `<g class="lm-trail">`;
  for (let i = 0; i < TRAIL.length - 1; i++) {
    const a = TRAIL[i], b = TRAIL[i + 1];
    const lit = !!(done[a] && (done[b] || open.includes(b))) || !!(done[b] && open.includes(a));
    s += trail(a, b, lit, i * 3);
  }
  s += `</g>`;
  const order = progress.order || [];
  if (order.length > 1) s += `<path d="M${order.map(id => placeXY(id).join(' ')).join('L')}" class="lm-route"/>`;
  s += banner();
  // places: locked first, open last so an open place is always on top for a finger
  const rank = id => done[id] ? 1 : open.includes(id) ? 2 : 0;
  const ids = TRAIL.slice().sort((a, b) => rank(a) - rank(b));
  for (const id of ids) {
    const [x, y] = placeXY(id);
    const state = done[id] ? 'done' : open.includes(id) ? 'open' : 'locked';
    const medal = progress.medals?.[id];
    const ring = state === 'done' ? (medal === 'gold' ? '#e8b64a' : medal === 'silver' ? '#cfd6dc' : '#d9a066') : state === 'open' ? '#fffaf0' : '#b8c0ba';
    const dragon = DRAGON[id];
    s += `<g class="lm-place ${state}" data-place="${id}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><g class="lm-km">`;
    if (state === 'locked') {
      // a small sleeping stone until the path reaches it, so the busy Highlands stay readable
      s += `<circle r="7.5" fill="#e9ece6" stroke="#7d887f" stroke-width="1.3"/><text y="3" text-anchor="middle" class="lm-num locked">${id}</text></g></g>`;
      continue;
    }
    s += `<circle r="${state === 'open' ? 26 : 20}" fill="transparent"/>`; // big tap target (an open place: a finger-sized 48 px+ even on a small phone)
    if (state === 'open') s += `<circle r="18" class="lm-pulse"/>`;
    s += `<circle r="14.5" fill="#fffaf0" stroke="${ring}" stroke-width="3"/>`;
    if (hasArt(dragon)) s += `<image href="${artURL(dragon, true)}" x="-13" y="-12" width="26" height="26" clip-path="url(#lm-face${id})" class="${state === 'done' ? '' : 'lm-sleep'}"/>`;
    s += `<circle r="14.5" fill="none" stroke="#34503a" stroke-width="1.2"/>`;
    s += `<g transform="translate(11 10)"><circle r="6.5" fill="#34503a" stroke="#fffaf0" stroke-width="1.4"/><text y="3" text-anchor="middle" class="lm-num">${id}</text></g>`;
    // name only the places you can go next and the last place you saved, so labels never pile up
    if (state === 'open' || id === order[order.length - 1]) s += `<text y="${labelDy(id)}" x="${labelDx(id)}" text-anchor="${labelAnchor(id)}" class="lm-label">${PLACES[id].name}</text>`;
    s += `</g></g>`;
  }
  s += `<g id="lm-vehicle"></g></svg>`;
  return s;
}

// label placement per place so neighbours don't overlap: [dx, dy, anchor]
const LABEL = { 1: [0, 30, 'middle'], 2: [0, -22, 'middle'], 3: [-20, 4, 'end'], 4: [-20, 4, 'end'], 5: [20, 4, 'start'], 6: [-20, 4, 'end'],
  7: [0, -22, 'middle'], 8: [0, -22, 'middle'], 9: [20, 4, 'start'], 10: [20, 4, 'start'], 11: [-20, -10, 'end'], 12: [0, 30, 'middle'] };
function labelDx(id) { return LABEL[id][0]; }
function labelDy(id) { return LABEL[id][1]; }
function labelAnchor(id) { return LABEL[id][2]; }

// Animate a vehicle from one place to another inside an already-rendered map.
export function driveVehicle(root, fromId, toId, ms = 2400) {
  return new Promise(res => {
    const g = root.querySelector('#lm-vehicle');
    const [ax, ay] = placeXY(fromId), [bx, by] = placeXY(toId);
    const v = vehicleFor(toId);
    const flip = bx < ax ? -1 : 1;
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    line.setAttribute('d', `M${ax} ${ay}L${bx} ${by}`); line.setAttribute('class', 'lm-route live');
    g.appendChild(line);
    const car = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    car.innerHTML = v.svg; g.appendChild(car);
    const t0 = performance.now();
    const step = now => {
      const k = Math.min(1, (now - t0) / ms), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      const x = ax + (bx - ax) * e, y = ay + (by - ay) * e - Math.sin(k * Math.PI) * (v === VEHICLE[3] ? 30 : 6);
      car.setAttribute('transform', `translate(${x} ${y}) scale(${flip * 1.3} 1.3)`);
      if (k < 1) requestAnimationFrame(step); else res();
    };
    requestAnimationFrame(step);
  });
}

// Pinch, drag, mouse-wheel and +/- buttons zoom the map. A drag never counts as a tap on a place.
const ZMAX = 5;
export function wireMapZoom(wrap) {
  const svg = wrap.querySelector('svg.living-map');
  if (!svg) return;
  let vb = { x: 0, y: 0, w: W, h: H };
  const set = () => {
    vb.w = Math.min(W, Math.max(W / ZMAX, vb.w)); vb.h = vb.w * H / W;
    vb.x = Math.min(W - vb.w, Math.max(0, vb.x)); vb.y = Math.min(H - vb.h, Math.max(0, vb.y));
    svg.setAttribute('viewBox', `${vb.x.toFixed(2)} ${vb.y.toFixed(2)} ${vb.w.toFixed(2)} ${vb.h.toFixed(2)}`);
    const z = W / vb.w;
    svg.style.setProperty('--k', (1 / z).toFixed(4));
    svg.style.setProperty('--km', Math.pow(z, -0.65).toFixed(4));
    svg.classList.toggle('z1', z >= 1.5); svg.classList.toggle('z2', z >= 2.4);
    zoomOut.disabled = z <= 1.01; zoomIn.disabled = z >= ZMAX - 0.01;
  };
  // the drawn map box inside the svg element (the viewBox keeps its shape, so this never changes with zoom)
  const box = () => {
    const r = svg.getBoundingClientRect(), s = Math.min(r.width / W, r.height / H);
    return { left: r.left + (r.width - W * s) / 2, top: r.top + (r.height - H * s) / 2, w: W * s, h: H * s };
  };
  const toMap = (cx, cy) => { const b = box(); return { fx: (cx - b.left) / b.w, fy: (cy - b.top) / b.h }; };
  const zoomAt = (fx, fy, factor) => {
    const mx = vb.x + fx * vb.w, my = vb.y + fy * vb.h;
    vb.w /= factor; vb.h = vb.w * H / W;
    vb.w = Math.min(W, Math.max(W / ZMAX, vb.w)); vb.h = vb.w * H / W;
    vb.x = mx - fx * vb.w; vb.y = my - fy * vb.h; set();
  };
  const ctrls = document.createElement('div');
  ctrls.className = 'map-zoom';
  ctrls.innerHTML = '<button type="button" data-z="in" aria-label="Zoom in">+</button><button type="button" data-z="out" aria-label="Zoom out">−</button><button type="button" data-z="all" aria-label="Show all of Scotland">⤢</button>';
  wrap.appendChild(ctrls);
  const [zoomIn, zoomOut] = ctrls.querySelectorAll('button');
  ctrls.addEventListener('click', e => {
    e.stopPropagation();
    const b = e.target.closest('[data-z]'); if (!b) return;
    if (b.dataset.z === 'in') zoomAt(0.5, 0.5, 1.6);
    else if (b.dataset.z === 'out') zoomAt(0.5, 0.5, 1 / 1.6);
    else { vb = { x: 0, y: 0, w: W, h: H }; set(); }
  });
  wrap.resetZoom = () => { vb = { x: 0, y: 0, w: W, h: H }; set(); };

  // the map is redrawn on every visit: take the last visit's window listeners off first
  if (wrap._unwire) wrap._unwire();
  const ac = new AbortController(), sig = { signal: ac.signal };
  wrap._unwire = () => ac.abort();
  const pts = new Map();
  let start = null, dragged = false;
  const snap = () => {
    const list = [...pts.values()];
    const c = list.reduce((a, p) => ({ x: a.x + p.x / list.length, y: a.y + p.y / list.length }), { x: 0, y: 0 });
    const d = list.length > 1 ? Math.hypot(list[0].x - list[1].x, list[0].y - list[1].y) : 0;
    const f = toMap(c.x, c.y);
    start = { vb: { ...vb }, c, d, mx: vb.x + f.fx * vb.w, my: vb.y + f.fy * vb.h };
  };
  svg.addEventListener('pointerdown', e => { pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pts.size === 1) dragged = false; snap(); });
  window.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId) || !start) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const list = [...pts.values()];
    const c = list.reduce((a, p) => ({ x: a.x + p.x / list.length, y: a.y + p.y / list.length }), { x: 0, y: 0 });
    if (Math.hypot(c.x - start.c.x, c.y - start.c.y) > 8 || list.length > 1) dragged = true;
    if (!dragged) return;
    let w = start.vb.w;
    if (list.length > 1 && start.d > 0) w = start.vb.w * start.d / Math.max(1, Math.hypot(list[0].x - list[1].x, list[0].y - list[1].y));
    vb.w = Math.min(W, Math.max(W / ZMAX, w)); vb.h = vb.w * H / W;
    const f = toMap(c.x, c.y);
    vb.x = start.mx - f.fx * vb.w; vb.y = start.my - f.fy * vb.h;
    set();
  }, sig);
  const up = e => { if (pts.delete(e.pointerId)) { if (pts.size) snap(); else start = null; } };
  window.addEventListener('pointerup', up, sig); window.addEventListener('pointercancel', up, sig);
  // a drag or pinch is not a tap
  svg.addEventListener('click', e => { if (dragged) { e.stopImmediatePropagation(); e.preventDefault(); dragged = false; } }, true);
  svg.addEventListener('wheel', e => { e.preventDefault(); const f = toMap(e.clientX, e.clientY); zoomAt(f.fx, f.fy, e.deltaY < 0 ? 1.25 : 0.8); }, { passive: false });
  set();
}
