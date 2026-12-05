// Static game data: heroes, foes, luck deck, team-ups. Pure.

// ---------------------------------------------------------------- elements
// A 5-way wheel: each element beats one, is weak to one, and is neutral to the other two.
//   Fire melts Ice · Ice freezes Wind · Wind wears down Earth · Earth soaks up Water · Water puts out Fire
export const ELEMENTS = ['fire', 'water', 'earth', 'wind', 'ice'];
export const ELEMENT_INFO = {
  fire: { name: 'Fire', beats: 'ice', color: '#e0703a', why: 'Fire melts ice!' },
  ice: { name: 'Ice', beats: 'wind', color: '#7cc3e6', why: 'Ice freezes the wind!' },
  wind: { name: 'Wind', beats: 'earth', color: '#9fb8c8', why: 'Wind blows the dirt away!' },
  earth: { name: 'Earth', beats: 'water', color: '#a0703c', why: 'Earth soaks up water!' },
  water: { name: 'Water', beats: 'fire', color: '#3f8fd0', why: 'Water puts out fire!' },
};
export function beats(a, b) { return ELEMENT_INFO[a] && ELEMENT_INFO[a].beats === b; }
export function weakTo(el) { return ELEMENTS.find(e => ELEMENT_INFO[e].beats === el); }
// +1 strong, -1 weak, 0 neutral, attacker element vs defender element
export function matchup(att, def) { return beats(att, def) ? 1 : beats(def, att) ? -1 : 0; }
export const STRONG_BONUS = 3;   // extra dice when your element beats theirs ("Fire melts ice! 3 more dice!")
export const WEAK_PENALTY = 1;   // one die fewer when their element beats yours (never below 1)
export const SPARKS_FULL = 6;    // sparks that fill Ember's meter
export const ROAR_HEARTS = 3;    // Ember's Roar: hearts off one foe
// Dice a hero throws in an element, from the 1-5 rating on the hero card: 5 -> 3 dice, 3-4 -> 2, 1-2 -> 1.
export function diceFor(rating) { return rating >= 5 ? 3 : rating >= 3 ? 2 : rating >= 1 ? 1 : 0; }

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
  brooch:    { id: 'brooch', name: 'Thistle Brooch', strong: 1, badge: true, help: '+1 die when your element beats the foe.' },
  quaich:    { id: 'quaich', name: 'Silver Quaich', rest: 1, badge: true, help: 'Resting heals 1 more heart.' },
  acorn:     { id: 'acorn', name: 'Golden Acorn', cool: 1, badge: true, help: 'Your power is ready 1 turn sooner.' },
};
export const PACK_DRAGONS = 3;   // dragons the team brings into a scenario
export const PACK_ITEMS = 2;     // items each hero brings
// which treasure each scenario hides, and whether it is a secret (only shows up when a hero is right next to it)
// optional third value: a hand-picked square (used where the automatic spot fell on the main path)
// [item, secret, [x, y]]: each chest waits in a far corner or edge, off the heroes' natural path (a risky detour)
export const TREASURE_OF = { 2: ['shell', false, [0, 7]], 3: ['feather', true, [1, 0]], 4: ['heather', false, [0, 7]],
  5: ['crystal', true, [6, 0]], 6: ['emberstone', false, [3, 0]], 7: ['pebble', true, [6, 6]], 8: ['shield', false, [5, 7]],
  9: ['bannock', true, [0, 7]] };

// The dragon die: 2 stars, 1 double star, 3 sparks. A face is the hearts it takes off: 1, 2, or 0 for a spark
// (a spark goes into Ember's meter instead).
export const DIE_FACES = [1, 1, 2, 0, 0, 0];
export function dieFace(r) { return DIE_FACES[Math.min(5, Math.floor(r * 6))]; }

