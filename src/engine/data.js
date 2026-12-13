// Static game data: heroes, foes, luck deck, team-ups. Pure.

// ---------------------------------------------------------------- elements
// A 5-way wheel (Brian, Dec 13 2026): Fire -> Ice -> Wind -> Earth -> Water -> Fire. Each element beats the next one
// on the wheel hard (2 gold dice) and the one after that a little (1 gold die); the two behind it beat it back the
// same way (1 black die, 2 black dice).
//   Fire melts Ice · Ice freezes Wind · Wind wears down Earth · Earth soaks up Water · Water puts out Fire
export const ELEMENTS = ['fire', 'water', 'earth', 'wind', 'ice'];
export const ELEMENT_INFO = {
  fire: { name: 'Fire', beats: 'ice', beats2: 'wind', color: '#e0703a', why: 'Fire melts ice!', why2: 'The wind fans the fire!' },
  ice: { name: 'Ice', beats: 'wind', beats2: 'earth', color: '#7cc3e6', why: 'Ice freezes the wind!', why2: 'Ice cracks the rocks!' },
  wind: { name: 'Wind', beats: 'earth', beats2: 'water', color: '#9fb8c8', why: 'Wind blows the dirt away!', why2: 'Wind whips up the water!' },
  earth: { name: 'Earth', beats: 'water', beats2: 'fire', color: '#a0703c', why: 'Earth soaks up water!', why2: 'Earth smothers fire!' },
  water: { name: 'Water', beats: 'fire', beats2: 'ice', color: '#3f8fd0', why: 'Water puts out fire!', why2: 'Water melts the ice!' },
};
export function beats(a, b) { return ELEMENT_INFO[a] && ELEMENT_INFO[a].beats === b; }
export function weakTo(el) { return ELEMENTS.find(e => ELEMENT_INFO[e].beats === el); }
export function bitWeakTo(el) { return ELEMENTS.find(e => ELEMENT_INFO[e].beats2 === el); }
// The element wheel, attacker vs defender: +2 it beats them hard, +1 a little, -1 they beat it a little, -2 hard,
// 0 the same element. A hero's throw gets that many gold (+) or black (-) dice.
export function matchup(att, def) {
  const A = ELEMENT_INFO[att], D = ELEMENT_INFO[def];
  if (!A || !D || att === def) return 0;
  return A.beats === def ? 2 : A.beats2 === def ? 1 : D.beats === att ? -2 : D.beats2 === att ? -1 : 0;
}
// Only the hard counters (the old +1/-1/0): Mist creatures' bumps and the hero powers still use just these.
export function hardMatchup(att, def) { const m = matchup(att, def); return m === 2 ? 1 : m === -2 ? -1 : 0; }
// The line for a clash, from the winning side: "Fire melts ice!" / "Earth smothers fire!" ('' for a tie)
export function clashWhy(att, def) {
  const m = matchup(att, def);
  return m === 2 ? ELEMENT_INFO[att].why : m === 1 ? ELEMENT_INFO[att].why2 : m === -2 ? ELEMENT_INFO[def].why : m === -1 ? ELEMENT_INFO[def].why2 : '';
}
// "2 gold dice!" / "1 gold die!" / "1 black die." / "2 black dice."
export function edgeSay(m) { const k = Math.abs(m); return m > 0 ? `${k} gold ${k === 1 ? 'die' : 'dice'}!` : m < 0 ? `${k} black ${k === 1 ? 'die' : 'dice'}.` : ''; }
// Gold and black dice. A gold die has a second double star where a spark was; a black die has a spark where its
// double star was. A gold and a black cancel out. Never more than DICE_CAP dice in a throw: an extra die past that
// turns one gold instead.
export const GOLD_GOOD = 2;      // gold dice when your element beats theirs hard ("Fire melts ice! 2 gold dice!")
export const BLACK_BAD = 2;      // black dice when their element beats yours hard
export const DICE_CAP = 6;       // most dice in one throw
export const STRONG_BONUS = GOLD_GOOD; // old names, kept for any old import
export const WEAK_PENALTY = BLACK_BAD;
export const SPARKS_FULL = 6;    // sparks that fill Ember's meter
export const ROAR_HEARTS = 3;    // Ember's Roar: hearts off one foe
// Dice a hero throws in an element = the 1-5 number on the hero card. Every hero has a 5-4-3-2-1 ladder: 5 in their own
// element, 4 in the one that beats their weakness (plan B), 1 in the element that beats them.
export function diceFor(rating) { return Math.max(0, Math.min(5, rating || 0)); }

