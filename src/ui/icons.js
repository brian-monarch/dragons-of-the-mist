import { ICON_MANIFEST } from './icon-manifest.js';
// Inline SVG icons. Chunky, rounded, friendly.
const s = (body, vb = '0 0 48 48') => `<svg viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${body}</svg>`;

export const ICON = {
  heart: s('<path d="M24 41S6 30 6 17.5C6 11 11 7 16.5 7c3.6 0 6 2 7.5 4.5C25.5 9 27.9 7 31.5 7 37 7 42 11 42 17.5 42 30 24 41 24 41z" fill="#e2506b"/><ellipse cx="15" cy="15" rx="4" ry="2.6" fill="#fff" opacity=".55" transform="rotate(-30 15 15)"/>'),
  fire: s('<path d="M24 44c-9 0-15-6-15-14 0-7 5-11 7-17 1 4 3 6 5 7 0-6 3-11 8-15-1 6 2 9 5 13 3 4 5 7 5 12 0 8-6 14-15 14z" fill="#e0703a"/><path d="M24 44c-5 0-8-3-8-8 0-4 3-6 4-9 1 2 2 3 4 4 0-3 2-6 4-7 0 4 4 6 4 12 0 5-3 8-8 8z" fill="#ffc35a"/>'),
  compass: s('<circle cx="24" cy="24" r="18" fill="#fff" stroke="#34503a" stroke-width="3"/><path d="M24 9l5 15h-10z" fill="#e2506b"/><path d="M24 39l-5-15h10z" fill="#8fb08a"/><circle cx="24" cy="24" r="3" fill="#34503a"/>'),
  map: s('<path d="M6 12l11-4 14 4 11-4v28l-11 4-14-4-11 4z" fill="#f3e5c0" stroke="#a5814a" stroke-width="2.5" stroke-linejoin="round"/><path d="M17 8v28M31 12v28" stroke="#a5814a" stroke-width="2"/><path d="M10 26c4-6 8 2 12-3s8 3 12-2" stroke="#e2506b" stroke-width="2.5" fill="none" stroke-dasharray="3 3"/>'),
  caber: s('<rect x="20" y="4" width="9" height="40" rx="4" fill="#a86b3c" transform="rotate(25 24 24)"/><path d="M8 40c6-4 10-4 16 0" stroke="#34503a" stroke-width="3" fill="none" stroke-linecap="round"/>'),
  rune: s('<circle cx="24" cy="24" r="17" fill="#e8e0f3" stroke="#8a6bb8" stroke-width="3"/><path d="M24 12v24M16 18l16 12M32 18L16 30" stroke="#8a6bb8" stroke-width="3.5" stroke-linecap="round"/>'),
  skim: s('<path d="M4 36c8-3 32-3 40 0" stroke="#3f8fd0" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="14" cy="31" r="2.5" fill="#7cc3e6"/><circle cx="26" cy="28" r="2" fill="#7cc3e6"/><circle cx="36" cy="26" r="1.6" fill="#7cc3e6"/><ellipse cx="40" cy="18" rx="7" ry="3.5" fill="#9aa3a8" stroke="#5c6670" stroke-width="2"/>'),
  snare: s('<path d="M10 40c2-10 8-14 14-16s12-8 12-16" stroke="#5d8f57" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M14 30c-4-2-6-6-5-10M30 20c4 0 8-2 9-6M22 26c2 4 6 6 10 6" stroke="#5d8f57" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="36" cy="10" r="3" fill="#b86bd0"/><circle cx="10" cy="20" r="2.5" fill="#b86bd0"/>'),
  tune: s('<ellipse cx="20" cy="30" rx="11" ry="9" fill="#6b4a8a" stroke="#3d2a50" stroke-width="2"/><path d="M24 22l6-16M29 24l10-12M31 30l12-6" stroke="#2b2018" stroke-width="3" stroke-linecap="round"/><path d="M36 36v-6l6-2v6" stroke="#34503a" stroke-width="2.5" fill="none"/><circle cx="35" cy="37" r="2.5" fill="#34503a"/><circle cx="41" cy="35" r="2.5" fill="#34503a"/>'),
  smash: s('<rect x="21" y="16" width="6" height="28" rx="2" fill="#a86b3c"/><rect x="10" y="6" width="28" height="13" rx="3" fill="#5c6670" stroke="#34404a" stroke-width="2"/><path d="M4 30l5 2M44 30l-5 2M8 22l4 4M40 22l-4 4" stroke="#e0703a" stroke-width="3" stroke-linecap="round"/>'),
  unicorn: s('<path d="M14 40c0-10 3-18 10-22l6-12 2 12c5 3 8 9 8 16" fill="#fff" stroke="#8a6bb8" stroke-width="2.5" stroke-linejoin="round"/><circle cx="27" cy="24" r="2" fill="#34503a"/><path d="M20 20c-3 3-4 8-4 12" stroke="#e8a0c8" stroke-width="3" fill="none"/>'),
  sword: s('<path d="M34 6l8 0 0 8-18 18-8-8z" fill="#dfe6ea" stroke="#6c7b70" stroke-width="2.5" stroke-linejoin="round"/><path d="M12 28l8 8M8 40l8-8" stroke="#a86b3c" stroke-width="5" stroke-linecap="round"/>'),
  star: s('<path d="M24 5l5.5 12 13 1.5-9.7 8.8 2.7 12.9L24 33.6 12.5 40.2l2.7-12.9L5.5 18.5l13-1.5z" fill="#e8b64a" stroke="#c48d1d" stroke-width="2" stroke-linejoin="round"/>'),
  hand: s('<path d="M14 26V12a3 3 0 016 0v10V8a3 3 0 016 0v14V10a3 3 0 016 0v14-8a3 3 0 016 0v14c0 8-6 14-14 14-6 0-9-3-12-7l-6-8a3 3 0 015-3z" fill="#ffd2b0" stroke="#c58e66" stroke-width="2" stroke-linejoin="round"/>'),
  hug: s('<circle cx="17" cy="15" r="6" fill="#ffd2b0"/><circle cx="31" cy="15" r="6" fill="#ffd2b0"/><path d="M6 40c0-9 5-15 11-15 3 0 5 1 7 3 2-2 4-3 7-3 6 0 11 6 11 15z" fill="#8fb08a"/><path d="M24 31c-2-2-5-2-5 1 0 3 5 6 5 6s5-3 5-6c0-3-3-3-5-1z" fill="#e2506b"/>'),
  check: s('<circle cx="24" cy="24" r="19" fill="currentColor" opacity=".15"/><path d="M14 25l7 7 13-15" stroke="currentColor" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'),
  undo: s('<path d="M18 12L8 20l10 8" stroke="currentColor" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M9 20h18a11 11 0 010 22h-6" stroke="currentColor" stroke-width="4" fill="none" stroke-linecap="round"/>'),
  save: s('<path d="M24 6v22M15 20l9 9 9-9" stroke="#5d8159" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 30v8a4 4 0 004 4h24a4 4 0 004-4v-8" stroke="#34503a" stroke-width="5" fill="none" stroke-linecap="round"/>'),
  menu: s('<path d="M10 15h28M10 24h28M10 33h28" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>'),
  owl: s('<ellipse cx="24" cy="27" rx="15" ry="16" fill="#a5814a"/><circle cx="18" cy="22" r="6" fill="#fff"/><circle cx="30" cy="22" r="6" fill="#fff"/><circle cx="18" cy="22" r="3" fill="#2c3a30"/><circle cx="30" cy="22" r="3" fill="#2c3a30"/><path d="M22 28l2 4 2-4z" fill="#e8b64a"/><path d="M10 12l6 6M38 12l-6 6" stroke="#a5814a" stroke-width="4" stroke-linecap="round"/>'),
  egg: s('<ellipse cx="24" cy="26" rx="13" ry="17" fill="#f6ead0" stroke="#c9a26a" stroke-width="2.5"/><circle cx="19" cy="20" r="3" fill="#e0703a"/><circle cx="29" cy="28" r="4" fill="#e0703a"/><circle cx="21" cy="34" r="2.4" fill="#e0703a"/>'),
  dragon: s('<path d="M10 34c0-10 6-18 15-18 6 0 10 4 10 9 0 3-2 5-5 5 3 1 4 4 3 7-2 5-8 6-14 5-6-1-9-4-9-8z" fill="#e0703a"/><path d="M18 18l-6-8 10 4zM27 16l2-9 4 9z" fill="#c4542a"/><circle cx="29" cy="23" r="3.2" fill="#fff"/><circle cx="29.8" cy="23" r="1.8" fill="#2c3a30"/><path d="M35 30c3 0 5 1 7 3" stroke="#ffc35a" stroke-width="3" stroke-linecap="round"/>'),
  mist: s('<path d="M8 20c2-6 10-8 14-4 3-5 12-5 15 1 5 0 7 5 4 8H9c-4 0-4-4-1-5z" fill="#c3cbd2"/><path d="M6 32h30M12 39h28" stroke="#c3cbd2" stroke-width="4" stroke-linecap="round"/>'),
  shield: s('<path d="M24 5l16 6v12c0 11-7 18-16 21C15 41 8 34 8 23V11z" fill="#8fb08a" stroke="#34503a" stroke-width="2.5" stroke-linejoin="round"/><path d="M24 12v26M14 22h20" stroke="#fff" stroke-width="3"/>'),
  sound: s('<path d="M8 19h8l10-8v26l-10-8H8z" fill="currentColor"/><path d="M32 17c3 4 3 10 0 14M36 13c5 6 5 16 0 22" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round"/>'),
  medalGold: s('<path d="M16 4h16l-4 14h-8z" fill="#4f86a8"/><circle cx="24" cy="30" r="14" fill="#e8b64a" stroke="#c48d1d" stroke-width="3"/><path d="M24 21l3 6 6 .8-4.5 4.2 1.2 6.4L24 35.4l-5.7 3 1.2-6.4L15 27.8l6-.8z" fill="#fff6d8"/>'),
  medalSilver: s('<path d="M16 4h16l-4 14h-8z" fill="#8a6bb8"/><circle cx="24" cy="30" r="14" fill="#cfd6dc" stroke="#9aa5ae" stroke-width="3"/><path d="M24 21l3 6 6 .8-4.5 4.2 1.2 6.4L24 35.4l-5.7 3 1.2-6.4L15 27.8l6-.8z" fill="#fff"/>'),
  haggis: s('<path d="M10 36c-2-10 5-20 14-20s16 10 14 20z" fill="#8a5a32"/><path d="M12 22l-3-4 5 2M18 17l-1-5 4 4M30 17l1-5 2 5M36 22l3-4-1 5" stroke="#6b4226" stroke-width="3" stroke-linecap="round"/><ellipse cx="24" cy="31" rx="7" ry="5" fill="#d9b98a"/><circle cx="19" cy="25" r="4" fill="#fff"/><circle cx="29" cy="25" r="4" fill="#fff"/><circle cx="19.6" cy="25.4" r="2" fill="#1e1a16"/><circle cx="29.6" cy="25.4" r="2" fill="#1e1a16"/><ellipse cx="25" cy="14" rx="9" ry="3" fill="#2f6f4a"/><circle cx="26" cy="11" r="2.5" fill="#c0392b"/><path d="M14 36v5M20 36v6M28 36v6M34 36v5" stroke="#6b4226" stroke-width="3" stroke-linecap="round"/>'),
  villager: s('<circle cx="24" cy="15" r="8" fill="#ffd2b0"/><path d="M11 42c0-10 6-17 13-17s13 7 13 17z" fill="#4f86a8"/><circle cx="21" cy="14" r="1.6" fill="#2c3a30"/><circle cx="27" cy="14" r="1.6" fill="#2c3a30"/><path d="M15 9c3-4 15-4 18 0" stroke="#a5814a" stroke-width="4" fill="none" stroke-linecap="round"/>'),
  knot: s('<path d="M8 24c6-10 12 10 16 0s10 10 16 0" stroke="#b08a5a" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="24" cy="24" r="6" fill="#c9a26a" stroke="#a5814a" stroke-width="2.5"/>'),
  boat: s('<path d="M6 30h36l-6 10H12z" fill="#a86b3c"/><path d="M24 6v24" stroke="#7a5230" stroke-width="3"/><path d="M26 8l12 18H26z" fill="#fffaf0" stroke="#c9a26a" stroke-width="2"/><path d="M4 43c6 3 10-3 16 0s10-3 16 0 8 0 8 0" stroke="#7fb0cf" stroke-width="3" fill="none" stroke-linecap="round"/>'),
  noise: s('<path d="M10 19h7l9-7v24l-9-7h-7z" fill="#8a6bb8"/><path d="M31 18c2 3 2 9 0 12M35 14c4 5 4 15 0 20" stroke="#8a6bb8" stroke-width="3" fill="none" stroke-linecap="round"/>'),
  bridge: s('<path d="M4 30c8-14 32-14 40 0" stroke="#a86b3c" stroke-width="5" fill="none"/><path d="M4 30h40" stroke="#7a5230" stroke-width="4"/><path d="M12 25v5M24 21v9M36 25v5" stroke="#7a5230" stroke-width="3"/><path d="M4 38c6 3 10-3 16 0s10-3 16 0 8 0 8 0" stroke="#7fb0cf" stroke-width="3" fill="none" stroke-linecap="round"/>'),
  troll: s('<circle cx="24" cy="26" r="15" fill="#7d9a5a"/><ellipse cx="24" cy="29" rx="5" ry="4" fill="#6a8549"/><circle cx="18" cy="22" r="3" fill="#fff"/><circle cx="30" cy="22" r="3" fill="#fff"/><circle cx="18" cy="22.5" r="1.5" fill="#2c3a30"/><circle cx="30" cy="22.5" r="1.5" fill="#2c3a30"/><path d="M20 8l2 5M26 7l0 6M31 8l-2 5" stroke="#5a6b3a" stroke-width="3" stroke-linecap="round"/>'),
  coin: s('<circle cx="24" cy="24" r="17" fill="#e8b64a" stroke="#c48d1d" stroke-width="3"/><circle cx="24" cy="24" r="11" fill="none" stroke="#fff6d8" stroke-width="2.5"/><ellipse cx="18" cy="17" rx="4" ry="2.4" fill="#fff6d8" opacity=".7" transform="rotate(-30 18 17)"/>'),
  card: s('<rect x="10" y="6" width="28" height="36" rx="5" fill="#e8e0f3" stroke="#8a6bb8" stroke-width="3"/><path d="M18 28c0-6 3-10 8-10 3 0 5 2 5 4 0 2-1 3-3 3 2 1 2 2 2 4-1 2-4 3-7 2-3 0-5-1-5-3z" fill="#e0703a"/>'),
  pebble: s('<ellipse cx="24" cy="28" rx="16" ry="11" fill="#9aa5ae" stroke="#6c7b70" stroke-width="2.5"/><ellipse cx="19" cy="24" rx="5" ry="2.5" fill="#fff" opacity=".5"/>'),
  whistle: s('<rect x="6" y="18" width="26" height="14" rx="7" fill="#e8b64a" stroke="#c48d1d" stroke-width="2.5"/><circle cx="32" cy="25" r="9" fill="#e8b64a" stroke="#c48d1d" stroke-width="2.5"/><rect x="12" y="15" width="8" height="5" fill="#2c3a30"/>'),
  badge: s('<path d="M24 4l17 7v12c0 10-7 18-17 21C14 41 7 33 7 23V11z" fill="#9c3b3b" stroke="#6a2626" stroke-width="2.5"/><path d="M7 20h34M7 28h34M18 11v30M30 11v30" stroke="#3f7d4e" stroke-width="2.5" opacity=".7"/><circle cx="24" cy="24" r="7" fill="#e8b64a"/>'),
  medalBronze: s('<path d="M16 4h16l-4 14h-8z" fill="#5d8159"/><circle cx="24" cy="30" r="14" fill="#d9a066" stroke="#a86b3c" stroke-width="3"/><path d="M24 21l3 6 6 .8-4.5 4.2 1.2 6.4L24 35.4l-5.7 3 1.2-6.4L15 27.8l6-.8z" fill="#fbe3d6"/>'),
  el_fire: s('<path d="M24 44c-9 0-15-6-15-14 0-7 5-11 7-17 1 4 3 6 5 7 0-6 3-11 8-15-1 6 2 9 5 13 3 4 5 7 5 12 0 8-6 14-15 14z" fill="#e0703a"/><path d="M24 44c-5 0-8-3-8-8 0-4 3-6 4-9 1 2 2 3 4 4 0-3 2-6 4-7 0 4 4 6 4 12 0 5-3 8-8 8z" fill="#ffc35a"/>'),
  el_water: s('<path d="M24 5C18 15 10 23 10 31a14 14 0 0028 0c0-8-8-16-14-26z" fill="#3f8fd0"/><ellipse cx="18" cy="31" rx="3" ry="5" fill="#fff" opacity=".55"/>'),
  el_earth: s('<path d="M4 40l13-22 7 9 6-13 14 26z" fill="#a0703c"/><path d="M17 18l4 7-4-2-3 4zM30 14l4 7-4-1-2 3z" fill="#fff" opacity=".7"/><circle cx="12" cy="39" r="3" fill="#7a5230"/>'),
  el_wind: s('<path d="M6 18h22a6 6 0 10-6-6M6 26h30a6 6 0 11-6 6M6 34h14" stroke="#6f93a8" stroke-width="4.5" fill="none" stroke-linecap="round"/>'),
  el_ice: s('<g stroke="#5fb4e0" stroke-width="4" stroke-linecap="round"><path d="M24 4v40M7 14l34 20M7 34l34-20"/><path d="M19 8l5 5 5-5M19 40l5-5 5 5" fill="none"/></g>'),
  die_star: s('<rect x="4" y="4" width="40" height="40" rx="10" fill="#fff" stroke="#c48d1d" stroke-width="3"/><path d="M24 10l4.2 9 9.8 1.1-7.3 6.6 2 9.7L24 31.5l-8.7 4.9 2-9.7-7.3-6.6 9.8-1.1z" fill="#e8b64a"/>'),
  die_blank: s('<rect x="4" y="4" width="40" height="40" rx="10" fill="#fff" stroke="#c6d8c1" stroke-width="3"/><circle cx="24" cy="24" r="4" fill="#dfe9dc"/>'),
  boot: s('<path d="M14 6h12v20l12 6c3 2 4 4 4 8v2H8V30l6-4z" fill="#a86b3c"/><path d="M8 40h34" stroke="#7a5230" stroke-width="4" stroke-linecap="round"/>'),
  bonk: s('<path d="M30 6l12 12-20 20-12-12z" fill="#dfe6ea" stroke="#6c7b70" stroke-width="2.5" stroke-linejoin="round"/><path d="M8 40l8-8" stroke="#a86b3c" stroke-width="6" stroke-linecap="round"/>'),
  rest: s('<path d="M8 34c0-8 7-14 16-14s16 6 16 14z" fill="#8fb08a"/><path d="M6 34h36v4H6z" fill="#5d8159"/><text x="32" y="16" font-size="12" font-weight="900" fill="#4f86a8">z</text><text x="38" y="9" font-size="9" font-weight="900" fill="#4f86a8">z</text>'),
  wind: s('<path d="M6 18h22a6 6 0 10-6-6M6 26h30a6 6 0 11-6 6M6 34h14" stroke="#6f93a8" stroke-width="4.5" fill="none" stroke-linecap="round"/>'),
  campfire: s('<path d="M10 40l28-8M10 32l28 8" stroke="#a86b3c" stroke-width="5" stroke-linecap="round"/><path d="M24 34c-6 0-9-4-9-8 0-5 4-7 5-11 2 3 3 4 4 4 0-3 2-7 5-9 0 5 4 8 4 14 0 6-4 10-9 10z" fill="#e0703a"/>'),
};