export const HEROES = {
  rory: {
    id: 'rory', role: 'Dragon Rider', slot: 0, move: 4, speed: 3, hearts: 7, main: 'fire',
    elements: { fire: 5, earth: 3, wind: 2, ice: 2, water: 1 },
    names: ['Rory', 'Nolan'], // the only names: the narrator has a recording of each
    cloaks: ['#d9643a', '#3a7bd9', '#7a4bc4'],
    power: 'firepuff',
    blurb: 'Rides Ember the baby dragon. Brave and fiery!',
    weakness: 'Water puts out fire: water foes hit him harder.',
  },
  isla: {
    id: 'isla', role: 'Sky Pathfinder', slot: 0, move: 4, speed: 4, hearts: 6, main: 'wind',
    elements: { wind: 5, ice: 3, water: 2, fire: 2, earth: 1 },
    names: ['Isla', 'Lydia', 'Julia'],
    cloaks: ['#2f9c8f', '#e0a93a', '#d65f8c'],
    power: 'glide',
    blurb: 'Carries the Living Map and glides on the wind. The fastest hero!',
    weakness: 'Ice freezes the wind: ice foes hit her harder. Fewest hearts.',
  },
  hamish: {
    id: 'hamish', role: 'Shield of the Glen', slot: 1, move: 3, speed: 1, hearts: 10, main: 'earth',
    elements: { earth: 5, ice: 3, water: 2, fire: 2, wind: 1 },
    names: ['Hamish', 'Chris'],
    cloaks: ['#3f7d4e', '#9c3b3b', '#36598f'],
    power: 'caber',
    blurb: 'Big, strong and hard to knock down. His shield blocks 1 heart of every bump.',
    weakness: 'Goes last, and wind wears down earth: wind foes hit harder.',
  },
  morag: {
    id: 'morag', role: 'Frost Rune-Weaver', slot: 1, move: 3, speed: 2, hearts: 8, main: 'ice',
    elements: { ice: 5, water: 4, wind: 2, earth: 1, fire: 1 },
    names: ['Morag', 'Sarah', 'Jess'],
    cloaks: ['#6a5acd', '#2e8b9a', '#c25a7c'],
    power: 'rune',
    blurb: 'Snow and water magic. Her Healing Rune gives both heroes hearts back.',
    weakness: 'Fire melts ice: fire foes hit her harder.',
  },
};

export const POWERS = {
  firepuff: { name: 'Fire Puff', icon: 'fire', el: 'fire', needsDir: true, cooldown: 2, help: 'Ember puffs fire down a line of 3 squares. Roll Fire dice against every foe in it!' },
  glide: { name: 'Glide', icon: 'wind', el: 'wind', needsTile: true, cooldown: 2, help: 'Fly up to 4 more squares, over water, walls and foes!' },
  mapread: { name: 'Map Read', icon: 'map', cooldown: 0, help: 'Read the map to clear the fog nearby.' },
  caber: { name: 'Caber Toss', icon: 'caber', el: 'earth', needsTarget: true, cooldown: 2, help: 'Roll Earth dice +2 and knock the foe back 2 squares!' },
  rune: { name: 'Healing Rune', icon: 'rune', el: 'water', cooldown: 2, help: 'Both heroes get 3 hearts back.' },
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
  rattlebones: { name: 'Captain Rattlebones', el: 'ice', hp: 6, move: 2, dice: 3, boss: true, summonEvery: 2, says: 'Rattle rattle! Toot!' },
  grumbleguts: { name: 'Grumbleguts the Troll', el: 'earth', hp: 8, move: 0, dice: 3, boss: true, says: 'Pay the toll!' },
  ogre: { name: 'Ogre Grunt', el: 'earth', hp: 4, move: 2, dice: 2, says: 'Soup time!' },
  mudge: { name: 'Mudge', el: 'earth', hp: 6, move: 2, dice: 3, says: 'Hungry!' },
  fudge: { name: 'Fudge', el: 'earth', hp: 6, move: 2, dice: 3, says: 'Hungrier!' },
  bogroot: { name: 'Ogre King Bogroot', el: 'water', hp: 10, move: 2, dice: 3, boss: true, summonEvery: 3, says: 'Bring me eggs!' },
  gorm: { name: 'Gorm the Giant', el: 'ice', hp: 12, move: 0, dice: 3, boss: true, says: 'Zzzz... SNOWBALL!' },
  snowtroll: { name: 'Snow Troll', el: 'ice', hp: 4, move: 1, dice: 2, says: 'Grrr-brrr!' },
  tentacle: { name: 'Gloom Tentacle', el: 'water', hp: 3, move: 0, dice: 2, reach: 2, says: 'Gloooom...' },
  // not creatures: a crumbly bit of the old castle wall at Urquhart (bonk it down), and Nessie herself in the finale
  ruinwall: { name: 'Crumbly Wall', el: 'earth', hp: 6, move: 0, dice: 0, thing: true, says: 'Crrrumble...' },
  nessie: { name: 'Nessie, Queen of the Loch', el: 'water', hp: 2, move: 0, dice: 0, boss: true, friend: true, says: 'Mmmm... my Pearl...' },
};

