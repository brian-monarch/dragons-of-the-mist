// Story reels: the narrated "storybook videos". Each panel is one picture and one or two spoken sentences.
// Panel fields:
//   bg      backdrop kind from storyart.js     time  day | gold | dusk | night
//   grey    0..1 colour drained by the Mist     mist  0..1 how thick the mist layers are
//   roll    true = the mist rolls in during the panel
//   cam     in | out | left | right | up (slow Ken Burns move)
//   cast    painted characters: { art, x, y, h, anim, flip, delay, wade }
//            x, y, h = % of the painted backdrop (y is where the feet touch the ground; keep x 15..85, y <= 68 on phones)
//            wade 0..1 = how much of the feet is hidden in water, snow or heather
//            anim: bob | fly | sleep | walk-l | walk-r | pop | rise | wobble | sink
//   glow    [x, y] % of the screen where the fire glow sits (fx 'fire')
//   fx      extra effects: zzz | sparkle | fire | pearl | boom | hearts | confetti
//   quest   { title, steps:[{icon,text}] } shows the parchment Quest card
//   text    what the narrator says (also shown as the caption)
//   voice   who says it, if not the narrator ('haggis'); kicker = the speaker's name above the caption
import { DRAGONS } from '../engine/index.js';
import { HAGGIS_SAY } from './script.js';

const nameOf = (ctx, id) => ctx.names[ctx.ids.indexOf(id)];
const heroCast = (ctx, a = {}, b = {}) => [
  { art: ctx.ids[0], x: 29, y: 66, h: 21, anim: 'pop', ...a },
  { art: ctx.ids[1], x: 69, y: 66, h: 24, anim: 'pop', delay: 0.3, flip: true, ...b },
];

export function prologueReel(ctx) {
  const both = `${ctx.names[0]} and ${ctx.names[1]}`;
  return [
    { bg: 'alba', time: 'gold', cam: 'in', title: 'Dragons of the Mist',
      cast: [{ art: 'stonewing', x: 70, y: 44, h: 14, anim: 'fly' }, { art: 'frost', x: 28, y: 46, h: 13, anim: 'fly', delay: 0.6, flip: true }],
      fx: ['sparkle'],
      text: 'Long, long ago, in a land of castles, lochs and purple heather called Alba, the sky was full of dragons.' },
    { bg: 'highlands', time: 'day', cam: 'left',
      cast: [{ art: 'frost', x: 28, y: 30, h: 10, anim: 'fly' }, { art: 'selkie', x: 74, y: 49, h: 12, anim: 'bob', delay: 0.4, wade: 0.3, flip: true },
        { art: 'thistle', x: 30, y: 64, h: 17, anim: 'bob', delay: 0.8, wade: 0.12 }, { art: 'granite', x: 57, y: 35, h: 9, anim: 'bob', delay: 1.2, flip: true }],
      text: 'Every dragon looked after its own corner of the land. Frost kept the mountains snowy. Selkie splashed in the sea. Thistle hid in the heather, and Granite guarded the castle gates.' },
    { bg: 'highlands', time: 'dusk', cam: 'up',
      cast: [{ art: 'ailsa', x: 52, y: 64, h: 39, anim: 'rise' }],
      fx: ['fire', 'sparkle'],
      text: 'The oldest and kindest of them all was Ailsa, the Dragon Mother. Every night the dragons breathed warm fire into the sky, and that dragon fire kept Alba bright, warm and safe.' },
    { bg: 'alba', time: 'day', cam: 'right',
      cast: [{ art: 'fergus', x: 29, y: 66, h: 23, anim: 'pop' }, { art: 'villager', x: 71, y: 65, h: 19, anim: 'pop', delay: 0.4, flip: true },
        { art: 'bramble', x: 52, y: 43, h: 9, anim: 'bob', delay: 0.8 }],
      fx: ['hearts'],
      text: 'The people of Alba loved their dragons. An old mapmaker called Fergus drew a magic Living Map. It glowed in every place where a dragon was awake.' },
    { bg: 'clava', time: 'night', cam: 'in',
      cast: [{ art: 'stonewing', x: 50, y: 40, h: 14, anim: 'fly' }], fx: ['pearl', 'sparkle'],
      text: 'In the Ring of Standing Stones at Clava, the dragons kept a shining Pearl called the Heart of Alba. Every year they breathed their fire on it, and it kept the whole land warm and bright.' },
    { bg: 'deep', time: 'deep', cam: 'in',
      cast: [{ art: 'nessie', x: 33, y: 66, h: 37, anim: 'bob' }],
      text: 'Deep in dark Loch Ness lived shy Nessie. People said she was not real, and nobody ever came to visit. So one night she swam to Clava and borrowed the Pearl, just to light up her lonely loch.' },
    { bg: 'lochness', time: 'dusk', cam: 'out', mist: 1, roll: true, grey: 0.3,
      text: 'But far from the dragons\' fire, the Pearl went cold and grey. It became the Gloom Pearl, and out of Loch Ness it sighed a thick, sleepy, grey Mist.' },
    { bg: 'highlands', time: 'dusk', grey: 0.75, mist: 0.8, cam: 'in',
      cast: [{ art: 'frost', x: 26, y: 55, h: 12, anim: 'sleep' }, { art: 'thistle', x: 50, y: 65, h: 17, anim: 'sleep', delay: 0.5, wade: 0.1 }, { art: 'granite', x: 74, y: 51, h: 14, anim: 'sleep', delay: 1, flip: true }],
      fx: ['zzz'],
      text: 'Wherever the Mist went, the dragons yawned... curled up... and fell fast asleep. Their fires went out, so nobody could warm the Pearl again, and the colour drained out of the land.' },
    { bg: 'highlands', time: 'night', grey: 0.6, mist: 0.9, cam: 'left',
      cast: [{ art: 'mistwalker', x: 30, y: 66, h: 21, anim: 'walk-r' }, { art: 'rattlebones', x: 70, y: 63, h: 19, anim: 'walk-l', delay: 0.5, flip: true }],
      text: 'Everyone the Mist touched went grey, grumpy and muddled. Villagers became Mistwalkers, groaning "Mmmisty...". Trolls, ogres, giants and even a kazoo-playing captain got misty too. They are not bad. The Mist is whispering to them.' },
    { bg: 'map', time: 'day', cam: 'in', grey: 0.7, mist: 0.5,
      cast: [{ art: 'fergus', x: 50, y: 64, h: 27, anim: 'vanish' }],
      text: 'Even the Living Map went blank. And old Fergus vanished into the mist.' },
    { bg: 'edinburgh', time: 'night', cam: 'up', mist: 0.4,
      cast: [{ art: 'egg', x: 44.5, y: 19.6, h: 4.6, anim: 'wobble', shine: true }], // sits in the nest on the castle tower
      fx: ['sparkle'],
      text: 'But high on Edinburgh Castle, one dragon egg was still warm. It wobbled. It glowed. A tiny dragon inside was waiting for heroes.' },
    { bg: 'edinburgh', time: 'dusk', cam: 'in',
      cast: heroCast(ctx),
      fx: ['sparkle'],
      text: `That is you! ${both}. Together you will wake the dragons, free everyone from the Mist, and warm the Pearl so it can go home.` },
    { bg: 'alba', time: 'gold', cam: 'out',
      cast: heroCast(ctx, { anim: 'bob' }, { anim: 'bob' }),
      fx: ['confetti'], final: "Let's go!",
      text: 'No dragon can be woken by one hero alone. Only a team can do it. Are you ready to be brave, together?' },
  ];
}

