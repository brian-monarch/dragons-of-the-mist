// Campaign rules: scenario order (always 1 to 12), helper tokens, choices that carry forward, rewards. Pure.
import { compassBetween } from './grid.js';
import { TREASURE_OF } from './data.js';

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
  9: { id: 'eggwarmth', name: 'Dragon Egg Warmth', forId: 10, help: 'At Clava Cairns, a Dragon Spark lets you roll a miss again.' },
  10: { id: 'stoneshard', name: 'Lit Stone Shard', forId: 9, help: "In the Cairngorms, Morag's rune never needs to rest." },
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
  };
}

export function available(progress) {
  for (const g of GROUPS) {
    const left = g.filter(id => !progress.done[id]);
    if (left.length) return left;
  }
  return [];
}

export function isComplete(progress) { return !!progress.done[12]; }

export function travelDirection(fromId, toId) {
  const a = PLACES[fromId], b = PLACES[toId];
  const dx = (b.lon - a.lon) * Math.cos(((a.lat + b.lat) / 2) * Math.PI / 180);
  const dy = b.lat - a.lat;
  const diag = ACT_OF[toId] >= 3 || toId === 7;
  return compassBetween(0, 0, dx, dy, diag);
}

export function lastPlace(progress) { return progress.order.length ? progress.order[progress.order.length - 1] : null; }

// Build the campaign config passed to createGame.
export function campaignFor(progress, id, { helper = false } = {}) {
  const tokens = progress.tokens.filter(t => PAIR_TOKENS[t.from] && PAIR_TOKENS[t.from].forId === id).map(t => PAIR_TOKENS[t.from].id);
  let sparks = 0;
  if (tokens.includes('eggwarmth')) sparks++;
  if (progress.flags['s4.together'] && ACT_OF[id] === 1) sparks++;
  if (progress.flags['s6.keptTreasure'] && id === 8) sparks++;
  if (progress.flags['s7.keptPebbles'] && ACT_OF[id] === 2) sparks++;
  return {
    ember: progress.ember,
    cards: [...progress.cards],
    helper,
    sparks,
    mistStart: (progress.mistyNext ? 1 : 0) + (tokens.includes('starpebble') ? -1 : 0),
    flags: { ...progress.flags },
    tokens,
    friends: { ...progress.friends },
    upgrades: progress.upgrades,
    unicorn: progress.unicorn,
    worldMist: progress.worldMist,
    items: { ...(progress.items || {}) },
  };
}

const STICKER_DEFS = {
  's1': { name: 'Egg-cellent!', icon: 'egg' },
  's2': { name: 'Troll Bridge', icon: 'bridge' },
  's2.riddle': { name: 'Riddle Master', icon: 'star' },
  's2.toll': { name: 'Toll Paid', icon: 'coin' },
  's3': { name: 'Unicorn Rescue', icon: 'unicorn' },
  's3.lunch': { name: 'Kind to Ogres', icon: 'heart' },
  's4': { name: 'Through the Fog', icon: 'mist' },
  's4.together': { name: 'Stronger Together', icon: 'hug' },
  's5': { name: 'Up Ben Nevis', icon: 'boot' },
  's5.gorm': { name: "Gorm's Pillow Pal", icon: 'heart' },
  's6': { name: 'Dragon Express', icon: 'fire' },
  's6.treasure': { name: 'Treasure Keeper', icon: 'coin' },
  's7': { name: 'Fairy Pools', icon: 'pebble' },
  's7.gift': { name: 'A Gift for Nessie', icon: 'hug' },
  's8': { name: 'Castle Defender', icon: 'shield' },
  's9': { name: 'Dragon Mother', icon: 'egg' },
  's9.eggs': { name: 'Every Egg Home', icon: 'heart' },
  's10': { name: 'Ring of Fire', icon: 'fire' },
  's10.villagers': { name: 'Villagers Freed', icon: 'villager' },
};
export function stickerDef(id) {
  if (STICKER_DEFS[id]) return STICKER_DEFS[id];
  if (/^s\d+\.brave$/.test(id)) return { name: 'Brave Try', icon: 'shield' };
  return { name: id, icon: 'star' };
}

