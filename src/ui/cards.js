// Character and foe cards (simplified "trading card" style) plus the element wheel.
import { HEROES, FOES, POWERS, ELEMENTS, ELEMENT_INFO, ITEMS, weakTo, bitWeakTo, diceFor, elementDice } from '../engine/index.js';
import { ICON, heroFace, dragonDie, mistDie } from './icons.js';
import { faceSVG, cardArtHTML } from './art.js';


// One row per element with the dice you throw in it (1-3, plus a treasure's extra die).
export function elementRows(elements, main, live = null) {
  return ELEMENTS.map(el => {
    const info = ELEMENT_INFO[el];
    const n = live ? elementDice(live, el).n : diceFor(elements[el] || 0);
    const dice = Array.from({ length: n }, () => `<i class="edie">${dragonDie(1, el)}</i>`).join('');
    return `<div class="el-row ${el === main ? 'main' : ''}"><span class="el-ico">${ICON['el_' + el]}</span><span class="el-name">${info.name}</span><span class="edice" aria-label="${n} dice">${dice}</span></div>`;
  }).join('');
}

// Full hero card. h may be a hero definition id or a live hero (hearts etc.).
export function heroCardHTML(id, { name, cloak, live = null, compact = false, pick = false, footer = '' } = {}) {
  const d = HEROES[id];
  const main = d.main, info = ELEMENT_INFO[main];
  const hearts = live ? `${live.hearts}/${live.maxHearts}` : d.hearts;
  const move = live ? live.move : d.move;
  const p = POWERS[d.power];
  const strong = ELEMENT_INFO[info.beats].name, weak = ELEMENT_INFO[weakTo(main)].name;
  if (pick) { // the hero picker: everything on one phone screen, picture beside the element bars
    return `<div class="hcard pick" style="--el:${info.color}">
    <div class="hcard-main">${cardArtHTML(id, name || d.names[0])}<div class="hcard-els">${elementRows(d.elements, main)}</div></div>
    <div class="hcard-stats">
      <span>${ICON.heart}<b>${hearts}</b><small>Hearts</small></span>
      <span>${ICON.boot}<b>${move}</b><small>Move</small></span>
      <span>${ICON.wind}<b>${d.speed}</b><small>Speed · Dashes</small></span>
    </div>
    <div class="hcard-power"><span class="pico">${ICON[p.icon] || ICON.star}</span><div><b>${p.name}</b><small>${p.help}</small></div></div>
    <div class="hcard-sw"><span class="good">Strong vs ${strong}</span><span class="bad">Weak vs ${weak}</span></div>
  </div>`;
  }
  return `<div class="hcard ${compact ? 'compact' : ''}" style="--el:${info.color}">
    <div class="hcard-top"><span class="hcard-face">${faceSVG(id, cloak || d.cloaks[0]) || heroFace(cloak || d.cloaks[0])}</span>
      <div class="hcard-title"><b>${name || d.names[0]}</b><small>${d.role}</small></div>
      <span class="hcard-el" title="${info.name}">${ICON['el_' + main]}</span></div>
    ${compact ? '' : cardArtHTML(id, name || d.names[0])}
    <div class="hcard-stats">
      <span>${ICON.heart}<b>${hearts}</b><small>Hearts</small></span>
      <span>${ICON.boot}<b>${move}</b><small>Move</small></span>
      <span>${ICON.wind}<b>${d.speed}</b><small>Speed · Dashes</small></span>
    </div>
    <div class="hcard-els">${elementRows(d.elements, main, live)}</div>
    <div class="hcard-power"><span class="pico">${ICON[p.icon] || ICON.star}</span><div><b>${p.name}</b><small>${p.help}</small></div></div>
    <div class="hcard-sw"><span class="good">Strong vs ${strong}</span><span class="bad">Weak vs ${weak}</span></div>
    ${live && live.items && live.items.length ? `<div class="hcard-items"><b>Treasures</b>${live.items.map(id => `<span class="it">${ICON['item_' + id] || ICON.star}<span><b>${ITEMS[id].name}</b><small>${ITEMS[id].help}</small></span></span>`).join('')}</div>` : ''}
    ${compact ? '' : `<p class="hcard-weak">${d.weakness}</p>`}
    ${footer}
  </div>`;
}

