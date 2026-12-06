// The Record Book (title Menu) and the "Pack your bag" screen before each adventure.
// Both are tap-only and narrated: Nolan is 6, so one big picture per thing, one sentence per tap.
import { ITEMS, DRAGON_CARDS, DRAGONS, TREASURE_OF, SCENARIOS, PLACES, BADGES, MEDAL_AT, PACK_DRAGONS, PACK_ITEMS, stickerDef,
  ownedItems, ownedDragons, validPack } from '../engine/index.js';
import { ICON } from './icons.js';
import { hasArt, artURL } from './art.js';

// Drawn icons for the badge-reward items (the chest treasures have painted ones).
const sv = body => `<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${body}</svg>`;
const EXTRA_ICONS = {
  item_boots: sv('<path d="M12 8h12v20l12 4c4 1 6 4 6 8H8l2-14z" fill="#6b4a2b" stroke="#3e2a18" stroke-width="2.5" stroke-linejoin="round"/><path d="M8 40h34v4H8z" fill="#3e2a18"/><path d="M12 14h12" stroke="#a5814a" stroke-width="3"/>'),
  item_brooch: sv('<circle cx="24" cy="26" r="15" fill="#d9dde3" stroke="#8a929c" stroke-width="3"/><path d="M24 34V22" stroke="#4f7a45" stroke-width="3" stroke-linecap="round"/><path d="M17 22c0-7 3-11 7-11s7 4 7 11z" fill="#8a6bb8"/><path d="M18 14l-3-4M24 11V6M30 14l3-4" stroke="#8a6bb8" stroke-width="2.5" stroke-linecap="round"/>'),
  item_quaich: sv('<path d="M10 20h28c0 10-6 16-14 16S10 30 10 20z" fill="#d9dde3" stroke="#8a929c" stroke-width="3" stroke-linejoin="round"/><rect x="2" y="21" width="9" height="5" rx="2.5" fill="#b8bec6"/><rect x="37" y="21" width="9" height="5" rx="2.5" fill="#b8bec6"/><path d="M18 36h12l2 6H16z" fill="#b8bec6"/><ellipse cx="24" cy="20" rx="12" ry="3" fill="#7cc3e6"/>'),
  item_acorn: sv('<path d="M12 20c0-6 5-10 12-10s12 4 12 10z" fill="#8a5a2b" stroke="#5c3a1a" stroke-width="2.5"/><path d="M24 10V5" stroke="#5c3a1a" stroke-width="3" stroke-linecap="round"/><path d="M14 20h20c0 12-4 20-10 22-6-2-10-10-10-22z" fill="#e8b64a" stroke="#c48d1d" stroke-width="2.5"/><ellipse cx="20" cy="27" rx="2" ry="4" fill="#fff3c4"/>'),
  wheel: sv('<circle cx="24" cy="24" r="18" fill="#fff" stroke="#34503a" stroke-width="2.5"/><path d="M24 24L24 6A18 18 0 0141 18z" fill="#e0703a"/><path d="M24 24L41 18A18 18 0 0134 39z" fill="#5fb2dc"/><path d="M24 24L34 39A18 18 0 0114 39z" fill="#9fb8c8"/><path d="M24 24L14 39A18 18 0 017 18z" fill="#a0703c"/><path d="M24 24L7 18A18 18 0 0124 6z" fill="#3f8fd0"/><circle cx="24" cy="24" r="4" fill="#fff"/>'),
};
for (const [k, v] of Object.entries(EXTRA_ICONS)) if (!ICON[k]) ICON[k] = v;

export const itemIcon = id => ICON['item_' + id] || ICON.star;
export const badgeIcon = b => ICON[b.icon] || ICON.star;
const MEDAL_ICON = { gold: 'medalGold', silver: 'medalSilver', bronze: 'medalBronze' };
export const medalIcon = m => ICON[MEDAL_ICON[m]] || '';
const pic = id => hasArt(id) ? `<img src="${artURL(id)}" alt="" loading="lazy" decoding="async">` : `<span class="rb-noart">${ICON.dragon}</span>`;
const dragonName = id => (Object.values(DRAGONS).find(d => d.id === id) || {}).name || id;

