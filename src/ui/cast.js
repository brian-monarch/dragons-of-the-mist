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
  { id: 'callum', kind: 'hero', in: 'all' },
  { id: 'flora', kind: 'hero', in: 'all' },
  { id: 'angus', kind: 'hero', in: 'all' },
  { id: 'effie', kind: 'hero', in: 'all' },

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
  { id: 'villager', kind: 'friend', name: 'Lost Villagers', in: [4], el: 'wind', blurb: 'Three villagers lost in the Glencoe fog. Find them and they walk to the way out.' },
  { id: 'fergus', kind: 'friend', name: 'Old Fergus', in: [10], el: 'earth', blurb: "Isla's grandfather, the very first mapmaker. He knows the stones' secret." },

  // Every Mist creature is a Mist victim. `freed`: who they really are, and the adventure whose win frees them
  // (the dragon of their land wakes). After that win, the Characters page shows their freed picture.
  { id: 'mistwalker', kind: 'foe', in: [1, 2, 3, 4, 5, 6, 7, 8, 10, 11], blurb: 'Bonk one and it puffs back into a villager!',
    freed: { art: 'villager', name: 'Villagers', after: 1, blurb: 'Bakers, farmers and fishers, back to their sunny selves. They line the Royal Mile at the end.' } },
  { id: 'wisp', kind: 'foe', in: [1, 4, 6, 10, 11, 12], blurb: 'A cold, sneaky Mist flame. It floats over water and wants to put out every warm light.',
    freed: { art: 'glimmer', name: 'Glimmers', after: 1, blurb: 'Warm gold lantern-lights that float ahead and light the way.' } },
  { id: 'cairnie', kind: 'foe', in: [2, 4, 5, 11], blurb: 'A grumbly heap of mossy stones. It sits still until you come close, and it is far too heavy to push!',
    freed: { art: 'cairn', name: 'Trail Cairns', after: 2, blurb: 'Friendly little stone piles with mossy smiles. They point the safe way.' } },
  { id: 'snowwalker', kind: 'foe', in: [5],
    freed: { art: 'villager2', name: 'Mountain Shepherds', after: 5, blurb: 'Shepherds and climbers of Ben Nevis, warm again in woolly hats.' } },
  { id: 'bogwalker', kind: 'foe', in: [3, 7, 8, 11, 12],
    freed: { art: 'fisher', name: 'Island Fishers', after: 7, blurb: 'Crofters and fishers of Skye, back at their boats and nets.' } },
  { id: 'rattlebones', kind: 'foe', in: [1, 7, 10], blurb: 'He keeps shouting that the Pearl is a SECRET. Is he protecting someone?',
    freed: { art: 'rab', name: 'Captain Rab', after: 10, blurb: "Nessie's oldest friend, the jolly Loch Ness ferry captain. Once he knows you want to help her, he steers your boat to the Pearl." } },
  { id: 'grumbleguts', kind: 'foe', in: [2, 11], blurb: 'The Mist took all the colour, so he grabs every shiny thing. Pay his toll or solve his riddle and he becomes a friend!',
    freed: { art: 'grumbleguts_freed', name: 'Grumbleguts the Bridge-Keeper', after: 2, blurb: 'Flowers bloom in his moss, and he mends every bridge he can find.' } },
  { id: 'mudge', kind: 'foe', in: [3, 9], blurb: 'A twin ogre. Grey Mist soup never fills you up, so he is always hungry. Tiptoe so he stays asleep!',
    freed: { art: 'mudge_freed', name: 'Mudge the Cook', after: 9, blurb: 'Half of the twin cooks of the Highland inn. His bannocks are the best in Scotland.' } },
  { id: 'fudge', kind: 'foe', in: [3, 9], blurb: 'The other hungry twin. Even hungrier than Mudge!',
    freed: { art: 'fudge_freed', name: 'Fudge the Cook', after: 9, blurb: 'The other twin cook. He makes the soup for the big bonfire feast.' } },
  { id: 'ogre', kind: 'foe', in: [4, 6, 8, 9, 11], blurb: 'Small ogres in saucepan helmets who do whatever the King says.',
    freed: { art: 'ogre_freed', name: 'Ogre Farmers', after: 11, blurb: 'The ogre clan, back on their farms. The saucepans are cooking pots again.' } },
  { id: 'bogroot', kind: 'foe', in: [4, 8, 9, 11], blurb: 'The Ogre King. The Mist made him cold to the bones, and dragon eggs are warm. He wants them all!',
    freed: { art: 'bogroot_freed', name: 'Chief Bogroot', after: 11, blurb: 'Warm and jolly at last. He builds the biggest bonfire Scotland has ever seen.' } },
  { id: 'gorm', kind: 'foe', in: [5, 11], blurb: 'A snoring giant with Mist nightmares who throws snowballs in his sleep. Bring him a pillow and he becomes a friend!',
    freed: { art: 'gorm_freed', name: 'Gorm the Gentle', after: 5, blurb: 'Rested and smiling. He gives the heroes rides over the mountains.' } },
  { id: 'snowtroll', kind: 'foe', in: [9], blurb: 'Fluffy trolls guarding the stolen eggs for the Ogre King.',
    freed: { art: 'snowtroll_freed', name: 'Snow Sweepers', after: 9, blurb: 'Fluffy helpers who sweep the snow off the mountain paths.' } },
  { id: 'tentacle', kind: 'foe', in: [12], blurb: 'The grey Pearl grows them around Nessie to hold it tight. Each one grabs any hero within 2 squares.',
    freed: { art: 'waterweed', name: 'Flowering Waterweed', after: 12, blurb: 'Soft green weed full of flowers that lifts the heroes back up to the sun.' } },
  { id: 'nessie', kind: 'friend', name: 'Nessie, Queen of the Loch', in: [12], el: 'water', blurb: 'Lonely in her dark loch, she borrowed the Pearl to light it up. It went cold and trapped her. Warm it together to set her free!',
    freed: { art: 'nessie_freed', name: 'Nessie, Queen of the Loch', after: 12, blurb: 'Shining teal and smiling. She gave the Pearl back, and now she has friends to visit.' } },
];
