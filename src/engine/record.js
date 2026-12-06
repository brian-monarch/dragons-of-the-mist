// The Record Book: scores, medals and badges. Pure (runs in Node for the simulator and tests).
//
// Score (a team score, only for a win):
//   every foe sent packing 10 · a boss 50 · a treasure chest opened 50 · every heart left 5
//   speed: 20 for every round faster than the scenario's par (rounds, never the clock: slow reading costs nothing)
//   Full Victory 100 · Misty Victory 30
// Medal: any win is bronze; silver and gold need the scores in MEDAL_AT (set from the simulator, sim/medals.mjs).
import { ITEMS, TREASURE_OF, ELEMENTS } from './data.js';

export const POINTS = { foe: 10, boss: 50, chest: 50, heart: 5, round: 20, full: 100, misty: 30 };

// Par rounds (a typical winning game, from the simulator) and the silver/gold scores for each scenario.
// Re-run `node sim/medals.mjs` after changing a scenario and paste its table here.
export const PAR = { 1: 6, 2: 4, 3: 5, 4: 5, 5: 6, 6: 7, 7: 6, 8: 6, 9: 7, 10: 6, 11: 7, 12: 6 };
export const MEDAL_AT = { 1: [200, 220], 2: [210, 240], 3: [210, 240], 4: [250, 270], 5: [220, 270], 6: [250, 280],
  7: [210, 250], 8: [240, 270], 9: [230, 290], 10: [210, 230], 11: [200, 230], 12: [210, 280] };

export function scoreFor(state) {
  const r = state.outcome && state.outcome.result;
  if (r !== 'full' && r !== 'misty') return { total: 0, parts: [] };
  const st = state.stats || {};
  const hearts = state.heroes.reduce((s, h) => s + Math.max(0, h.hearts), 0);
  const par = PAR[state.scenarioId] || 10;
  const fast = Math.max(0, par - state.round);
  const parts = [
    { id: 'foes', label: 'Foes popped', n: st.defeated || 0, pts: (st.defeated || 0) * POINTS.foe },
    { id: 'boss', label: 'Bosses beaten', n: st.bosses || 0, pts: (st.bosses || 0) * POINTS.boss },
    { id: 'chest', label: 'Treasure opened', n: (state.found || []).length, pts: (state.found || []).length * POINTS.chest },
    { id: 'hearts', label: 'Hearts left', n: hearts, pts: hearts * POINTS.heart },
    { id: 'speed', label: `Speed (${state.round} rounds)`, n: fast, pts: fast * POINTS.round },
    { id: 'win', label: r === 'full' ? 'Full Victory' : 'Misty Victory', n: 1, pts: r === 'full' ? POINTS.full : POINTS.misty },
  ].filter(p => p.pts > 0);
  return { total: parts.reduce((s, p) => s + p.pts, 0), parts };
}

export function medalFor(id, total) {
  const [silver, gold] = MEDAL_AT[id] || [Infinity, Infinity];
  return total >= gold ? 'gold' : total >= silver ? 'silver' : 'bronze';
}

