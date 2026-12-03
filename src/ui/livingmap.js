// The Living Map: an inline-SVG Scotland with the 12 places. Colour comes back to each place you save.
import { PLACES, ACT_OF, available } from '../engine/campaign.js';

const W = 340, H = 430;
const proj = (lon, lat) => [((lon + 7.6) * 0.545) * 100, (58.8 - lat) * 100];
const path = pts => 'M' + pts.map(([lo, la]) => proj(lo, la).map(n => n.toFixed(1)).join(' ')).join('L') + 'Z';

// Hand-traced, simplified coastline (lon, lat). Good enough for a 6-year-old to recognise Scotland.
const MAINLAND = [
  [-2.0, 55.77], [-2.5, 56.0], [-2.75, 56.06], [-3.2, 55.99], [-3.7, 56.05], [-3.15, 56.12], [-2.6, 56.27], [-2.85, 56.36],
  [-2.95, 56.45], [-2.6, 56.56], [-2.45, 56.72], [-2.2, 56.96], [-2.07, 57.16], [-1.78, 57.5], [-2.0, 57.69], [-2.52, 57.67],
  [-3.28, 57.72], [-3.88, 57.59], [-4.22, 57.49], [-4.0, 57.68], [-3.9, 57.83], [-4.03, 57.9], [-3.65, 58.12], [-3.08, 58.44],
  [-3.03, 58.64], [-3.52, 58.6], [-4.4, 58.55], [-5.0, 58.62], [-5.05, 58.45], [-5.25, 58.15], [-5.16, 57.9], [-5.7, 57.75],
  [-5.85, 57.43], [-5.71, 57.28], [-5.83, 57.0], [-6.2, 56.73], [-5.6, 56.6], [-5.47, 56.41], [-5.6, 55.95], [-5.8, 55.3],
  [-5.55, 55.42], [-5.4, 55.8], [-4.88, 55.93], [-4.87, 55.78], [-4.63, 55.46], [-4.86, 55.24], [-5.05, 54.95], [-4.86, 54.66],
  [-4.4, 54.78], [-4.05, 54.84], [-3.25, 54.98], [-3.05, 55.02], [-2.7, 55.15], [-2.2, 55.45],
];
const SKYE = [[-6.6, 57.62], [-6.15, 57.72], [-5.95, 57.38], [-5.68, 57.26], [-5.98, 57.05], [-6.35, 57.14], [-6.78, 57.42]];
const MULL = [[-6.38, 56.32], [-5.7, 56.35], [-5.82, 56.62], [-6.22, 56.6]];
const ARRAN = [[-5.35, 55.48], [-5.08, 55.52], [-5.12, 55.72], [-5.35, 55.68]];
const ISLAY = [[-6.48, 55.68], [-6.05, 55.65], [-6.1, 55.92], [-6.42, 55.88]];

const VEHICLE = {
  1: { name: 'pony cart', svg: '<g><rect x="-11" y="-9" width="16" height="9" rx="2" fill="#a86b3c"/><circle cx="-7" cy="1" r="4" fill="#5a4636"/><circle cx="2" cy="1" r="4" fill="#5a4636"/><ellipse cx="11" cy="-6" rx="6" ry="4" fill="#c9a26a"/><circle cx="16" cy="-10" r="3" fill="#c9a26a"/></g>' },
  2: { name: 'Dragon Express train', svg: '<g><rect x="-13" y="-11" width="20" height="11" rx="3" fill="#3a3f4a"/><rect x="5" y="-16" width="9" height="16" rx="2" fill="#9c3b3b"/><rect x="-11" y="-17" width="5" height="7" fill="#3a3f4a"/><circle cx="-8" cy="1" r="3.5" fill="#2c3a30"/><circle cx="1" cy="1" r="3.5" fill="#2c3a30"/><circle cx="10" cy="1" r="3.5" fill="#2c3a30"/><circle cx="-9" cy="-22" r="4" fill="#fff" opacity=".8"/></g>' },
  3: { name: 'little red biplane', svg: '<g><ellipse cx="0" cy="-6" rx="13" ry="4" fill="#e2506b"/><rect x="-4" y="-16" width="5" height="20" rx="2" fill="#c4542a"/><rect x="-3" y="-15" width="16" height="3" rx="1.5" fill="#c4542a" transform="rotate(90 -1 -6)" opacity="0"/><path d="M-13 -6l-5-5v10z" fill="#c4542a"/><circle cx="14" cy="-6" r="2.5" fill="#e8b64a"/></g>' },
  4: { name: 'boat', svg: '<g><path d="M-13 -4h26l-5 7h-16z" fill="#a86b3c"/><rect x="-1" y="-20" width="2" height="16" fill="#7a5230"/><path d="M1 -19l10 13h-10z" fill="#fffaf0"/></g>' },
};
export function vehicleFor(toId) { return toId === 7 ? VEHICLE[3] : toId === 12 ? VEHICLE[4] : VEHICLE[ACT_OF[toId]] || VEHICLE[1]; }

export const DIR_LONG = { N: 'North', S: 'South', E: 'East', W: 'West', NE: 'North-East', NW: 'North-West', SE: 'South-East', SW: 'South-West' };

