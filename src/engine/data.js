// Static game data: heroes, foes, luck deck, team-ups. Pure.

export const HEROES = {
  rory: {
    id: 'rory', role: 'Dragon Rider', slot: 0, move: 3, attack: 2,
    names: ['Rory', 'Callum', 'Finn', 'Ailie', 'Bonnie'],
    cloaks: ['#d9643a', '#3a7bd9', '#7a4bc4'],
    power: 'firepuff',
    blurb: 'Rides Ember the baby dragon. Fire Puff hits a whole line!',
  },
  isla: {
    id: 'isla', role: 'Pathfinder', slot: 0, move: 3, attack: 1,
    names: ['Isla', 'Skye', 'Elspeth', 'Jamie', 'Mairi'],
    cloaks: ['#2f9c8f', '#e0a93a', '#d65f8c'],
    power: 'compass',
    blurb: 'Carries the Living Map. Shout a direction and the team zooms!',
  },
  hamish: {
    id: 'hamish', role: 'Shield of the Glen', slot: 1, move: 2, attack: 3,
    names: ['Hamish', 'Angus', 'Duncan', 'Fraser', 'Kirsty'],
    cloaks: ['#3f7d4e', '#9c3b3b', '#36598f'],
    power: 'caber',
    blurb: 'Big and strong. Blocks the first bump each round. Caber Toss!',
  },
  morag: {
    id: 'morag', role: 'Rune-Weaver', slot: 1, move: 3, attack: 1,
    names: ['Morag', 'Fiona', 'Iona', 'Lachlan', 'Rowan'],
    cloaks: ['#6a5acd', '#2e8b9a', '#c25a7c'],
    power: 'rune',
    blurb: 'Healing Runes give Courage back. Can call Sorcha the unicorn.',
  },
};

export const POWERS = {
  firepuff: { name: 'Fire Puff', icon: 'fire', needsDir: true, cooldown: 2, help: 'Ember puffs fire down a line!' },
  compass: { name: 'Compass Call', icon: 'compass', needsDir: true, cooldown: 2, help: 'Shout a direction! You both zoom 2 squares that way.' },
  mapread: { name: 'Map Read', icon: 'map', needsDir: false, cooldown: 0, help: 'Read the map to clear the fog nearby.' },
  caber: { name: 'Caber Toss', icon: 'caber', needsTarget: true, cooldown: 2, help: 'A mighty throw! Knocks a foe back 2 squares.' },
  rune: { name: 'Healing Rune', icon: 'rune', cooldown: 0, help: 'Give the team 3 Courage hearts.' },
  unicorn: { name: 'Unicorn Call', icon: 'unicorn', needsTile: true, cooldown: 99, help: 'Sorcha carries a hero far away and heals 1.' },
};

export const EMBER = {
  egg: { puffLen: 0, puffDmg: 0 },
  hatchling: { puffLen: 3, puffDmg: 1 },
  small: { puffLen: 4, puffDmg: 2 },
  big: { puffLen: 5, puffDmg: 2 },
};

export const FOES = {
  mistwalker: { name: 'Mistwalker', hp: 2, move: 1, hit: 1, says: 'Mmmisty...' },
  snowwalker: { name: 'Snowy Mistwalker', hp: 3, move: 1, hit: 1, says: 'Mmmbrrr...' },
  bogwalker: { name: 'Bog Mistwalker', hp: 3, move: 1, hit: 1, says: 'Mmmsquelch...' },
  rattlebones: { name: 'Captain Rattlebones', hp: 6, move: 2, hit: 2, boss: true, summonEvery: 2, says: 'Rattle rattle! Toot!' },
  grumbleguts: { name: 'Grumbleguts', hp: 8, move: 0, hit: 2, boss: true, says: 'Pay the toll!' },
  ogre: { name: 'Ogre Grunt', hp: 4, move: 2, hit: 2, says: 'Soup time!' },
  mudge: { name: 'Mudge', hp: 6, move: 2, hit: 2, says: 'Hungry!' },
  fudge: { name: 'Fudge', hp: 6, move: 2, hit: 2, says: 'Hungrier!' },
  bogroot: { name: 'Ogre King Bogroot', hp: 12, move: 2, hit: 2, boss: true, summonEvery: 3, says: 'Bring me eggs!' },
  gorm: { name: 'Gorm the Giant', hp: 12, move: 0, hit: 2, boss: true, says: 'Zzzz... SNOWBALL!' },
  snowtroll: { name: 'Snow Troll', hp: 4, move: 1, hit: 1, says: 'Grrr-brrr!' },
  tentacle: { name: 'Gloom Tentacle', hp: 3, move: 0, hit: 1, says: 'Gloooom...' },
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
  sunny: { name: 'Sunny Spell', help: 'The sun heals 1 Courage each round.' },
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
  ailsa: { name: "Mother's Wing", help: 'Heal 4 Courage and push the Mist back 1.' },
  stonewing: { name: "Stonewing's Glow", help: 'Recharge every power.' },
};