// ---------------------------------------------------------------- badges
// ctx: { state, progress (after this win), id, score, replay, beatBest }
const CHESTS = Object.values(TREASURE_OF).map(t => t[0]);
const kept = p => CHESTS.filter(i => p.items && p.items[i] != null).length;
const golds = (p, ids) => ids.every(i => p.medals && p.medals[i] === 'gold');
export const BADGES = [
  { id: 'popper', name: 'Mist Popper', icon: 'mist', how: 'Pop 6 foes in one adventure.', check: c => (c.state.stats.defeated || 0) >= 6 },
  { id: 'granite', name: 'Tough as Granite', icon: 'shield', how: 'Win and lose 3 hearts or fewer.', check: c => (c.state.stats.hurt || 0) <= 3 },
  { id: 'quick', name: 'Quick as the Wind', icon: 'wind', how: 'Win faster than usual.', reward: 'boots', check: c => c.state.round < (PAR[c.id] || 10) },
  { id: 'double', name: 'Triple Double!', icon: 'star', how: 'Throw 3 double stars at once.', check: c => (c.state.stats.bestDoubles || 0) >= 3 },
  { id: 'mighty', name: 'Mighty Throw', icon: 'fire', how: 'Take 6 hearts off with one throw.', check: c => (c.state.stats.bestThrow || 0) >= 6 },
  { id: 'rainbow', name: 'Element Rainbow', icon: 'wheel', how: 'Attack with 4 different elements in one adventure.', reward: 'brooch', check: c => ELEMENTS.filter(e => (c.state.stats.els || {})[e]).length >= 4 },
  { id: 'roar2', name: 'Double Roar', icon: 'dragon', how: "Call Ember's Roar twice in one adventure.", check: c => (c.state.stats.roars || 0) >= 2 },
  { id: 'expert', name: 'Element Expert', icon: 'wheel', how: 'Use the element that beats the foe 6 times.', check: c => (c.state.stats.strong || 0) >= 6 },
  { id: 'highfive', name: 'High Five Friends', icon: 'hug', how: 'High five 3 times in one adventure.', check: c => (c.state.stats.highfives || 0) >= 3 },
  { id: 'friends', name: 'Dragon Friends', icon: 'card', how: 'Play 3 Dragon Cards in one adventure.', check: c => (c.state.stats.cardsUsed || 0) >= 3 },
  { id: 'justus', name: 'Just Us Two', icon: 'heart', how: 'Win with Dragon Cards packed but none played.', check: c => c.state.cards.length > 0 && !(c.state.stats.cardsUsed || 0) },
  { id: 'never', name: 'Never Give Up', icon: 'campfire', how: 'Win after a hero got tired.', check: c => (c.state.stats.tired || 0) > 0 },
  { id: 'mistbuster', name: 'Mist Buster', icon: 'mist', how: 'Win with the Mist Clock at 2 or lower.', check: c => c.state.mist <= 2 },
  { id: 'hunter', name: 'Treasure Hunter', icon: 'coin', how: 'Keep 4 treasures.', reward: 'quaich', check: c => kept(c.progress) >= 4 },
  { id: 'chests', name: 'Every Chest', icon: 'coin', how: 'Keep all 8 treasures.', check: c => kept(c.progress) >= CHESTS.length },
  { id: 'better', name: 'Better Than Ever', icon: 'star', how: 'Beat your best score on a replay.', check: c => c.replay && c.beatBest },
  { id: 'act1', name: 'Act 1 Champion', icon: 'medalGold', how: 'Gold medals on scenarios 1 to 4.', check: c => golds(c.progress, [1, 2, 3, 4]) },
  { id: 'act2', name: 'Act 2 Champion', icon: 'medalGold', how: 'Gold medals on scenarios 5 to 8.', check: c => golds(c.progress, [5, 6, 7, 8]) },
  { id: 'goldrush', name: 'Gold Rush', icon: 'medalGold', how: 'Win 5 gold medals.', reward: 'acorn', check: c => Object.values(c.progress.medals || {}).filter(m => m === 'gold').length >= 5 },
];
export function badgeDef(id) { return BADGES.find(b => b.id === id) || null; }

// Which new badges a win earns. Mutates progress.awards and gives any reward item. Returns [{ id, reward }].
export function awardBadges(ctx) {
  const p = ctx.progress;
  p.awards = p.awards || {};
  const out = [];
  for (const b of BADGES) {
    if (p.awards[b.id]) continue;
    let ok = false;
    try { ok = !!b.check(ctx); } catch { ok = false; }
    if (!ok) continue;
    p.awards[b.id] = ctx.id;
    if (b.reward && ITEMS[b.reward] && p.items[b.reward] == null) p.items[b.reward] = 1;
    out.push({ id: b.id, reward: b.reward || null });
  }
  return out;
}
