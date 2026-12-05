// Single source for the painted character art: the shared Gemini style, one entry per character,
// the order Brian generates them in, and how tall each one stands on the board (in tiles).
// Used by tools/art/build-guide.mjs (writes docs/ART_GUIDE.md) and tools/art/import.py (writes the manifest).

export const STYLE = [
  'Style: a stylized 3D render of a premium soft-vinyl collectible toy figure, like a character from a Pixar short.',
  'Chunky, rounded, huggable proportions: big head, short sturdy limbs, large glossy friendly eyes with a bright catchlight.',
  'Soft matte clay-like surfaces with a fine subtle texture and smooth rounded edges. Nothing sharp, gory or scary.',
  'Soft studio lighting: big key light from the upper left, gentle fill, thin warm rim light.',
  'Full body, standing on the ground, facing the viewer and turned slightly to the viewer\'s right (three-quarter view).',
  'The whole character is centered with empty space all around it; nothing is cropped.',
  'Square 1:1 image.',
].join(' ');

export const BACKGROUNDS = {
  white: 'Background: plain solid flat pure white, with no floor, no shadow, no props, no text and no border.',
  dark: 'Background: plain solid flat dark slate blue (#2b3a4a), with no floor, no shadow, no props, no text and no border.',
};

export const BATCHES = [
  { n: 1, title: 'The heroes', note: 'Do Rory first. When you like him, attach his picture to every later prompt so the whole cast matches.' },
  { n: 2, title: 'Act 1 foes and friends', note: 'Mudge and Fudge are twins: attach Mudge when you make Fudge.' },
  { n: 3, title: 'The twelve dragons', note: 'Attach Ember when you make the big dragons so they look like family.' },
  { n: 4, title: 'Act 2 and 3 bosses and the finale', note: '' },
];