// Treasures: found in a chest hidden in each scenario 2-9, kept (in the team's bag) once you open it AND win.
// Before each scenario every hero packs up to 2 of them.
// el: +1 die in that element, always. block: stops 1 heart of the first bump each round. luck: Ember's meter
// starts 2 sparks up. heart: +1 heart.
export const ITEMS = {
  shell:     { id: 'shell', name: 'Selkie Shell', el: 'water', help: '+1 Water die on every attack.' },
  feather:   { id: 'feather', name: 'Golden Eagle Feather', el: 'wind', help: '+1 Wind die on every attack.' },
  heather:   { id: 'heather', name: 'Lucky White Heather', luck: 1, help: "Ember's meter starts with 2 sparks." },
  crystal:   { id: 'crystal', name: 'Frost Crystal', el: 'ice', help: '+1 Ice die on every attack.' },
  emberstone:{ id: 'emberstone', name: 'Ember Stone', el: 'fire', help: '+1 Fire die on every attack.' },
  pebble:    { id: 'pebble', name: 'Knotwork Pebble', el: 'earth', help: '+1 Earth die on every attack.' },
  shield:    { id: 'shield', name: 'Tartan Shield', block: 1, help: 'Blocks 1 heart of the first bump each round.' },
  bannock:   { id: 'bannock', name: "Grannie's Bannock", heart: 1, help: '+1 heart, always.' },
  // badge rewards (Record Book): earned, never found in a chest
  boots:     { id: 'boots', name: 'Bog Boots', move: 1, badge: true, help: 'Walk 1 more square every turn.' },
  brooch:    { id: 'brooch', name: 'Thistle Brooch', strong: 1, badge: true, help: '+1 gold die when your element beats the foe.' },
  quaich:    { id: 'quaich', name: 'Silver Quaich', rest: 1, badge: true, help: 'Resting heals 1 more heart.' },
  acorn:     { id: 'acorn', name: 'Golden Acorn', cool: 1, badge: true, help: 'Your power is ready 1 turn sooner.' },
};
export const PACK_DRAGONS = 3;   // dragons the team brings into a scenario
export const PACK_ITEMS = 2;     // items each hero brings
// which treasure each scenario hides, and whether it is a secret (only shows up when a hero is right next to it)
// optional third value: a hand-picked square (used where the automatic spot fell on the main path)
// [item, secret, [x, y]]: each chest waits in a far corner or edge, off the heroes' natural path (a risky detour)
export const TREASURE_OF = { 2: ['shell', false, [0, 7]], 3: ['feather', true, [1, 0]], 4: ['heather', false, [0, 7]],
  5: ['crystal', true, [6, 0]], 6: ['emberstone', false, [1, 0]], 7: ['pebble', true, [6, 6]], 8: ['shield', false, [5, 7]],
  9: ['bannock', true, [0, 7]] };

// The dragon die: 3 stars, 1 double star, 2 sparks (Brian, Dec 8). A face is the hearts it takes off: 1, 2, or 0 for a spark
// (a spark goes into Ember's meter instead).
export const DIE_FACES = [1, 1, 1, 2, 0, 0];
export const GOLD_FACES = [1, 1, 1, 2, 2, 0];   // a spark became a second double star
export const BLACK_FACES = [1, 1, 1, 0, 0, 0];  // the double star became a spark
export function dieFace(r, kind = 'n') { const f = kind === 'g' ? GOLD_FACES : kind === 'b' ? BLACK_FACES : DIE_FACES; return f[Math.min(5, Math.floor(r * 6))]; }

// The Mist die: what a Mist creature throws when it bumps a hero. 1 mist puff (a miss), 4 claws, 1 double claw:
// on average exactly 1 heart a die, so N dice take N hearts on average, the same as the old fixed bump of N.
export const MIST_DIE_FACES = [0, 1, 1, 1, 1, 2];
export const MIST_BLACK_FACES = [0, 1, 1, 1, 1, 0]; // a dragon blackened it: the double claw became a puff of mist
export function mistDieFace(r, black = false) { return (black ? MIST_BLACK_FACES : MIST_DIE_FACES)[Math.min(5, Math.floor(r * 6))]; }

