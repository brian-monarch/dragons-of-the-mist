// Story backdrops: the painted scenes behind the narrated story reels (prologue, scenario intros, act ends).
// Brian makes each picture in Gemini from these prompts; tools/art/import_backdrop.py brings it into the game.
// Characters are NOT in these pictures: the painted character standees are layered on top by the reel player.

export const STYLE = 'Style: a background plate from a Pixar-style animated short, set in the same world as the attached character picture: a stylized 3D environment with soft, rounded, chunky shapes, matte clay-like surfaces with a fine subtle texture, and gentle depth with soft atmospheric haze in the distance. Warm, cozy and storybook-like, never gloomy or scary. Soft cinematic lighting. The attached character is only a style reference: do not put them, or any character, in this picture.';

export const FRAMING = 'Framing: tall portrait image, 9:16 (like a phone screen). Put the main landmark in the upper half, centred. Keep the middle of the picture open, with fairly flat ground or calm water where small characters could stand. Keep the bottom quarter simple and a little darker, because story captions sit there. Nothing important near the left and right edges. No people, no animals, no dragons, no creatures, no text, no signs, no border, no frame.';

export const GROUPS = [
  { n: 1, title: 'The prologue', note: 'These seven tell the history of the dragons and the mist. Do Alba, golden age first: it sets the look for the rest.' },
  { n: 2, title: 'Act 1 places', note: 'Edinburgh, Stirling, Loch Lomond and Glencoe: scenarios 1 to 4 and the end of Act 1.' },
  { n: 3, title: 'Act 2 and 3 places', note: 'Ben Nevis to the standing stones: scenarios 5 to 10 and the end of Act 2.' },
  { n: 4, title: 'The happy ending', note: 'The epilogue after the finale. Until this lands, the sunny Highlands picture stands in.' },
];