// size = standing height on the board in tiles (a tile is 1). maxW caps very wide pictures.
export const CHARACTERS = [
  // ---- batch 1: heroes
  { id: 'rory', batch: 1, name: 'Rory, the Dragon Rider', size: 1.22, bg: 'white',
    desc: 'A brave 7-year-old Scottish boy hero. Messy spiky copper-red hair, freckles, a big brave grin. Brown leather aviator goggles pushed up on his forehead. A burnt-orange (#d9643a) hooded adventurer\'s cloak over a cream tunic, a brown belt and small brown boots. One fist raised happily, ready for adventure.' },
  { id: 'isla', batch: 1, name: 'Isla, the Sky Pathfinder', size: 1.35, bg: 'white',
    desc: 'A curious, quick 7-year-old Scottish girl hero. Two long dark-brown braids, rosy cheeks, a bright excited smile. A teal (#2f9c8f) hooded cloak that flutters in the wind over a cream shirt and brown leggings. A shiny brass compass hangs on a cord around her neck and a rolled parchment map is tucked under one arm. She points ahead with her other hand.' },
  { id: 'hamish', batch: 1, name: 'Hamish, Shield of the Glen', size: 1.76, bg: 'white',
    desc: 'A big, broad, friendly Highland strongman (the grown-up hero). A bushy ginger beard and hair, kind twinkly eyes, a warm smile. A red-and-green tartan kilt, a moss-green (#3f7d4e) cloak pinned with a round brass brooch, chunky boots. He rests a long wooden caber log on one shoulder and a round wooden shield is strapped to his back.' },
  { id: 'morag', batch: 1, name: 'Morag, the Frost Rune-Weaver', size: 1.45, bg: 'white',
    desc: 'A kind, clever grown-up frost witch hero. Long silver-white hair, rosy cheeks, a gentle knowing smile. A tall soft pointed hat and a long cloak in violet (#6a5acd), both stitched with glowing pale-blue snowflake runes. She holds a wooden staff topped with a glowing icy-lilac crystal orb, with a few tiny snowflakes floating around it.' },
  { id: 'ember', batch: 1, name: 'Ember the baby dragon', size: 0.6, bg: 'white',
    desc: 'Ember, a tiny chubby baby dragon who has just hatched. Warm orange (#e0703a) body with a cream belly, two little cream horn nubs, tiny stubby wings, a short curly tail. Enormous sparkly eyes and a happy little smile. Wears a pair of tiny brown aviator goggles on top of its head. Standing on its back legs, wings out, looking proud.' },

  // ---- batch 2: Act 1 foes and friends
  { id: 'mistwalker', batch: 2, name: 'Mistwalker', size: 1.15, bg: 'white',
    desc: 'A Mistwalker: a soft, droopy, sleepy creature made of grey-blue mist (#8fa3a6). A pear-shaped body whose edges trail off into wispy fog, heavy sleepy half-closed eyes, a small round yawning "O" mouth. Arms stretched forward like a sleepwalker. Silly and harmless, not scary.' },
  { id: 'snowwalker', batch: 2, name: 'Snowy Mistwalker', size: 1.15, bg: 'dark',
    desc: 'A Snowy Mistwalker: a soft, droopy, sleepy creature made of pale icy-white mist, with a fluffy cap of snow on its head and a few tiny icicles. Pear-shaped body with wispy foggy edges, heavy sleepy half-closed eyes, a small round shivering "O" mouth, arms stretched forward like a sleepwalker. Silly, not scary.' },
  { id: 'bogwalker', batch: 2, name: 'Bog Mistwalker', size: 1.15, bg: 'white',
    desc: 'A Bog Mistwalker: a soft, droopy, sleepy creature made of murky green-grey swamp mist, with pondweed draped over its head and a lily pad worn like a hat. Pear-shaped body with drippy wispy edges, heavy sleepy half-closed eyes, a small round "O" mouth, arms stretched forward like a sleepwalker. Silly, not scary.' },
  { id: 'rattlebones', batch: 2, name: 'Captain Rattlebones', size: 1.6, bg: 'white',
    desc: 'Captain Rattlebones, a lanky, comical misty pirate captain. Pale blue-grey misty skin, a long droopy moustache, a big rattly navy tricorn hat with a gold trim, a long navy-and-purple captain\'s coat with gold buttons. He is blowing a small golden kazoo with puffed-out cheeks. Goofy and theatrical, not scary.' },
  { id: 'grumbleguts', batch: 2, name: 'Grumbleguts the Troll', size: 1.6, bg: 'white',
    desc: 'Grumbleguts, a round, mossy bridge troll. Earthy green-brown skin covered in patches of soft moss and little tufts of grass, a huge lumpy potato nose, small tusks, bushy eyebrows, a grumpy-but-lovable pout. He holds up a single shiny gold coin and admires it. A little leather coin pouch on his belt.' },
  { id: 'ogre', batch: 2, name: 'Ogre Grunt', size: 1.15, bg: 'white',
    desc: 'An Ogre Grunt: a small, chubby, clumsy ogre with olive-green skin, a big underbite with two little tusks, and an upside-down dented saucepan worn as a helmet. A patched brown tunic. He waves a big wooden spoon like a sword. Goofy, not scary.' },
  { id: 'mudge', batch: 2, name: 'Mudge the ogre twin', size: 1.5, bg: 'white',
    desc: 'Mudge, a big round hungry ogre cook. Tan-orange skin, a bald head with one curl of hair, a wide toothy grin with two small tusks. Wears a red-and-white striped apron and holds a giant wooden soup ladle. Licking his lips, very hungry.' },
  { id: 'fudge', batch: 2, name: 'Fudge the ogre twin', size: 1.5, bg: 'white',
    desc: 'Fudge, the twin of the ogre Mudge (same face and body), a big round hungry ogre cook. Tan-orange skin, a bald head with one curl of hair, a wide toothy grin with two small tusks. Wears a blue-and-white striped apron and hugs a giant steaming iron soup pot. Rubbing his belly, very hungry.' },
  { id: 'sorcha', batch: 2, name: 'Sorcha the Unicorn', size: 1.45, bg: 'dark',
    desc: 'Sorcha, a gentle, magical white unicorn. Soft white coat, a flowing lilac-and-gold mane and tail, a shining golden spiral horn, big kind eyes with long lashes, small golden hooves. A little tartan ribbon in blue and white is tied in her mane. Standing proudly.' },
  { id: 'villager', batch: 2, name: 'Happy villager', size: 1.0, bg: 'white',
    desc: 'A cheerful Scottish villager who has just been freed from the mist: a round friendly little woman with rosy cheeks, curly brown hair, a knitted tartan scarf and a wicker basket, waving hello with a huge happy smile.' },
  { id: 'guard', batch: 2, name: 'Castle guard', size: 1.25, bg: 'white',
    desc: 'A sleepy Edinburgh Castle guard who looks like a toy soldier: a tall fluffy black bearskin hat, a navy-blue coat with gold buttons, white belt, holding a long pike. Yawning with one eye closed.' },
  { id: 'egg', batch: 2, name: 'The last dragon egg', size: 0.75, bg: 'white',
    desc: 'A magical dragon egg sitting in a cosy nest of twigs and heather. The egg is cream with warm orange speckles, softly glowing from inside, with one tiny crack at the top. (An object, not a character: show the egg and nest only.)' },

  // ---- batch 3: dragons
  { id: 'bramble', batch: 3, name: 'Bramble, the river dragon', size: 1.2, maxW: 1.4, bg: 'white',
    desc: 'Bramble, a gentle mossy river dragon. Soft green (#5d8f57) body with patches of moss, smooth river pebbles along its back, little lily-pad-shaped wings, webbed feet, a sleepy sweet smile.' },
  { id: 'thistle', batch: 3, name: 'Thistle, the heather dragon', size: 1.2, maxW: 1.4, bg: 'white',
    desc: 'Thistle, a small purple (#8a6bb8) dragon with soft spikes that look like Scottish thistle flowers along its head and back, leaf-green wings shaped like thistle leaves, a cheeky grin.' },
  { id: 'corrie', batch: 3, name: 'Corrie, the cloud dragon', size: 1.2, maxW: 1.4, bg: 'dark', wisps: true,
    desc: 'Corrie, a fluffy cloud dragon. A puffy white body made of soft clouds, pale sky-blue horns and claws, wispy cloud wings, a tiny rainbow arching over its tail, dreamy happy eyes.' },
  { id: 'frost', batch: 3, name: 'Frost, the ice dragon', size: 1.2, maxW: 1.4, bg: 'dark',
    desc: 'Frost, an ice dragon. Glossy pale icy-blue body with sparkly frost crystals, small icicle spikes down its back, translucent ice-crystal wings, a frosty breath puff, bright friendly blue eyes.' },
  { id: 'puffer', batch: 3, name: 'Puffer, the steam-engine dragon', size: 1.2, maxW: 1.5, bg: 'white',
    desc: 'Puffer, a steam-engine dragon. A deep green and shiny brass body like an old Highland steam locomotive, a little chimney on its head puffing white steam, red wheel-shaped cheeks, rivets for scales, a big cheerful grin.' },
  { id: 'selkie', batch: 3, name: 'Selkie, the sea dragon', size: 1.2, maxW: 1.5, bg: 'dark',
    desc: 'Selkie, a silver sea dragon. Shimmering silver-grey body with sea-green highlights, fin-shaped wings, a sweet round seal-like face with whiskers, a curly fish tail, tiny bubbles around it.' },
  { id: 'granite', batch: 3, name: 'Granite, the stone dragon', size: 1.2, maxW: 1.4, bg: 'white',
    desc: 'Granite, a stone dragon. A chunky body of speckled grey granite with little patches of moss and lichen, carved stone patterns, stubby stone wings, warm golden eyes and a solid, proud smile.' },
  { id: 'ailsa', batch: 3, name: 'Ailsa, the Dragon Mother', size: 2.0, maxW: 1.8, bg: 'white',
    desc: 'Ailsa, the great Dragon Mother. Larger and more grown-up than the baby dragons but still soft and round. A warm golden-red body with a cream belly, big gentle wings, elegant curved horns, wise kind eyes and a loving smile. Sitting tall and proud.' },
  { id: 'stonewing', batch: 3, name: 'Stonewing, the oldest dragon', size: 1.5, maxW: 1.6, bg: 'dark',
    desc: 'Stonewing, the oldest dragon of all. A weathered grey-green stone body with softly glowing blue runes carved into it, wings like standing stones, long white whiskers like a wizard\'s beard, a twinkly wise old smile.' },
  { id: 'ember_small', batch: 3, name: 'Ember grown into a small dragon', size: 1.0, maxW: 1.3, bg: 'white',
    desc: 'Ember the dragon, now a little older: about the size of a dog. Warm orange (#e0703a) body with a cream belly, cream horns, bigger wings, brown aviator goggles on its head, a confident happy grin.' },
  { id: 'ember_big', batch: 3, name: 'Ember grown into a big dragon', size: 1.6, maxW: 1.7, bg: 'white',
    desc: 'Ember the dragon, now big enough for a child to ride. Warm orange (#e0703a) body with a cream belly, cream horns, large strong wings spread wide, a small leather saddle, brown aviator goggles on its head, a heroic happy grin.' },

  // ---- batch 4: later bosses and the finale
  { id: 'bogroot', batch: 4, name: 'Ogre King Bogroot', size: 1.9, maxW: 1.6, bg: 'white',
    desc: 'Ogre King Bogroot, a big-bellied swampy ogre king. Murky blue-green skin, a wonky tiny gold crown, a royal cape made of pondweed, a big lumpy nose and a smug grin. He clutches a lumpy sack with a few colourful dragon eggs peeking out. Pompous and silly, not scary.' },
  { id: 'gorm', batch: 4, name: 'Gorm the Giant', size: 2.1, maxW: 1.8, bg: 'white',
    desc: 'Gorm, a huge, sleepy mountain giant. Pale icy-blue skin, a long striped nightcap with a pom-pom, cosy pyjamas, a bushy white beard, eyes closed, mid-yawn and sleepwalking. He holds a big snowball in one hand.' },
  { id: 'snowtroll', batch: 4, name: 'Snow Troll', size: 1.2, bg: 'dark',
    desc: 'A Snow Troll: a fluffy, round white troll with long shaggy fur, an icicle beard, a blue nose, little horns and grumpy but cute eyes. Arms up as if about to throw a snowball.' },
  { id: 'tentacle', batch: 4, name: 'Gloom Tentacle', size: 1.4, bg: 'white', face: [0.5, 0.5, 0.4],
    desc: 'A Gloom Tentacle rising straight up out of a small swirl of dark loch water: a soft, wiggly tentacle in deep purple-teal with a faint gloomy glow, curling at the tip, with a pair of sulky droopy eyes. Glum, not scary.' },
  { id: 'nessie', soft: true, batch: 4, name: 'Nessie, Queen of the Loch', size: 2.2, maxW: 1.8, bg: 'white',
    desc: 'Nessie, the Loch Ness monster as a gentle queen. Soft teal (#3f8f8a) body with a long graceful neck, small flippers, big sad watery eyes, a little silver crown with a glowing grey-purple Gloom Pearl set in it. She looks lonely and sad, not evil.' },
  { id: 'fergus', batch: 4, name: 'Old Fergus the mapmaker', size: 1.3, bg: 'white',
    desc: 'Old Fergus, Isla\'s grandfather and the first mapmaker. A small, round, cheerful old man with a long white beard, round spectacles, a green tweed jacket and a tartan cap, holding a quill pen and an unrolled old map.' },
  // ---- villagers of Glencoe: three different people, one village (same knitted tartan scarves)
  { id: 'villager2', batch: 'villagers', name: 'Old shepherd', size: 1.1, bg: 'white',
    desc: 'A kind old Highland shepherd freed from the mist: a grown man of about 70 with realistic adult proportions, white bushy eyebrows and whiskers, a tweed flat cap, a knitted red-and-green tartan scarf, a woolly brown jumper and patched trousers, leaning on a long wooden shepherd\'s crook, with a warm twinkly smile.' },
  { id: 'villager3', batch: 'villagers', name: 'Village boy', size: 0.85, bg: 'white',
    desc: 'A cheerful village boy of about 10 freed from the mist: straight sandy-blond hair, freckles, a gap-toothed grin, a knitted red-and-green tartan scarf, a green knitted jumper, short brown trousers and muddy boots, holding a small tin lantern, waving with his free hand.' },
  // ---- board props: painted pieces that stand on the board (no base disc)
  { id: 'haggis', batch: 'props', name: 'Wee haggis', size: 0.65, bg: 'white', desc: "A wee wild haggis, the shy, cheeky little creature of Scottish legend, about the size of a football: a round, plump body of thick shaggy russet-and-ginger fur with lighter honey tips, a soft cream tummy patch, huge glossy amber eyes full of mischief, furry eyebrows, a tiny pink button nose, little rounded ears and a wide delighted grin with one wee buck tooth. Its left legs are shorter than its right legs (for running round hillsides). It wears a slightly too-big red tartan tam o'shanter with a fluffy pom-pom and a sprig of heather in the band. It has just popped up and is waving hello with one raised paw, standing on a small tuft of purple heather and moss." },
  { id: 'prop_tree', batch: 'props', name: 'Scots pine', size: 1.25, bg: 'white', desc: 'A small sturdy Scots pine tree with a reddish trunk and soft clumps of dark-green needles, a little heather at its roots.' },
  { id: 'prop_standingstone', batch: 'props', name: 'Standing stone', size: 1.05, bg: 'white', desc: 'A single tall ancient standing stone of rough grey granite with yellow-green lichen and a faint carved spiral, a few grass tufts at its foot.' },
  { id: 'prop_boulder', batch: 'props', name: 'Mossy boulder', size: 0.6, bg: 'white', desc: 'A big rounded grey Highland boulder with moss on top and a few lichen spots.' },
  { id: 'prop_chest', batch: 'props', name: 'Treasure chest', size: 0.6, bg: 'white', desc: 'An old closed wooden treasure chest with curved lid, iron bands and a brass lock, a little golden glow escaping from the seam.' },
  { id: 'prop_map', batch: 'props', name: 'The Living Map', size: 0.6, bg: 'white', desc: 'The magical Living Map: a curling old parchment map of Scotland, half unrolled and floating slightly, glowing with soft golden magic light and tiny sparkles.' },
  { id: 'prop_knot', batch: 'props', name: 'Ogre knot', size: 0.5, bg: 'white', desc: 'A big messy tangled knot of thick hairy brown rope, part of an ogre net.' },
  { id: 'prop_signpost', batch: 'props', name: 'Way-out signpost', size: 1.0, bg: 'white', desc: 'A wooden Highland signpost with one arrow-shaped sign pointing right, the arrow glowing warm gold, a clump of heather at its base. No writing on the sign.' },
  { id: 'prop_heather', batch: 'props', name: 'Heather clump', size: 0.5, bg: 'white', desc: 'A round soft clump of blooming purple heather, like a little pillow.' },
  { id: 'prop_hoof', batch: 'props', name: 'Hoofprint', size: 0.45, bg: 'white', desc: 'A single glowing lilac unicorn hoofprint pressed into soft ground, seen from directly above, with a few sparkles.' },
  { id: 'prop_pebble', batch: 'props', name: 'Star Pebble', size: 0.35, bg: 'white', desc: 'A smooth round grey river pebble with a glowing golden star shape on top, softly shining.' },
  { id: 'prop_boat', batch: 'props', name: 'Rowing boat', size: 0.75, bg: 'white', desc: 'A small wooden rowing boat with two oars resting inside, painted blue and white, seen from the side and a little above.' },
  { id: 'prop_coal', batch: 'props', name: 'Coal bucket', size: 0.6, bg: 'white', desc: 'An iron coal scuttle full of shiny black coal with a little shovel stuck in it.' },
  { id: 'prop_spellstone', batch: 'props', name: 'Spell stone', size: 1.0, bg: 'white', desc: 'A rounded mossy standing stone with old carved runes glowing soft magical blue.' },
  { id: 'prop_lamp', batch: 'props', name: 'Railway lamp (unlit)', size: 1.05, bg: 'white', desc: 'An old black iron railway lantern on a short post, its glass dark and unlit.' },
  { id: 'prop_lever', batch: 'props', name: 'Gate lever (up)', size: 0.8, bg: 'white', desc: 'A big wooden castle gate lever with an iron frame and a round handle, pushed all the way up.' },
  { id: 'prop_portcullis', batch: 'props', name: 'Portcullis', size: 1.1, bg: 'white', desc: 'A heavy iron portcullis gate with a pointed bottom row of spikes, between two short stone posts, seen from the front.' },
  { id: 'prop_ringstone', batch: 'props', name: 'Ring stone (dark)', size: 1.3, bg: 'white', desc: 'A tall rugged grey standing stone from the Clava Cairns stone circle, with a little flat dip on top, cold and dark.' },
  { id: 'prop_banner', batch: 'props', name: 'Clan banner', size: 1.6, bg: 'white', desc: 'A clan banner on a tall wooden pole: a square flag of green-and-red tartan with a gold stag head, fluttering in the wind. No writing.' },
  // second looks for props that change during play (made by editing the first look)
  { id: 'prop_lamp_lit', batch: 'props', name: 'Railway lamp (lit)', size: 1.05, bg: 'white', desc: 'The same old black iron railway lantern on a short post, now lit with a bright warm golden flame and a soft glow.' },
  { id: 'prop_lever_down', batch: 'props', name: 'Gate lever (down)', size: 0.8, bg: 'white', desc: 'The same big wooden castle gate lever, now pulled all the way down.' },
  { id: 'prop_ringstone_lit', batch: 'props', name: 'Ring stone (lit)', size: 1.3, bg: 'white', desc: 'The same tall grey Clava standing stone, now with bright orange dragon fire burning in the dip on top and a warm glow on the stone.' },
];

// The full prompt Brian pastes into Gemini for one character.
export function promptFor(c) {
  const match = c.id === 'rory' ? '' : 'If an image is attached, match its art style, lighting and finish exactly, but draw this new character. ';
  return `${match}Create one character image for a cozy children's board game set in Scotland. ${c.desc} ${STYLE} ${BACKGROUNDS[c.bg]}`;
}