export const HEROES = {
  rory: {
    id: 'rory', role: 'Dragon Rider', slot: 0, move: 4, speed: 3, hearts: 7, main: 'fire',
    elements: { fire: 5, earth: 4, wind: 3, ice: 2, water: 1 },
    names: ['Rory', 'Nolan'], // the only names: the narrator has a recording of each
    cloaks: ['#d9643a', '#3a7bd9', '#7a4bc4'],
    power: 'firepuff',
    blurb: 'Rides Ember the baby dragon. Brave and fiery!',
    weakness: 'Water puts out fire: water foes hit him harder.',
  },
  isla: {
    id: 'isla', role: 'Sky Pathfinder', slot: 0, move: 4, speed: 4, hearts: 6, main: 'wind',
    elements: { wind: 5, fire: 4, water: 3, earth: 2, ice: 1 },
    names: ['Isla', 'Lydia', 'Julia'],
    cloaks: ['#2f9c8f', '#e0a93a', '#d65f8c'],
    power: 'glide',
    blurb: 'Carries the Living Map and glides on the wind. The fastest hero!',
    weakness: 'Ice freezes the wind: ice foes hit her harder. Fewest hearts.',
  },
  hamish: {
    id: 'hamish', role: 'Shield of the Glen', slot: 1, move: 3, speed: 1, hearts: 10, main: 'earth',
    elements: { earth: 5, ice: 4, fire: 3, water: 2, wind: 1 },
    names: ['Hamish', 'Chris'],
    cloaks: ['#3f7d4e', '#9c3b3b', '#36598f'],
    power: 'caber',
    blurb: 'Big, strong and hard to knock down. His shield blocks 1 heart of every bump.',
    weakness: 'Goes last, and wind wears down earth: wind foes hit harder.',
  },
  morag: {
    id: 'morag', role: 'Frost Rune-Weaver', slot: 1, move: 3, speed: 2, hearts: 8, main: 'ice',
    elements: { ice: 5, water: 4, wind: 3, earth: 2, fire: 1 },
    names: ['Morag', 'Sarah', 'Jess'],
    cloaks: ['#6a5acd', '#2e8b9a', '#c25a7c'],
    power: 'rune',
    blurb: 'Snow and water magic. Her Healing Rune gives both heroes hearts back.',
    weakness: 'Fire melts ice: fire foes hit her harder.',
  },
  // the four heroes added in December 2026 (open from the start, same name buttons as the first four)
  callum: {
    id: 'callum', role: 'Loch Skimmer', slot: 0, move: 4, speed: 5, hearts: 6, main: 'water',
    elements: { water: 5, wind: 4, ice: 3, fire: 2, earth: 1 },
    names: ['Callum', 'Nolan'],
    cloaks: ['#2b7fb8', '#e07b39', '#3d8f5a'],
    power: 'skim', wade: 1,
    trait: 'Swimmer: wades through 1 water square each move.',
    blurb: 'A fisher boy from Skye with a pocket full of flat stones. The fastest hero, and he can wade through water!',
    weakness: 'Earth soaks up water: earth foes hit him harder. Few hearts.',
  },
  flora: {
    id: 'flora', role: 'Heather Keeper', slot: 0, move: 4, speed: 2, hearts: 8, main: 'earth',
    elements: { earth: 5, ice: 4, water: 3, fire: 2, wind: 1 },
    names: ['Flora', 'Julia', 'Lydia'],
    cloaks: ['#8a5bb0', '#c9a227', '#c2573e'],
    power: 'snare', surefoot: true,
    trait: 'Heather-footed: bogs never slow her down.',
    blurb: 'A wild girl from Loch Lomond who talks to plants. Her brambles hold the Mist creatures still!',
    weakness: 'Wind wears down earth: wind foes hit her harder.',
  },
  angus: {
    id: 'angus', role: 'The Piper', slot: 1, move: 3, speed: 3, hearts: 8, main: 'wind',
    elements: { wind: 5, fire: 4, water: 3, earth: 2, ice: 1 },
    names: ['Angus', 'Chris'],
    cloaks: ['#2f5d9e', '#7a3b8f', '#a33a3a'],
    power: 'tune', fiveReach: 2,
    trait: 'Loud Pipes: can High Five from 2 squares away.',
    blurb: 'The piper of Edinburgh Castle. His tunes make his partner faster and stronger!',
    weakness: 'Ice freezes the wind: ice foes hit him harder.',
  },
  effie: {
    id: 'effie', role: 'Dragon Smith', slot: 1, move: 3, speed: 2, hearts: 10, main: 'fire',
    elements: { fire: 5, earth: 4, ice: 3, wind: 2, water: 1 },
    names: ['Effie', 'Sarah', 'Jess'],
    cloaks: ['#b5502f', '#4a6b8a', '#6b8e3a'],
    power: 'smash', smith: true,
    trait: "Smith's Strength: double damage to walls, gates and crates.",
    blurb: 'The blacksmith who shovels coal for the Dragon Express. Her hammer hits every foe around her!',
    weakness: 'Water puts out fire: water foes hit her harder.',
  },
};
// which heroes each player picks from
export const KID_HEROES = ['rory', 'isla', 'callum', 'flora'];
export const GROWN_HEROES = ['hamish', 'morag', 'angus', 'effie'];