// Under Loch Ness sits right next to Urquhart, so nudge its marker down the loch to keep both tappable.
export function placeXY(id) { if (id === 12) return proj(-4.78, 57.13); const p = PLACES[id]; return proj(p.lon, p.lat); }

// Build the map SVG. progress: campaign progress. opts.highlight: ids to pulse.
export function mapSVG(progress, { highlight = null } = {}) {
  const open = highlight || available(progress);
  const done = progress.done || {};
  const mist = progress.worldMist || 0;
  let s = `<svg class="living-map" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="The Living Map of Scotland">
  <defs>
    <radialGradient id="lm-glow"><stop offset="0" stop-color="#8fd07a" stop-opacity=".95"/><stop offset="1" stop-color="#8fd07a" stop-opacity="0"/></radialGradient>
    <filter id="lm-soft"><feGaussianBlur stdDeviation="6"/></filter>
    <clipPath id="lm-land"><path d="${path(MAINLAND)}"/><path d="${path(SKYE)}"/><path d="${path(MULL)}"/><path d="${path(ARRAN)}"/><path d="${path(ISLAY)}"/></clipPath>
  </defs>
  <rect width="${W}" height="${H}" fill="#cfe1ea"/>
  <g fill="#c9d2cc" stroke="#8a9a8e" stroke-width="1.5" stroke-linejoin="round">
    <path d="${path(MAINLAND)}"/><path d="${path(SKYE)}"/><path d="${path(MULL)}"/><path d="${path(ARRAN)}"/><path d="${path(ISLAY)}"/>
  </g>
  <g clip-path="url(#lm-land)">`;
  // colour returns around saved places
  for (const id of Object.keys(done)) { const [x, y] = placeXY(+id); s += `<circle cx="${x}" cy="${y}" r="58" fill="url(#lm-glow)"/>`; }
  s += `</g>`;
  // lochs
  const [n1x, n1y] = proj(-4.78, 57.12), [n2x, n2y] = proj(-4.22, 57.46);
  s += `<path d="M${n1x} ${n1y}L${n2x} ${n2y}" stroke="#7fb0cf" stroke-width="4" stroke-linecap="round"/>`;
  const [llx, lly] = proj(-4.62, 56.12);
  s += `<ellipse cx="${llx}" cy="${lly}" rx="3" ry="9" fill="#7fb0cf"/>`;
  // drifting mist over the land: thicker with world mist
  s += `<g class="lm-mist" opacity="${0.18 + mist * 0.1}" filter="url(#lm-soft)">`;
  for (let i = 0; i < 9; i++) s += `<ellipse cx="${30 + (i * 73) % 290}" cy="${60 + (i * 47) % 330}" rx="${40 + (i % 3) * 14}" ry="18" fill="#ffffff"/>`;
  s += `</g>`;
  // route between places already visited
  const order = progress.order || [];
  if (order.length > 1) s += `<path d="M${order.map(id => placeXY(id).join(' ')).join('L')}" class="lm-route"/>`;
  // compass
  s += `<g transform="translate(300 50)"><circle r="20" fill="#fffaf0" stroke="#34503a" stroke-width="2"/><path d="M0 -16l5 14h-10z" fill="#e2506b"/><path d="M0 16l-5-14h10z" fill="#8fb08a"/><text y="-23" text-anchor="middle" class="lm-n">N</text></g>`;
  // places
  // draw locked places first and the places you can go to last, so an open place is always on top for a finger
  const rank = id => done[id] ? 1 : open.includes(id) ? 2 : 0;
  const ids = Array.from({ length: 12 }, (_, i) => i + 1).sort((a, b) => rank(a) - rank(b));
  for (const id of ids) {
    const [x, y] = placeXY(id);
    const state = done[id] ? 'done' : open.includes(id) ? 'open' : 'locked';
    const medal = progress.medals?.[id];
    const fill = state === 'done' ? (medal === 'gold' ? '#e8b64a' : medal === 'silver' ? '#cfd6dc' : '#d9a066') : state === 'open' ? '#fffaf0' : '#b8c0ba';
    s += `<g class="lm-place ${state}" data-place="${id}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">`;
    if (state !== 'locked') s += `<circle r="17" fill="transparent"/>`; // big tap target
    if (state === 'open') s += `<circle r="15" class="lm-pulse"/>`;
    s += `<circle r="10" fill="${fill}" stroke="#34503a" stroke-width="2"/><text y="4" text-anchor="middle" class="lm-num">${id}</text>`;
    if (state !== 'locked') s += `<text y="${labelDy(id)}" x="${labelDx(id)}" text-anchor="${labelAnchor(id)}" class="lm-label">${PLACES[id].name}</text>`;
    s += `</g>`;
  }
  s += `<g id="lm-vehicle"></g></svg>`;
  return s;
}

// label placement per place so neighbours don't overlap: [dx, dy, anchor]
const LABEL = { 1: [0, 24, 'middle'], 2: [0, -16, 'middle'], 3: [-14, 4, 'end'], 4: [-14, 4, 'end'], 5: [14, 4, 'start'], 6: [-14, 4, 'end'],
  7: [0, -16, 'middle'], 8: [0, -16, 'middle'], 9: [14, 4, 'start'], 10: [14, 4, 'start'], 11: [-14, -8, 'end'], 12: [0, 24, 'middle'] };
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
