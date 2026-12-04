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
export const STRONG_BONUS = 2;   // extra dice when your element beats theirs
export const WEAK_PENALTY = 2;   // fewer dice when their element beats yours

// Dragon dice: every die is a 50/50 star. Count the stars = hearts of damage.
export function dieFace(r) { return r < 0.5 ? 0 : 1; }

export const HEROES = {
  rory: {
    id: 'rory', role: 'Dragon Rider', slot: 0, move: 4, speed: 3, hearts: 7, main: 'fire',
    elements: { fire: 5, earth: 3, wind: 2, ice: 2, water: 1 },
    names: ['Rory', 'Callum', 'Finn', 'Ailie', 'Bonnie'],
    cloaks: ['#d9643a', '#3a7bd9', '#7a4bc4'],
    power: 'firepuff',
    blurb: 'Rides Ember the baby dragon. Brave and fiery!',
    weakness: 'Water puts out fire: water foes hit Rory harder.',
  },
  isla: {
    id: 'isla', role: 'Sky Pathfinder', slot: 0, move: 4, speed: 4, hearts: 6, main: 'wind',
    elements: { wind: 5, ice: 3, water: 2, fire: 2, earth: 1 },
    names: ['Isla', 'Skye', 'Elspeth', 'Jamie', 'Mairi'],
    cloaks: ['#2f9c8f', '#e0a93a', '#d65f8c'],
    power: 'glide',
    blurb: 'Carries the Living Map and glides on the wind. The fastest hero!',
    weakness: 'Ice freezes the wind: ice foes hit Isla harder. Fewest hearts.',
  },
  hamish: {
    id: 'hamish', role: 'Shield of the Glen', slot: 1, move: 3, speed: 1, hearts: 10, main: 'earth',
    elements: { earth: 5, ice: 3, water: 2, fire: 2, wind: 1 },
    names: ['Hamish', 'Angus', 'Duncan', 'Fraser', 'Kirsty'],
    cloaks: ['#3f7d4e', '#9c3b3b', '#36598f'],
    power: 'caber',
    blurb: 'Big, strong and hard to knock down. His shield blocks 1 star of every bump.',
    weakness: 'Slow (moves 2, goes last) and wind wears down earth: wind foes hit harder.',
  },
  morag: {
    id: 'morag', role: 'Frost Rune-Weaver', slot: 1, move: 3, speed: 2, hearts: 8, main: 'ice',
    elements: { ice: 5, water: 4, wind: 2, earth: 1, fire: 1 },
    names: ['Morag', 'Fiona', 'Iona', 'Lachlan', 'Rowan'],
    cloaks: ['#6a5acd', '#2e8b9a', '#c25a7c'],
    power: 'rune',
    blurb: 'Snow and water magic. Her Healing Rune gives both heroes hearts back.',
    weakness: 'Fire melts ice: fire foes hit Morag harder.',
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
  tentacle: { name: 'Gloom Tentacle', el: 'water', hp: 3, move: 0, dice: 2, says: 'Gloooom...' },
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
  bramble: { name: "Bramble's Splash", help: 'Push every foe next to a hero 1 square away.' },
  thistle: { name: "Thistle's Prickles", help: 'This round, foes that bump you take 1.' },
  corrie: { name: "Corrie's Cloud", help: 'Foes lose track of you for a round.' },
  frost: { name: "Frost's Freeze", help: 'All foes skip their next move.' },
  puffer: { name: "Puffer's Steam", help: 'Blow away every foe within 2 squares.' },
  selkie: { name: "Selkie's Wave", help: 'Both heroes heal 2 and may swim this round.' },
  granite: { name: "Granite's Wall", help: 'Foes next to you are stuck for a round.' },
  ailsa: { name: "Mother's Wing", help: 'Both heroes heal 3 and the Mist goes back 1.' },
  stonewing: { name: "Stonewing's Glow", help: 'Recharge every power.' },
};
