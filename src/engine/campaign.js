// Campaign rules: scenario order (always 1 to 12), helper tokens, choices that carry forward, rewards. Pure.
import { compassBetween } from './grid.js';
import { TREASURE_OF, ITEMS, PACK_DRAGONS, PACK_ITEMS, HEROES } from './data.js';
import { scoreFor, medalFor, awardBadges } from './record.js';

// Real places (lat, lon). The Living Map and travel directions use these.
export const PLACES = {
  1: { name: 'Edinburgh Castle', lat: 55.9486, lon: -3.1999, region: 'Lothian' },
  2: { name: 'Stirling Bridge', lat: 56.1232, lon: -3.9466, region: 'Stirling' },
  3: { name: 'Loch Lomond', lat: 56.0915, lon: -4.6378, region: 'Trossachs' },
  4: { name: 'Glencoe', lat: 56.6826, lon: -5.1023, region: 'Glencoe' },
  5: { name: 'Ben Nevis', lat: 56.7969, lon: -5.0036, region: 'Lochaber' },
  6: { name: 'Glenfinnan Viaduct', lat: 56.8760, lon: -5.4317, region: 'Glenfinnan' },
  7: { name: 'Isle of Skye', lat: 57.2497, lon: -6.2722, region: 'Skye' },
  8: { name: 'Eilean Donan', lat: 57.2740, lon: -5.5161, region: 'Kintail' },
  9: { name: 'The Cairngorms', lat: 57.1167, lon: -3.6417, region: 'Cairngorms' },
  10: { name: 'Clava Cairns', lat: 57.4734, lon: -4.0732, region: 'Inverness' },
  11: { name: 'Urquhart Castle', lat: 57.3243, lon: -4.4419, region: 'Loch Ness' },
  12: { name: 'Under Loch Ness', lat: 57.27, lon: -4.52, region: 'Loch Ness' },
};

// Scenarios are always played in number order, one at a time (Brian's call: simpler, and "Next time..." has one answer).
export const GROUPS = [[1], [2], [3], [4], [5], [6], [7], [8], [9], [10], [11], [12]];
export const ACT_OF = { 1: 1, 2: 1, 3: 1, 4: 1, 5: 2, 6: 2, 7: 2, 8: 2, 9: 3, 10: 3, 11: 3, 12: 4 };
export const ACT_END = { 4: 1, 8: 2, 11: 3 };

// Helper token a scenario gives to the one after it (2 helps 3, 6 helps 7, 9 helps 10).
// The 3, 7 and 10 entries only matter for saves made back when pairs could be played in either order.
export const PAIR_TOKENS = {
  2: { id: 'riverpebble', name: "Bramble's River Pebble", forId: 3, help: 'At Loch Lomond, the loch rises more slowly.' },
  3: { id: 'shinycoin', name: 'Shiny Coin', forId: 2, help: 'Grumbleguts will take it as his toll, for free!' },
  6: { id: 'whistle', name: 'Train Whistle', forId: 7, help: 'At the Fairy Pools, the whistle scares a Bog Mistwalker away every third round.' },
  7: { id: 'starpebble', name: 'Star Pebble', forId: 6, help: 'On the Dragon Express, the Mist Clock starts one step lower.' },
  9: { id: 'eggwarmth', name: 'Dragon Egg Warmth', forId: 10, help: "At Clava Cairns, Ember's meter starts with 2 sparks." },
  10: { id: 'stoneshard', name: 'Lit Stone Shard', forId: 9, help: 'In the Cairngorms, the Frost Rune-Weaver\'s rune never needs to rest.' },
};

export const DRAGONS = {
  1: { id: 'ember', name: 'Ember', color: '#e0703a' },
  2: { id: 'bramble', name: 'Bramble', color: '#5d8f57' },
  3: { id: 'thistle', name: 'Thistle', color: '#8a6bb8' },
  4: { id: 'corrie', name: 'Corrie', color: '#dfe6ee' },
  5: { id: 'frost', name: 'Frost', color: '#9fd0ea' },
  6: { id: 'puffer', name: 'Puffer', color: '#3a3f4a' },
  7: { id: 'selkie', name: 'Selkie', color: '#c9d6df' },
  8: { id: 'granite', name: 'Granite', color: '#8e9a94' },
  9: { id: 'ailsa', name: 'Ailsa', color: '#c4542a' },
  10: { id: 'stonewing', name: 'Stonewing', color: '#6c7b70' },
};

