# Story Backdrop Guide

_Generated from `tools/art/backdrops.mjs` by `node tools/art/build-backdrop-guide.mjs`. Edit that file, not this one._

## The look

The story reels play like a narrated picture book: each picture slowly pans and zooms while the painted characters fly, waddle or snore in **on top**. These backdrops are the scenery behind them, so they hold **no characters at all**.

- **Finish:** the same Pixar-short, soft-vinyl world as the character art: chunky rounded shapes, matte clay-like surfaces, soft haze in the distance. Warm and cozy, never gloomy.
- **Shape:** tall portrait 9:16, like a phone screen. Landmark in the upper half, open ground or water in the middle (where the characters stand), a simple, slightly darker bottom quarter (captions sit there).
- **Style anchor:** attach Rory's picture to every prompt. Each prompt says to match its look but leave him out.

## How a batch works

1. **Generate** in Gemini: paste one prompt per scene with Rory's picture attached. Do *Alba, golden age* first.
2. **Upload** the pictures to the project thread and say which is which (or keep the order below).
3. **Import** (Claude): `python3 tools/art/import_backdrop.py <id>=<image> ...` crops to 9:16, writes `assets/story/<id>.webp` and updates `src/ui/backdrop-manifest.js`.
4. The reels pick each picture up automatically. Scenes without a picture keep the drawn backdrop, so pictures can land a few at a time.

## Shared text (already inside every prompt)

> Style: a background plate from a Pixar-style animated short, set in the same world as the attached character picture: a stylized 3D environment with soft, rounded, chunky shapes, matte clay-like surfaces with a fine subtle texture, and gentle depth with soft atmospheric haze in the distance. Warm, cozy and storybook-like, never gloomy or scary. Soft cinematic lighting. The attached character is only a style reference: do not put them, or any character, in this picture.
>
> Framing: tall portrait image, 9:16 (like a phone screen). Put the main landmark in the upper half, centred. Keep the middle of the picture open, with fairly flat ground or calm water where small characters could stand. Keep the bottom quarter simple and a little darker, because story captions sit there. Nothing important near the left and right edges. No people, no animals, no dragons, no creatures, no text, no signs, no border, no frame.

## Prompts

### 1. The prologue

_These seven tell the history of the dragons and the mist. Do Alba, golden age first: it sets the look for the rest._

**Alba, golden age** (`alba-gold`) · used in: Prologue opening, "the story so far", the final "be brave together" picture

```text
Create one background picture for a cozy children's storybook game set in Scotland. Match the look and finish of the attached picture. A sunny Scottish glen at golden hour, long ago when the land was happy. A small grey stone castle on a rocky hill beside a sparkling blue loch. Rolling green hills dotted with purple heather in the foreground, snow-capped mountains far behind, soft golden clouds in a warm sky. Everything glows with warm colour and life. Style: a background plate from a Pixar-style animated short, set in the same world as the attached character picture: a stylized 3D environment with soft, rounded, chunky shapes, matte clay-like surfaces with a fine subtle texture, and gentle depth with soft atmospheric haze in the distance. Warm, cozy and storybook-like, never gloomy or scary. Soft cinematic lighting. The attached character is only a style reference: do not put them, or any character, in this picture. Framing: tall portrait image, 9:16 (like a phone screen). Put the main landmark in the upper half, centred. Keep the middle of the picture open, with fairly flat ground or calm water where small characters could stand. Keep the bottom quarter simple and a little darker, because story captions sit there. Nothing important near the left and right edges. No people, no animals, no dragons, no creatures, no text, no signs, no border, no frame.
```

**Alba, a happy day** (`alba-day`) · used in: Prologue: the people loved their dragons

```text
Create one background picture for a cozy children's storybook game set in Scotland. Match the look and finish of the attached picture. A bright sunny day in the Scottish Highlands: a grey stone castle on a sea cliff, purple heather and green meadows in the foreground, snowy mountains far behind, round fluffy clouds in a blue sky. Style: a background plate from a Pixar-style animated short, set in the same world as the attached character picture: a stylized 3D environment with soft, rounded, chunky shapes, matte clay-like surfaces with a fine subtle texture, and gentle depth with soft atmospheric haze in the distance. Warm, cozy and storybook-like, never gloomy or scary. Soft cinematic lighting. The attached character is only a style reference: do not put them, or any character, in this picture. Framing: tall portrait image, 9:16 (like a phone screen). Put the main landmark in the upper half, centred. Keep the middle of the picture open, with fairly flat ground or calm water where small characters could stand. Keep the bottom quarter simple and a little darker, because story captions sit there. Nothing important near the left and right edges. No people, no animals, no dragons, no creatures, no text, no signs, no border, no frame.
```

