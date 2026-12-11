// Pages off the title menu: the Characters gallery (tap one for its card) and the How to Play guide (all about the dice).
import { HEROES, FOES, ELEMENT_INFO, DRAGON_CARDS, SCENARIOS, SPARKS_FULL, ROAR_HEARTS, GOLD_GOOD, BLACK_BAD, DICE_CAP, DIE_FACES, GOLD_FACES } from '../engine/index.js';
import { heroCardHTML, foeCardHTML, elementRows, elementWheelSVG } from './cards.js';
import { ICON, dragonDie, mistDie, SPARK_ICON } from './icons.js';
import { hasArt, artURL, cardArtHTML } from './art.js';
import { CAST, CAST_GROUPS } from './cast.js';
import { heroCardSay } from './script.js';
import { HAND } from './coach.js';

const KIND_LABEL = { hero: 'Hero', dragon: 'Dragon', friend: 'Friend', foe: 'Mist creature' };

export function castName(c) {
  if (c.kind === 'hero') return HEROES[c.id].names[0];
  return c.name || FOES[c.id]?.name || c.id;
}
function castEl(c) {
  if (c.kind === 'hero') return HEROES[c.id].main;
  return c.el || FOES[c.id]?.el || 'earth';
}
function scenarioLabel(n) {
  if (n === 12) return { n, name: 'The Finale', soon: true };
  const sc = SCENARIOS[n];
  return { n, name: sc ? sc.name : 'Coming soon', soon: !sc };
}

// Small numbers under each picture: which adventures they are in.
function nums(c) {
  if (c.in === 'all') return '<span class="cast-n all">All</span>';
  return c.in.map(n => `<span class="cast-n">${n === 12 ? 'Finale' : n}</span>`).join('');
}

// Has the family met this character yet? Heroes and Ember always; anyone else once you have played
// (won, or tried) one of their adventures, or are playing it now.
export function castMet(c, progress, playing = null) {
  if (c.in === 'all') return true;
  return c.in.some(n => n === playing || progress?.done?.[n] || progress?.retreats?.[n]);
}
// Where you first meet a character, for the "?" tiles.
export function castIntro(c) {
  const n = Math.min(...c.in);
  return n === 12 ? 'Finale' : `Scenario ${n}`;
}
// what the narrator reads when a card on the Characters page opens (the same words the card shows)
export function castCardSay(c, isFreed = false) {
  if (c.kind === 'hero') return heroCardSay(c.id, castName(c));
  let say = `${castName(c)}.${c.blurb ? ' ' + c.blurb : ''}`;
  if (isFreed && c.freed) say += ` Freed! ${c.freed.name}. ${c.freed.blurb}`;
  return say;
}
export function castIntroSay(c) {
  const n = Math.min(...c.in);
  return n === 12 ? 'You will meet them in the Finale!' : `You will meet them in Scenario ${n}, ${SCENARIOS[n]?.name || ''}!`;
}

// The card for someone you haven't met: just their glowing silhouette and where they turn up.
export function castLockedHTML(id) {
  const c = CAST.find(x => x.id === id);
  const sil = hasArt(c.id) ? `<img src="${artURL(c.id)}" alt="">` : '';
  return `<div class="fcard locked-card" style="--el:#8a6bb8">
    <div class="hcard-top"><div class="hcard-title"><b>???</b><small>Not met yet</small></div></div>
    <div class="locked-sil">${sil}<span class="cast-q">?</span></div>
    <p class="cast-blurb">${castIntroSay(c)}</p>
  </div>`;
}

// Has the Mist let go of this foe yet? (the adventure that frees them is won)
export function castFreed(c, progress) {
  return !!(c.freed && progress?.done?.[c.freed.after]);
}