export function newProgress() {
  return {
    done: {}, order: [], ember: 'egg', cards: [], worldMist: 0, flags: {}, tokens: [], unicorn: false,
    friends: {}, upgrades: {}, badges: {}, stickers: [], medals: {}, mistyNext: false, retreats: {}, items: {},
    best: {}, awards: {}, pack: null, plays: {},
  };
}

// ---------------------------------------------------------------- packing
// Before each scenario the team brings up to 3 dragons (their Dragon Cards) and each hero up to 2 items.
// progress.items is the team's bag: { itemId: anything } (older saves stored the finder's slot; any value = owned).
export function ownedItems(progress) { return Object.keys(progress.items || {}).filter(id => ITEMS[id] && progress.items[id] != null); }
export function ownedDragons(progress) { return (progress.cards || []).filter(Boolean); }
export function needsPacking(progress) { return ownedDragons(progress).length > PACK_DRAGONS || ownedItems(progress).length > 0; }

// Item suggestions: survival first, then the hero's own best element, then the rest.
const ITEM_RANK = ['bannock', 'shield', 'heather', 'boots', 'acorn', 'brooch', 'quaich'];
function itemRankFor(heroId, id) {
  const it = ITEMS[id], d = heroId && HEROES[heroId];
  const r = ITEM_RANK.indexOf(id);
  if (r >= 0) return r;
  if (it.el && d) return 10 - (d.elements[it.el] || 0); // boosts the element the hero is already good at
  return 20;
}
// Dragon suggestions for an empty slot (from the simulator: crowd control and Mist control help most everywhere).
const DRAGON_RANK = ['puffer', 'ember', 'frost', 'corrie', 'granite', 'ailsa', 'stonewing', 'thistle', 'selkie', 'bramble'];
function dragonRank(progress, id) { const r = DRAGON_RANK.indexOf(id); return r < 0 ? 99 : r; }

// A full, valid pack: keeps what the team brought last time (if still owned) and fills empty slots with suggestions.
export function autoPack(progress, heroIds = [null, null], last = progress.pack) {
  const dragons = ownedDragons(progress);
  const bag = ownedItems(progress);
  const pack = { dragons: [], items: [[], []] };
  for (const d of (last && last.dragons) || []) if (dragons.includes(d) && !pack.dragons.includes(d) && pack.dragons.length < PACK_DRAGONS) pack.dragons.push(d);
  for (const d of [...dragons].sort((a, b) => dragonRank(progress, a) - dragonRank(progress, b))) if (pack.dragons.length < PACK_DRAGONS && !pack.dragons.includes(d)) pack.dragons.push(d);
  const used = new Set();
  for (let s = 0; s < 2; s++) for (const i of ((last && last.items && last.items[s]) || [])) {
    if (bag.includes(i) && !used.has(i) && pack.items[s].length < PACK_ITEMS) { pack.items[s].push(i); used.add(i); }
  }
  // fill turn about, so neither hero gets all the good stuff
  for (let round = 0; round < PACK_ITEMS; round++) for (let s = 0; s < 2; s++) {
    if (pack.items[s].length > round) continue;
    const pick = bag.filter(i => !used.has(i)).sort((a, b) => itemRankFor(heroIds[s], a) - itemRankFor(heroIds[s], b))[0];
    if (pick) { pack.items[s].push(pick); used.add(pick); }
  }
  return pack;
}

// Clean up a pack the player built (drops anything not owned, duplicates, extras).
export function validPack(progress, pack) {
  const dragons = ownedDragons(progress), bag = ownedItems(progress), used = new Set();
  const out = { dragons: [...new Set((pack && pack.dragons) || [])].filter(d => dragons.includes(d)).slice(0, PACK_DRAGONS), items: [[], []] };
  for (let s = 0; s < 2; s++) for (const i of ((pack && pack.items && pack.items[s]) || [])) if (bag.includes(i) && !used.has(i) && out.items[s].length < PACK_ITEMS) { out.items[s].push(i); used.add(i); }
  return out;
}

export function isReplay(progress, id) { return !!(progress.done && progress.done[id]); }

export function available(progress) {
  for (const g of GROUPS) {
    const left = g.filter(id => !progress.done[id]);
    if (left.length) return left;
  }
  return [];
}


export function travelDirection(fromId, toId) {
  const a = PLACES[fromId], b = PLACES[toId];
  const dx = (b.lon - a.lon) * Math.cos(((a.lat + b.lat) / 2) * Math.PI / 180);
  const dy = b.lat - a.lat;
  const diag = ACT_OF[toId] >= 3 || toId === 7;
  return compassBetween(0, 0, dx, dy, diag);
}