// ---------------------------------------------------------------- Pack your bag
// heroes: [{ id, name, cloak }, ...]. Returns the HTML for the pack sheet body.
export function packHTML(progress, heroes, pack) {
  const dragons = ownedDragons(progress), bag = ownedItems(progress);
  const dTiles = dragons.map(id => {
    const on = pack.dragons.includes(id);
    return `<button class="pk-tile pk-dragon${on ? ' on' : ''}" data-dragon="${id}" aria-pressed="${on}">
      <span class="pk-pic">${pic(id)}</span><b>${id === 'ember' ? "Ember's Warm Puff" : dragonName(id)}</b><small>${id === 'ember' ? emberNote(heroes) : DRAGON_CARDS[id] ? DRAGON_CARDS[id].help : ''}</small>
      ${on ? `<span class="pk-tick">${ICON.check}</span>` : ''}</button>`;
  }).join('');
  const slots = (n, list) => Array.from({ length: n }, (_, i) => `<span class="pk-slot${list[i] ? ' full' : ''}"></span>`).join('');
  const bags = heroes.map((h, s) => {
    if (!bag.length) return '';
    const tiles = bag.map(id => {
      const mine = pack.items[s].includes(id), theirs = pack.items[1 - s].includes(id);
      return `<button class="pk-tile pk-item${mine ? ' on' : ''}${theirs ? ' theirs' : ''}" data-item="${id}" data-slot="${s}" aria-pressed="${mine}">
        <span class="pk-ico">${itemIcon(id)}</span><b>${ITEMS[id].name}</b>${theirs ? `<small class="pk-who">${heroes[1 - s].name} has it</small>` : ''}
        ${mine ? `<span class="pk-tick">${ICON.check}</span>` : ''}</button>`;
    }).join('');
    return `<div class="pk-sec" style="--cloak:${h.cloak || '#5d8159'}"><h3>${h.name}'s bag <span class="pk-slots">${slots(PACK_ITEMS, pack.items[s])}</span></h3><div class="pk-grid items">${tiles}</div></div>`;
  }).join('');
  return `<div class="pk-sec"><h3>Dragons <span class="pk-slots">${slots(PACK_DRAGONS, pack.dragons)}</span></h3>
    ${dragons.length ? `<div class="pk-grid">${dTiles}</div>` : '<p class="muted">No dragons awake yet.</p>'}</div>${bags}`;
}

// Ember always flies with the young hero (her sparks and Roar come every time). This tile is only her extra card.
const emberNote = heroes => `Ember always comes with ${(heroes[0] && heroes[0].name) || 'you'}. Pack this for her card: ${DRAGON_CARDS.ember.help.replace(/^P/, 'p')}`;

// Apply one tap to the pack. Returns { pack, say, nope }.
export function packTap(progress, heroes, pack, el) {
  const p = JSON.parse(JSON.stringify(pack));
  if (el.dataset.dragon) {
    const id = el.dataset.dragon, i = p.dragons.indexOf(id), card = DRAGON_CARDS[id];
    if (i >= 0) { p.dragons.splice(i, 1); return { pack: p, say: id === 'ember' ? `Ember's Warm Puff card stays home. Ember still flies with ${heroes[0].name}!` : `${dragonName(id)} stays home.` }; }
    if (p.dragons.length >= PACK_DRAGONS) return { pack, nope: true, say: `Three dragons is the most. Tap a dragon with a tick to leave it home first.` };
    p.dragons.push(id);
    return { pack: validPack(progress, p), say: id === 'ember' ? `Ember's Warm Puff card is coming! ${card.help}` : `${dragonName(id)} is coming! ${card ? card.help : ''}` };
  }
  if (el.dataset.item) {
    const id = el.dataset.item, s = +el.dataset.slot, it = ITEMS[id], who = heroes[s].name;
    const mine = p.items[s].indexOf(id);
    if (mine >= 0) { p.items[s].splice(mine, 1); return { pack: p, say: `${it.name} goes back in the bag.` }; }
    if (p.items[s].length >= PACK_ITEMS) return { pack, nope: true, say: `${who} can carry 2 things. Tap one with a tick to put it back first.` };
    const other = p.items[1 - s].indexOf(id);
    if (other >= 0) p.items[1 - s].splice(other, 1);
    p.items[s].push(id);
    return { pack: validPack(progress, p), say: `${who} packs the ${it.name}. ${it.help}` };
  }
  return { pack };
}

export const PACK_SAY = 'Pack your bag! Pick 3 dragons to bring, and 2 treasures for each hero. Then tap Go!';