**The dragon lands** (`highlands-day`) · used in: Prologue: every dragon looks after its corner of the land

```text
Create one background picture for a cozy children's storybook game set in Scotland. Match the look and finish of the attached picture. A wide, bright Highland valley on a clear day that shows many kinds of land at once: snowy mountain peaks on one side, a sea inlet with gentle waves on the other, a hillside thick with purple heather, and a far-off castle gate on a crag. Blue sky with a few round fluffy clouds. Style: a background plate from a Pixar-style animated short, set in the same world as the attached character picture: a stylized 3D environment with soft, rounded, chunky shapes, matte clay-like surfaces with a fine subtle texture, and gentle depth with soft atmospheric haze in the distance. Warm, cozy and storybook-like, never gloomy or scary. Soft cinematic lighting. The attached character is only a style reference: do not put them, or any character, in this picture. Framing: tall portrait image, 9:16 (like a phone screen). Put the main landmark in the upper half, centred. Keep the middle of the picture open, with fairly flat ground or calm water where small characters could stand. Keep the bottom quarter simple and a little darker, because story captions sit there. Nothing important near the left and right edges. No people, no animals, no dragons, no creatures, no text, no signs, no border, no frame.
```

**Dragon fire at dusk** (`highlands-dusk`) · used in: Prologue: Ailsa and the dragon fire; the dragons fall asleep

```text
Create one background picture for a cozy children's storybook game set in Scotland. Match the look and finish of the attached picture. The same Highland mountains at dusk. A heather-purple and peach sky, the mountain tops lit warm orange as if by a great friendly fire glowing just out of sight. A calm grassy plateau in the middle. Cozy and magical, not dark. Style: a background plate from a Pixar-style animated short, set in the same world as the attached character picture: a stylized 3D environment with soft, rounded, chunky shapes, matte clay-like surfaces with a fine subtle texture, and gentle depth with soft atmospheric haze in the distance. Warm, cozy and storybook-like, never gloomy or scary. Soft cinematic lighting. The attached character is only a style reference: do not put them, or any character, in this picture. Framing: tall portrait image, 9:16 (like a phone screen). Put the main landmark in the upper half, centred. Keep the middle of the picture open, with fairly flat ground or calm water where small characters could stand. Keep the bottom quarter simple and a little darker, because story captions sit there. Nothing important near the left and right edges. No people, no animals, no dragons, no creatures, no text, no signs, no border, no frame.
```

**The misty moor at night** (`highlands-night`) · used in: Prologue: the Mistwalkers arrive

```text
Create one background picture for a cozy children's storybook game set in Scotland. Match the look and finish of the attached picture. A Highland moor at night under a big soft moon and stars. Low silver-grey mist curls between round boulders and tufts of heather. Moonlight makes the scene soft blue and silver: mysterious but gentle, like a bedtime story, never spooky. Style: a background plate from a Pixar-style animated short, set in the same world as the attached character picture: a stylized 3D environment with soft, rounded, chunky shapes, matte clay-like surfaces with a fine subtle texture, and gentle depth with soft atmospheric haze in the distance. Warm, cozy and storybook-like, never gloomy or scary. Soft cinematic lighting. The attached character is only a style reference: do not put them, or any character, in this picture. Framing: tall portrait image, 9:16 (like a phone screen). Put the main landmark in the upper half, centred. Keep the middle of the picture open, with fairly flat ground or calm water where small characters could stand. Keep the bottom quarter simple and a little darker, because story captions sit there. Nothing important near the left and right edges. No people, no animals, no dragons, no creatures, no text, no signs, no border, no frame.
```

**Loch Ness at dusk** (`lochness-dusk`) · used in: Prologue: the mist rolls out of the loch; Scenario 11 intro