export function lastPlace(progress) { return progress.order.length ? progress.order[progress.order.length - 1] : null; }

// Build the campaign config passed to createGame.
export function campaignFor(progress, id, { helper = false, pack = null } = {}) {
  pack = validPack(progress, pack || autoPack(progress));
  const items = {};
  pack.items.forEach((list, slot) => list.forEach(i => { items[i] = slot; }));
  const tokens = progress.tokens.filter(t => PAIR_TOKENS[t.from] && PAIR_TOKENS[t.from].forId === id).map(t => PAIR_TOKENS[t.from].id);
  let sparks = 0;
  if (tokens.includes('eggwarmth')) sparks++;
  if (progress.flags['s4.together'] && ACT_OF[id] === 1) sparks++;
  if (progress.flags['s6.keptTreasure'] && id === 8) sparks++;
  if (progress.flags['s7.keptPebbles'] && ACT_OF[id] === 2) sparks++;
  return {
    // a replay uses the dragons you have now and Ember at his size now; Scenario 1 is where the egg hatches, so it stays an egg
    ember: id === 1 ? 'egg' : progress.ember,
    cards: [...pack.dragons],
    helper,
    sparks,
    mistStart: (progress.mistyNext ? 1 : 0) + (tokens.includes('starpebble') ? -1 : 0),
    flags: { ...progress.flags },
    tokens,
    friends: { ...progress.friends },
    upgrades: progress.upgrades,
    unicorn: progress.unicorn,
    worldMist: progress.worldMist,
    items,                         // what each hero packed: { itemId: slot }
    owned: ownedItems(progress),   // a chest whose treasure is already in the bag stays shut
    replay: isReplay(progress, id),
  };
}

const STICKER_DEFS = {
  's1': { name: 'Egg-cellent!', icon: 'egg' },
  's2': { name: 'Troll Bridge', icon: 'bridge' },
  's2.riddle': { name: 'Riddle Master', icon: 'star', how: "Answer Grumbleguts's riddle at the troll bridge." },
  's2.toll': { name: 'Toll Paid', icon: 'coin', how: "Pay the troll's toll at the troll bridge." },
  's3': { name: 'Unicorn Rescue', icon: 'unicorn' },
  's3.lunch': { name: 'Kind to Ogres', icon: 'heart', how: 'Leave your lunch for the sleepy ogres at Loch Lomond.' },
  's3.quiet': { name: 'Quiet as a Mouse', icon: 'noise', how: 'Sneak Sorcha out at Loch Lomond without leaving lunch and without waking the ogres.' },
  's4': { name: 'Through the Fog', icon: 'mist' },
  's4.together': { name: 'Stronger Together', icon: 'hug', how: 'Choose to stay together in the Glencoe fog.' },
  's5': { name: 'Up Ben Nevis', icon: 'boot' },
  's5.gorm': { name: "Gorm's Pillow Pal", icon: 'heart', how: 'Make friends with Gorm the giant on Ben Nevis.' },
  's6': { name: 'Dragon Express', icon: 'fire' },
  's6.treasure': { name: 'Treasure Keeper', icon: 'coin', how: 'Keep the treasure carriage on the Dragon Express.' },
  's7': { name: 'Fairy Pools', icon: 'pebble' },
  's7.gift': { name: 'A Gift for Nessie', icon: 'hug', how: 'Throw a pebble for Nessie at the Fairy Pools.' },
  's8': { name: 'Castle Defender', icon: 'shield' },
  's9': { name: 'Dragon Mother', icon: 'egg' },
  's9.eggs': { name: 'Every Egg Home', icon: 'heart', how: 'Choose to save every egg from Bogroot.' },
  's10': { name: 'Ring of Fire', icon: 'fire' },
  's10.villagers': { name: 'Villagers Freed', icon: 'villager', how: 'Chase the Mistwalkers to free the muddled villagers.' },
  's11': { name: 'Castle Stormers', icon: 'shield' },
  's12': { name: 'Friend of the Loch', icon: 'heart' },
  'haggis': { name: 'Haggis Hunter', icon: 'haggis', how: 'Find the wee haggis on all 12 adventures. He hides on a square: land on it or next to it!' }, // found the wee haggis on every board (an easter egg)
};
// Stickers without their own `how` are for winning an adventure (sN): the UI says "Win <adventure>".
export function stickerDef(id) {
  if (STICKER_DEFS[id]) return STICKER_DEFS[id];
  if (/^s\d+\.brave$/.test(id)) return { name: 'Brave Try', icon: 'shield', how: 'Have a go at an adventure, even if the Mist wins this time.' };
  return { name: id, icon: 'star' };
}