// ---------------------------------------------------------------- Record Book
export function recordBookHTML(progress) {
  const p = progress || { done: {}, medals: {}, best: {}, awards: {}, items: {}, stickers: [] };
  const medals = Object.values(p.medals || {});
  const count = m => medals.filter(x => x === m).length;
  const earned = BADGES.filter(b => p.awards && p.awards[b.id]).length;
  const chestItems = Object.values(TREASURE_OF).map(t => t[0]);
  const allItems = [...chestItems, ...Object.keys(ITEMS).filter(id => ITEMS[id].badge)];
  const have = id => p.items && p.items[id] != null;
  const top = `<div class="rb-totals">
    <div><span class="rb-ti">${ICON.medalGold}</span><b>${count('gold')}</b></div>
    <div><span class="rb-ti">${ICON.medalSilver}</span><b>${count('silver')}</b></div>
    <div><span class="rb-ti">${ICON.medalBronze}</span><b>${count('bronze')}</b></div>
    <div><span class="rb-ti">${ICON.badge}</span><b>${earned}/${BADGES.length}</b></div>
    <div><span class="rb-ti">${ICON.coin}</span><b>${allItems.filter(have).length}/${allItems.length}</b></div></div>`;
  const ids = Object.keys(SCENARIOS).map(Number).sort((a, b) => a - b);
  const rows = ids.map(id => {
    const sc = SCENARIOS[id], done = p.done && p.done[id];
    if (!done) return `<div class="rb-row locked"><span class="rb-n">${id}</span><span class="rb-name"><b>???</b><small>Not played yet</small></span></div>`;
    const t = TREASURE_OF[id];
    const chest = t ? (have(t[0]) ? `<span class="rb-chest got" title="${ITEMS[t[0]].name}">${itemIcon(t[0])}</span>` : `<span class="rb-chest">${ICON.coin}<i>?</i></span>`) : '';
    const m = p.medals && p.medals[id];
    const [silver, gold] = MEDAL_AT[id] || [];
    const nextGoal = m === 'gold' ? 'Gold!' : m === 'silver' ? `Gold at ${gold}` : `Silver at ${silver}`;
    return `<div class="rb-row"><span class="rb-n">${id}</span><span class="rb-medal">${medalIcon(m)}</span>
      <span class="rb-name"><b>${sc.name}</b><small>Best ${p.best && p.best[id] ? p.best[id] : '-'} · ${nextGoal}</small></span>${chest}
      <button class="btn rb-play" data-replay="${id}" aria-label="Play ${sc.name} again">Play</button></div>`;
  }).join('');
  const badges = BADGES.map(b => {
    const got = p.awards && p.awards[b.id];
    return `<button class="rb-badge${got ? ' got' : ''}" data-badge="${b.id}"><span class="rb-bi">${badgeIcon(b)}</span><b>${b.name}</b>${b.reward ? `<small>${got ? 'Gave' : 'Gives'}: ${ITEMS[b.reward].name}</small>` : ''}</button>`;
  }).join('');
  const items = allItems.map(id => {
    const it = ITEMS[id];
    if (have(id)) return `<button class="rb-item got" data-item="${id}"><span class="rb-bi">${itemIcon(id)}</span><b>${it.name}</b></button>`;
    const sid = Object.entries(TREASURE_OF).find(([, t]) => t[0] === id);
    const where = sid ? `Chest in Scenario ${sid[0]}` : `Badge: ${(BADGES.find(b => b.reward === id) || {}).name || '?'}`;
    return `<button class="rb-item" data-item="${id}" data-where="${where}"><span class="rb-bi"><span class="rb-q">?</span></span><b>???</b><small>${where}</small></button>`;
  }).join('');
  const stickers = (p.stickers || []).map(sid => awardTile('sticker', sid)).join('');
  return `${top}
    <h3>Adventures</h3><p class="small-note muted">Play any adventure you've won again to beat your score or find its treasure.</p>
    <div class="rb-list">${rows}</div>
    <h3>Badges</h3><p class="small-note muted">Tap a badge to see how to earn it.</p><div class="rb-grid">${badges}</div>
    <h3>Treasure bag</h3><div class="rb-grid">${items}</div>
    ${stickers ? `<h3>Stickers</h3><div class="sticker-row rb-stickers">${stickers}</div>` : ''}`;
}

// The card for a tapped Record Book tile (badge, treasure or sticker), or null.
export function recordAward(el, progress) {
  if (el.dataset.badge) {
    const a = awardInfo('badge', el.dataset.badge), got = progress && progress.awards && progress.awards[el.dataset.badge];
    return got ? { ...a, tag: 'Badge · you have it!' } : a;
  }
  if (el.dataset.item) {
    if (el.dataset.where) return { tag: 'Treasure', name: 'A secret treasure!', icon: '<span class="rb-q">?</span>', what: 'Nobody knows what is inside yet.', how: `${el.dataset.where}.` };
    return awardInfo('item', el.dataset.item);
  }
  if (el.dataset.kind) return awardInfo(el.dataset.kind, el.dataset.id);
  return null;
}