export function castGalleryHTML(met = () => true, freed = () => false) {
  return CAST_GROUPS.map(g => {
    const list = CAST.filter(c => c.kind === g.id);
    if (!list.length) return '';
    return `<h3>${g.name}</h3><div class="cast-grid">${list.map(c => {
      if (!met(c)) {
        const sil = hasArt(c.id) ? `<img src="${artURL(c.id)}" alt="" loading="lazy" decoding="async">` : '';
        return `<button class="cast-tile locked" data-cast="${c.id}" data-locked="1"><span class="cast-pic">${sil}<span class="cast-q">?</span></span><b>???</b><span class="cast-ns"><span class="cast-n meet">${castIntro(c)}</span></span></button>`;
      }
      const img = id => `<img src="${artURL(id)}" alt="" loading="lazy" decoding="async">`;
      if (freed(c) && hasArt(c.freed.art)) { // freed from the Mist: their real self, with the misty one tucked in the corner
        const mini = hasArt(c.id) ? `<span class="cast-mini">${img(c.id)}</span>` : '';
        return `<button class="cast-tile freed" data-cast="${c.id}" style="--el:${ELEMENT_INFO[castEl(c)].color}"><span class="cast-pic">${img(c.freed.art)}${mini}</span><b>${c.freed.name}</b><span class="cast-ns"><span class="cast-n freed-n">Freed!</span></span></button>`;
      }
      const pic = hasArt(c.id) ? img(c.id) : `<span class="cast-noart">${ICON.mist}</span>`;
      return `<button class="cast-tile" data-cast="${c.id}" style="--el:${ELEMENT_INFO[castEl(c)].color}"><span class="cast-pic">${pic}</span><b>${castName(c)}</b><span class="cast-ns">${nums(c)}</span></button>`;
    }).join('')}</div>`;
  }).join('');
}

function appearsHTML(c) {
  const rows = c.in === 'all'
    ? '<li><b>Every adventure, from start to finish</b></li>'
    : c.in.map(scenarioLabel).map(s => `<li><span class="ap-n">${s.n === 12 ? '12' : s.n}</span>${s.name}${s.soon ? ' <small>(coming soon)</small>' : ''}</li>`).join('');
  return `<div class="appears"><b>Adventures</b><ul>${rows}</ul></div>`;
}

// The card for one character, the same card the game shows during play.
function freedHTML(c) {
  const pic = hasArt(c.freed.art) ? `<img src="${artURL(c.freed.art)}" alt="">` : '';
  return `<div class="freed-box">${pic}<div><b>Freed! ${c.freed.name}</b><small>${c.freed.blurb}</small></div></div>`;
}

export function castCardHTML(id, isFreed = false) {
  const c = CAST.find(x => x.id === id);
  if (!c) return '';
  const foot = (isFreed && c.freed ? freedHTML(c) : '') + appearsHTML(c);
  if (c.kind === 'hero') return heroCardHTML(c.id, { footer: foot });
  if (c.kind === 'foe') {
    const d = FOES[c.id];
    const f = { type: c.id, el: d.el, hp: d.hp, maxHp: d.hp, dice: d.dice, move: d.move };
    return foeCardHTML(f, { footer: (c.blurb ? `<p class="cast-blurb">${c.blurb}</p>` : '') + foot });
  }
  const info = ELEMENT_INFO[castEl(c)];
  const card = DRAGON_CARDS[c.id];
  return `<div class="fcard" style="--el:${info.color}">
    <div class="hcard-top"><span class="hcard-el">${ICON['el_' + castEl(c)]}</span><div class="hcard-title"><b>${castName(c)}</b><small>${KIND_LABEL[c.kind]}</small></div></div>
    ${cardArtHTML(c.id, castName(c))}
    <p class="cast-blurb">${c.blurb || ''}</p>
    ${card ? `<div class="fcard-next"><span class="pico">${ICON.card}</span><div><b>Dragon Card: ${card.name}</b><small>${card.help}</small></div></div>` : ''}
    ${foot}
  </div>`;
}

// ---------------------------------------------------------------- How to Play
const dice = (faces, el = 'fire', plus = 0, black = 0) => faces.map((f, i) => { const k = i >= faces.length - plus ? 'gold' : i >= faces.length - plus - black ? 'black' : ''; return `<i class="hdie${k === 'gold' ? ' plus' : ''}">${dragonDie(f, el, k)}</i>`; }).join('');