```text
Create one background picture for a cozy children's storybook game set in Scotland. Match the look and finish of the attached picture. Loch Ness at dusk: a long, still, dark-teal loch between steep wooded hills, with the ruined stone tower of Urquhart Castle on a grassy point at the water's edge. A soft, thick, pale grey mist is rising off the water and rolling toward the hills. Sky fading from lavender to peach. Style: a background plate from a Pixar-style animated short, set in the same world as the attached character picture: a stylized 3D environment with soft, rounded, chunky shapes, matte clay-like surfaces with a fine subtle texture, and gentle depth with soft atmospheric haze in the distance. Warm, cozy and storybook-like, never gloomy or scary. Soft cinematic lighting. The attached character is only a style reference: do not put them, or any character, in this picture. Framing: tall portrait image, 9:16 (like a phone screen). Put the main landmark in the upper half, centred. Keep the middle of the picture open, with fairly flat ground or calm water where small characters could stand. Keep the bottom quarter simple and a little darker, because story captions sit there. Nothing important near the left and right edges. No people, no animals, no dragons, no creatures, no text, no signs, no border, no frame.
```

**Deep under Loch Ness** (`deep-loch`) · used in: Prologue: Nessie finds the Gloom Pearl; Act 1 ending; Scenario 12 intro

```text
Create one background picture for a cozy children's storybook game set in Scotland. Match the look and finish of the attached picture. Deep underwater at the bottom of a Scottish loch. Soft shafts of light coming down from far above, swaying green water-weed, round smooth stones, rising bubbles, deep teal and blue water. In the centre of the loch floor, a faint soft grey-violet glow where a magic pearl might lie. Style: a background plate from a Pixar-style animated short, set in the same world as the attached character picture: a stylized 3D environment with soft, rounded, chunky shapes, matte clay-like surfaces with a fine subtle texture, and gentle depth with soft atmospheric haze in the distance. Warm, cozy and storybook-like, never gloomy or scary. Soft cinematic lighting. The attached character is only a style reference: do not put them, or any character, in this picture. Framing: tall portrait image, 9:16 (like a phone screen). Put the main landmark in the upper half, centred. Keep the middle of the picture open, with fairly flat ground or calm water where small characters could stand. Keep the bottom quarter simple and a little darker, because story captions sit there. Nothing important near the left and right edges. No people, no animals, no dragons, no creatures, no text, no signs, no border, no frame.
```

**The blank Living Map** (`living-map`) · used in: Prologue: the map goes blank; every Your Quest card sits on it

```text
Create one background picture for a cozy children's storybook game set in Scotland. Match the look and finish of the attached picture. Looking down at an old parchment map of Scotland spread on a wooden table, edges curling. The map is faded and almost blank, with only a few faint dotted roads and tiny castle doodles, and a soft warm glow near Edinburgh. A little candle light from one side. Seen from straight above. Style: a background plate from a Pixar-style animated short, set in the same world as the attached character picture: a stylized 3D environment with soft, rounded, chunky shapes, matte clay-like surfaces with a fine subtle texture, and gentle depth with soft atmospheric haze in the distance. Warm, cozy and storybook-like, never gloomy or scary. Soft cinematic lighting. The attached character is only a style reference: do not put them, or any character, in this picture. Framing: tall portrait image, 9:16 (like a phone screen). Put the main landmark in the upper half, centred. Keep the middle of the picture open, with fairly flat ground or calm water where small characters could stand. Keep the bottom quarter simple and a little darker, because story captions sit there. Nothing important near the left and right edges. No people, no animals, no dragons, no creatures, no text, no signs, no border, no frame.
```

### 2. Act 1 places

_Edinburgh, Stirling, Loch Lomond and Glencoe: scenarios 1 to 4 and the end of Act 1._

**Edinburgh Castle at night** (`edinburgh-night`) · used in: Prologue: the last warm egg; Scenario 1 intro

```text
Create one background picture for a cozy children's storybook game set in Scotland. Match the look and finish of the attached picture. Edinburgh Castle on its giant dark rock at night, under a starry sky and a big round moon. Warm yellow light glows in the castle windows. A little silver mist curls around the bottom of the rock, and the old town rooftops sit below. Style: a background plate from a Pixar-style animated short, set in the same world as the attached character picture: a stylized 3D environment with soft, rounded, chunky shapes, matte clay-like surfaces with a fine subtle texture, and gentle depth with soft atmospheric haze in the distance. Warm, cozy and storybook-like, never gloomy or scary. Soft cinematic lighting. The attached character is only a style reference: do not put them, or any character, in this picture. Framing: tall portrait image, 9:16 (like a phone screen). Put the main landmark in the upper half, centred. Keep the middle of the picture open, with fairly flat ground or calm water where small characters could stand. Keep the bottom quarter simple and a little darker, because story captions sit there. Nothing important near the left and right edges. No people, no animals, no dragons, no creatures, no text, no signs, no border, no frame.
```