// After a Retreat the dragons send a helper for the next try at that adventure, until it is won.
export const helperWaiting = (progress, id) => !progress.done[id] && !!(progress.retreats || {})[id];

// Apply a finished scenario to campaign progress. Returns what changed so the UI can celebrate it.
// Treasure is kept only when you open the chest AND win. A replay (the scenario was already won) can raise the
// best score and medal, earn badges and stickers and keep that chest, but never changes the story: no new choices,
// World Mist, helper tokens or Ember growth, and a Retreat on a replay costs nothing.
export function applyOutcome(progress, scenario, state) {
  const id = scenario.id, r = state.outcome.result;
  const replay = !!progress.done[id];
  const res = { result: r, stickers: [], unlocks: [], dragon: null, token: null, actEnd: null, medal: null, replay,
    items: [], score: null, best: null, newBest: false, badges: [] };
  progress.items = progress.items || {};
  progress.best = progress.best || {};
  progress.plays = progress.plays || {};
  progress.plays[id] = (progress.plays[id] || 0) + 1;
  const add = sid => { if (!progress.stickers.includes(sid)) { progress.stickers.push(sid); res.stickers.push(sid); } };
  if (r === 'retreat') {
    if (replay) return res;
    progress.worldMist = Math.min(5, progress.worldMist + 1);
    progress.retreats[id] = (progress.retreats[id] || 0) + 1;
    // a Brave Try sticker the first time a scenario sends you home, so trying is never wasted
    add(`s${id}.brave`);
    return res;
  }
  // treasures opened in a win go in the bag
  for (const t of state.found || []) if (progress.items[t.item] == null) { progress.items[t.item] = 1; res.items.push(t); }
  // score, best score, medal
  const sc = scoreFor(state);
  const before = progress.best[id] || 0;
  res.score = sc;
  res.newBest = sc.total > before;
  if (res.newBest) progress.best[id] = sc.total;
  res.best = progress.best[id];
  const medal = medalFor(id, sc.total);
  const rank = { bronze: 1, silver: 2, gold: 3 };
  if (!progress.medals[id] || rank[medal] > (rank[progress.medals[id]] || 0)) progress.medals[id] = medal;
  res.medal = medal;
  for (const sid of state.stickers || []) add(sid);
  if (!replay) {
    progress.done[id] = r;
    progress.order.push(id);
    progress.worldMist = Math.max(0, Math.min(5, progress.worldMist + (r === 'full' ? -1 : 1)));
    progress.mistyNext = r === 'misty';
    // flags from the scenario's choices
    for (const [k, v] of Object.entries(state.flags || {})) if (typeof v !== 'object') progress.flags[`s${id}.${k}`] = v;
    // dragon + card
    const d = DRAGONS[id];
    if (d && !progress.cards.includes(d.id)) { progress.cards.push(d.id); res.dragon = d; }
    // ember growth
    if (id === 1 && progress.ember === 'egg') { progress.ember = 'hatchling'; res.unlocks.push('ember'); }
    if (id === 5 && progress.ember === 'hatchling') { progress.ember = 'small'; res.unlocks.push('ember-small'); }
    if (id === 9) { progress.ember = 'big'; res.unlocks.push('ember-big'); }
    if (id === 3 && !progress.unicorn) { progress.unicorn = true; res.unlocks.push('unicorn'); }
    // pair token
    const tok = PAIR_TOKENS[id];
    if (tok && !progress.done[tok.forId]) { progress.tokens.push({ from: id }); res.token = tok; }
    add('s' + id);
    if (ACT_END[id]) res.actEnd = ACT_END[id];
  } else if (r === 'full' && progress.done[id] === 'misty') progress.done[id] = 'full';
  // friends made stay friends
  for (const f of state.friendsMade || []) progress.friends[f] = true;
  res.badges = awardBadges({ state, progress, id, score: sc, replay, beatBest: replay && sc.total > before && before > 0 });
  return res;
}

export const UPGRADES = [
  { id: 'move', name: 'Burst of Speed', help: 'Once each adventure, walk 2 more squares on one turn.' }, // id kept for old saves (was +1 Move)
  { id: 'attack', name: 'Golden Touch', help: 'One of your dice is always gold.' }, // id kept for old saves
  { id: 'power', name: 'Power+', help: 'Your special power gets stronger.' },
];

