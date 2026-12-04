// Painted icons for goals, quest cards, cards and buttons, and the Living Map's vehicles.
// Made with Gemini (tools/art/edit.mjs --mode=make --id=icon-egg), imported with tools/art/import_icon.py
// into assets/icons/painted/. ICON in src/ui/icons.js shows the painted one when it exists.

export const STYLE = 'A single game icon for a cozy children\'s fantasy board game set in Scotland, painted in the same style, colours and finish as the attached pictures: stylised animated-feature fantasy look, real textures, warm light. A bold, chunky, simple shape with a clear silhouette that still reads when shown only 32 pixels wide. Front or three-quarter view, centred, filling about 80% of the square. Plain flat pure white background, no circle or badge behind it, no border, no shadow, no text, no letters or numbers. Square 1:1 picture.';

export const ICONS = [
  ['heart', 'a plump glossy red heart with a little shine'],
  ['fire', 'a lively orange and yellow flame'],
  ['compass', 'an old brass compass with a red needle'],
  ['map', 'a folded old parchment map with a dotted red trail'],
  ['caber', 'a long wooden caber log, tilted, like at the Highland Games'],
  ['rune', 'a round grey stone with a glowing purple carved rune'],
  ['unicorn', 'the head of a white unicorn with a golden spiral horn and a lilac mane'],
  ['sword', 'a short shiny sword with a leather-wrapped hilt'],
  ['star', 'a shining golden star'],
  ['hand', 'an open friendly hand, palm forward, waving'],
  ['hug', 'two small friends hugging each other, seen as round friendly shapes'],
  ['owl', 'a round wise brown owl with big eyes'],
  ['egg', 'a speckled cream dragon egg with orange spots'],
  ['dragon', 'the head of a friendly orange baby dragon'],
  ['mist', 'a puff of soft grey-violet mist curling'],
  ['shield', 'a round wooden Highland shield with iron studs and a green cross'],
  ['medalGold', 'a gold medal with a star on a blue ribbon'],
  ['medalSilver', 'a silver medal with a star on a lilac ribbon'],
  ['medalBronze', 'a bronze medal with a star on a green ribbon'],
  ['villager', 'the head and shoulders of a smiling villager in a knitted tartan scarf'],
  ['knot', 'a tangled knot of thick brown rope'],
  ['boat', 'a little wooden rowing boat with a white sail'],
  ['noise', 'a finger in front of smiling lips going shhh, with tiny sound waves'],
  ['bridge', 'a small arched stone bridge'],
  ['troll', 'the head of a grumpy green bridge troll with a big nose'],
  ['coin', 'a shiny gold coin with a thistle on it'],
  ['card', 'a playing card with a red dragon on its back'],
  ['pebble', 'a smooth grey pebble with a small golden star'],
  ['whistle', 'a shiny brass whistle'],
  ['badge', 'a heraldic shield-shaped clan badge in red and green tartan'],
  ['el_fire', 'a magical orange fire element flame orb'],
  ['el_water', 'a magical blue water drop with a sparkle'],
  ['el_earth', 'a magical brown rock crystal with a green sprout'],
  ['el_wind', 'a magical swirl of pale blue wind'],
  ['el_ice', 'a magical pale blue snowflake ice crystal'],
  ['boot', 'a sturdy brown leather walking boot'],
  ['bonk', 'a big wooden toy mallet'],
  ['rest', 'a soft pillow made of purple heather with little z z floating'],
  ['wind', 'a curling gust of wind with a few leaves'],
  ['campfire', 'a cozy little campfire of crossed logs'],
].map(([k, desc]) => ({ id: `icon-${k}`, key: k, desc }))
  .concat([
    ['vehicle-cart', 'a little wooden pony cart pulled by a shaggy Highland pony, seen from the side facing right'],
    ['vehicle-train', 'a small red steam engine with one green carriage, puffing steam, seen from the side facing right'],
    ['vehicle-plane', 'a little red biplane with an orange baby dragon wearing goggles riding on top, seen from the side facing right'],
    ['vehicle-boat', 'a small wooden sailing boat with a white sail, seen from the side facing right'],
  ].map(([id, desc]) => ({ id, key: id, desc })));