// Apply a finished scenario to campaign progress. Returns what changed so the UI can celebrate it.
export function applyOutcome(progress, scenario, state) {
  const id = scenario.id, r = state.outcome.result;
  const res = { result: r, stickers: [], unlocks: [], dragon: null, token: null, actEnd: null, medal: null };
  // treasures are kept whatever happens: a Retreat is still progress
  progress.items = progress.items || {};
  res.items = [];
  for (const t of state.found || []) if (progress.items[t.item] == null) { progress.items[t.item] = t.slot; res.items.push(t); }
  if (r === 'retreat') {
    progress.worldMist = Math.min(5, progress.worldMist + 1);
    progress.retreats[id] = (progress.retreats[id] || 0) + 1;
    // a Brave Try sticker the first time a scenario sends you home, so trying is never wasted
    const sid = `s${id}.brave`;
    if (!progress.stickers.includes(sid)) { progress.stickers.push(sid); res.stickers.push(sid); }
    return res;
  }
  const first = !progress.done[id];
  progress.done[id] = r;
  if (first) progress.order.push(id);
  progress.worldMist = Math.max(0, Math.min(5, progress.worldMist + (r === 'full' ? -1 : 1)));
  progress.mistyNext = r === 'misty';
  // flags from the scenario's choices
  for (const [k, v] of Object.entries(state.flags || {})) if (typeof v !== 'object') progress.flags[`s${id}.${k}`] = v;
  // dragon + card
  const d = DRAGONS[id];
  if (d && !progress.cards.includes(d.id)) { progress.cards.push(d.id); res.dragon = d; }
  // friends
  for (const f of state.friendsMade || []) progress.friends[f] = true;
  // ember growth
  if (id === 1 && progress.ember === 'egg') { progress.ember = 'hatchling'; res.unlocks.push('ember'); }
  if (id === 5 && progress.ember === 'hatchling') { progress.ember = 'small'; res.unlocks.push('ember-small'); }
  if (id === 9) { progress.ember = 'big'; res.unlocks.push('ember-big'); }
  if (id === 3 && !progress.unicorn) { progress.unicorn = true; res.unlocks.push('unicorn'); }
  // pair token
  const tok = PAIR_TOKENS[id];
  if (tok && first && !progress.done[tok.forId]) { progress.tokens.push({ from: id }); res.token = tok; }
  // stickers
  const add = sid => { if (!progress.stickers.includes(sid)) { progress.stickers.push(sid); res.stickers.push(sid); } };
  add('s' + id);
  for (const sid of state.stickers || []) add(sid);
  // medal
  const medal = r === 'full' ? (state.outcome.hearts >= state.outcome.maxHearts * 0.5 ? 'gold' : 'silver') : 'bronze';
  const rank = { bronze: 1, silver: 2, gold: 3 };
  if (!progress.medals[id] || rank[medal] > rank[progress.medals[id]]) progress.medals[id] = medal;
  res.medal = medal;
  if (ACT_END[id]) res.actEnd = ACT_END[id];
  return res;
}

export const UPGRADES = [
  { id: 'move', name: '+1 Move', help: 'Walk one more square every turn.' },
  { id: 'attack', name: '+1 Attack', help: 'Bonk foes a little harder.' },
  { id: 'power', name: 'Power+', help: 'Your special power gets stronger.' },
];

export function applyBadge(progress, heroId, upgradeId, act) {
  const u = progress.upgrades[heroId] || (progress.upgrades[heroId] = {});
  u[upgradeId] = (u[upgradeId] || 0) + 1;
  progress.badges[heroId + act] = upgradeId;
}

// A "typical" campaign state on arriving at scenario id (used by the simulator).
export function typicalCampaign(id) {
  const p = newProgress();
  for (const g of GROUPS) for (const sid of g) {
    if (sid >= id) continue;
    p.done[sid] = 'full'; p.order.push(sid);
    const d = DRAGONS[sid]; if (d) p.cards.push(d.id);
    if (PAIR_TOKENS[sid] && PAIR_TOKENS[sid].forId === id) p.tokens.push({ from: sid });
  }
  p.ember = id > 9 ? 'big' : id > 5 ? 'small' : id > 1 ? 'hatchling' : 'egg';
  p.unicorn = id > 3;
  // a typical family finds about two thirds of the treasures, shared between the players
  let k = 0;
  for (const [sid, [item]] of Object.entries(TREASURE_OF)) if (+sid < id && k++ % 3 !== 2) p.items[item] = k % 2;
  return campaignFor(p, id);
}