// One short reel at the start of each scenario: what happened, where we are, and the quest.
const INTRO = {
  1: { bg: 'edinburgh', time: 'night',
    beats: [
      { cast: [{ art: 'mistwalker', x: 28, y: 64, h: 19, anim: 'walk-r' }, { art: 'mistwalker', x: 73, y: 58, h: 15, anim: 'walk-l', delay: 0.6, flip: true }], mist: 0.6,
        text: 'Edinburgh Castle sits on a giant rock. Tonight its dragons are snoring on the walls, and Mistwalkers are climbing the Castle Rock. The Mist wants the very last warm dragon egg to go cold!' },
      { cast: [{ art: 'egg', x: 62, y: 62, h: 11, anim: 'wobble' }, { art: 'guard', x: 30, y: 66, h: 27, anim: 'sleep' }], fx: ['zzz', 'sparkle'],
        text: (ctx) => 'The castle guards are fast asleep, and cold little Wisps flicker in the braziers. Somewhere inside the Great Hall, the last dragon egg is wobbling.'
          + (ctx.ids.includes('angus') ? ` ${nameOf(ctx, 'angus')} is the castle piper. He knows just the tune to wake the guards!` : '') },
    ],
    quest: { title: 'Hatch the dragon egg', steps: [{ icon: 'egg', text: 'Find the egg' }, { icon: 'shield', text: 'Keep it warm 3 rounds: a hero next to it, no Mist creatures' }, { icon: 'map', text: 'Catch the Living Map' }] },
    say: 'Your quest: find the egg and keep a hero next to it while it hatches. A Mist creature next to the egg makes it too cold, so bonk them away! And catch the Living Map if it blows away!' },
  2: { bg: 'stirling', time: 'day',
    beats: [
      { cast: [{ art: 'grumbleguts', x: 50, y: 43, h: 20, anim: 'bob' }], fx: ['sparkle'],
        text: 'The Living Map shows a road to Stirling Bridge. Grumbleguts the Troll guards it. The Mist took all the colour away, so now he grabs every shiny thing he can find.' },
      { cast: [{ art: 'bramble', x: 47, y: 66, h: 14, anim: 'sleep', wade: 0.3 }], fx: ['zzz'], mist: 0.5,
        text: 'Under the bridge, a mossy river dragon called Bramble is snoring in the reeds. Grumbleguts wants something shiny, and he is VERY stubborn.' },
    ],
    quest: { title: 'Into Stirling town', steps: [{ icon: 'troll', text: 'Get past Grumbleguts, or use the stepping stones' }, { icon: 'bonk', text: 'Bonk a Cairnie out of the town gate' }, { icon: 'star', text: 'Both heroes into the town' }] },
    say: 'Your quest: cross the river, bonk a Cairnie out of the town gate, and bring both heroes into Stirling town. Pay the troll his toll, answer his riddle, or be brave!' },
  3: { bg: 'lomond', time: 'day',
    beats: [
      { cast: [{ art: 'sorcha', x: 46, y: 64, h: 27, anim: 'wobble' }],
        text: (ctx) => 'On the bonnie banks of Loch Lomond, Sorcha the unicorn is tangled in a big ogre net.'
          + (ctx.ids.includes('flora') ? ` ${nameOf(ctx, 'flora')} grew up right here. She knows Sorcha, and she knows a prickly purple dragon hides in this heather!` : '') },
      { cast: [{ art: 'mudge', x: 30, y: 65, h: 22, anim: 'sleep' }, { art: 'fudge', x: 70, y: 63, h: 21, anim: 'sleep', delay: 0.5, flip: true }], fx: ['zzz'],
        text: 'The ogre twins, Mudge and Fudge, are asleep beside her. Grey Mist soup never fills them up, so they are always hungry. Too much noise and they will wake up. Shhh!' },
    ],
    quest: { title: 'Free the unicorn', steps: [{ icon: 'knot', text: 'Untie 3 knots' }, { icon: 'boat', text: 'One hero reaches the boat' }, { icon: 'noise', text: 'Stay quiet: no fighting near the ogres' }] },
    say: 'Your quest: untie the three knots of the net, then get a hero down to the boat before the loch floods. Tiptoe! Fighting near the sleeping ogres makes noise.' },
  4: { bg: 'glencoe', time: 'day',
    beats: [
      { mist: 0.9, cast: [{ art: 'villager', x: 28, y: 64, h: 19, anim: 'wobble' }, { art: 'villager2', x: 72, y: 60, h: 17, anim: 'wobble', delay: 0.4, flip: true }, { art: 'villager3', x: 52, y: 54, h: 11, anim: 'wobble', delay: 0.8 }],
        text: 'In Glencoe the mountains are so tall that the fog gets stuck. Three villagers are lost in it, and they are very scared.' },
      { cast: [{ art: 'ogre', x: 62, y: 65, h: 22, anim: 'walk-r' }, { art: 'corrie', x: 30, y: 46, h: 12, anim: 'sleep', wade: 0.15 }], fx: ['zzz'], mist: 0.6,
        text: 'Ogre Grunts in saucepan helmets and grumbly rock piles called Cairnies hide in the fog. And behind the waterfall, a cloud dragon called Corrie is dreaming.' },
    ],
    quest: { title: 'Lead the villagers home', steps: [{ icon: 'villager', text: 'Find the 3 lost villagers' }, { icon: 'boot', text: 'Keep them safe on the way out' }] },
    say: 'Your quest: find the three lost villagers. Each one walks to the way out, three steps every round. Stay beside them to keep them brave!' },
  5: { bg: 'bennevis', time: 'day',
    beats: [
      { cast: [{ art: 'bogroot', x: 48, y: 66, h: 30, anim: 'walk-r', wade: 0.06 }], mist: 0.5,
        text: 'After Glencoe, Ogre King Bogroot stomped away north, grumbling. Now the Living Map glows on the tallest mountain in all of Britain: Ben Nevis!' },
      { cast: [{ art: 'gorm', x: 44, y: 30, h: 21, anim: 'sleep', wade: 0.06 }], fx: ['zzz'],
        text: 'Snoring on the very top is Gorm the Giant. The Mist gives him bad dreams, and when he rolls over in his sleep, he throws GIANT snowballs!' },
      { cast: [{ art: 'frost', x: 76, y: 31, h: 11, anim: 'sleep' }, { art: 'snowwalker', x: 34, y: 62, h: 22, anim: 'walk-r', wade: 0.08 }], fx: ['zzz'],
        text: 'Frost the ice dragon is fast asleep in a pile of stones by the giant. Snowy Mistwalkers are sliding down the path.' },
    ],
    quest: { title: 'Climb Ben Nevis', steps: [{ icon: 'boot', text: 'Climb to the giant' }, { icon: 'rest', text: 'Pick 3 heather for a pillow (each is an action), or be brave' }, { icon: 'mist', text: 'Dodge the blue snowball squares' }] },
    say: 'Your quest: climb to the top and help grumpy Gorm. Pick three heather patches to make him a soft pillow, or be brave and bonk him. Step off the blue squares to dodge snowballs!' },
  6: { bg: 'glenfinnan', time: 'day',
    beats: [
      { cast: [{ art: 'puffer', x: 42, y: 33, h: 14, anim: 'sleep' }], fx: ['zzz'],
        text: (ctx) => 'A steam train is puffing across the great curved bridge of Glenfinnan. Its engine dragon, Puffer, is getting sleepy in the Mist!'
          + (ctx.ids.includes('effie') ? ` That's ${nameOf(ctx, 'effie')}'s engine! She shovels his coal every day, and she is not letting him fall asleep.` : '') },
      { cast: [{ art: 'mistwalker', x: 44, y: 63, h: 21, anim: 'rise' }, { art: 'ogre', x: 22, y: 33, h: 10, anim: 'walk-r', delay: 0.4 }], mist: 0.5,
        text: 'Mistwalkers are climbing onto the carriage roofs, cold Wisps are jumping out of the coal, and Bogroot\'s ogres are hiding in the trees. All aboard the Dragon Express!' },
    ],
    quest: { title: 'Keep the train going', steps: [{ icon: 'fire', text: 'Shovel coal every round (that is your action)' }, { icon: 'bonk', text: "Keep foes off Puffer's nose" }, { icon: 'star', text: 'Light the lamp if it gets dark' }] },
    say: "Your quest: help Puffer chug four times. Every round one hero shovels coal into the fire, and that is their action. Keep the Mistwalkers away from Puffer's nose!" },
  7: { bg: 'skye', time: 'day',
    beats: [
      { cast: [{ art: 'ember_small', x: 50, y: 38, h: 14, anim: 'fly' }], fx: ['sparkle'],
        text: 'Ember puts on aviator goggles and flies the little red biplane over the sea to the Isle of Skye, where the Fairy Pools sparkle bright blue.' },
      { cast: [{ art: 'selkie', x: 56, y: 67, h: 16, anim: 'sleep', wade: 0.3 }, { art: 'bogwalker', x: 32, y: 56, h: 17, anim: 'rise', wade: 0.25 }], fx: ['zzz'],
        text: (ctx) => 'Selkie the sea dragon is asleep in one of the pools. But which one? Greedy Bog Mistwalkers have gobbled up the magic Star Pebbles.'
          + (ctx.ids.includes('callum') ? ` ${nameOf(ctx, 'callum')} gasps. His gran always said a silver sea dragon slept in these pools. Gran was right!` : '') },
    ],
    quest: { title: 'Find the sea dragon', steps: [{ icon: 'pebble', text: 'Gather 3 Star Pebbles' }, { icon: 'star', text: 'Match the picture on a pool stone' }, { icon: 'dragon', text: 'Wake Selkie' }] },
    say: 'Your quest: gather three Star Pebbles. The first one shows a secret picture. Find the pool stone with the same picture, and wake Selkie!' },
  8: { bg: 'donan', time: 'dusk',
    beats: [
      { cast: [{ art: 'selkie', x: 62, y: 65, h: 16, anim: 'bob', wade: 0.4 }], fx: ['sparkle'],
        text: 'Selkie gives you a ride across the sea loch, all the way to Eilean Donan, the castle on a tiny island at the end of a long stone bridge.' },
      { cast: [{ art: 'bogroot', x: 46, y: 37, h: 16, anim: 'walk-r' }, { art: 'ogre', x: 26, y: 42, h: 11, anim: 'walk-r', delay: 0.4 }],
        text: (ctx) => ctx.ids.includes('hamish')
          ? `This is ${ctx.names[ctx.ids.indexOf('hamish')]}'s family castle, and Ogre King Bogroot's army is marching across the bridge to take it!`
          : "The clan who lives here needs help: Ogre King Bogroot's army is marching across the bridge to take the castle!" },
      { cast: [{ art: 'granite', x: 55, y: 31, h: 12, anim: 'sleep' }], fx: ['zzz'],
        text: 'Above the gate, a stone dragon called Granite is carved into the wall, fast asleep.' },
    ],
    quest: { title: 'Hold the castle', steps: [{ icon: 'shield', text: 'No foe next to the Clan Banner' }, { icon: 'star', text: 'Let it fly for 6 rounds' }, { icon: 'hand', text: 'Pull the lever to drop the gate' }] },
    say: 'Your quest: protect the Clan Banner until it has flown for six rounds. It only flies in a round when no foe is next to it, so bonk them away, and pull the lever to drop the big gate on the army!' },
  9: { bg: 'cairngorms', time: 'day',
    beats: [
      { cast: [{ art: 'bogroot', x: 30, y: 66, h: 28, anim: 'walk-r', wade: 0.06 }], mist: 0.4,
        text: 'The Mist made Ogre King Bogroot cold to his bones, and dragon eggs are warm. So he stole them, all the way from the highest mountains of all: the Cairngorms.' },
      { cast: [{ art: 'ailsa', x: 66, y: 63, h: 27, anim: 'sleep', wade: 0.05 }], fx: ['zzz'],
        text: 'Up here sleeps Ailsa, the great Dragon Mother, by her empty nest. She is the kindest dragon in all of Alba.' },
      { cast: [{ art: (ctx) => emberArt(ctx.progress), x: 50, y: 40, h: 15, anim: 'fly' }], fx: ['hearts'],
        text: (ctx) => `Ember sniffs the air and does a happy loop. This smells like home! ${ctx.ids[0] === 'rory' ? `${ctx.names[0]} grins: a Dragon Rider always helps a dragon find its family.` : 'Ember was born from one of these eggs, long ago.'}` },
    ],
    quest: { title: "Save Ailsa's eggs", steps: [{ icon: 'egg', text: 'Pick up the 3 eggs' }, { icon: 'dragon', text: 'Carry them next to the nest' }, { icon: 'boot', text: 'Eggs are heavy: 1 square slower' }] },
    say: 'Your quest: take back the three eggs from the ogre camps and carry them home to the nest.' },
  10: { bg: 'clava', time: 'night',
    beats: [
      { cast: [{ art: 'stonewing', x: 50, y: 46, h: 17, anim: 'sleep' }], fx: ['zzz'],
        text: 'This is Clava, where the dragons kept the Heart of Alba before Nessie borrowed it. Once the stones glowed like candles. Now every stone is cold and dark.' },
      { cast: [{ art: 'fergus', x: 46, y: 47, h: 16, anim: 'sleep' }], mist: 0.5,
        text: (ctx) => ctx.ids.includes('isla')
          ? `${ctx.names[ctx.ids.indexOf('isla')]} gasps. The Living Map is pointing at the centre stone, the same way Grandpa Fergus always drew his maps. Could he be here?`
          : 'The Living Map is pointing at the centre stone. Somebody old and wise is fast asleep in there.' },
      { cast: [{ art: 'rattlebones', x: 58, y: 65, h: 26, anim: 'walk-l', flip: true }],
        text: 'And Captain Rattlebones is here for his last stand. He thinks you want to hurt Nessie, so he guards her secret, kazoo and all.' },
    ],
    quest: { title: 'Light the stones', steps: [{ icon: 'fire', text: 'Light the 5 stones, in order' }, { icon: 'bonk', text: 'Bonk Mist creatures off the next stone' }, { icon: 'mist', text: 'Guard the newest flame' }] },
    say: 'Your quest: light all five standing stones, in order round the ring. A stone will not light with a Mist creature next to it, so bonk them away, and guard the newest flame!' },
  11: { bg: 'lochness', time: 'dusk',
    beats: [
      { cast: [{ art: 'tentacle', x: 70, y: 64, h: 27, anim: 'rise', wade: 0.15 }], mist: 0.6,
        text: "The ruined castle on the shore of Loch Ness is Nessie's front door. Every monster that's left is waiting there." },
      { cast: (ctx) => ctx.progress?.flags?.['s9.chase'] ? [{ art: 'ogre', x: 34, y: 66, h: 22, anim: 'walk-r' }, { art: 'mistwalker', x: 66, y: 65, h: 21, anim: 'walk-l', delay: 0.4, flip: true }]
        : [{ art: 'bogroot', x: 50, y: 66, h: 30, anim: 'walk-l', flip: true }],
        text: (ctx) => ctx.progress?.flags?.['s9.chase']
          ? 'Ogre grunts and Mistwalkers are lined up behind three old castle walls. Bogroot is not here: you chased him off in the Cairngorms!'
          : 'Ogre grunts and Mistwalkers are lined up behind three old castle walls, and Ogre King Bogroot is guarding the water gate.' },
      { bg: 'glencoe', time: 'night', cast: [{ art: 'gorm', x: 26, y: 60, h: 32, anim: 'pop' }, { art: 'grumbleguts', x: 74, y: 61, h: 22, anim: 'pop', delay: 0.3, flip: true }, { art: 'sorcha', x: 50, y: 68, h: 19, anim: 'pop', delay: 0.6 }], fx: ['hearts'],
        text: 'But you are not alone. Every friend you made on your journey has come to help!' },
    ],
    quest: { title: 'Storm the castle', steps: [{ icon: 'bonk', text: 'Bonk the 2 crumbly stones in each wall' }, { icon: 'star', text: 'Break through all 3 walls' }, { icon: 'boat', text: 'Reach the water gate' }] },
    say: 'Your quest: bonk the crumbly stones, break through all three walls of the ruins, and reach the water gate!' },
  12: { bg: 'deep', time: 'deep',
    beats: [
      { cast: [{ art: 'ember_big', x: 50, y: 44, h: 20, anim: 'fly' }], fx: ['sparkle'],
        text: 'The water of Loch Ness is dark and deep. All your dragons are with you. Dive!' },
      { cast: [{ art: 'nessie', x: 33, y: 66, h: 37, anim: 'bob' }],
        text: "Somewhere below, the cold grey Pearl is stuck on Nessie's crown. She is not bad. She is trapped, and she needs friends." },
      { cast: [{ art: (ctx) => ctx.progress?.done?.[10] ? 'rab' : 'rattlebones', x: 50, y: 64, h: 24, anim: 'pop' }],
        text: 'Captain Rab, the jolly ferry captain who used to be Rattlebones, steers you to the deepest spot. "Warm it together, heroes," he says. "Then she can give it back."' },
    ],
    quest: { title: 'Free Nessie', steps: [{ icon: 'compass', text: 'Find Nessie: warm or cold?' }, { icon: 'fire', text: 'Clear the Gloom Tentacles' }, { icon: 'hug', text: 'Both warm the Pearl in one round' }] },
    say: 'Your quest: find Nessie with the ripples, clear the Gloom Tentacles, then both heroes warm the Pearl with dragon fire in the same round!' },
};