// How to Play = the practice game's six beats, as six small pictures: same order, same words.
// One idea per page, a picture first, one short caption and one short narrated line.
const mbArt = id => hasArt(id) ? `<img src="${artURL(id)}" alt="" decoding="async">` : '';
const mbHand = (dir = 'down') => `<span class="mb-hand ${dir}">${HAND}</span>`;
const FEET = `<svg viewBox="0 0 48 48" aria-hidden="true"><g fill="#6c5a8a" opacity=".75"><ellipse cx="17" cy="30" rx="5" ry="7" transform="rotate(-12 17 30)"/><ellipse cx="31" cy="18" rx="5" ry="7" transform="rotate(-12 31 18)"/></g></svg>`;
// one row of board squares; each cell: '' (grass), or { art, cls, html }
function miniBoard(cells) {
  return `<div class="mboard" style="--n:${cells.length}">${cells.map(c => {
    const o = typeof c === 'string' ? { cls: c } : c;
    return `<i class="mb-t ${o.cls || ''}">${o.art ? mbArt(o.art) : ''}${o.html || ''}</i>`;
  }).join('')}</div>`;
}
const cap = t => `<p class="ht-cap big">${t}</p>`;
const mockBtn = (cls, icon, label, hand = false) => `<div class="ht-btn"><span class="act ${cls}">${icon}<span>${label}</span></span>${hand ? mbHand('up') : ''}</div>`;

export const HOWTO_PAGES = [
  {
    title: 'Tap to walk!',
    say: 'Tap a glowing square to walk.',
    html: () => miniBoard([{ art: 'rory' }, { cls: 'glow', html: mbHand() }, '', { art: 'prop_tree' }]) + cap('Tap a glowing square.'),
  },
  {
    title: 'Bonk it!',
    say: 'Tap a Mist creature, then throw! Stars take hearts.',
    html: () => miniBoard([{ art: 'rory' }, { art: 'mistwalker', html: mbHand() }, '', '']) + cap('Tap it, then throw!')
      + `<div class="ht-row" id="ht-try-row">${dice([1, 0, 2], 'fire', 0)}</div>
      <p class="ht-key1"><i class="hdie sm">${dragonDie(1, 'fire')}</i> = 1 ${ICON.heart} off</p>
      <button class="btn primary ht-throw" id="ht-throw">Throw!</button>`,
  },
  {
    title: "Grown-up's turn",
    say: 'Grown-up, walk onto the chest. Then tap Done.',
    html: () => miniBoard([{ art: 'hamish' }, { art: 'prop_chest', cls: 'glow', html: mbHand() }, '', ''])
      + cap('Open the chest. Tap Done!') + mockBtn('go', ICON.check, 'Done', true),
  },
  {
    title: "Mist creatures' turn",
    say: 'Footprints show where it walks. Bump! One heart.',
    html: () => miniBoard([{ art: 'rory', html: `<b class="mb-ouch">-1 ${ICON.heart}</b>` }, { cls: 'feet', html: FEET }, { cls: 'feet', html: FEET }, { art: 'mistwalker' }])
      + cap('Watch them walk.') + `<p class="ht-cap">Bump! One heart.</p>`,
  },
  {
    title: 'Tap the card!',
    say: 'Dragons give you magic cards. Tap it!',
    html: () => mockBtn('team', ICON.card, 'Dragon Card', true) + cap('Dragons give magic cards.')
      + `<div class="ht-row">${dice([2], 'fire', 1)}</div><p class="ht-cap">Ember makes a gold die!</p>`,
  },
  {
    title: 'Walk to gold!',
    say: 'Goals done! The gold square wins. Go!',
    html: () => miniBoard([{ art: 'rory' }, '', { cls: 'gold', html: mbHand() }, '']) + cap('Goals done? Walk to gold!'),
  },
];

// A pretend throw for the guide (only the UI rolls here, so plain Math.random is fine).
export function demoThrow() {
  const faces = Array.from({ length: 3 }, () => DIE_FACES[Math.floor(Math.random() * 6)]);
  const hearts = faces.reduce((a, f) => a + (f === 2 ? 2 : f === 1 ? 1 : 0), 0);
  return { html: dice(faces, 'fire', 0), say: `${hearts} ${hearts === 1 ? 'heart' : 'hearts'} off the foe!` };
}