// Each upgrade can be picked once per hero (three acts, three upgrades).
export function hasUpgrade(progress, heroId, upgradeId) {
  return !!(progress.upgrades && progress.upgrades[heroId] && progress.upgrades[heroId][upgradeId]);
}
export function upgradeChoices(progress, heroId) {
  return UPGRADES.map(u => Object.assign({ taken: hasUpgrade(progress, heroId, u.id) }, u));
}

export function applyBadge(progress, heroId, upgradeId, act) {
  if (!UPGRADES.some(x => x.id === upgradeId) || hasUpgrade(progress, heroId, upgradeId)) return false;
  const u = progress.upgrades[heroId] || (progress.upgrades[heroId] = {});
  u[upgradeId] = 1;
  if (act != null) progress.badges[heroId + act] = upgradeId;
  if (progress.repick && progress.repick[heroId]) {
    if (--progress.repick[heroId] <= 0) delete progress.repick[heroId];
  }
  return true;
}

// Upgrades won at the end of an act but never picked: the family tapped "Play again" on the victory card, or closed the
// game before choosing. Returns the first act still owed, { id: its last scenario, act, heroes: [heroId] }, or null.
export function owedUpgrades(progress, heroIds) {
  const ends = Object.entries(ACT_END).filter(([id]) => progress.done[id]);
  for (const [id, act] of ends) {
    const heroes = heroIds.filter(h => {
      const has = UPGRADES.filter(u => hasUpgrade(progress, h, u.id)).length + ((progress.repick || {})[h] || 0);
      return !progress.badges[h + act] && has < Math.min(ends.length, UPGRADES.length);
    });
    if (heroes.length) return { id: +id, act, heroes };
  }
  return null;
}

// Older saves let a hero pick the same upgrade twice (+1 Move twice made heroes fly across the board). Keep one
// of each and give the hero a fresh pick for every doubled one; the map asks for it (progress.repick).
// Returns the heroes that need to pick again.
export function fixUpgrades(progress) {
  const out = [];
  for (const [heroId, u] of Object.entries(progress.upgrades || {})) {
    let extra = 0;
    for (const k of Object.keys(u)) if (u[k] > 1) { extra += u[k] - 1; u[k] = 1; }
    // never more picks than upgrades left to take
    extra = Math.min(extra, UPGRADES.filter(x => !u[x.id]).length);
    if (extra) { progress.repick = progress.repick || {}; progress.repick[heroId] = (progress.repick[heroId] || 0) + extra; }
  }
  for (const [heroId, n] of Object.entries(progress.repick || {})) {
    const left = UPGRADES.filter(x => !hasUpgrade(progress, heroId, x.id)).length;
    if (!left || n <= 0) delete progress.repick[heroId]; else { progress.repick[heroId] = Math.min(n, left); out.push(heroId); }
  }
  return out;
}

export const TYPICAL_PICKS = ['attack', 'move', 'power'];

// A "typical" campaign state on arriving at scenario id (used by the simulator).
export function typicalCampaign(id, packing = null) {
  const p = newProgress();
  for (const g of GROUPS) for (const sid of g) {
    if (sid >= id) continue;
    p.done[sid] = 'full'; p.order.push(sid);
    const d = DRAGONS[sid]; if (d) p.cards.push(d.id);
    if (PAIR_TOKENS[sid] && PAIR_TOKENS[sid].forId === id) p.tokens.push({ from: sid });
  }
  p.ember = id > 9 ? 'big' : id > 5 ? 'small' : id > 1 ? 'hatchling' : 'egg';
  // after each act (scenarios 4, 8 and 11) every hero picks an upgrade, each one only once:
  // a typical family takes Golden Touch first, then Burst of Speed, then Power+
  const acts = Object.keys(ACT_END).filter(a => +a < id).length;
  if (acts) for (const h of Object.keys(HEROES)) p.upgrades[h] = Object.fromEntries(TYPICAL_PICKS.slice(0, acts).map(u => [u, 1]));
  p.unicorn = id > 3;
  // a typical family finds about two thirds of the treasures
  let k = 0;
  for (const [sid, [item]] of Object.entries(TREASURE_OF)) if (+sid < id && k++ % 3 !== 2) p.items[item] = 1;
  return campaignFor(p, id, { pack: packing ? packing(p) : null });
}

// For the simulator: the progress a family would have at scenario id (same as typicalCampaign, without packing).
export function typicalProgress(id) {
  let prog = null;
  typicalCampaign(id, p => { prog = p; return null; });
  return prog;
}