// Elite (Dec 11 2026): a tougher-than-usual copy of a Mist creature gets a gold star tag wherever its name shows.
export function eliteTag(f) { return f && f.elite ? '<span class="elite-tag" title="Elite: more hearts than usual">★ Elite</span>' : ''; }

export function foeCardHTML(f, { next = null, best = null, footer = '' } = {}) {
  const d = FOES[f.type];
  const info = ELEMENT_INFO[f.el];
  const weak = ELEMENT_INFO[weakTo(f.el)].name;
  const extra = (next ? `<div class="fcard-next"><span class="pico">${ICON.boot}</span><div><b>Next turn</b><small>${next}</small></div></div>` : '')
    + (best ? `<div class="fcard-next best"><span class="pico">${ICON['el_' + best.el]}</span><div><b>Best for ${best.who}: ${ELEMENT_INFO[best.el].name}</b><small>${d.blurb || ''}</small></div></div>` : '');
  return `<div class="fcard${f.elite ? ' elite' : ''}" style="--el:${info.color}">
    <div class="hcard-top"><span class="hcard-el">${ICON['el_' + f.el]}</span><div class="hcard-title"><b>${d.name}${eliteTag(f)}</b><small>${d.thing ? 'Old castle stone' : d.friend ? 'Trapped by the Gloom Pearl' : `${f.elite ? `Elite ${info.name.toLowerCase()} creature: more hearts than usual` : `${info.name} creature`}${f.asleep ? ' · asleep' : ''}`}</small></div></div>
    ${cardArtHTML(f.type, d.name)}
    <div class="hcard-stats"><span>${ICON.heart}<b>${d.friend ? '?' : `${f.hp}/${f.maxHp}`}</b><small>Hearts</small></span>${d.dice ? `<span>${mistDie(1)}<b>${Math.max(1, f.dice - 1)}</b><small>${d.reach ? `Grab dice (${d.reach} away)` : 'Mist dice'}</small></span>` : ''}<span>${ICON.boot}<b>${f.move}</b><small>Move</small></span></div>
    <p class="hcard-weak">Weak to <b>${weak}</b>! ${ELEMENT_INFO[weakTo(f.el)].why} <small>A bit weak to ${ELEMENT_INFO[bitWeakTo(f.el)].name} too.</small></p>
    ${extra}
    ${footer}
  </div>`;
}

// The element wheel: fire > ice > wind > earth > water > fire. The next one along: 2 gold dice; the one after: 1.
export function elementWheelSVG() {
  const order = ['fire', 'ice', 'wind', 'earth', 'water'];
  const R = 70, c = 100;
  const pos = order.map((_, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / 5; return [c + R * Math.cos(a), c + R * Math.sin(a)]; });
  let s = `<svg viewBox="0 0 200 200" class="el-wheel" aria-label="Element wheel"><defs><marker id="arw" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#34503a"/></marker></defs>`;
  for (let i = 0; i < 5; i++) {
    const [x1, y1] = pos[i], [x2, y2] = pos[(i + 1) % 5];
    const k = 0.26;
    s += `<line x1="${x1 + (x2 - x1) * k}" y1="${y1 + (y2 - y1) * k}" x2="${x2 - (x2 - x1) * k}" y2="${y2 - (y2 - y1) * k}" stroke="#34503a" stroke-width="2.5" marker-end="url(#arw)"/>`;
  }
  order.forEach((el, i) => {
    const [x, y] = pos[i];
    s += `<circle cx="${x}" cy="${y}" r="19" fill="#fff" stroke="${ELEMENT_INFO[el].color}" stroke-width="3"/><g transform="translate(${x - 13} ${y - 13}) scale(0.54)">${ICON['el_' + el].replace(/<\/?svg[^>]*>/g, '')}</g>`;
  });
  s += `<text x="100" y="104" text-anchor="middle" font-size="10" font-weight="800" fill="#34503a">beats →</text></svg>`;
  return s;
}