**Stirling Bridge** (`stirling-day`) · used in: Scenario 2 intro: The Troll's Toll

```text
Create one background picture for a cozy children's storybook game set in Scotland. Match the look and finish of the attached picture. An old arched stone bridge over a wide, gentle river on a sunny day, with a few flat stepping stones in the water beside it. Stirling Castle sits on a tall crag in the distance. Green riverbanks with reeds in the foreground. Style: a background plate from a Pixar-style animated short, set in the same world as the attached character picture: a stylized 3D environment with soft, rounded, chunky shapes, matte clay-like surfaces with a fine subtle texture, and gentle depth with soft atmospheric haze in the distance. Warm, cozy and storybook-like, never gloomy or scary. Soft cinematic lighting. The attached character is only a style reference: do not put them, or any character, in this picture. Framing: tall portrait image, 9:16 (like a phone screen). Put the main landmark in the upper half, centred. Keep the middle of the picture open, with fairly flat ground or calm water where small characters could stand. Keep the bottom quarter simple and a little darker, because story captions sit there. Nothing important near the left and right edges. No people, no animals, no dragons, no creatures, no text, no signs, no border, no frame.
```

**Loch Lomond** (`lomond-day`) · used in: Scenario 3 intro: Rescue the Unicorn

```text
Create one background picture for a cozy children's storybook game set in Scotland. Match the look and finish of the attached picture. The bonnie banks of Loch Lomond on a bright day: a wide blue loch with small wooded islands, rounded green hills and a tall mountain behind, a little wooden rowing boat pulled up on a pebbly shore, and a big rope net hanging empty between two trees near the water. Style: a background plate from a Pixar-style animated short, set in the same world as the attached character picture: a stylized 3D environment with soft, rounded, chunky shapes, matte clay-like surfaces with a fine subtle texture, and gentle depth with soft atmospheric haze in the distance. Warm, cozy and storybook-like, never gloomy or scary. Soft cinematic lighting. The attached character is only a style reference: do not put them, or any character, in this picture. Framing: tall portrait image, 9:16 (like a phone screen). Put the main landmark in the upper half, centred. Keep the middle of the picture open, with fairly flat ground or calm water where small characters could stand. Keep the bottom quarter simple and a little darker, because story captions sit there. Nothing important near the left and right edges. No people, no animals, no dragons, no creatures, no text, no signs, no border, no frame.
```

**Glencoe in the fog** (`glencoe-day`) · used in: Scenario 4 intro: Ogre Fog in Glencoe

```text
Create one background picture for a cozy children's storybook game set in Scotland. Match the look and finish of the attached picture. The towering, steep mountains of Glencoe with fog stuck between them. A thin waterfall pours down a rocky cliff on one side. A winding path crosses the valley floor between heather and boulders. Soft grey-green light, mysterious but friendly. Style: a background plate from a Pixar-style animated short, set in the same world as the attached character picture: a stylized 3D environment with soft, rounded, chunky shapes, matte clay-like surfaces with a fine subtle texture, and gentle depth with soft atmospheric haze in the distance. Warm, cozy and storybook-like, never gloomy or scary. Soft cinematic lighting. The attached character is only a style reference: do not put them, or any character, in this picture. Framing: tall portrait image, 9:16 (like a phone screen). Put the main landmark in the upper half, centred. Keep the middle of the picture open, with fairly flat ground or calm water where small characters could stand. Keep the bottom quarter simple and a little darker, because story captions sit there. Nothing important near the left and right edges. No people, no animals, no dragons, no creatures, no text, no signs, no border, no frame.
```

**Campfire in Glencoe** (`glencoe-night`) · used in: End of Act 1: the villagers tell of Nessie

```text
Create one background picture for a cozy children's storybook game set in Scotland. Match the look and finish of the attached picture. A cozy campfire burning on the floor of a Highland glen at night, its warm orange glow lighting nearby rocks and heather. Tall dark mountains behind under a starry sky. A few logs to sit on around the fire. Style: a background plate from a Pixar-style animated short, set in the same world as the attached character picture: a stylized 3D environment with soft, rounded, chunky shapes, matte clay-like surfaces with a fine subtle texture, and gentle depth with soft atmospheric haze in the distance. Warm, cozy and storybook-like, never gloomy or scary. Soft cinematic lighting. The attached character is only a style reference: do not put them, or any character, in this picture. Framing: tall portrait image, 9:16 (like a phone screen). Put the main landmark in the upper half, centred. Keep the middle of the picture open, with fairly flat ground or calm water where small characters could stand. Keep the bottom quarter simple and a little darker, because story captions sit there. Nothing important near the left and right edges. No people, no animals, no dragons, no creatures, no text, no signs, no border, no frame.
```