export const POWERS = {
  firepuff: { name: 'Fire Puff', icon: 'fire', el: 'fire', needsDir: true, cooldown: 2, help: 'Ember throws 3 Fire dice down a line of 3 squares. Every foe in it loses the stars, and ice foes lose double!' },
  glide: { name: 'Glide', icon: 'wind', el: 'wind', needsTile: true, cooldown: 2, help: 'Fly up to 4 more squares, over water, walls and foes!' },
  mapread: { name: 'Map Read', icon: 'map', cooldown: 0, help: 'Read the map to clear the fog nearby.' },
  caber: { name: 'Caber Toss', icon: 'caber', el: 'earth', needsTarget: true, cooldown: 2, help: 'Roll Earth dice +2 and knock the foe back 2 squares!' },
  rune: { name: 'Healing Rune', icon: 'rune', el: 'water', cooldown: 2, help: 'Both heroes get 3 hearts back.' },
  skim: { name: 'Skimming Stone', icon: 'skim', needsRanged: true, range: 3, cooldown: 2, help: 'Skim a stone at a foe up to 3 squares away in a straight line!' },
  snare: { name: 'Bramble Snare', icon: 'snare', needsFar: true, range: 3, cooldown: 2, help: 'Vines grab a foe up to 3 squares away: it skips its next move and bump.' },
  tune: { name: 'Rousing Tune', icon: 'tune', needsTile: true, cooldown: 2, help: 'Your partner moves right now, and gets 1 more die on their next throw!' },
  smash: { name: 'Anvil Smash', icon: 'smash', el: 'fire', cooldown: 2, help: 'Throw 4 Fire dice at every foe next to you at once!' },
  unicorn: { name: 'Unicorn Call', icon: 'unicorn', needsTile: true, cooldown: 99, help: 'Sorcha carries a hero far away and heals 1.' },
};

export const EMBER = {
  egg: { puffLen: 0, puffDice: 0 },
  hatchling: { puffLen: 3, puffDice: 0 },
  small: { puffLen: 3, puffDice: 1 },
  big: { puffLen: 4, puffDice: 2 },
};

