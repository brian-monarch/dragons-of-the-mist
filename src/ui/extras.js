// Pages off the title menu: the Characters gallery (tap one for its card) and the How to Play guide (all about the dice).
import { HEROES, FOES, ELEMENT_INFO, DRAGON_CARDS, SCENARIOS, SPARKS_FULL, ROAR_HEARTS, GOLD_GOOD, BLACK_BAD, DICE_CAP, DIE_FACES, GOLD_FACES } from '../engine/index.js';
import { heroCardHTML, foeCardHTML, elementRows, elementWheelSVG } from './cards.js';
import { ICON, dragonDie, mistDie, SPARK_ICON } from './icons.js';
import { hasArt, artURL, cardArtHTML } from './art.js';
import { CAST, CAST_GROUPS } from './cast.js';
import { heroCardSay } from './script.js';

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

export const HOWTO_PAGES = [
  {
    title: 'Your turn',
    say: 'On your turn, move, then do one thing. Each round the Mist Die says when the Mist creatures go: first, in the middle, or last. If they go before you, you can Dash to the front!',
    html: () => `<div class="ht-steps"><div class="ht-step"><span class="ht-ico">${ICON.boot}</span><b>1. Move</b></div><span class="ht-arrow">→</span><div class="ht-step"><span class="ht-ico">${ICON.star}</span><b>2. Do one thing</b></div></div>
      <p>On your turn, <b>move</b>, then do <b>one thing</b>: attack, use something, or help your friend.</p>
      <div class="ht-speeds"><span>${ICON.speed_fast}<b>Fast</b><small>first</small></span><span>${ICON.speed_medium}<b>Medium</b><small>middle</small></span><span>${ICON.speed_slow}<b>Slow</b><small>last</small></span></div>
      <p>Each round starts with the <b>Mist Die</b>: the Mist creatures go <b>first</b> (a fast hare), in the <b>middle</b> (a Highland cow), or <b>last</b> (a slow sloth). The young hero goes before the grown-up.</p>
      <p>If the creatures go before you, you can spend a <b>Dash</b> ${ICON.boot} to jump to the front. Your Speed is how many Dashes you get. The Mist Clock goes up 1 every round, so finish before it fills!</p>`,
  },
  {
    title: 'One on a square',
    say: 'Only one thing fits on a square. Mist creatures and rocks block your way, but friends step aside to let you walk past. You just can\'t stop on their square. To find or pick something up, walk next to it. Next to means touching a side, not a corner. To use something, stand next to it and tap its button. Treasure chests are different: walk right onto a chest and it opens by itself, for free!',
    html: () => `<div class="ht-steps"><div class="ht-step"><span class="ht-ico">${ICON.boot}</span><b>Walk around</b></div><div class="ht-step"><span class="ht-ico">${ICON.coin}</span><b>Chest: walk on</b></div></div>
      <p><b>Only one thing fits on a square.</b> Walk around Mist creatures and things (Isla can glide over them). Friends like villagers, dragons and the unicorn step aside to let you past, but you can't stop on their square.</p>
      <p><b>Find or pick something up</b> (a villager, an egg, a pebble, the map): walk <b>next to it</b>. Next to means touching a side, not a corner.</p>
      <p><b>Use something</b> (untie a knot, light a stone): stand next to it and tap its button. That is your one thing.</p>
      <p><b>Treasure chests</b> are different: walk right <b>onto</b> a chest and it opens by itself, for free!</p>`,
  },
  {
    title: 'The dragon die',
    say: 'Every die has six sides. Three stars, one double star, and two sparks. A star takes 1 heart off the foe. A double star takes 2!',
    html: () => `<div class="ht-faces">${DIE_FACES.map(f => `<i class="hdie">${dragonDie(f, 'fire')}</i>`).join('')}</div>
      <div class="ht-key">
        <div><i class="hdie sm">${dragonDie(1, 'fire')}</i><span><b>Star</b> = 1 heart off the foe</span></div>
        <div><i class="hdie sm">${dragonDie(2, 'fire')}</i><span><b>Double star</b> = 2 hearts off</span></div>
        <div><i class="hdie sm">${dragonDie(0, 'fire')}</i><span><b>Spark</b> = fills Ember's meter</span></div>
      </div>
      <p>Every die has 6 sides: <b>3 stars, 1 double star and 2 sparks</b>.</p>
      <p class="ht-mist">The Mist creatures throw dark <b>Mist dice</b> back: <i class="hdie sm">${mistDie(1)}</i> 1 heart, <i class="hdie sm">${mistDie(2)}</i> 2 hearts, <i class="hdie sm">${mistDie(0)}</i> a miss!</p>`,
  },
  {
    title: 'How many dice?',
    say: 'Your hero card shows 5, 4, 3, 2 and 1 dice: your best element always has 5. Pick the element you want to throw.',
    html: () => `<div class="ht-card">${elementRows(HEROES.rory.elements, HEROES.rory.main)}</div>
      <p>Your hero card shows <b>5, 4, 3, 2 and 1 dice</b>. This is Rory's card: Fire is always his best, with 5 dice. Earth is his plan B, with 4.</p>
      <p>When you attack, you pick which element to throw.</p>`,
  },
  {
    title: 'Pick the right element',
    say: 'The right element turns 2 of your dice gold. Gold dice have more double stars! The wrong element turns 2 dice black: no double stars. Fire melts ice, so Rory throws fire at a snowy foe.',
    html: () => `<div class="ht-vs"><span class="ce">${ICON.el_fire}</span><b>VS</b><span class="ce">${ICON.el_ice}</span></div>
      <div class="ht-row">${dice([1, 1, 1, 2, 2], 'fire', 2)}</div>
      <p class="ht-cap">Rory's 5 fire dice: <b>2 turn gold!</b></p>
      <div class="ht-key">
        <div><i class="hdie sm">${dragonDie(2, 'fire', 'gold')}</i><span><b>Gold die</b>: a spark became a double star</span></div>
        <div><i class="hdie sm">${dragonDie(0, 'fire', 'black')}</i><span><b>Black die</b>: the double star became a spark</span></div>
      </div>
      <p>The <b>right element turns ${GOLD_GOOD} dice gold</b>. The wrong one turns ${BLACK_BAD} dice black. Never more than ${DICE_CAP} dice in one throw. Each foe's card says what it is weak to.</p>
      ${elementWheelSVG()}
      <p class="tiny muted">Fire melts Ice · Ice freezes Wind · Wind blows away Earth · Earth soaks up Water · Water puts out Fire</p>`,
  },
  {
    title: 'Throw!',
    say: 'Tap Throw, or swipe up, to throw your dice. Count the stars. That is how many hearts the foe loses. Try it!',
    html: () => `<p>Tap <b>Throw</b>, or <b>swipe up</b>, to throw your dice. Count the stars: that is how many hearts the foe loses.</p>
      <div class="ht-row" id="ht-try-row">${dice([1, 0, 2, 1, 0], 'fire', 2)}</div>
      <p class="ht-cap" id="ht-try-say">Try it! Tap Throw.</p>
      <button class="btn primary ht-throw" id="ht-throw">Throw!</button>`,
  },
  {
    title: "Sparks and Ember's ROAR",
    say: `Every spark fills Ember's meter. ${SPARKS_FULL} sparks fill it. Then, on the young hero's turn, tap ROAR instead of attacking. ${ROAR_HEARTS} hearts off any foe!`,
    html: () => `<div class="ht-meter">${Array.from({ length: SPARKS_FULL }, () => `<i>${SPARK_ICON}</i>`).join('')}</div>
      <p>Every <b>spark</b> you throw fills Ember's meter. <b>${SPARKS_FULL} sparks</b> fill it.</p>
      <p>Then, on the young hero's turn, tap <b>ROAR</b> instead of attacking: Ember takes <b>${ROAR_HEARTS} hearts</b> off any foe!</p>`,
  },
  {
    title: 'Mist creatures',
    say: 'Mist creatures throw dark Mist dice when they bump you. The number by a foe shows how many dice it throws. When only one thing is left to do, a finish square turns gold. Stand on it to win!',
    html: () => `<div class="ht-bump"><span class="bump-badge">${ICON.heart}<b>2</b></span><span>The number by a foe shows how many Mist dice it throws.</span></div>
      <p>Mist creatures bump the hero next to them and throw that many <b>Mist dice</b>. Most sides take 1 heart.</p>
      <div class="ht-gold"><span class="gold-sq"></span><span>When only one thing is left to do, a <b>finish square turns gold</b>. Stand on it to win!</span></div>
      <p class="muted">Out of time? No problem. The heroes go back to camp for cocoa, and the dragons send a helper for the next try.</p>`,
  },
];

// A pretend throw for the guide (only the UI rolls here, so plain Math.random is fine).
export function demoThrow() {
  // Rory's 5 Fire dice against an ice foe: the last 2 are gold
  const faces = Array.from({ length: 5 }, (_, i) => (i >= 3 ? GOLD_FACES : DIE_FACES)[Math.floor(Math.random() * 6)]);
  const hearts = faces.reduce((a, f) => a + (f === 2 ? 2 : f === 1 ? 1 : 0), 0);
  const sparks = faces.filter(f => f === 0).length;
  const say = `${hearts} ${hearts === 1 ? 'heart' : 'hearts'} off the foe!${sparks ? ` And ${sparks} ${sparks === 1 ? 'spark' : 'sparks'} for Ember!` : ''}`;
  return { html: dice(faces, 'fire', 2), say };
}