### 3. Act 2 and 3 places

_Ben Nevis to the standing stones: scenarios 5 to 10 and the end of Act 2._

**Ben Nevis** (`bennevis-day`) · used in: Scenario 5 intro: The Giant of Ben Nevis

```text
Create one background picture for a cozy children's storybook game set in Scotland. Match the look and finish of the attached picture. The huge rounded snowy summit of Ben Nevis on a crisp blue day, a zig-zag path climbing up its side, and a stone cairn on the very top. Fluffy white clouds below the summit. Style: a background plate from a Pixar-style animated short, set in the same world as the attached character picture: a stylized 3D environment with soft, rounded, chunky shapes, matte clay-like surfaces with a fine subtle texture, and gentle depth with soft atmospheric haze in the distance. Warm, cozy and storybook-like, never gloomy or scary. Soft cinematic lighting. The attached character is only a style reference: do not put them, or any character, in this picture. Framing: tall portrait image, 9:16 (like a phone screen). Put the main landmark in the upper half, centred. Keep the middle of the picture open, with fairly flat ground or calm water where small characters could stand. Keep the bottom quarter simple and a little darker, because story captions sit there. Nothing important near the left and right edges. No people, no animals, no dragons, no creatures, no text, no signs, no border, no frame.
```

**Glenfinnan Viaduct** (`glenfinnan-day`) · used in: Scenario 6 intro: The Dragon Express

```text
Create one background picture for a cozy children's storybook game set in Scotland. Match the look and finish of the attached picture. The great curved stone railway viaduct of Glenfinnan with many tall arches, crossing a green valley, with a loch and mountains behind. Empty railway track on top. A sunny day with a puff of white cloud. Style: a background plate from a Pixar-style animated short, set in the same world as the attached character picture: a stylized 3D environment with soft, rounded, chunky shapes, matte clay-like surfaces with a fine subtle texture, and gentle depth with soft atmospheric haze in the distance. Warm, cozy and storybook-like, never gloomy or scary. Soft cinematic lighting. The attached character is only a style reference: do not put them, or any character, in this picture. Framing: tall portrait image, 9:16 (like a phone screen). Put the main landmark in the upper half, centred. Keep the middle of the picture open, with fairly flat ground or calm water where small characters could stand. Keep the bottom quarter simple and a little darker, because story captions sit there. Nothing important near the left and right edges. No people, no animals, no dragons, no creatures, no text, no signs, no border, no frame.
```

**The Fairy Pools of Skye** (`skye-day`) · used in: Scenario 7 intro: The Fairy Pools of Skye

```text
Create one background picture for a cozy children's storybook game set in Scotland. Match the look and finish of the attached picture. The Fairy Pools on the Isle of Skye: a chain of clear turquoise pools and little waterfalls tumbling down grey rocks, with the jagged dark Cuillin mountains behind. Bright and magical. Style: a background plate from a Pixar-style animated short, set in the same world as the attached character picture: a stylized 3D environment with soft, rounded, chunky shapes, matte clay-like surfaces with a fine subtle texture, and gentle depth with soft atmospheric haze in the distance. Warm, cozy and storybook-like, never gloomy or scary. Soft cinematic lighting. The attached character is only a style reference: do not put them, or any character, in this picture. Framing: tall portrait image, 9:16 (like a phone screen). Put the main landmark in the upper half, centred. Keep the middle of the picture open, with fairly flat ground or calm water where small characters could stand. Keep the bottom quarter simple and a little darker, because story captions sit there. Nothing important near the left and right edges. No people, no animals, no dragons, no creatures, no text, no signs, no border, no frame.
```

**Eilean Donan** (`donan-dusk`) · used in: Scenario 8 intro: Siege of the Island Castle

