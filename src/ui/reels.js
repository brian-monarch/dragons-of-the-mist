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
import { DRAGONS } from '../engine/index.js';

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
    { bg: 'deep', time: 'deep', cam: 'in',
      cast: [{ art: 'nessie', x: 33, y: 66, h: 37, anim: 'bob' }], // the Gloom Pearl glows on her crown in the picture
      text: 'Deep at the bottom of Loch Ness lived shy, gentle Nessie. One day she found a pearl that glowed a strange grey. It whispered to her: keep all the magic for yourself.' },
    { bg: 'lochness', time: 'dusk', cam: 'out', mist: 1, roll: true, grey: 0.3,
      text: 'Nessie held the Gloom Pearl tight. And out of Loch Ness rolled a thick, sleepy, grey mist.' },
    { bg: 'highlands', time: 'dusk', grey: 0.75, mist: 0.8, cam: 'in',
      cast: [{ art: 'frost', x: 26, y: 55, h: 12, anim: 'sleep' }, { art: 'thistle', x: 50, y: 65, h: 17, anim: 'sleep', delay: 0.5, wade: 0.1 }, { art: 'granite', x: 74, y: 51, h: 14, anim: 'sleep', delay: 1, flip: true }],
      fx: ['zzz'],
      text: 'Wherever the mist went, the dragons yawned... curled up... and fell fast asleep. One by one their fires went out, and the colour drained out of the land.' },
    { bg: 'highlands', time: 'night', grey: 0.6, mist: 0.9, cam: 'left',
      cast: [{ art: 'mistwalker', x: 30, y: 66, h: 21, anim: 'walk-r' }, { art: 'rattlebones', x: 70, y: 63, h: 19, anim: 'walk-l', delay: 0.5, flip: true }],
      text: 'Then out of the mist came the Mistwalkers, groaning "Mmmisty...". Trolls, ogres and even a kazoo-playing captain got misty and muddled too.' },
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
      text: `That is you! ${both}. Together you will follow the Living Map, wake every sleeping dragon, and set Nessie free from the Gloom Pearl.` },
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
        text: 'Edinburgh Castle sits on a giant rock. Tonight its dragons are snoring on the walls, and Mistwalkers are climbing up the Castle Rock!' },
      { cast: [{ art: 'egg', x: 62, y: 62, h: 11, anim: 'wobble' }, { art: 'guard', x: 30, y: 66, h: 27, anim: 'sleep' }], fx: ['zzz', 'sparkle'],
        text: 'The castle guards are fast asleep. Somewhere inside the Great Hall, the last dragon egg is wobbling.' },
    ],
    quest: { title: 'Hatch the dragon egg', steps: [{ icon: 'egg', text: 'Find the egg' }, { icon: 'shield', text: 'Stay next to it for 3 rounds' }, { icon: 'map', text: 'Catch the Living Map' }] },
    say: 'Your quest: find the egg, keep a hero next to it while it hatches, and catch the Living Map if it blows away!' },
  2: { bg: 'stirling', time: 'day',
    beats: [
      { cast: [{ art: 'grumbleguts', x: 50, y: 43, h: 20, anim: 'bob' }], fx: ['sparkle'],
        text: 'The Living Map shows a road to Stirling Bridge. But nobody crosses this bridge without paying Grumbleguts the Troll.' },
      { cast: [{ art: 'bramble', x: 47, y: 66, h: 14, anim: 'sleep', wade: 0.3 }], fx: ['zzz'], mist: 0.5,
        text: 'Under the bridge, a mossy river dragon called Bramble is snoring in the reeds. Grumbleguts wants something shiny, and he is VERY stubborn.' },
    ],
    quest: { title: 'Cross the bridge', steps: [{ icon: 'troll', text: 'Get past Grumbleguts' }, { icon: 'bridge', text: 'Both heroes reach the far bank' }] },
    say: 'Your quest: get past Grumbleguts and bring both heroes to the far bank. Pay his toll, answer his riddle, or be brave!' },
  3: { bg: 'lomond', time: 'day',
    beats: [
      { cast: [{ art: 'sorcha', x: 46, y: 64, h: 27, anim: 'wobble' }],
        text: 'On the bonnie banks of Loch Lomond, Sorcha the unicorn is tangled in a big ogre net.' },
      { cast: [{ art: 'mudge', x: 30, y: 65, h: 22, anim: 'sleep' }, { art: 'fudge', x: 70, y: 63, h: 21, anim: 'sleep', delay: 0.5, flip: true }], fx: ['zzz'],
        text: 'The ogre twins, Mudge and Fudge, are fast asleep beside her. Too much noise and they will wake up. Shhh!' },
    ],
    quest: { title: 'Free the unicorn', steps: [{ icon: 'knot', text: 'Untie 3 knots' }, { icon: 'boat', text: 'One hero reaches the boat' }, { icon: 'noise', text: 'Stay quiet!' }] },
    say: 'Your quest: untie the three knots of the net, then get a hero to the boat. Tiptoe!' },
  4: { bg: 'glencoe', time: 'day',
    beats: [
      { mist: 0.9, cast: [{ art: 'villager', x: 28, y: 64, h: 19, anim: 'wobble' }, { art: 'villager2', x: 72, y: 60, h: 17, anim: 'wobble', delay: 0.4, flip: true }, { art: 'villager3', x: 52, y: 54, h: 11, anim: 'wobble', delay: 0.8 }],
        text: 'In Glencoe the mountains are so tall that the fog gets stuck. Three villagers are lost in it, and they are very scared.' },
      { cast: [{ art: 'ogre', x: 62, y: 65, h: 22, anim: 'walk-r' }, { art: 'corrie', x: 30, y: 46, h: 12, anim: 'sleep', wade: 0.15 }], fx: ['zzz'], mist: 0.6,
        text: 'Ogre Grunts in saucepan helmets patrol the valley. And behind the waterfall, a cloud dragon called Corrie is dreaming.' },
    ],
    quest: { title: 'Lead the villagers home', steps: [{ icon: 'villager', text: 'Find the 3 lost villagers' }, { icon: 'boot', text: 'Lead them to the exit' }] },
    say: 'Your quest: find the three lost villagers. They follow the closest hero. Lead them all out of the valley!' },
  5: { bg: 'bennevis', time: 'day',
    beats: [
      { cast: [{ art: 'bogroot', x: 48, y: 66, h: 30, anim: 'walk-r', wade: 0.06 }], mist: 0.5,
        text: 'After Glencoe, Ogre King Bogroot stomped away north, grumbling. Now the Living Map glows on the tallest mountain in all of Britain: Ben Nevis!' },
      { cast: [{ art: 'gorm', x: 44, y: 30, h: 21, anim: 'sleep', wade: 0.06 }], fx: ['zzz'],
        text: 'Snoring on the very top is Gorm the Giant. When he rolls over in his sleep, he throws GIANT snowballs!' },
      { cast: [{ art: 'frost', x: 76, y: 31, h: 11, anim: 'sleep' }, { art: 'snowwalker', x: 34, y: 62, h: 22, anim: 'walk-r', wade: 0.08 }], fx: ['zzz'],
        text: 'Frost the ice dragon is fast asleep in a pile of stones by the giant. Snowy Mistwalkers are sliding down the path.' },
    ],
    quest: { title: 'Climb Ben Nevis', steps: [{ icon: 'boot', text: 'Climb to the giant' }, { icon: 'rest', text: 'Pick 3 heather for a pillow, or be brave' }, { icon: 'mist', text: 'Dodge the blue snowball squares' }] },
    say: 'Your quest: climb to the top and help grumpy Gorm. Pick three heather patches to make him a soft pillow, or be brave and bonk him. Step off the blue squares to dodge snowballs!' },
  6: { bg: 'glenfinnan', time: 'day',
    beats: [
      { cast: [{ art: 'puffer', x: 42, y: 33, h: 14, anim: 'sleep' }], fx: ['zzz'],
        text: 'A steam train is puffing across the great curved bridge of Glenfinnan. Its engine dragon, Puffer, is getting sleepy in the Mist!' },
      { cast: [{ art: 'mistwalker', x: 44, y: 63, h: 21, anim: 'rise' }, { art: 'ogre', x: 22, y: 33, h: 10, anim: 'walk-r', delay: 0.4 }], mist: 0.5,
        text: 'Mistwalkers are climbing onto the carriage roofs, and Bogroot\'s ogres are hiding in the trees. All aboard the Dragon Express!' },
    ],
    quest: { title: 'Keep the train going', steps: [{ icon: 'fire', text: 'Shovel coal every round' }, { icon: 'bonk', text: "Keep foes off Puffer's nose" }, { icon: 'star', text: 'Light the lamp if it gets dark' }] },
    say: "Your quest: help Puffer chug five times. Shovel coal into the fire every round, and keep the Mistwalkers away from Puffer's nose!" },
  7: { bg: 'skye', time: 'day',
    beats: [
      { cast: [{ art: 'ember_small', x: 50, y: 38, h: 14, anim: 'fly' }], fx: ['sparkle'],
        text: 'Ember puts on aviator goggles and flies the little red biplane over the sea to the Isle of Skye, where the Fairy Pools sparkle bright blue.' },
      { cast: [{ art: 'selkie', x: 56, y: 67, h: 16, anim: 'sleep', wade: 0.3 }, { art: 'bogwalker', x: 32, y: 56, h: 17, anim: 'rise', wade: 0.25 }], fx: ['zzz'],
        text: 'Selkie the sea dragon is asleep in one of the pools. But which one? Greedy Bog Mistwalkers have gobbled up the magic Star Pebbles.' },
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
    quest: { title: 'Hold the castle', steps: [{ icon: 'shield', text: 'Keep foes off the Clan Banner' }, { icon: 'star', text: 'Let it fly for 6 rounds' }, { icon: 'hand', text: 'Pull the lever to drop the gate' }] },
    say: 'Your quest: protect the Clan Banner until it has flown for six rounds. Stand guard next to it, and pull the lever to drop the big gate on the army!' },
  9: { bg: 'cairngorms', time: 'day',
    beats: [
      { cast: [{ art: 'bogroot', x: 30, y: 66, h: 28, anim: 'walk-r', wade: 0.06 }], mist: 0.4,
        text: 'Bogroot ran away east with a big sack. Inside were dragon eggs, stolen from the highest mountains of all: the Cairngorms.' },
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
        text: 'Long ago, dragons lit these stone circles like candles to keep the Mist away. Now every stone is cold and dark.' },
      { cast: [{ art: 'fergus', x: 46, y: 47, h: 16, anim: 'sleep' }], mist: 0.5,
        text: (ctx) => ctx.ids.includes('isla')
          ? `${ctx.names[ctx.ids.indexOf('isla')]} gasps. The Living Map is pointing at the centre stone, the same way Grandpa Fergus always drew his maps. Could he be here?`
          : 'The Living Map is pointing at the centre stone. Somebody old and wise is fast asleep in there.' },
      { cast: [{ art: 'rattlebones', x: 58, y: 65, h: 26, anim: 'walk-l', flip: true }],
        text: 'And Captain Rattlebones is here for his last stand, kazoo and all.' },
    ],
    quest: { title: 'Light the stones', steps: [{ icon: 'fire', text: 'Light the 5 stones, in order' }, { icon: 'star', text: 'The next one glows' }, { icon: 'mist', text: 'Guard the newest flame' }] },
    say: 'Your quest: light all five standing stones, in order round the ring, and guard the newest flame from the Mistwalkers!' },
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
        text: "Somewhere below, the Gloom Pearl is glowing on Nessie's crown. She is not bad. She is trapped, and she needs friends." },
    ],
    quest: { title: 'Free Nessie', steps: [{ icon: 'compass', text: 'Find Nessie: warm or cold?' }, { icon: 'fire', text: 'Clear the Gloom Tentacles' }, { icon: 'hug', text: 'Both strike the Pearl in one round' }] },
    say: 'Your quest: find Nessie with the ripples, clear the Gloom Tentacles, then both strike the Pearl in the same round!' },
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
      text: '"Deep in Loch Ness lives Nessie. She found a glowing Gloom Pearl, and ever since, the grey mist has crept out of the loch."' },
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
  const f = ctx.progress?.friends || {};
  const friends = [f.gorm && 'gorm', f.grumbleguts && 'grumbleguts', f.ogres && 'mudge'].filter(Boolean);
  return [
    { bg: 'deep', time: 'deep', cam: 'in', title: 'Friend of the Loch', cast: [{ art: 'nessie', x: 33, y: 66, h: 37, anim: 'bob' }], fx: ['sparkle'],
      text: 'Nessie blinks her big eyes. "I found the Pearl so long ago," she says softly. "It whispered that I should keep all the magic for myself. Thank you for being brave together."' },
    { bg: 'lochness', time: 'day', cam: 'out', cast: [{ art: 'selkie', x: 30, y: 56, h: 13, anim: 'bob', wade: 0.3 }, { art: 'nessie', x: 68, y: 60, h: 24, anim: 'sink', delay: 1.2, wade: 0.4, flip: true }], fx: ['sparkle'],
      text: 'She gives you one of her shining scales, waves her flipper, and slips back down into the loch. And that is why, to this very day, Nessie is so hard to find.' },
    { bg: 'alba', time: 'gold', cam: 'right', fx: ['sparkle'],
      cast: [{ art: 'frost', x: 26, y: 34, h: 10, anim: 'fly' }, { art: 'puffer', x: 72, y: 38, h: 10, anim: 'fly', delay: 0.4, flip: true }, { art: 'thistle', x: 34, y: 64, h: 15, anim: 'bob', delay: 0.8 }, { art: 'granite', x: 66, y: 63, h: 15, anim: 'bob', delay: 1.1, flip: true }],
      text: 'The grey Mist lifts from the whole of Scotland, glen by glen. Colour floods back into the heather, and all twelve dragons wake up and stretch.' },
    { bg: 'edinburgh', time: 'night', cam: 'up', fx: ['fire', 'confetti'], glow: [50, 30],
      cast: [{ art: 'villager', x: 26, y: 66, h: 19, anim: 'bob' }, { art: 'guard', x: 74, y: 66, h: 22, anim: 'bob', delay: 0.3, flip: true },
        ...friends.slice(0, 2).map((id, i) => ({ art: id, x: 40 + i * 22, y: 67, h: 24, anim: 'pop', delay: 0.6 + i * 0.3, flip: i === 1 }))],
      text: `Back in Edinburgh, the villagers line the Royal Mile and the dragons light a great bonfire on the castle.${friends.length ? ' All the friends you made are dancing too!' : ''}` },
    { bg: 'map', time: 'day', cam: 'in', cast: heroCast(ctx, { anim: 'bob' }, { anim: 'bob' }), fx: ['sparkle', 'hearts'],
      text: `${both}, you are the Dragon Wardens of Alba! The Living Map shines in full colour, every place named and every dragon awake.` },
    { bg: 'cairngorms', time: 'day', cam: 'in', cast: [{ art: 'egg', x: 50, y: 58, h: 7, anim: 'wobble', shine: true }], fx: ['sparkle'], final: 'The End',
      text: 'But up in the Dragon Mother\'s nest, one egg is wobbling. Its shell is bright red, and nobody knows where it came from... A new adventure? Maybe one day.' },
  ];
}
