// Inline SVG icons. Chunky, rounded, friendly.
const s = (body, vb = '0 0 48 48') => `<svg viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${body}</svg>`;

export const ICON = {
  heart: s('<path d="M24 41S6 30 6 17.5C6 11 11 7 16.5 7c3.6 0 6 2 7.5 4.5C25.5 9 27.9 7 31.5 7 37 7 42 11 42 17.5 42 30 24 41 24 41z" fill="#e2506b"/><ellipse cx="15" cy="15" rx="4" ry="2.6" fill="#fff" opacity=".55" transform="rotate(-30 15 15)"/>'),
  fire: s('<path d="M24 44c-9 0-15-6-15-14 0-7 5-11 7-17 1 4 3 6 5 7 0-6 3-11 8-15-1 6 2 9 5 13 3 4 5 7 5 12 0 8-6 14-15 14z" fill="#e0703a"/><path d="M24 44c-5 0-8-3-8-8 0-4 3-6 4-9 1 2 2 3 4 4 0-3 2-6 4-7 0 4 4 6 4 12 0 5-3 8-8 8z" fill="#ffc35a"/>'),
  compass: s('<circle cx="24" cy="24" r="18" fill="#fff" stroke="#34503a" stroke-width="3"/><path d="M24 9l5 15h-10z" fill="#e2506b"/><path d="M24 39l-5-15h10z" fill="#8fb08a"/><circle cx="24" cy="24" r="3" fill="#34503a"/>'),
  map: s('<path d="M6 12l11-4 14 4 11-4v28l-11 4-14-4-11 4z" fill="#f3e5c0" stroke="#a5814a" stroke-width="2.5" stroke-linejoin="round"/><path d="M17 8v28M31 12v28" stroke="#a5814a" stroke-width="2"/><path d="M10 26c4-6 8 2 12-3s8 3 12-2" stroke="#e2506b" stroke-width="2.5" fill="none" stroke-dasharray="3 3"/>'),
  caber: s('<rect x="20" y="4" width="9" height="40" rx="4" fill="#a86b3c" transform="rotate(25 24 24)"/><path d="M8 40c6-4 10-4 16 0" stroke="#34503a" stroke-width="3" fill="none" stroke-linecap="round"/>'),
  rune: s('<circle cx="24" cy="24" r="17" fill="#e8e0f3" stroke="#8a6bb8" stroke-width="3"/><path d="M24 12v24M16 18l16 12M32 18L16 30" stroke="#8a6bb8" stroke-width="3.5" stroke-linecap="round"/>'),
  unicorn: s('<path d="M14 40c0-10 3-18 10-22l6-12 2 12c5 3 8 9 8 16" fill="#fff" stroke="#8a6bb8" stroke-width="2.5" stroke-linejoin="round"/><circle cx="27" cy="24" r="2" fill="#34503a"/><path d="M20 20c-3 3-4 8-4 12" stroke="#e8a0c8" stroke-width="3" fill="none"/>'),
  sword: s('<path d="M34 6l8 0 0 8-18 18-8-8z" fill="#dfe6ea" stroke="#6c7b70" stroke-width="2.5" stroke-linejoin="round"/><path d="M12 28l8 8M8 40l8-8" stroke="#a86b3c" stroke-width="5" stroke-linecap="round"/>'),
  star: s('<path d="M24 5l5.5 12 13 1.5-9.7 8.8 2.7 12.9L24 33.6 12.5 40.2l2.7-12.9L5.5 18.5l13-1.5z" fill="#e8b64a" stroke="#c48d1d" stroke-width="2" stroke-linejoin="round"/>'),
  hand: s('<path d="M14 26V12a3 3 0 016 0v10V8a3 3 0 016 0v14V10a3 3 0 016 0v14-8a3 3 0 016 0v14c0 8-6 14-14 14-6 0-9-3-12-7l-6-8a3 3 0 015-3z" fill="#ffd2b0" stroke="#c58e66" stroke-width="2" stroke-linejoin="round"/>'),
  hug: s('<circle cx="17" cy="15" r="6" fill="#ffd2b0"/><circle cx="31" cy="15" r="6" fill="#ffd2b0"/><path d="M6 40c0-9 5-15 11-15 3 0 5 1 7 3 2-2 4-3 7-3 6 0 11 6 11 15z" fill="#8fb08a"/><path d="M24 31c-2-2-5-2-5 1 0 3 5 6 5 6s5-3 5-6c0-3-3-3-5-1z" fill="#e2506b"/>'),
  check: s('<circle cx="24" cy="24" r="19" fill="currentColor" opacity=".15"/><path d="M14 25l7 7 13-15" stroke="currentColor" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'),
  undo: s('<path d="M18 12L8 20l10 8" stroke="currentColor" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M9 20h18a11 11 0 010 22h-6" stroke="currentColor" stroke-width="4" fill="none" stroke-linecap="round"/>'),
  menu: s('<path d="M10 15h28M10 24h28M10 33h28" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>'),
  owl: s('<ellipse cx="24" cy="27" rx="15" ry="16" fill="#a5814a"/><circle cx="18" cy="22" r="6" fill="#fff"/><circle cx="30" cy="22" r="6" fill="#fff"/><circle cx="18" cy="22" r="3" fill="#2c3a30"/><circle cx="30" cy="22" r="3" fill="#2c3a30"/><path d="M22 28l2 4 2-4z" fill="#e8b64a"/><path d="M10 12l6 6M38 12l-6 6" stroke="#a5814a" stroke-width="4" stroke-linecap="round"/>'),
  egg: s('<ellipse cx="24" cy="26" rx="13" ry="17" fill="#f6ead0" stroke="#c9a26a" stroke-width="2.5"/><circle cx="19" cy="20" r="3" fill="#e0703a"/><circle cx="29" cy="28" r="4" fill="#e0703a"/><circle cx="21" cy="34" r="2.4" fill="#e0703a"/>'),
  dragon: s('<path d="M10 34c0-10 6-18 15-18 6 0 10 4 10 9 0 3-2 5-5 5 3 1 4 4 3 7-2 5-8 6-14 5-6-1-9-4-9-8z" fill="#e0703a"/><path d="M18 18l-6-8 10 4zM27 16l2-9 4 9z" fill="#c4542a"/><circle cx="29" cy="23" r="3.2" fill="#fff"/><circle cx="29.8" cy="23" r="1.8" fill="#2c3a30"/><path d="M35 30c3 0 5 1 7 3" stroke="#ffc35a" stroke-width="3" stroke-linecap="round"/>'),
  mist: s('<path d="M8 20c2-6 10-8 14-4 3-5 12-5 15 1 5 0 7 5 4 8H9c-4 0-4-4-1-5z" fill="#c3cbd2"/><path d="M6 32h30M12 39h28" stroke="#c3cbd2" stroke-width="4" stroke-linecap="round"/>'),
  shield: s('<path d="M24 5l16 6v12c0 11-7 18-16 21C15 41 8 34 8 23V11z" fill="#8fb08a" stroke="#34503a" stroke-width="2.5" stroke-linejoin="round"/><path d="M24 12v26M14 22h20" stroke="#fff" stroke-width="3"/>'),
  sound: s('<path d="M8 19h8l10-8v26l-10-8H8z" fill="currentColor"/><path d="M32 17c3 4 3 10 0 14M36 13c5 6 5 16 0 22" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round"/>'),
  medalGold: s('<path d="M16 4h16l-4 14h-8z" fill="#4f86a8"/><circle cx="24" cy="30" r="14" fill="#e8b64a" stroke="#c48d1d" stroke-width="3"/><path d="M24 21l3 6 6 .8-4.5 4.2 1.2 6.4L24 35.4l-5.7 3 1.2-6.4L15 27.8l6-.8z" fill="#fff6d8"/>'),
  medalSilver: s('<path d="M16 4h16l-4 14h-8z" fill="#8a6bb8"/><circle cx="24" cy="30" r="14" fill="#cfd6dc" stroke="#9aa5ae" stroke-width="3"/><path d="M24 21l3 6 6 .8-4.5 4.2 1.2 6.4L24 35.4l-5.7 3 1.2-6.4L15 27.8l6-.8z" fill="#fff"/>'),
  campfire: s('<path d="M10 40l28-8M10 32l28 8" stroke="#a86b3c" stroke-width="5" stroke-linecap="round"/><path d="M24 34c-6 0-9-4-9-8 0-5 4-7 5-11 2 3 3 4 4 4 0-3 2-7 5-9 0 5 4 8 4 14 0 6-4 10-9 10z" fill="#e0703a"/>'),
};

export function heroFace(color, accent = '#ffd2b0') {
  return s(`<circle cx="24" cy="28" r="17" fill="${color}"/><circle cx="24" cy="21" r="13" fill="${accent}"/><circle cx="19" cy="21" r="3.4" fill="#fff"/><circle cx="29" cy="21" r="3.4" fill="#fff"/><circle cx="19.6" cy="21.5" r="2" fill="#2c3a30"/><circle cx="29.6" cy="21.5" r="2" fill="#2c3a30"/><path d="M20 27c2 2 6 2 8 0" stroke="#2c3a30" stroke-width="2" fill="none" stroke-linecap="round"/>`);
}
