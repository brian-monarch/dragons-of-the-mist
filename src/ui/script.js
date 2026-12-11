// Story lines that main.js speaks, kept here (no DOM) so tools/voice/collect.mjs can read them too.

export const VICTORY_LINES = {
  1: 'Ember is safe, the Living Map is found, and colour is coming back to Edinburgh. The Mistwalkers turn back into villagers, and the cold Wisps glow warm and gold!',
  2: 'You crossed Stirling Bridge, and Bramble the river dragon wakes up with a big mossy yawn! Flowers bloom in Grumbleguts\' moss: the Mist has let him go.',
  3: 'Sorcha is free! She sails away with you, and Thistle the prickly dragon pops out of the heather.',
  4: 'Every villager is home, and Corrie the cloud dragon floats out from behind the waterfall!',
  5: 'Frost the ice dragon wakes with a frosty sneeze, and Ember grows bigger and braver! Gorm wakes up properly at last, rested and smiling. Gorm points east: "An old man with a glowing map walked into the Mist that way."',
  6: 'Puffer roars awake and the Dragon Express steams safely over the bridge! From the window you can see the sea, and the misty Isle of Skye.',
  7: 'Selkie splashes awake with a silver smile. "Nessie is not bad," she sings. "The Gloom Pearl has trapped her. And Bogroot\'s army is marching to Eilean Donan castle!"',
  8: 'The Clan Banner flies high over the castle, and Granite the stone dragon stretches awake above the gate with a rumbly yawn!',
  9: 'Ailsa, the great Dragon Mother, opens her golden eyes and curls around her babies. Ember snuggles in too: Ember is home, and grows into a big, strong dragon! Her warm wings melt the Mist off Fudge, and the twins are together again!',
  10: 'All five stones blaze with dragon fire, and Stonewing, the oldest dragon of all, lifts off from the ring. The Mist falls off Captain Rattlebones: he is Captain Rab, Nessie\'s oldest friend, and he will sail you to her!',
  11: 'The water gate of Urquhart Castle swings open, and every dragon you woke swoops down for the Dragon Roll Call! Bogroot blinks and smiles: the Mist has let him go. The eleventh shard glows: the Living Map shows the way down under the loch.',
  12: 'The Pearl shines gold, and Nessie is free! She gives the Pearl back, the Mist lifts from the whole of Scotland, and every dragon is awake. You are Friends of the Loch!',
};

export const ACT_REVEAL = {
  1: ['That night, the villagers of Glencoe light a big campfire. "We know where the Mist comes from," whispers an old shepherd.',
    '"Deep in Loch Ness lives Nessie. She borrowed the dragons\' Pearl to light up her lonely loch, but it went cold, and ever since, the grey Mist has crept out."',
    'Ember puffs a brave little smoke ring. Four dragons are awake! The Living Map glows, and a new road climbs north into the Highlands...'],
};

export const RETREAT_TEXT = 'The Mist was too thick this time, so the heroes went back to camp for cocoa. The dragons are sending a helper. Try again!';

// "Next time..." at the end of every scenario: one story question answered, a new one asked,
// with the next creature as a glowing silhouette. Keyed by the scenario that comes NEXT.
export const TEASE = {
  2: { art: 'grumbleguts', q: 'Somebody big is snoring under Stirling Bridge... and he LOVES shiny coins.' },
  3: { art: 'mudge', q: 'Two hungry ogres are stirring a giant soup pot by Loch Lomond. Who is trapped in their camp?' },
  4: { art: 'ogre', q: 'Stomp, stomp. Something in a saucepan helmet is marching through the Glencoe fog. And what has antlers made of mist?' },
  5: { art: 'gorm', q: 'The whole of Ben Nevis is snoring. Is that a mountain... or a GIANT?' },
  6: { art: 'puffer', q: 'A dragon is pulling a steam train over the great bridge, and it is falling asleep!' },
  7: { art: 'selkie', q: 'Splash! Something with a mane of waterweed is hiding in the Fairy Pools...' },
  8: { art: 'bogroot', q: 'The Ogre King is marching on the island castle, with his sack of stolen eggs.' },
  9: { art: 'ailsa', q: 'High in the Cairngorms, the biggest dragon of all is waiting for her eggs to come home.' },
  10: { art: 'stonewing', q: 'The standing stones are humming. Something very old is about to wake.' },
  11: { art: 'bogroot', q: 'The Ogre King has one last trick on the shore of Loch Ness.' },
  12: { art: 'nessie', q: 'Deep under Loch Ness, the cold Pearl is stuck on Nessie\'s crown. Can two heroes warm it together?' },
};