// Where scenario `id` happens, as a story backdrop kind and time of day (the board shows it behind the play).
export function scenarioPlace(id) { const d = INTRO[id]; return d ? { bg: d.bg, time: d.time } : null; }

// The quest-card + recap reel for scenario `id`. ctx: { names, ids, progress, extra: [sentences] }
export function scenarioReel(sc, ctx) {
  const d = INTRO[sc.id];
  const panels = [];
  if (!d) return [{ bg: 'map', text: sc.arrive, final: 'Start!' }];
  // recap: the dragons already awake gather on the meadow
  // listed in map order (not play order) and without the destination, so the narrator needs one clip per set of dragons
  const woke = [...(ctx.progress?.order || [])].filter(id => id !== sc.id).sort((a, b) => a - b).map(id => DRAGONS[id]).filter(Boolean);
  if (woke.length) {
    const cast = woke.slice(-3).map((dr, i, a) => ({ art: dr.id === 'ember' ? emberArt(ctx.progress) : dr.id, x: a.length === 1 ? 50 : 26 + i * (48 / (a.length - 1)), y: i === 1 ? 58 : 64, h: i === 1 ? 10 : 12, anim: 'pop', delay: i * 0.3, flip: i % 2 === 1 }));
    const names = woke.map(dr => dr.name);
    const list = names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
    panels.push({ bg: 'alba', time: 'gold', cam: 'right', cast, fx: ['sparkle'], kicker: 'The story so far',
      text: `${woke.length === 1 ? 'One dragon is' : `${woke.length} dragons are`} awake: ${list}! The Living Map glows a little brighter.` });
  }
  d.beats.forEach((b, i) => panels.push({ bg: d.bg, time: d.time, cam: ['in', 'left', 'right'][i % 3], kicker: `${sc.place}`, ...b,
    text: typeof b.text === 'function' ? b.text(ctx) : b.text,
    cast: (typeof b.cast === 'function' ? b.cast(ctx) : b.cast || null)?.map(c => typeof c.art === 'function' ? { ...c, art: c.art(ctx) } : c) }));
  for (const t of ctx.extra || []) panels.push({ bg: 'alba', time: 'gold', cam: 'in', cast: heroCast(ctx, { anim: 'bob' }, { anim: 'bob' }), fx: ['sparkle'], text: t });
  panels.push({ bg: 'map', cam: 'in', quest: d.quest, final: 'Start the quest!', kicker: `Scenario ${sc.id}`,
    cast: heroCast(ctx, { h: 11, y: 62, x: 30 }, { h: 13, y: 62, x: 70 }), text: d.say });
  return panels;
}