export const FOES = {
  mistwalker: { name: 'Mistwalker', el: 'wind', hp: 3, move: 2, dice: 2, says: 'Mmmisty...' },
  snowwalker: { name: 'Snowy Mistwalker', el: 'ice', hp: 3, move: 1, dice: 2, says: 'Mmmbrrr...' },
  bogwalker: { name: 'Bog Mistwalker', el: 'water', hp: 3, move: 1, dice: 2, says: 'Mmmsquelch...' },
  wisp: { name: 'Wisp', el: 'fire', hp: 2, move: 3, dice: 2, swims: true, says: 'Flicker-flicker!' },
  cairnie: { name: 'Cairnie', el: 'earth', hp: 4, move: 1, dice: 2, heavy: true, wakeRange: 2, says: 'Rrrumble...' },
  rattlebones: { name: 'Captain Rattlebones', el: 'ice', hp: 6, move: 2, dice: 3, boss: true, summonEvery: 2, says: 'Rattle rattle! Toot!' },
  grumbleguts: { name: 'Grumbleguts the Troll', el: 'earth', hp: 8, move: 0, dice: 3, boss: true, says: 'Pay the toll!' },
  ogre: { name: 'Ogre Grunt', el: 'earth', hp: 4, move: 2, dice: 2, says: 'Soup time!' },
  mudge: { name: 'Mudge', el: 'earth', hp: 6, move: 2, dice: 3, says: 'Hungry!' },
  fudge: { name: 'Fudge', el: 'earth', hp: 6, move: 2, dice: 3, says: 'Hungrier!' },
  bogroot: { name: 'Ogre King Bogroot', el: 'water', hp: 10, move: 2, dice: 3, boss: true, summonEvery: 3, says: 'Bring me eggs!' },
  gorm: { name: 'Gorm the Giant', el: 'ice', hp: 12, move: 0, dice: 3, boss: true, says: 'Zzzz... SNOWBALL!' },
  snowtroll: { name: 'Snow Troll', el: 'ice', hp: 4, move: 1, dice: 2, says: 'Grrr-brrr!' },
  // the five bosses added on Dec 9 2026 (one boss per scenario, freed when you win it: BOSS_OF)
  clank: { name: 'Sir Clank', el: 'ice', hp: 4, move: 1, dice: 2, boss: true, says: 'Clank... clank... halt!' },
  stag: { name: 'The Grey Stag', el: 'wind', hp: 8, move: 3, dice: 3, boss: true, heavy: true, says: 'Hrrraaough!' },
  smudge: { name: 'Smudge the Soot Bogle', el: 'fire', hp: 5, move: 2, dice: 2, boss: true, summonEvery: 3, summons: 'wisp', says: 'Hee hee! Soot in your eye!' },
  kelpie: { name: 'The Kelpie', el: 'water', hp: 8, move: 3, dice: 3, boss: true, swims: true, summonEvery: 2, summons: 'bogwalker', says: 'Neeeigh... come for a ride...' },
  blueman: { name: 'The Blue Man of the Minch', el: 'wind', hp: 9, move: 2, dice: 3, boss: true, heavy: true, swims: true, summonEvery: 3, summons: 'bogwalker', says: 'Storm and spray! Storm and spray!' },
  tentacle: { name: 'Gloom Tentacle', el: 'water', hp: 3, move: 0, dice: 2, reach: 2, says: 'Gloooom...' },
  // not creatures: a crumbly bit of the old castle wall at Urquhart (bonk it down), and Nessie herself in the finale
  ruinwall: { name: 'Crumbly Wall', el: 'earth', hp: 6, move: 0, dice: 0, thing: true, says: 'Crrrumble...' },
  nessie: { name: 'Nessie, Queen of the Loch', el: 'water', hp: 2, move: 0, dice: 0, boss: true, friend: true, says: 'Mmmm... my Pearl...' },
};

// Each scenario's boss (Brian, Dec 9 2026): when you win the scenario, its boss turns back into its true self.
// The ordinary Mist creatures stay misty until the very end (scenario 12).
export const BOSS_OF = { 1: 'clank', 2: 'grumbleguts', 3: 'mudge', 4: 'stag', 5: 'gorm', 6: 'smudge', 7: 'kelpie', 8: 'blueman',
  9: 'fudge', 10: 'rattlebones', 11: 'bogroot', 12: 'nessie' };

// Dragon Cards: once-per-scenario free actions from woken dragons.
export const DRAGON_CARDS = {
  ember: { name: "Ember's Warm Puff", help: 'Push the Mist Clock back 1, and both heroes get a gold die on their next throw.' },
  bramble: { name: "Bramble's Splash", help: 'Push every foe next to a hero 2 squares away.' },
  thistle: { name: "Thistle's Prickles", help: 'This round, foes that bump you take 1, and every Mist creature throws a black die.' },
  corrie: { name: "Corrie's Cloud", help: 'Foes lose track of you for a round.' },
  frost: { name: "Frost's Freeze", help: 'All foes skip their next move.' },
  puffer: { name: "Puffer's Steam", help: 'Blow away every foe within 2 squares.' },
  selkie: { name: "Selkie's Wave", help: 'Both heroes heal 3 and may swim this round.' },
  granite: { name: "Granite's Wall", help: 'Foes next to you are stuck for a round.' },
  ailsa: { name: "Mother's Wing", help: 'Both heroes heal 3 and the Mist goes back 1.' },
  stonewing: { name: "Stonewing's Glow", help: 'Recharge every power, and both heroes get a gold die on their next throw.' },
};
