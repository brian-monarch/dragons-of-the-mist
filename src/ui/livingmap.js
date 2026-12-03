// The Living Map: an inline-SVG Scotland with the 12 places. Colour comes back to each place you save.
import { PLACES, ACT_OF, available } from '../engine/campaign.js';

import { SCOTLAND, NEIGHBOURS } from './mapdata.js';
import { hasArt, artURL } from './art.js';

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

function waves() {
  let s = '', seed = 7;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 46; i++) {
    const x = rnd() * W, y = rnd() * H;
    s += `<path d="M${x.toFixed(0)} ${y.toFixed(0)}q3 -3 6 0t6 0t6 0"/>`;
  }
  return `<g fill="none" stroke="#cfe9f4" stroke-width="1.2" stroke-linecap="round" opacity=".55" clip-path="url(#lm-sea)">${s}</g>`;
}

function compassRose(x, y) {
  let pts = '';
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4 - Math.PI / 2, r = i % 2 ? 15 : 25, b = a + Math.PI / 8, c = a - Math.PI / 8;
    pts += `<path d="M0 0L${(Math.cos(c) * 6).toFixed(1)} ${(Math.sin(c) * 6).toFixed(1)}L${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}L${(Math.cos(b) * 6).toFixed(1)} ${(Math.sin(b) * 6).toFixed(1)}Z" fill="${i % 2 ? '#d9a441' : (i === 0 ? '#e2506b' : '#f0c25e')}" stroke="#8a6326" stroke-width=".8"/>`;
  }
  return `<g transform="translate(${x} ${y})"><circle r="19" fill="#f6e3b0" stroke="#8a6326" stroke-width="1.4"/><circle r="15" fill="none" stroke="#c99a3a" stroke-width="1"/>${pts}<circle r="3.4" fill="#8a6326"/>
    <text y="-29" text-anchor="middle" class="lm-n">N</text><text x="31" y="4" text-anchor="middle" class="lm-n">E</text><text y="37" text-anchor="middle" class="lm-n">S</text><text x="-31" y="4" text-anchor="middle" class="lm-n">W</text></g>`;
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
    s += `<rect x="${(x - 4.5).toFixed(1)}" y="${(y - 3.6).toFixed(1)}" width="9" height="7.2" rx="2.4" fill="${c}" stroke="${lit ? '#6b4d3a' : '#8f998f'}" stroke-width=".7" transform="rotate(${((i * 37) % 24) - 12} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;
  }
  return s;
}

const VEHICLE = {
  1: { name: 'pony cart', svg: '<g><rect x="-11" y="-9" width="16" height="9" rx="2" fill="#a86b3c"/><circle cx="-7" cy="1" r="4" fill="#5a4636"/><circle cx="2" cy="1" r="4" fill="#5a4636"/><ellipse cx="11" cy="-6" rx="6" ry="4" fill="#c9a26a"/><circle cx="16" cy="-10" r="3" fill="#c9a26a"/></g>' },
  2: { name: 'Dragon Express train', svg: '<g><rect x="-13" y="-11" width="20" height="11" rx="3" fill="#3a3f4a"/><rect x="5" y="-16" width="9" height="16" rx="2" fill="#9c3b3b"/><rect x="-11" y="-17" width="5" height="7" fill="#3a3f4a"/><circle cx="-8" cy="1" r="3.5" fill="#2c3a30"/><circle cx="1" cy="1" r="3.5" fill="#2c3a30"/><circle cx="10" cy="1" r="3.5" fill="#2c3a30"/><circle cx="-9" cy="-22" r="4" fill="#fff" opacity=".8"/></g>' },
  3: { name: 'little red biplane', svg: '<g><ellipse cx="0" cy="-6" rx="13" ry="4" fill="#e2506b"/><rect x="-4" y="-16" width="5" height="20" rx="2" fill="#c4542a"/><rect x="-3" y="-15" width="16" height="3" rx="1.5" fill="#c4542a" transform="rotate(90 -1 -6)" opacity="0"/><path d="M-13 -6l-5-5v10z" fill="#c4542a"/><circle cx="14" cy="-6" r="2.5" fill="#e8b64a"/></g>' },
  4: { name: 'boat', svg: '<g><path d="M-13 -4h26l-5 7h-16z" fill="#a86b3c"/><rect x="-1" y="-20" width="2" height="16" fill="#7a5230"/><path d="M1 -19l10 13h-10z" fill="#fffaf0"/></g>' },
};
export function vehicleFor(toId) { return toId === 7 ? VEHICLE[3] : toId === 12 ? VEHICLE[4] : VEHICLE[ACT_OF[toId]] || VEHICLE[1]; }

export const DIR_LONG = { N: 'North', S: 'South', E: 'East', W: 'West', NE: 'North-East', NW: 'North-West', SE: 'South-East', SW: 'South-West' };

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
  for (const [lo, la] of HILLS) { const [x, y] = proj(lo, la); s += hill(x, y); }
  // lochs and rivers
  s += `<path d="M${P(-4.8, 57.1)}L${P(-4.25, 57.45)}" stroke="#5aa6cf" stroke-width="5" stroke-linecap="round"/>`;
  s += `<ellipse cx="${proj(-4.62, 56.12)[0]}" cy="${proj(-4.62, 56.12)[1]}" rx="3.5" ry="11" fill="#5aa6cf"/>`;
  s += `<path d="M${P(-3.9, 56.95)}Q${P(-3.3, 56.75)} ${P(-3.45, 56.45)}T${P(-3.1, 56.38)}" stroke="#6bb2d6" stroke-width="1.6" fill="none"/>`;
  s += `<path d="M${P(-3.7, 57.1)}Q${P(-3.1, 57.4)} ${P(-2.1, 57.15)}" stroke="#6bb2d6" stroke-width="1.6" fill="none"/>`;
  for (const [lo, la] of TREES) { const [x, y] = proj(lo, la); s += tree(x - 4, y) + tree(x + 4, y + 2) + tree(x, y + 5); }
  s += `</g>`;
  // the Mist: a grey veil and clouds that clear around every saved place
  s += `<g mask="url(#lm-clear)"><path d="${land}" fill="#dfe5e1" opacity="${0.32 + mist * 0.06}"/><g opacity="${0.35 + mist * 0.08}" filter="url(#lm-soft)">`;
  for (let i = 0; i < 10; i++) s += `<ellipse cx="${40 + (i * 79) % 300}" cy="${90 + (i * 53) % 360}" rx="${36 + (i % 3) * 12}" ry="15" fill="#ffffff"/>`;
  s += `</g></g>`;
  for (const [lo, la, g] of LANDMARKS) { const [x, y] = proj(lo, la); s += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">${g}</g>`; }
  // Nessie peeking out of Loch Ness
  { const [x, y] = proj(-4.62, 57.24); s += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(.55)"><path d="M-10 0q4 -9 8 0M2 0q4 -8 8 0" fill="#3f8f8a"/><path d="M12 0q0 -14 6 -16q5 -1 6 3l-3 1q-2 -2 -4 0q-2 3 -1 12z" fill="#3f8f8a"/><circle cx="20" cy="-14" r="1" fill="#1f2a24"/></g>`; }
  for (const [x, y, g] of SEA) s += `<g transform="translate(${x} ${y})">${g}</g>`;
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
  s += compassRose(44, 428) + banner();
  // places: locked first, open last so an open place is always on top for a finger
  const rank = id => done[id] ? 1 : open.includes(id) ? 2 : 0;
  const ids = TRAIL.slice().sort((a, b) => rank(a) - rank(b));
  for (const id of ids) {
    const [x, y] = placeXY(id);
    const state = done[id] ? 'done' : open.includes(id) ? 'open' : 'locked';
    const medal = progress.medals?.[id];
    const ring = state === 'done' ? (medal === 'gold' ? '#e8b64a' : medal === 'silver' ? '#cfd6dc' : '#d9a066') : state === 'open' ? '#fffaf0' : '#b8c0ba';
    const dragon = DRAGON[id];
    s += `<g class="lm-place ${state}" data-place="${id}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">`;
    if (state === 'locked') {
      // a small sleeping stone until the path reaches it, so the busy Highlands stay readable
      s += `<circle r="7.5" fill="#e9ece6" stroke="#7d887f" stroke-width="1.3"/><text y="3" text-anchor="middle" class="lm-num locked">${id}</text></g>`;
      continue;
    }
    s += `<circle r="20" fill="transparent"/>`; // big tap target
    if (state === 'open') s += `<circle r="18" class="lm-pulse"/>`;
    s += `<circle r="14.5" fill="#fffaf0" stroke="${ring}" stroke-width="3"/>`;
    if (hasArt(dragon)) s += `<image href="${artURL(dragon, true)}" x="-13" y="-12" width="26" height="26" clip-path="url(#lm-face${id})" class="${state === 'done' ? '' : 'lm-sleep'}"/>`;
    s += `<circle r="14.5" fill="none" stroke="#34503a" stroke-width="1.2"/>`;
    s += `<g transform="translate(11 10)"><circle r="6.5" fill="#34503a" stroke="#fffaf0" stroke-width="1.4"/><text y="3" text-anchor="middle" class="lm-num">${id}</text></g>`;
    // name only the places you can go next and the last place you saved, so labels never pile up
    if (state === 'open' || id === order[order.length - 1]) s += `<text y="${labelDy(id)}" x="${labelDx(id)}" text-anchor="${labelAnchor(id)}" class="lm-label">${PLACES[id].name}</text>`;
    s += `</g>`;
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