// The wee haggis says hullo when a hero finds his hiding square (src/ui/eggs.js). One line per board.
export const HAGGIS_HELLO = {
  1: "Och! Hullo! Don't mind me. I'm guarding this very important bit of castle.",
  2: "Hullo there! I never pay the troll. I just roll under the bridge!",
  3: "Oh! You found me! I was having a wee paddle. Don't tell the unicorn.",
  4: "Peekaboo! Fog is brilliant for hide and seek. I always win!",
  5: "Hullo! My left legs are shorter, so I can only go round this mountain one way!",
  6: "Tickets, please! Oh, wait. I haven't got one either. Shh!",
  7: "Hiya! I'm not a fairy, but I am very sparkly on the inside.",
  8: "Ahoy! I'm the smallest guard in the castle. And the fluffiest!",
  9: "Hullo! I've been keeping the eggs company. They're not very chatty.",
  10: "Hullo! I'm not a standing stone. I'm a sitting haggis. Very different!",
  11: "Hi! I've been hiding here since breakfast. Is it lunchtime yet?",
  12: "Hullo! Nessie is my best pal. She's the biggest, and I'm the roundest!",
};
// Everything else the wee haggis says, in his own voice ("haggis" in tools/voice/voices.json). No hero names, so each
// line is one recording. shy/again come just before his hello; cheer/missed on the victory card; nearly after a Retreat.
export const HAGGIS_SAY = {
  shy: ["Eep! Who's there?", 'Oh, jings! You found me!', "Oh! Um... I'm a wee bit shy.", 'Eek! I was pretending to be a bush!',
    'Was it my ears? They always stick out!', "Oh! You've got very good eyes!"],
  // he was already found on this board in an earlier game
  again: ['You again! I thought this was a better spot.', 'Och, how do you keep finding me?', "Oh, it's my pals! I was hoping it was you.",
    'Found again! I must practise my hiding.'],
  all: ["Twelve out of twelve! You're the best finders in all of Scotland. Can I have a cuddle?"],
  cheer: ["Hooray! You did it! I'm doing my happy wiggle!", 'Woohoo! That was braw! That means brilliant!', 'Yes! Yes! Yes! I knew you could do it!',
    'You won! I cheered so hard my fur went fluffy!', "Ya beauty! High five! Oh, I'm too wee. Low five!", 'Hip hip, haggis! I mean, hooray!',
    'You two are the best team in Scotland!', "Och, I'm so proud I could roll down a hill!"],
  // a win on a board where nobody has found him yet: a nudge to play again and look
  missed: ['You won! And I was hiding the whole time. Did you see me?', 'Hooray! Psst, I watched it all from my secret spot!',
    "Well done! You never found me, though. I'm a very good hider!"],
  nearly: ['Och, nearly! You were so close!', 'Och, nearly! Never mind. I fall over all the time!', "So close! Have some cocoa, then we'll try again.",
    'Don\'t worry, pals. Even dragons need two goes!', 'That was very brave. I was hiding under a leaf!', 'Nearly, nearly! Next time, that Mist is toast!'],
  // the epilogue: [still hiding somewhere, all 12 found]
  bye: ["Cheerio, pals! I'll miss you. I'm off to find a new hiding spot. Come back and look for me, won't you?",
    "Cheerio, pals! You found me every single time, and now you're my best friends. Haste ye back! That means come back soon."],
};

