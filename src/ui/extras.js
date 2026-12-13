// Pages off the title menu: the Characters gallery (tap one for its card) and the How to Play guide (all about the dice).
import { HEROES, FOES, ELEMENT_INFO, DRAGON_CARDS, SCENARIOS, SPARKS_FULL, ROAR_HEARTS, GOLD_GOOD, BLACK_BAD, DICE_CAP, DIE_FACES, GOLD_FACES } from '../engine/index.js';
import { heroCardHTML, foeCardHTML, elementRows, elementWheelSVG } from './cards.js';
import { ICON, dragonDie, mistDie, SPARK_ICON } from './icons.js';
import { hasArt, artURL, cardArtHTML, faceSVG } from './art.js';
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

const sub = t => `<p class="ht-sub">${t}</p>`;
const keyRow = (pic, text) => `<div><i class="hdie sm">${pic}</i><span>${text}</span></div>`;

export const HOWTO_PAGES = [
  {
    title: 'Your goal',
    say: 'Every adventure has goals. Do them all, then a square turns gold. Walk onto it to win!',
    html: () => `<div class="ht-goals"><div>${ICON.check}<span>Bonk the Mistwalkers</span></div><div>${ICON.check}<span>Find the lost villager</span></div></div>`
      + miniBoard([{ art: 'rory' }, '', { cls: 'gold', html: mbHand() }, { art: 'prop_tree' }])
      + cap('Do the goals. Then walk to gold!') + sub('Tap the goal button any time to see your goals.'),
  },
  {
    title: 'Taking turns',
    say: 'The young hero goes first, then the grown-up. The Mist Die says when the Mist creatures go.',
    html: () => `<div class="ht-turns"><span>${mbArt('rory')}<b>1</b></span><span class="ht-arrow">→</span><span>${mbArt('hamish')}<b>2</b></span></div>`
      + `<div class="ht-speeds"><span>${ICON.speed_fast}<b>Fast</b><small>creatures first</small></span><span>${ICON.speed_medium}<b>Medium</b><small>in the middle</small></span><span>${ICON.speed_slow}<b>Slow</b><small>creatures last</small></span></div>`
      + cap('The Mist Die picks when they go.') + sub('Creatures going first? You can <b>Dash</b> to the front.'),
  },
  {
    title: 'Your turn',
    say: 'On your turn, move, then do one thing: attack, use something, or help your friend. Then tap Done.',
    html: () => `<div class="ht-steps"><div class="ht-step"><span class="ht-ico">${ICON.boot}</span><b>1. Move</b></div><span class="ht-arrow">→</span><div class="ht-step"><span class="ht-ico">${ICON.bonk}</span><b>2. One thing</b></div><span class="ht-arrow">→</span><div class="ht-step"><span class="ht-ico">${ICON.check}</span><b>Done</b></div></div>`
      + cap('Move, do one thing, tap Done.') + sub('One thing = attack, use something, or help your friend.'),
  },
  {
    title: 'Moving',
    say: 'Tap a glowing square to walk. Only one thing fits on a square. Friends let you walk past.',
    html: () => miniBoard([{ art: 'rory' }, { cls: 'glow', html: mbHand() }, { cls: 'glow' }, { art: 'prop_boulder' }])
      + cap('Tap a glowing square.') + sub('One thing per square. Walk around rocks and Mist creatures. Friends let you pass.'),
  },
  {
    title: 'Chests and things',
    say: 'Walk right onto a chest to open it. For everything else, stand next to it.',
    html: () => miniBoard([{ art: 'hamish' }, { art: 'prop_chest', cls: 'glow', html: mbHand() }, '', { art: 'villager' }])
      + cap('Walk onto chests.') + sub('People, eggs and pebbles: stand <b>next to</b> them (a side, not a corner).'),
  },
  {
    title: 'The dragon die',
    say: 'Tap a Mist creature next to you, then throw! A star takes 1 heart. A double star takes 2.',
    html: () => miniBoard([{ art: 'rory' }, { art: 'mistwalker', html: mbHand() }, '', ''])
      + `<div class="ht-key">${keyRow(dragonDie(1, 'fire'), '<b>Star</b> = 1 heart off')}${keyRow(dragonDie(2, 'fire'), '<b>Double star</b> = 2 hearts off')}${keyRow(dragonDie(0, 'fire'), "<b>Spark</b> = fills Ember's meter")}</div>`
      + `<div class="ht-row" id="ht-try-row">${dice([1, 0, 2], 'fire', 0)}</div><button class="btn primary ht-throw" id="ht-throw">Try a throw!</button>`,
  },
  {
    title: 'How many dice?',
    say: 'Your hero card shows how many dice each element gets. Your best element has the most.',
    html: () => `<div class="ht-card">${elementRows(HEROES.rory.elements, HEROES.rory.main)}</div>`
      + cap('More dice = more stars!') + sub("Rory's best is Fire. When you attack, pick an element."),
  },
  {
    title: 'The right element',
    say: 'Follow the arrows! Fire melts ice: 2 gold dice. Going backwards turns dice black.',
    html: () => `<div class="ht-edge">${[['ice', 2], ['wind', 1], ['earth', -1], ['water', -2]].map(([el, m]) =>
      `<div class="${m > 0 ? 'g' : 'b'}"><span class="ce">${ICON.el_fire}</span><b>vs</b><span class="ce">${ICON['el_' + el]}</span><span class="ht-edge-d">${dice(Array(Math.abs(m)).fill(1), 'fire', m > 0 ? m : 0, m < 0 ? -m : 0)}</span></div>`).join('')}</div>`
      + cap('Follow the arrows!') + sub(`Next on the wheel: ${GOLD_GOOD} gold dice. One step more: 1 gold. Backwards: black dice.`)
      + `<div class="ht-wheel">${elementWheelSVG()}</div>`,
  },
  {
    title: "Ember's ROAR",
    say: `Every spark fills Ember's meter. When it's full, the young hero can ROAR. ${ROAR_HEARTS} hearts off any foe!`,
    html: () => `<div class="ht-meter">${Array.from({ length: SPARKS_FULL }, () => `<i>${SPARK_ICON}</i>`).join('')}</div>`
      + `<div class="ht-btn"><span class="act roar">${faceSVG('ember', '#e0703a') || ICON.dragon}<span>ROAR!</span></span></div>`
      + cap(`${SPARKS_FULL} sparks = ROAR!`) + sub(`${ROAR_HEARTS} hearts off any foe, on the young hero's turn.`),
  },
  {
    title: 'Mist creatures',
    say: 'On their turn, Mist creatures walk and bump you. Footprints show where they will go.',
    html: () => miniBoard([{ art: 'rory', html: `<b class="mb-ouch">-1 ${ICON.heart}</b>` }, { cls: 'feet', html: FEET }, { cls: 'feet', html: FEET }, { art: 'mistwalker' }])
      + cap('Footprints show where they go.')
      + `<div class="ht-key">${keyRow(mistDie(1), 'Bump! 1 heart')}${keyRow(mistDie(2), 'Big bump! 2 hearts')}${keyRow(mistDie(0), 'A miss!')}</div>`,
  },
  {
    title: 'Dragon Cards',
    say: 'Each dragon you meet gives you a magic card. Tap Dragon Card to use one. It is free!',
    html: () => `<div class="ht-btn">${`<span class="act team">${ICON.card}<span>Dragon Card</span></span>`}${mbHand('up')}</div>`
      + cap('Dragons give magic cards.') + sub('Using a card is free. It does not use your one thing.'),
  },
  {
    title: 'The Mist Clock',
    say: 'The Mist Clock fills a little every round. Finish before it fills! If it does, have cocoa and try again.',
    html: () => `<div class="mist ht-clock"><span class="label">Mist</span>${Array.from({ length: 8 }, (_, i) => `<i class="pip ${i < 3 ? 'on' : ''}"></i>`).join('')}</div>`
      + cap('Finish before the Mist fills!') + sub('Ran out of time? No game over. The dragons send a helper for the next try.'),
  },
];

// A pretend throw for the guide (only the UI rolls here, so plain Math.random is fine).
export function demoThrow() {
  const faces = Array.from({ length: 3 }, () => DIE_FACES[Math.floor(Math.random() * 6)]);
  const hearts = faces.reduce((a, f) => a + (f === 2 ? 2 : f === 1 ? 1 : 0), 0);
  return { html: dice(faces, 'fire', 0), say: `${hearts} ${hearts === 1 ? 'heart' : 'hearts'} off the foe!` };
}