```text
Create one background picture for a cozy children's storybook game set in Scotland. Match the look and finish of the attached picture. Eilean Donan castle on its tiny rocky island at dusk, joined to the shore by a long arched stone footbridge, sea loch water all around, mountains behind under a pink and gold sky. Style: a background plate from a Pixar-style animated short, set in the same world as the attached character picture: a stylized 3D environment with soft, rounded, chunky shapes, matte clay-like surfaces with a fine subtle texture, and gentle depth with soft atmospheric haze in the distance. Warm, cozy and storybook-like, never gloomy or scary. Soft cinematic lighting. The attached character is only a style reference: do not put them, or any character, in this picture. Framing: tall portrait image, 9:16 (like a phone screen). Put the main landmark in the upper half, centred. Keep the middle of the picture open, with fairly flat ground or calm water where small characters could stand. Keep the bottom quarter simple and a little darker, because story captions sit there. Nothing important near the left and right edges. No people, no animals, no dragons, no creatures, no text, no signs, no border, no frame.
```

**Bonfires at Eilean Donan** (`donan-night`) · used in: End of Act 2: the clan lights bonfires along the castle walls

```text
Create one background picture for a cozy children's storybook game set in Scotland. Match the look and finish of the attached picture. Eilean Donan castle on its tiny rocky island at night, joined to the shore by a long arched stone footbridge. Cozy bonfires glow along the top of the castle walls, and their warm orange light shimmers on the calm sea loch. Dark rounded mountains behind under a deep blue starry sky. Warm and safe, a night of celebration. Style: a background plate from a Pixar-style animated short, set in the same world as the attached character picture: a stylized 3D environment with soft, rounded, chunky shapes, matte clay-like surfaces with a fine subtle texture, and gentle depth with soft atmospheric haze in the distance. Warm, cozy and storybook-like, never gloomy or scary. Soft cinematic lighting. The attached character is only a style reference: do not put them, or any character, in this picture. Framing: tall portrait image, 9:16 (like a phone screen). Put the main landmark in the upper half, centred. Keep the middle of the picture open, with fairly flat ground or calm water where small characters could stand. Keep the bottom quarter simple and a little darker, because story captions sit there. Nothing important near the left and right edges. No people, no animals, no dragons, no creatures, no text, no signs, no border, no frame.
```

**The Cairngorms nest** (`cairngorms-day`) · used in: Scenario 9 intro: The Dragon Mother

```text
Create one background picture for a cozy children's storybook game set in Scotland. Match the look and finish of the attached picture. A snowy mountain plateau in the Cairngorms on a bright day, with a huge cozy nest of branches and heather sitting empty in the middle. Soft snowdrifts and a few pine trees around the edge. Style: a background plate from a Pixar-style animated short, set in the same world as the attached character picture: a stylized 3D environment with soft, rounded, chunky shapes, matte clay-like surfaces with a fine subtle texture, and gentle depth with soft atmospheric haze in the distance. Warm, cozy and storybook-like, never gloomy or scary. Soft cinematic lighting. The attached character is only a style reference: do not put them, or any character, in this picture. Framing: tall portrait image, 9:16 (like a phone screen). Put the main landmark in the upper half, centred. Keep the middle of the picture open, with fairly flat ground or calm water where small characters could stand. Keep the bottom quarter simple and a little darker, because story captions sit there. Nothing important near the left and right edges. No people, no animals, no dragons, no creatures, no text, no signs, no border, no frame.
```

**Clava Cairns at night** (`clava-night`) · used in: Scenario 10 intro: The Ring of Standing Stones

```text
Create one background picture for a cozy children's storybook game set in Scotland. Match the look and finish of the attached picture. A ring of tall, mossy standing stones in a grassy clearing among pine trees at night, under a starry sky. The stones are cold and dark, waiting to be lit. Soft moonlight. Style: a background plate from a Pixar-style animated short, set in the same world as the attached character picture: a stylized 3D environment with soft, rounded, chunky shapes, matte clay-like surfaces with a fine subtle texture, and gentle depth with soft atmospheric haze in the distance. Warm, cozy and storybook-like, never gloomy or scary. Soft cinematic lighting. The attached character is only a style reference: do not put them, or any character, in this picture. Framing: tall portrait image, 9:16 (like a phone screen). Put the main landmark in the upper half, centred. Keep the middle of the picture open, with fairly flat ground or calm water where small characters could stand. Keep the bottom quarter simple and a little darker, because story captions sit there. Nothing important near the left and right edges. No people, no animals, no dragons, no creatures, no text, no signs, no border, no frame.
```