// Gloomhaven-style attack modifier deck, kid flavoured.
export function baseLuckDeck(extraSparks = 0) {
  const d = ['0', '0', '0', '+1', '+1', '-1', '-1', '+2', 'x2', 'miss'];
  for (let i = 0; i < extraSparks; i++) d.push('x2');
  return d;
}
export const LUCK_LABEL = { '0': '+0', '+1': '+1', '-1': '-1', '+2': '+2', 'x2': 'Dragon Spark x2!', 'miss': 'Whoops!' };

export const TEAMUPS = {
  'rory+hamish': { id: 'caber_flame', name: 'Flaming Caber', needsDir: true, help: 'Ember lights the caber and Hamish throws it down a line!' },
  'isla+morag': { id: 'star_path', name: 'Star Path', needsTile: true, help: 'Leap together to a far square and heal 2!' },
  'rory+morag': { id: 'dragon_shield', name: 'Dragon Shield', needsDir: false, help: 'A ring of dragon fire! No bumps this round and the Mist goes back 1.' },
  'isla+hamish': { id: 'trailblazer', name: 'Trailblazer', needsDir: true, help: 'Isla points, Hamish smashes a path and you both charge!' },
};
export function teamUpFor(a, b) {
  return TEAMUPS[a + '+' + b] || TEAMUPS[b + '+' + a] || null;
}

export const WEATHER = {
  clear: { name: 'Clear Skies', help: 'A nice day for an adventure.' },
  drizzle: { name: 'Drizzle', help: 'Bogs are extra squelchy.' },
  gale: { name: 'Gale', help: 'Flying is hard in the wind.' },
  snow: { name: 'Snow', help: 'Ice is slippery!' },
  sunny: { name: 'Sunny Spell', help: 'The sun heals 1 heart each round.' },
};

// Dragon Cards: once-per-scenario free actions from woken dragons.
export const DRAGON_CARDS = {
  ember: { name: "Ember's Warm Puff", help: 'Push the Mist Clock back 1.' },
  bramble: { name: "Bramble's Splash", help: 'Push every foe next to a hero 2 squares away.' },
  thistle: { name: "Thistle's Prickles", help: 'This round, foes that bump you take 1.' },
  corrie: { name: "Corrie's Cloud", help: 'Foes lose track of you for a round.' },
  frost: { name: "Frost's Freeze", help: 'All foes skip their next move.' },
  puffer: { name: "Puffer's Steam", help: 'Blow away every foe within 2 squares.' },
  selkie: { name: "Selkie's Wave", help: 'Both heroes heal 3 and may swim this round.' },
  granite: { name: "Granite's Wall", help: 'Foes next to you are stuck for a round.' },
  ailsa: { name: "Mother's Wing", help: 'Both heroes heal 3 and the Mist goes back 1.' },
  stonewing: { name: "Stonewing's Glow", help: 'Recharge every power.' },
};