export function heroFace(color, accent = '#ffd2b0') {
  return s(`<circle cx="24" cy="28" r="17" fill="${color}"/><circle cx="24" cy="21" r="13" fill="${accent}"/><circle cx="19" cy="21" r="3.4" fill="#fff"/><circle cx="29" cy="21" r="3.4" fill="#fff"/><circle cx="19.6" cy="21.5" r="2" fill="#2c3a30"/><circle cx="29.6" cy="21.5" r="2" fill="#2c3a30"/><path d="M20 27c2 2 6 2 8 0" stroke="#2c3a30" stroke-width="2" fill="none" stroke-linecap="round"/>`);
}

// Painted icons (assets/icons/painted, made with tools/art/icons.mjs) replace the drawn ones as they arrive.
// They stay inside the same 48×48 <svg>, so every place that sizes an icon sizes the painted one too.
export const paintedIconURL = (id) => ICON_MANIFEST[id] ? new URL(`../../assets/icons/painted/${id}.webp?v=${ICON_MANIFEST[id]}`, import.meta.url).href : null;
// painted icons with no drawn version (treasures) are added too
for (const id of Object.keys(ICON_MANIFEST)) if (id.startsWith('icon-') && !(id.slice(5) in ICON)) ICON[id.slice(5)] = '';
for (const k of Object.keys(ICON)) {
  const url = paintedIconURL(`icon-${k}`);
  if (url) ICON[k] = s(`<image href="${url}" x="0" y="0" width="48" height="48" preserveAspectRatio="xMidYMid meet"/>`);
}