// The Mist creatures' turn, one creature at a time (Settings: "Slow and exciting"). Short names keep the lines
// quick to say; every line here and in foeAttackLine is recorded by the narrator (tools/voice/collect.mjs).
export const FOE_SHORT = {
  mistwalker: 'Mistwalker', snowwalker: 'Snowy Mistwalker', bogwalker: 'Bog Mistwalker', rattlebones: 'Captain Rattlebones', clank: 'Sir Clank', stag: 'The Grey Stag', smudge: 'Smudge', kelpie: 'The Kelpie', blueman: 'The Blue Man',
  grumbleguts: 'Grumbleguts', ogre: 'Ogre Grunt', mudge: 'Mudge', fudge: 'Fudge', bogroot: 'King Bogroot', gorm: 'Gorm the Giant',
  snowtroll: 'Snow Troll', tentacle: 'Gloom Tentacle', ruinwall: 'Crumbly Wall', nessie: 'Nessie', wisp: 'Wisp', cairnie: 'Cairnie',
};
export const foeTurnLine = type => `${FOE_SHORT[type] || 'A Mist creature'}'s turn!`;
const VERB = { grab: 'grabs', tail: 'swats', snowball: 'throws a snowball at', splash: 'splashes snow on' };
const hearts = n => `${n} heart${n > 1 ? 's' : ''}`;
// How a bump lands, said a few different ways so the Mist creatures' turns don't sound the same every time.
// The creature's name was just said ("Mistwalker's turn!"), so a plain bump only names the hero.
export const HIT_SAY = [
  (h, n) => `Ouch! ${h} loses ${hearts(n)}.`,
  (h, n) => `Bonk! ${hearts(n)} off ${h}.`,
  (h, n) => `Oof! That's ${hearts(n)}, ${h}.`,
];
export const MISS_SAY = [h => `Missed! ${h} is fine.`, h => `Whoosh! ${h} dodges it!`, h => `Ha! Not a scratch on ${h}!`];
// after a sentence that already named the hero (a shield, a grab, Nessie's tail)
export const HIT_SHORT = [n => `Ouch, ${hearts(n)}.`, n => `Oof, ${hearts(n)} off.`, n => `Bonk! ${hearts(n)}.`];
export const MISS_SHORT = ['No hearts lost!', 'Phew, a miss!', 'Not a scratch!'];
// "Bonk! 2 hearts off Nolan."  "Nessie's tail swats Nolan! Oof, 2 hearts off."  k picks the wording (0-2).
export function foeAttackLine(type, what, hero, dmg, shield, k = 0) {
  const parts = [];
  if (what && VERB[what]) parts.push(`${what === 'tail' ? "Nessie's tail" : (FOE_SHORT[type] || 'A Mist creature')} ${VERB[what]} ${hero}!`);
  if (shield) parts.push(`${hero}'s shield blocks ${shield}!`);
  k %= 3;
  parts.push(parts.length ? (dmg ? HIT_SHORT[k](dmg) : MISS_SHORT[k]) : (dmg ? HIT_SAY[k](hero, dmg) : MISS_SAY[k](hero)));
  return parts.join(' ');
}

// ---------------------------------------------------------------- lines main.js builds, shared with tools/voice/collect.mjs
import { FOES, HEROES, ELEMENT_INFO, weakTo } from '../engine/data.js';