function emberArt(p) { return p?.ember === 'big' ? 'ember_big' : p?.ember === 'small' ? 'ember_small' : 'ember'; }

// End-of-act reveal, also as a reel
export const ACT_REELS = {
  3: (ctx) => [
    { bg: 'lochness', time: 'dusk', cam: 'in', kicker: 'End of Act 3', fx: ['sparkle'],
      cast: [{ art: 'ailsa', x: 30, y: 42, h: 16, anim: 'fly' }, { art: 'stonewing', x: 68, y: 38, h: 13, anim: 'fly', delay: 0.4, flip: true }, { art: emberArt(ctx.progress), x: 50, y: 56, h: 14, anim: 'fly', delay: 0.8 }],
      text: 'That night, the dragons circle over Urquhart Castle like a ring of warm lanterns. Eleven shards glow on the Living Map.' },
    { bg: 'deep', time: 'deep', cam: 'in', cast: [{ art: 'nessie', x: 33, y: 66, h: 37, anim: 'bob' }], fx: ['pearl'],
      text: 'Far below, the Gloom Pearl glows grey on Nessie\'s crown. "Remember," whispers the wind, in Old Fergus\'s voice. "Two heroes, together."' },
    { bg: 'map', cam: 'in', cast: heroCast(ctx, { h: 13, y: 62, x: 30, anim: 'bob' }, { h: 15, y: 62, x: 70, anim: 'bob' }), fx: ['sparkle'], final: 'Dive!',
      text: 'The last piece of the map is the Pearl itself. Take a deep breath, heroes. It is time to dive.' },
  ],
  1: (ctx) => [
    { bg: 'glencoe', time: 'night', cam: 'in', cast: [{ art: 'villager2', x: 27, y: 63, h: 21, anim: 'bob' }, { art: 'villager', x: 73, y: 62, h: 19, anim: 'bob', delay: 0.4, flip: true }, { art: 'villager3', x: 60, y: 70, h: 13, anim: 'bob', delay: 0.7 }], fx: ['fire'], glow: [50, 55], kicker: 'End of Act 1',
      text: 'That night, the villagers of Glencoe light a big campfire. "We know where the mist comes from," whispers an old shepherd.' },
    { bg: 'deep', time: 'deep', cam: 'in', cast: [{ art: 'nessie', x: 33, y: 66, h: 37, anim: 'bob' }],
      text: '"Deep in Loch Ness lives Nessie. She borrowed the dragons\' Pearl to light up her lonely loch, but it went cold, and ever since, the grey Mist has crept out."' },
    { bg: 'highlands', time: 'gold', cam: 'up', cast: [{ art: emberArt(ctx.progress), x: 32, y: 46, h: 15, anim: 'fly' }], fx: ['sparkle'], final: 'Onward!',
      text: 'Ember puffs a brave little smoke ring. Four dragons are awake! A new road climbs north into the Highlands...' },
  ],
  2: (ctx) => [
    { bg: 'donan', time: 'night', cam: 'in', cast: [{ art: 'granite', x: 42, y: 37, h: 13, anim: 'bob' }], fx: ['fire'], glow: [62, 28], kicker: 'End of Act 2',
      text: (ctx.ids.includes('hamish') ? `That night, ${ctx.names[ctx.ids.indexOf('hamish')]}'s whole clan` : 'That night, the whole clan') + ' lights bonfires along the castle walls. Granite the stone dragon keeps watch over the bridge.' },
    { bg: 'highlands', time: 'night', cam: 'left', cast: [{ art: 'bogroot', x: 46, y: 64, h: 28, anim: 'walk-r' }], mist: 0.6,
      text: 'But far away, Ogre King Bogroot is stomping east through the dark with a big lumpy sack. Inside, something is glowing: stolen dragon eggs!' },
    { bg: 'deep', time: 'deep', cam: 'in', cast: [{ art: 'nessie', x: 33, y: 66, h: 36, anim: 'bob' }],
      text: 'Deep in Loch Ness, Nessie hums her sad song. The Gloom Pearl glows a little greyer. The Mist is getting stronger.' },
    { bg: 'highlands', time: 'gold', cam: 'up', cast: [{ art: emberArt(ctx.progress), x: 32, y: 46, h: 16, anim: 'fly' }], fx: ['sparkle'], final: 'Onward!',
      text: 'Eight dragons are awake! The Living Map glows toward the snowy Cairngorms and a ring of old standing stones. Into the Dragon Lands!' },
  ],
};