// The dragon die: face 1 = star, 2 = double star, 0 = spark (purple, fills Ember's meter). el colours the die;
// kind: 'gold' (or true) = a GOLD die for the right element (a second double star where a spark was), 'black' = a BLACK
// die for the wrong element (a spark where its double star was). face null = a blank die still tumbling.
const DIE_COL = { fire: '#e0703a', water: '#3f8fd0', earth: '#a0703c', wind: '#8fa9bb', ice: '#5fb2dc' };
function starPath(x, y, r) {
  let p = '';
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; p += (i ? 'L' : 'M') + (x + rr * Math.cos(a)).toFixed(1) + ' ' + (y + rr * Math.sin(a)).toFixed(1); }
  return `<path d="${p}Z" fill="#fff" stroke="rgba(0,0,0,.18)" stroke-width="1.2" stroke-linejoin="round"/>`;
}
// An ember spark: a little flame with two flecks of fire jumping off it (what fills Ember's meter).
export function sparkGlyph(x, y, r) {
  const t = `transform="translate(${x} ${y}) scale(${r})"`;
  const fleck = (fx, fy, s) => `<path d="M${fx} ${fy - s}L${fx + s * .35} ${fy - s * .35}L${fx + s} ${fy}L${fx + s * .35} ${fy + s * .35}L${fx} ${fy + s}L${fx - s * .35} ${fy + s * .35}L${fx - s} ${fy}L${fx - s * .35} ${fy - s * .35}Z" fill="#ffe27a"/>`;
  return `<g ${t}><path d="M0 -1C.25 -.55 .75 -.35 .72 .25C.68 .72 .36 .95 0 .95C-.36 .95 -.72 .72 -.72 .25C-.72 -.12 -.46 -.3 -.36 -.58C-.24 -.32 -.14 -.22 -.08 -.16C-.02 -.5 -.1 -.76 0 -1Z" fill="#ff9a2a" stroke="#fff3c4" stroke-width=".09" stroke-linejoin="round"/>`
    + `<path d="M.02 -.32C.22 -.08 .42 .16 .4 .46C.38 .72 .21 .84 0 .84C-.21 .84 -.4 .72 -.4 .46C-.4 .2 -.16 .04 .02 -.32Z" fill="#ffe27a"/>`
    + `<ellipse cx="0" cy=".58" rx=".17" ry=".2" fill="#fffbe6"/>`
    + fleck(.78, -.78, .2) + fleck(-.84, -.5, .14) + '</g>';
}
export function dragonDie(face, el = 'fire', kind = false) {
  const gold = kind === true || kind === 'gold' || kind === 'g', black = kind === 'black' || kind === 'b';
  const plus = gold;
  const col = gold ? '#e2a91f' : black ? '#2b2733' : (DIE_COL[el] || DIE_COL.fire);
  let g = '';
  if (face === 1) g = starPath(30, 31, 15);
  else if (face === 2) g = starPath(21, 23, 10.5) + starPath(39, 39, 10.5);
  else if (face === 0) g = `<circle cx="30" cy="30" r="19" fill="#5a2418"/>` + sparkGlyph(30, 31, 14);
  return `<svg viewBox="0 0 60 60" aria-hidden="true"><rect x="3" y="5" width="54" height="54" rx="13" fill="rgba(0,0,0,.28)"/><rect x="3" y="2" width="54" height="54" rx="13" fill="${col}"/><rect x="7" y="5" width="46" height="20" rx="9" fill="#fff" opacity="${gold ? '.32' : '.16'}"/>${plus ? '<rect x="4" y="3" width="52" height="52" rx="12" fill="none" stroke="#fff1b8" stroke-width="3"/>' : black ? `<rect x="4.5" y="3.5" width="51" height="51" rx="12" fill="none" stroke="${DIE_COL[el] || DIE_COL.fire}" stroke-width="3"/>` : ''}${g}</svg>`;
}
// The Mist die: what a Mist creature throws when it bumps a hero. Dark misty violet, so it never looks like a
// hero's dragon die. face 1 = one heart, 2 = two hearts (the hearts it takes), 0 = a puff of mist (a miss).
// blocked = a heart a shield stopped (shown faded). face null = still tumbling.
function heartGlyph(x, y, r) {
  return `<path transform="translate(${x - r} ${y - r}) scale(${r / 18})" d="M18 33S3 24 3 13.5C3 8 7 4.5 11.8 4.5c2.9 0 5 1.6 6.2 3.6 1.2-2 3.3-3.6 6.2-3.6C29 4.5 33 8 33 13.5 33 24 18 33 18 33z" fill="#ff6b86" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/>`;
}
// black: a dragon blackened it (its double claw became a puff of mist)
export function mistDie(face, black = false) {
  let g = '';
  if (face === 1) g = heartGlyph(30, 31, 15);
  else if (face === 2) g = heartGlyph(21, 22, 11) + heartGlyph(39, 40, 11);
  else if (face === 0) g = '<path d="M14 34c1-5 7-7 10-4 2-5 10-5 12 1 5-1 8 4 5 7H16c-4 0-5-3-2-4z" fill="#e9e4f5" opacity=".95"/><path d="M15 44h22M20 22h16" stroke="#e9e4f5" stroke-width="3.2" stroke-linecap="round" opacity=".8"/>';
  return `<svg viewBox="0 0 60 60" aria-hidden="true"><rect x="3" y="5" width="54" height="54" rx="13" fill="rgba(0,0,0,.3)"/><rect x="3" y="2" width="54" height="54" rx="13" fill="${black ? '#1d1a22' : '#56497a'}"/><rect x="3" y="2" width="54" height="26" rx="13" fill="#7a6a9e" opacity=".55"/><path d="M8 14c6-5 14-2 20-6 6 4 16 1 24 6" stroke="#fff" stroke-width="3" fill="none" opacity=".18" stroke-linecap="round"/>${g}</svg>`;
}
export const SPARK_ICON = `<svg viewBox="0 0 30 30" aria-hidden="true"><circle cx="15" cy="15" r="14" fill="#5a2418"/>${sparkGlyph(15, 16, 10)}</svg>`;

// Which of n dice are gold or black, in the same order the rules throw them: the last `gold` are gold, the `black`
// before those are black.
export function diceKinds(n, gold = 0, black = 0) { return Array.from({ length: n }, (_, i) => i >= n - gold ? 'gold' : i >= n - gold - black ? 'black' : ''); }