export const BACKDROPS = [
  // ---- prologue
  { id: 'alba-gold', group: 1, name: 'Alba, golden age', used: 'Prologue opening, "the story so far", the final "be brave together" picture',
    desc: 'A sunny Scottish glen at golden hour, long ago when the land was happy. A small grey stone castle on a rocky hill beside a sparkling blue loch. Rolling green hills dotted with purple heather in the foreground, snow-capped mountains far behind, soft golden clouds in a warm sky. Everything glows with warm colour and life.' },
  { id: 'alba-day', group: 1, name: 'Alba, a happy day', used: 'Prologue: the people loved their dragons',
    desc: 'A bright sunny day in the Scottish Highlands: a grey stone castle on a sea cliff, purple heather and green meadows in the foreground, snowy mountains far behind, round fluffy clouds in a blue sky.' },
  { id: 'highlands-day', group: 1, name: 'The dragon lands', used: 'Prologue: every dragon looks after its corner of the land',
    desc: 'A wide, bright Highland valley on a clear day that shows many kinds of land at once: snowy mountain peaks on one side, a sea inlet with gentle waves on the other, a hillside thick with purple heather, and a far-off castle gate on a crag. Blue sky with a few round fluffy clouds.' },
  { id: 'highlands-dusk', group: 1, name: 'Dragon fire at dusk', used: 'Prologue: Ailsa and the dragon fire; the dragons fall asleep',
    desc: 'The same Highland mountains at dusk. A heather-purple and peach sky, the mountain tops lit warm orange as if by a great friendly fire glowing just out of sight. A calm grassy plateau in the middle. Cozy and magical, not dark.' },
  { id: 'highlands-night', group: 1, name: 'The misty moor at night', used: 'Prologue: the Mistwalkers arrive',
    desc: 'A Highland moor at night under a big soft moon and stars. Low silver-grey mist curls between round boulders and tufts of heather. Moonlight makes the scene soft blue and silver: mysterious but gentle, like a bedtime story, never spooky.' },
  { id: 'lochness-dusk', group: 1, name: 'Loch Ness at dusk', used: 'Prologue: the mist rolls out of the loch; Scenario 11 intro',
    desc: 'Loch Ness at dusk: a long, still, dark-teal loch between steep wooded hills, with the ruined stone tower of Urquhart Castle on a grassy point at the water\'s edge. A soft, thick, pale grey mist is rising off the water and rolling toward the hills. Sky fading from lavender to peach.' },
  { id: 'deep-loch', group: 1, name: 'Deep under Loch Ness', used: 'Prologue: Nessie finds the Gloom Pearl; Act 1 ending; Scenario 12 intro',
    desc: 'Deep underwater at the bottom of a Scottish loch. Soft shafts of light coming down from far above, swaying green water-weed, round smooth stones, rising bubbles, deep teal and blue water. In the centre of the loch floor, a faint soft grey-violet glow where a magic pearl might lie.' },
  { id: 'living-map', group: 1, name: 'The blank Living Map', used: 'Prologue: the map goes blank; every Your Quest card sits on it',
    desc: 'Looking down at an old parchment map of Scotland spread on a wooden table, edges curling. The map is faded and almost blank, with only a few faint dotted roads and tiny castle doodles, and a soft warm glow near Edinburgh. A little candle light from one side. Seen from straight above.' },
  // ---- Act 1
  { id: 'edinburgh-night', group: 2, name: 'Edinburgh Castle at night', used: 'Prologue: the last warm egg; Scenario 1 intro',
    desc: 'Edinburgh Castle on its giant dark rock at night, under a starry sky and a big round moon. Warm yellow light glows in the castle windows. A little silver mist curls around the bottom of the rock, and the old town rooftops sit below.' },
  { id: 'stirling-day', group: 2, name: 'Stirling Bridge', used: 'Scenario 2 intro: The Troll\'s Toll',
    desc: 'An old arched stone bridge over a wide, gentle river on a sunny day, with a few flat stepping stones in the water beside it. Stirling Castle sits on a tall crag in the distance. Green riverbanks with reeds in the foreground.' },
  { id: 'lomond-day', group: 2, name: 'Loch Lomond', used: 'Scenario 3 intro: Rescue the Unicorn',
    desc: 'The bonnie banks of Loch Lomond on a bright day: a wide blue loch with small wooded islands, rounded green hills and a tall mountain behind, a little wooden rowing boat pulled up on a pebbly shore, and a big rope net hanging empty between two trees near the water.' },
  { id: 'glencoe-day', group: 2, name: 'Glencoe in the fog', used: 'Scenario 4 intro: Ogre Fog in Glencoe',
    desc: 'The towering, steep mountains of Glencoe with fog stuck between them. A thin waterfall pours down a rocky cliff on one side. A winding path crosses the valley floor between heather and boulders. Soft grey-green light, mysterious but friendly.' },
  { id: 'glencoe-night', group: 2, name: 'Campfire in Glencoe', used: 'End of Act 1: the villagers tell of Nessie',
    desc: 'A cozy campfire burning on the floor of a Highland glen at night, its warm orange glow lighting nearby rocks and heather. Tall dark mountains behind under a starry sky. A few logs to sit on around the fire.' },
  // ---- Acts 2 and 3
  { id: 'bennevis-day', group: 3, name: 'Ben Nevis', used: 'Scenario 5 intro: The Giant of Ben Nevis',
    desc: 'The huge rounded snowy summit of Ben Nevis on a crisp blue day, a zig-zag path climbing up its side, and a stone cairn on the very top. Fluffy white clouds below the summit.' },
  { id: 'glenfinnan-day', group: 3, name: 'Glenfinnan Viaduct', used: 'Scenario 6 intro: The Dragon Express',
    desc: 'The great curved stone railway viaduct of Glenfinnan with many tall arches, crossing a green valley, with a loch and mountains behind. Empty railway track on top. A sunny day with a puff of white cloud.' },
  { id: 'skye-day', group: 3, name: 'The Fairy Pools of Skye', used: 'Scenario 7 intro: The Fairy Pools of Skye',
    desc: 'The Fairy Pools on the Isle of Skye: a chain of clear turquoise pools and little waterfalls tumbling down grey rocks, with the jagged dark Cuillin mountains behind. Bright and magical.' },
  { id: 'donan-dusk', group: 3, name: 'Eilean Donan', used: 'Scenario 8 intro: Siege of the Island Castle',
    desc: 'Eilean Donan castle on its tiny rocky island at dusk, joined to the shore by a long arched stone footbridge, sea loch water all around, mountains behind under a pink and gold sky.' },
  { id: 'donan-night', group: 3, name: 'Bonfires at Eilean Donan', used: 'End of Act 2: the clan lights bonfires along the castle walls',
    desc: 'Eilean Donan castle on its tiny rocky island at night, joined to the shore by a long arched stone footbridge. Cozy bonfires glow along the top of the castle walls, and their warm orange light shimmers on the calm sea loch. Dark rounded mountains behind under a deep blue starry sky. Warm and safe, a night of celebration.' },
  { id: 'cairngorms-day', group: 3, name: 'The Cairngorms nest', used: 'Scenario 9 intro: The Dragon Mother',
    desc: 'A snowy mountain plateau in the Cairngorms on a bright day, with a huge cozy nest of branches and heather sitting empty in the middle. Soft snowdrifts and a few pine trees around the edge.' },
  { id: 'clava-night', group: 3, name: 'Clava Cairns at night', used: 'Scenario 10 intro: The Ring of Standing Stones',
    desc: 'A ring of tall, mossy standing stones in a grassy clearing among pine trees at night, under a starry sky. The stones are cold and dark, waiting to be lit. Soft moonlight.' },
  // ---- the ending
  { id: 'lochness-day', group: 4, name: 'Loch Ness in the sunshine', used: 'Epilogue: the Mist lifts and Nessie waves goodbye',
    desc: 'Loch Ness on a bright, clear summer morning after a storm has passed: a long sparkling blue loch between green wooded hills, the ruined stone tower of Urquhart Castle on its grassy point at the water\'s edge, purple heather on the near shore, a few round white clouds and a faint rainbow over the far hills. The water in the middle is calm and open, with gentle ripples where something has just dived. Happy, fresh and full of colour.' },
];

export function promptFor(b) {
  return `Create one background picture for a cozy children's storybook game set in Scotland. Match the look and finish of the attached picture. ${b.desc} ${STYLE} ${FRAMING}`;
}