// What the narrator says when a Record Book tile is tapped.
export function recordSay(el, progress) {
  if (el.dataset.badge) {
    const b = BADGES.find(x => x.id === el.dataset.badge);
    const got = progress && progress.awards && progress.awards[b.id];
    return `${b.name}! ${got ? 'You earned it!' : b.how}${b.reward ? ` It gives the ${ITEMS[b.reward].name}.` : ''}`;
  }
  if (el.dataset.item) {
    const it = ITEMS[el.dataset.item];
    return el.dataset.where ? `A secret treasure! ${el.dataset.where}.` : `${it.name}. ${it.help}`;
  }
  return '';
}

// The score lines on the victory card.
export function scoreHTML(res) {
  if (!res || !res.score || !res.score.total) return '';
  const lines = res.score.parts.map(x => `<li><span>${x.label}${x.n > 1 && x.id !== 'speed' && x.id !== 'win' ? ` ×${x.n}` : ''}</span><b>+${x.pts}</b></li>`).join('');
  const best = res.newBest ? `<span class="sc-best">New best!</span>` : `<span class="sc-was">Best: ${res.best}</span>`;
  return `<div class="sc-total"><span>Score</span><b data-count="${res.score.total}">${res.score.total}</b>${best}</div><ul class="sc-lines">${lines}</ul>`;
}

// ---------------------------------------------------------------- what is this award? (victory card, Record Book)
// Every award tile on the victory card is a button: tapping it says what it is and how to earn it.
// { tag, name, icon, what, how } for one award.
const STICKER_ICON = { egg: 'egg', bridge: 'bridge', star: 'star', coin: 'coin', unicorn: 'unicorn', heart: 'heart', mist: 'mist', hug: 'hug' };
export function awardInfo(kind, id, extra = {}) {
  if (kind === 'sticker') {
    const d = stickerDef(id), m = /^s(\d+)$/.exec(id), sc = m && SCENARIOS[+m[1]];
    return { tag: 'Sticker', name: d.name, icon: ICON[STICKER_ICON[d.icon] || d.icon] || ICON.star,
      what: 'A sticker for your Record Book.', how: d.how || (sc ? `Win ${sc.name}.` : 'Found on an adventure.') };
  }
  if (kind === 'badge') {
    const b = BADGES.find(x => x.id === id);
    return { tag: 'Badge', name: b.name, icon: badgeIcon(b), what: `A badge for your Record Book.${b.reward ? ` It gives you the ${ITEMS[b.reward].name}.` : ''}`, how: b.how };
  }
  if (kind === 'item') {
    const it = ITEMS[id], from = BADGES.find(b => b.reward === id);
    return { tag: 'Treasure', name: it.name, icon: itemIcon(id), what: it.help,
      how: from ? `Earn the ${from.name} badge.` : 'Open the treasure chest on this adventure and win.' };
  }
  if (kind === 'dragon') {
    const c = DRAGON_CARDS[id];
    return { tag: 'Dragon card', name: c.name, icon: ICON.card, what: `A new dragon friend! Pack it before an adventure and play it when you need it: ${c.help}`,
      how: extra.scenario ? `Win ${extra.scenario}.` : 'Win the adventure where this dragon wakes up.' };
  }
  if (kind === 'token') return { tag: 'Lucky token', name: extra.name, icon: extra.icon || ICON.pebble, what: extra.help || 'It helps on a later adventure.', how: 'Found on this adventure. Bring it along next time!' };
  if (kind === 'ember') return { tag: 'Ember', name: 'Ember grew!', icon: ICON.dragon, what: 'Ember is bigger now, and her Roar is stronger.', how: 'Ember grows as your story goes on.' };
  if (kind === 'helper') return { tag: 'Helper', name: 'Helper', icon: ICON.card, what: 'Ember starts your next try with 2 sparks.', how: 'The dragons send a helper after a Retreat.' };
  return null;
}

// one tappable award tile
export function awardTile(kind, id, extra) {
  const a = awardInfo(kind, id, extra); if (!a) return '';
  return `<button type="button" class="sticker-wrap award" data-kind="${kind}" data-id="${id ?? ''}"${extra && extra.key ? ` data-key="${extra.key}"` : ''}><span class="sticker">${a.icon}</span><span class="aw-name">${a.name}</span><span class="aw-tag">${a.tag}</span></button>`;
}

// what the narrator reads (sentence by sentence; tools/voice/collect.mjs records them)
export const awardSay = a => `${a.name}. ${a.what} How to earn it: ${a.how}`;

// the little card that pops up when an award is tapped
export function awardCardHTML(a) {
  return `<div class="aw-card" role="dialog"><span class="aw-ico">${a.icon}</span><div class="aw-txt"><small>${a.tag}</small><b>${a.name}</b><p>${a.what}</p><p class="aw-how"><b>How to earn it:</b> ${a.how}</p></div><span class="aw-x" aria-hidden="true">×</span></div>`;
}
