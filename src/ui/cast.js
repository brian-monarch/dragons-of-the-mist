// Everyone you can meet in the game, for the Characters page: who they are and which adventures they are in.
// Scenario numbers match src/engine/scenarios (test/cast.test.mjs checks the foes against real games).
// 'all' = every adventure. 12 = the Finale.
export const CAST_GROUPS = [
  { id: 'hero', name: 'Heroes' },
  { id: 'dragon', name: 'Dragons' },
  { id: 'friend', name: 'Friends' },
  { id: 'foe', name: 'Mist creatures' },
];

export const CAST = [
  // heroes use their own hero card
  { id: 'rory', kind: 'hero', in: 'all' },
  { id: 'isla', kind: 'hero', in: 'all' },
  { id: 'hamish', kind: 'hero', in: 'all' },
  { id: 'morag', kind: 'hero', in: 'all' },

  { id: 'ember', kind: 'dragon', name: 'Ember', in: 'all', el: 'fire', blurb: 'The baby dragon who hatches at Edinburgh Castle. Rides with the young hero and grows bigger as you go!' },
  { id: 'bramble', kind: 'dragon', name: 'Bramble', in: [2], el: 'water', blurb: 'A mossy river dragon who naps under the troll bridge.' },
  { id: 'thistle', kind: 'dragon', name: 'Thistle', in: [3], el: 'earth', blurb: 'A purple, prickly dragon hiding in the heather by Loch Lomond.' },
  { id: 'corrie', kind: 'dragon', name: 'Corrie', in: [4], el: 'wind', blurb: 'A cloud dragon hiding behind the waterfall in Glencoe.' },
  { id: 'frost', kind: 'dragon', name: 'Frost', in: [5], el: 'ice', blurb: 'An ice dragon asleep in the summit cairn of Ben Nevis.' },
  { id: 'puffer', kind: 'dragon', name: 'Puffer', in: [6], el: 'fire', blurb: 'The steam-engine dragon who pulls the Dragon Express.' },
  { id: 'selkie', kind: 'dragon', name: 'Selkie', in: [7], el: 'water', blurb: 'A silver sea dragon asleep in one of the Fairy Pools of Skye.' },
  { id: 'granite', kind: 'dragon', name: 'Granite', in: [8], el: 'earth', blurb: 'A stone dragon carved beside the gate of the island castle.' },
  { id: 'ailsa', kind: 'dragon', name: 'Ailsa the Dragon Mother', in: [9], el: 'fire', blurb: 'The great Dragon Mother of the Cairngorms. The ogres stole her eggs!' },
  { id: 'stonewing', kind: 'dragon', name: 'Stonewing', in: [10], el: 'earth', blurb: 'The oldest dragon of all, asleep in the Ring of Standing Stones.' },

  { id: 'sorcha', kind: 'friend', name: 'Sorcha the Unicorn', in: [3, 11], el: 'water', blurb: 'Guardian of Loch Lomond. Untie her knots and she carries you over the water.' },
  { id: 'guard', kind: 'friend', name: 'The Castle Guards', in: [1], el: 'earth', blurb: 'Sleepy guards at Edinburgh Castle. Wake them and they hold the gate.' },
  { id: 'villager', kind: 'friend', name: 'Lost Villagers', in: [4], el: 'wind', blurb: 'Three villagers lost in the Glencoe fog. Find them and they follow you out.' },
  { id: 'fergus', kind: 'friend', name: 'Old Fergus', in: [10], el: 'earth', blurb: "Isla's grandfather, the very first mapmaker. He knows the stones' secret." },

  { id: 'mistwalker', kind: 'foe', in: [1, 2, 3, 4, 5, 6, 7, 8, 10, 11] },
  { id: 'snowwalker', kind: 'foe', in: [5] },
  { id: 'bogwalker', kind: 'foe', in: [7, 8, 11, 12] },
  { id: 'rattlebones', kind: 'foe', in: [1, 7, 10] },
  { id: 'grumbleguts', kind: 'foe', in: [2, 11], blurb: 'Pay his toll or solve his riddle and he becomes a friend!' },
  { id: 'mudge', kind: 'foe', in: [3, 9], blurb: 'A hungry twin ogre. Tiptoe so he stays asleep!' },
  { id: 'fudge', kind: 'foe', in: [3, 9], blurb: 'The other hungry twin. Even hungrier than Mudge!' },
  { id: 'ogre', kind: 'foe', in: [4, 6, 8, 9, 11] },
  { id: 'bogroot', kind: 'foe', in: [4, 8, 9, 11], blurb: 'The Ogre King with a wonky crown. He wants all the dragon eggs!' },
  { id: 'gorm', kind: 'foe', in: [5, 11], blurb: 'A snoring giant who throws snowballs in his sleep. Bring him a pillow and he becomes a friend!' },
  { id: 'snowtroll', kind: 'foe', in: [9] },
  { id: 'tentacle', kind: 'foe', in: [12], blurb: 'The Gloom Pearl grows them around Nessie. Each one grabs any hero within 2 squares. Some are water, some are wind!' },
  { id: 'nessie', kind: 'friend', name: 'Nessie, Queen of the Loch', in: [12], el: 'water', blurb: 'The Gloom Pearl made her sad and misty. Find her with the ripples, then both heroes strike the Pearl together to set her free!' },
];