// a banner is read as its title and its small line: "Round 3. Gorm is fastest, so Gorm goes first!"
const endStop = t => /[.!?…]["'”’)]*$/.test(t) ? t : t + '.';
export const bannerSay = (title, sub) => [title, sub].filter(Boolean).map(t => endStop(String(t).replace(/<[^>]*>/g, '').trim())).join(' ');

// a Mist creature throws its dice: shown in the tray, not read (the bump line right after says what happened)
export const foeRollSay = (who, n) => `${who} rolls ${n} Mist ${n === 1 ? 'die' : 'dice'}!`;

// tapping a Mist creature: its name and what beats it, as the card shows
export function foeCardSay(type, el, elite = false) {
  const d = FOES[type]; if (!d) return '';
  if (d.friend || d.thing) return `${d.name}.`;
  const w = ELEMENT_INFO[weakTo(el)];
  return `${elite ? `Elite ${d.name}! It has more hearts than usual.` : `${d.name}.`} Weak to ${w.name}! ${w.why}`;
}
// tapping a hero's card in play
export const heroCardSay = (id, name) => `${name}. ${HEROES[id].blurb}`;

// the first time the board appears, a short how-to-play (the card itself has the full rules)
export const HELP_CARD_SAY = 'How to play! Each round, the Mist Die says when the Mist creatures go. On your turn, move, then do one thing: attack, use your power, rest, or use something next to you. Pick the right element to turn 2 dice gold! Fill Ember\'s meter with sparks, then ROAR. When a square turns gold, stand on it to win!';

// Each scenario's boss turns back into their true self when you win it (Brian, Dec 9 2026). 12 = the finale reel.
export const FREED_SAY = {
  1: "Sir Clank is free! \"Thank you, young heroes! I shall guard Ember's castle forever.\"",
  2: "Grumbleguts is free! \"Flowers! I've got flowers again! Friends always cross for free.\"",
  3: "Mudge is free! \"I'm not hungry any more! Now, where's my brother Fudge?\"",
  4: "The White Stag of Glencoe is free! He bows his golden antlers and leads the lost walkers home.",
  5: "Gorm is free! \"I had the nicest dream. Climb on, wee ones!\"",
  6: "Smudge is free! \"Sorry about the soot! Let me keep Puffer's fire just right.\"",
  7: "The Kelpie is free! He shines silver. \"Hop on! I'll carry you over the water any time.\"",
  8: "The Blue Man of the Minch is free! He sings the waves to sleep. \"Safe seas, heroes!\"",
  9: "Fudge is free! \"Mudge! Brother! Let's make the biggest soup in Scotland!\"",
  10: "Captain Rab is free! \"Now, who wants a boat ride to see Nessie?\"",
  11: "Chief Bogroot is free! \"I'm warm! I'm WARM! A bonfire for everyone!\"",
};

// The practice game (src/ui/coach.js): what the narrator says at each tap. kid / grown are the heroes' names.
// Short and one idea at a time: the pointing hand does most of the teaching.
export const PRACTICE_SAY = {
  offer: 'Want a quick practice game first? It takes about three minutes.',
  hello: "Let's play a practice game! Tap wherever the big hand points.",
  goal: 'This is your goal. Tap it!',
  goalClose: 'Bonk the two Mistwalkers. Then walk onto the gold square. Tap OK!',
  move: kid => `${kid}'s turn! First, move. Tap the glowing square.`,
  attack1: 'Now do one thing. Tap the Mistwalker to bonk it!',
  throw1: 'Your best dice are ready. Tap Throw!',
  stars: "Pop! Stars take hearts off. Sparks fill Ember's meter.",
  chest: grown => `${grown}'s turn! Walk onto the treasure chest.`,
  done: 'Now tap Done. Then watch the Mist creatures take their turn!',
  ouch: kid => `Ouch! The Mistwalker bumped ${kid}. The heart shows how many hearts are left.`,
  mist: 'The Mist Clock goes up every round. Win before it fills up!',
  card: 'Dragons give you magic Dragon Cards. Tap Dragon Card!',
  cardPick: "Tap Ember's Warm Puff!",
  attack2: 'Ember gave you a gold die. Gold dice are extra lucky! Now bonk the Mistwalker!',
  throw2: 'Tap Throw!',
  gold: grown => `All the Mistwalkers are popped! ${grown}, walk onto the gold square to win!`,
  oops: 'Tap where the big hand points!',
  win: "You did it! You know how to play. Now let's go on a real adventure!",
  winAgain: 'You did it! Great practice, heroes!',
};