// The very end: after the Pearl cracks. The Mist lifts, everyone celebrates, and a red egg waits for next time.
export function epilogueReel(ctx) {
  const both = `${ctx.names[0]} and ${ctx.names[1]}`;
  const kid = ctx.names[0];
  const foundAll = Object.keys(ctx.progress?.haggis || {}).length >= 12;
  // "Dawn over Alba" (Brian, Dec 9 2026): Nessie changes before your eyes, carries you up to the sunrise, every dragon
  // flies past, the young hero makes Ember ROAR, and the warm Pearl lights all of Scotland, place by place.
  const heroes = heroCast(ctx, { x: 40, y: 50, h: 12, anim: 'bob' }, { x: 56, y: 49, h: 13, anim: 'bob', delay: 0.2 });
  const freedBosses = ['clank_freed', 'grumbleguts_freed', 'mudge_freed', 'stag_freed', 'gorm_freed', 'smudge_freed', 'kelpie_freed',
    'blueman_freed', 'fudge_freed', 'rab', 'bogroot_freed', 'nessie_freed'];
  const spots = [[20, 30], [50, 26], [80, 30], [20, 48], [50, 44], [80, 48], [20, 66], [50, 62], [80, 66], [30, 84], [56, 82], [80, 86]];
  const mapCast = freedBosses.map((art, i) => ({ art, x: spots[i][0], y: spots[i][1], h: 13, anim: 'pop', delay: 0.6 + i * 0.35, flip: i % 2 === 1 }));
  return [
    { bg: 'deep', time: 'deep', cam: 'in', title: 'The Pearl cracks!', cast: [{ art: 'nessie_freed', from: 'nessie', x: 50, y: 70, h: 44, anim: 'pop' }],
      fx: ['gloom', 'flash', 'sparkle'],
      text: 'CRACK! The Gloom Pearl splits, and all the grey gloom pours out of Nessie in a great purple cloud that rushes away. Her dark scales melt like snow, and underneath she shines teal and gold!' },
    { bg: 'deep', time: 'deep', cam: 'in', title: 'Friend of the Loch', cast: [{ art: 'nessie_freed', x: 33, y: 66, h: 37, anim: 'bob' }], fx: ['sparkle', 'pearl'],
      text: 'The Pearl shines gold again. Nessie blinks her big eyes. "I only wanted to light up my loch so somebody would come and see me," she says softly. "I\'m sorry. Thank you for being brave together."' },
    { bg: 'lochness', time: 'gold', cam: 'up', cast: [{ art: 'nessie_freed', x: 50, y: 74, h: 34, anim: 'rise', wade: 0.3 }, ...heroes], fx: ['rays', 'sparkle'],
      text: '"Climb on!" says Nessie. Up, up through the water she swims, faster and faster, until... SPLASH! She bursts out of Loch Ness just as the sun comes up over the hills.' },
    { bg: 'alba', time: 'gold', cam: 'out', title: 'Dragon Roll Call', fx: ['rays'],
      cast: [{ art: 'bramble', x: 16, y: 26, h: 8, anim: 'fly' }, { art: 'thistle', x: 40, y: 20, h: 8, anim: 'fly', delay: 0.3, flip: true },
        { art: 'corrie', x: 66, y: 24, h: 8, anim: 'fly', delay: 0.6 }, { art: 'frost', x: 86, y: 30, h: 8, anim: 'fly', delay: 0.9, flip: true },
        { art: 'puffer', x: 22, y: 42, h: 8, anim: 'fly', delay: 1.2 }, { art: 'selkie', x: 78, y: 44, h: 8, anim: 'fly', delay: 1.5, flip: true },
        { art: 'granite', x: 32, y: 58, h: 9, anim: 'fly', delay: 1.8 }, { art: 'ailsa', x: 68, y: 58, h: 11, anim: 'fly', delay: 2.1, flip: true },
        { art: 'stonewing', x: 50, y: 36, h: 11, anim: 'fly', delay: 2.4 }, { art: 'ember_big', x: 50, y: 76, h: 20, anim: 'fly', delay: 2.9 }],
      text: 'Then the sky fills with wings. Every dragon you woke comes flying: Bramble, Thistle, Corrie, Frost, Puffer, Selkie, Granite, Ailsa and old Stonewing, each one shining its own bright colour. And leading them all is Ember, big and strong!' },
    { bg: 'alba', time: 'gold', cam: 'in', kicker: `${kid}'s turn!`, roar: true, fx: ['fire', 'sparkle'], glow: [50, 55],
      cast: [{ art: 'ember_big', x: 50, y: 70, h: 40, anim: 'pop' }],
      text: `Ember looks right at you, ${kid}. Everyone is waiting. Tap ROAR!` },
    { bg: 'clava', time: 'night', cam: 'up', cast: [{ art: 'stonewing', x: 30, y: 40, h: 13, anim: 'fly' }, { art: 'ailsa', x: 68, y: 44, h: 15, anim: 'fly', delay: 0.5, flip: true }], fx: ['pearl', 'fire'], glow: [50, 45],
      text: 'What a ROAR! The dragons carry the Heart of Alba home to the Ring of Stones at Clava, where it glows warm and bright once more.' },
    { bg: 'map', time: 'day', cam: 'in', title: 'Free at last!', cast: mapCast, fx: ['goldwave', 'sparkle'],
      text: 'The warm Pearl sends a wave of golden light across the Living Map, place by place. Sir Clank waves from Edinburgh, the White Stag bows in Glencoe, the Silver Kelpie splashes in Skye. Every boss the Mist took is free again!' },
    { bg: 'alba', time: 'gold', cam: 'right', fx: ['sparkle', 'goldwave'],
      cast: [{ art: 'villager', from: 'mistwalker', x: 22, y: 66, h: 20, anim: 'pop' }, { art: 'glimmer', from: 'wisp', x: 50, y: 40, h: 10, anim: 'pop', delay: 0.4 },
        { art: 'cairn', from: 'cairnie', x: 78, y: 66, h: 14, anim: 'pop', delay: 0.8, flip: true }, { art: 'ogre_freed', from: 'ogre', x: 40, y: 82, h: 18, anim: 'pop', delay: 1.2 },
        { art: 'fisher', from: 'bogwalker', x: 64, y: 84, h: 18, anim: 'pop', delay: 1.6, flip: true }],
      text: 'And all at once, every last Mist creature turns back too. Mistwalkers become villagers, Wisps become Glimmers, grumbly Cairnies become friendly cairns. Colour floods back into the heather!' },
    { bg: 'lochness', time: 'day', cam: 'out', cast: [{ art: 'rab', x: 28, y: 62, h: 22, anim: 'bob' }, { art: 'nessie_freed', x: 64, y: 72, h: 26, anim: 'bob', delay: 0.6, wade: 0.4, flip: true }], fx: ['sparkle'],
      text: 'Nessie gives you one of her shining scales. Captain Rab promises to sail out and visit her every single day, so Nessie will never be lonely again.' },
    { bg: 'edinburgh', time: 'night', cam: 'up', fx: ['fire', 'confetti'], glow: [50, 30],
      cast: [{ art: 'villager', x: 20, y: 66, h: 19, anim: 'bob' }, { art: 'guard', x: 80, y: 66, h: 22, anim: 'bob', delay: 0.3, flip: true },
        { art: 'mudge_freed', x: 36, y: 70, h: 22, anim: 'pop', delay: 0.6 }, { art: 'bogroot_freed', x: 52, y: 68, h: 26, anim: 'pop', delay: 0.9 }, { art: 'fudge_freed', x: 66, y: 70, h: 22, anim: 'pop', delay: 1.2, flip: true }],
      text: 'Back in Edinburgh, everyone gathers round the biggest bonfire Scotland has ever seen. Mudge and Fudge cook a feast, the pipes play, and fireworks burst over the castle!' },
    { bg: 'map', time: 'day', cam: 'in', title: 'Heroes of Alba', cast: heroCast(ctx, { anim: 'bob' }, { anim: 'bob' }), fx: ['sparkle', 'hearts', 'confetti'],
      text: `${both}, you are the Heroes of Alba! The Living Map shines in full colour, every place named and every dragon awake.` },
    { bg: 'highlands', time: 'gold', cam: 'in', cast: [{ art: 'haggis', x: 50, y: 65, h: 20, anim: 'bob' }], fx: ['sparkle', 'hearts'],
      kicker: 'The wee haggis', voice: 'haggis', text: HAGGIS_SAY.bye[foundAll ? 1 : 0] },
    { bg: 'cairngorms', time: 'day', cam: 'in', cast: [{ art: 'egg', x: 50, y: 58, h: 7, anim: 'wobble', shine: true }], fx: ['sparkle'],
      text: 'But up in the Dragon Mother\'s nest, one egg is wobbling. Its shell is bright red, and nobody knows where it came from... A new adventure? Maybe one day.' },
    { bg: 'alba', time: 'night', cam: 'in', fx: ['sparkle'], final: 'The End',
      text: 'Made for Nolan and Chris, with love. Christmas 2026.' },
  ];
}
