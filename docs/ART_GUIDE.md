# Character Art Guide

_Generated from `tools/art/characters.mjs` by `node tools/art/build-guide.mjs`. Edit that file, not this one._

## The look

Every character is a **painted 2D picture that stands on the 3D board like a cardboard standee** on a little coloured base. It bobs while idle, hops when it moves and squashes when it is bumped. The same picture is used on the hero cards.

- **Finish:** a 3D-rendered soft-vinyl toy, Pixar-short feel. Chunky and huggable, big head, big glossy eyes, matte clay-like surfaces. Never sharp, gory or scary: foes are bumbling and silly.
- **Colour:** each character keeps its colour from the story (Rory orange, Isla teal, Hamish moss green, Morag violet, Ember orange). Colours are clear and warm so they pop against the sage and ghost-white board.
- **Pose:** full body, standing, facing us and turned slightly to *our* right. The game mirrors the picture when a character walks left.
- **Light:** soft studio key light from the upper left, gentle fill, a thin warm rim.
- **Framing:** square 1:1, the character centred with space all round, nothing cropped.
- **Background:** plain flat white (or flat dark slate blue for white and pale characters), no floor, no shadow, no props, no text. This lets the import tool cut the character out cleanly.

Brian's reference pictures are for style only. Several are paid or watermarked stock, so none of them goes into the game.

## How a batch works

1. **Generate** in Gemini: paste one prompt per character. Do Rory first; once you like him, attach his picture to every later prompt (each prompt already says "match the attached style").
2. **Upload** the pictures to the project thread, in the order listed, or say which is which.
3. **Import** (Claude): `python3 tools/art/import.py <id>=<image> ...` cuts out the background, trims, writes `assets/art/<id>.webp` plus a card portrait, and updates `src/ui/art-manifest.js`.
4. The game picks the art up automatically. Any character without art keeps its old toy model, so batches can land one at a time.

## Editing a picture (no Gemini chat needed)

Long Gemini chats run out of room once a few pictures pile up. To change a finished picture, use the **Edit art** workflow instead (Actions → Edit art → Run workflow, or ask Claude to run it). Each run is one fresh call to Gemini's image model with the picture, the change you typed, its original brief from this guide and Rory as the style anchor, so it never hits a limit and always keeps the house style. It works for story backdrops too. Set **mode** to *restyle* when the change text is a whole new art direction rather than one fix.

- Takes land on the `art-review` branch, never in the game. Pick one and Claude imports it.
- Keep each change to one thing ("make his beard bushier"). To build on a take, run again with **source** set to that take's path.
- Needs the repo secret `DRAGONS_IMAGE_GEMINI_API_KEY` (a free key from Google AI Studio).

## Shared style text (already inside every prompt)

> Style: a stylized 3D render of a premium soft-vinyl collectible toy figure, like a character from a Pixar short. Chunky, rounded, huggable proportions: big head, short sturdy limbs, large glossy friendly eyes with a bright catchlight. Soft matte clay-like surfaces with a fine subtle texture and smooth rounded edges. Nothing sharp, gory or scary. Soft studio lighting: big key light from the upper left, gentle fill, thin warm rim light. Full body, standing on the ground, facing the viewer and turned slightly to the viewer's right (three-quarter view). The whole character is centered with empty space all around it; nothing is cropped. Square 1:1 image.
>
> Background: plain solid flat pure white, with no floor, no shadow, no props, no text and no border.

## Prompts

### Batch 1: The heroes

_Do Rory first. When you like him, attach his picture to every later prompt so the whole cast matches._

**Rory, the Dragon Rider** (`rory`)

```text
Create one character image for a cozy children's board game set in Scotland. A brave 7-year-old Scottish boy hero. Messy spiky copper-red hair, freckles, a big brave grin. Brown leather aviator goggles pushed up on his forehead. A burnt-orange (#d9643a) hooded adventurer's cloak over a cream tunic, a brown belt and small brown boots. One fist raised happily, ready for adventure. Style: a stylized 3D render of a premium soft-vinyl collectible toy figure, like a character from a Pixar short. Chunky, rounded, huggable proportions: big head, short sturdy limbs, large glossy friendly eyes with a bright catchlight. Soft matte clay-like surfaces with a fine subtle texture and smooth rounded edges. Nothing sharp, gory or scary. Soft studio lighting: big key light from the upper left, gentle fill, thin warm rim light. Full body, standing on the ground, facing the viewer and turned slightly to the viewer's right (three-quarter view). The whole character is centered with empty space all around it; nothing is cropped. Square 1:1 image. Background: plain solid flat pure white, with no floor, no shadow, no props, no text and no border.
```

**Isla, the Sky Pathfinder** (`isla`)

```text
If an image is attached, match its art style, lighting and finish exactly, but draw this new character. Create one character image for a cozy children's board game set in Scotland. A curious, quick 7-year-old Scottish girl hero. Two long dark-brown braids, rosy cheeks, a bright excited smile. A teal (#2f9c8f) hooded cloak that flutters in the wind over a cream shirt and brown leggings. A shiny brass compass hangs on a cord around her neck and a rolled parchment map is tucked under one arm. She points ahead with her other hand. Style: a stylized 3D render of a premium soft-vinyl collectible toy figure, like a character from a Pixar short. Chunky, rounded, huggable proportions: big head, short sturdy limbs, large glossy friendly eyes with a bright catchlight. Soft matte clay-like surfaces with a fine subtle texture and smooth rounded edges. Nothing sharp, gory or scary. Soft studio lighting: big key light from the upper left, gentle fill, thin warm rim light. Full body, standing on the ground, facing the viewer and turned slightly to the viewer's right (three-quarter view). The whole character is centered with empty space all around it; nothing is cropped. Square 1:1 image. Background: plain solid flat pure white, with no floor, no shadow, no props, no text and no border.
```

**Hamish, Shield of the Glen** (`hamish`)

```text
If an image is attached, match its art style, lighting and finish exactly, but draw this new character. Create one character image for a cozy children's board game set in Scotland. A big, broad, friendly Highland strongman (the grown-up hero). A bushy ginger beard and hair, kind twinkly eyes, a warm smile. A red-and-green tartan kilt, a moss-green (#3f7d4e) cloak pinned with a round brass brooch, chunky boots. He rests a long wooden caber log on one shoulder and a round wooden shield is strapped to his back. Style: a stylized 3D render of a premium soft-vinyl collectible toy figure, like a character from a Pixar short. Chunky, rounded, huggable proportions: big head, short sturdy limbs, large glossy friendly eyes with a bright catchlight. Soft matte clay-like surfaces with a fine subtle texture and smooth rounded edges. Nothing sharp, gory or scary. Soft studio lighting: big key light from the upper left, gentle fill, thin warm rim light. Full body, standing on the ground, facing the viewer and turned slightly to the viewer's right (three-quarter view). The whole character is centered with empty space all around it; nothing is cropped. Square 1:1 image. Background: plain solid flat pure white, with no floor, no shadow, no props, no text and no border.
```

**Morag, the Frost Rune-Weaver** (`morag`)

```text
If an image is attached, match its art style, lighting and finish exactly, but draw this new character. Create one character image for a cozy children's board game set in Scotland. A kind, clever grown-up frost witch hero. Long silver-white hair, rosy cheeks, a gentle knowing smile. A tall soft pointed hat and a long cloak in violet (#6a5acd), both stitched with glowing pale-blue snowflake runes. She holds a wooden staff topped with a glowing icy-lilac crystal orb, with a few tiny snowflakes floating around it. Style: a stylized 3D render of a premium soft-vinyl collectible toy figure, like a character from a Pixar short. Chunky, rounded, huggable proportions: big head, short sturdy limbs, large glossy friendly eyes with a bright catchlight. Soft matte clay-like surfaces with a fine subtle texture and smooth rounded edges. Nothing sharp, gory or scary. Soft studio lighting: big key light from the upper left, gentle fill, thin warm rim light. Full body, standing on the ground, facing the viewer and turned slightly to the viewer's right (three-quarter view). The whole character is centered with empty space all around it; nothing is cropped. Square 1:1 image. Background: plain solid flat pure white, with no floor, no shadow, no props, no text and no border.
```

**Ember the baby dragon** (`ember`)

```text
If an image is attached, match its art style, lighting and finish exactly, but draw this new character. Create one character image for a cozy children's board game set in Scotland. Ember, a tiny chubby baby dragon who has just hatched. Warm orange (#e0703a) body with a cream belly, two little cream horn nubs, tiny stubby wings, a short curly tail. Enormous sparkly eyes and a happy little smile. Wears a pair of tiny brown aviator goggles on top of its head. Standing on its back legs, wings out, looking proud. Style: a stylized 3D render of a premium soft-vinyl collectible toy figure, like a character from a Pixar short. Chunky, rounded, huggable proportions: big head, short sturdy limbs, large glossy friendly eyes with a bright catchlight. Soft matte clay-like surfaces with a fine subtle texture and smooth rounded edges. Nothing sharp, gory or scary. Soft studio lighting: big key light from the upper left, gentle fill, thin warm rim light. Full body, standing on the ground, facing the viewer and turned slightly to the viewer's right (three-quarter view). The whole character is centered with empty space all around it; nothing is cropped. Square 1:1 image. Background: plain solid flat pure white, with no floor, no shadow, no props, no text and no border.
```

### Batch 2: Act 1 foes and friends

_Mudge and Fudge are twins: attach Mudge when you make Fudge._

**Mistwalker** (`mistwalker`)

```text
If an image is attached, match its art style, lighting and finish exactly, but draw this new character. Create one character image for a cozy children's board game set in Scotland. A Mistwalker: a soft, droopy, sleepy creature made of grey-blue mist (#8fa3a6). A pear-shaped body whose edges trail off into wispy fog, heavy sleepy half-closed eyes, a small round yawning "O" mouth. Arms stretched forward like a sleepwalker. Silly and harmless, not scary. Style: a stylized 3D render of a premium soft-vinyl collectible toy figure, like a character from a Pixar short. Chunky, rounded, huggable proportions: big head, short sturdy limbs, large glossy friendly eyes with a bright catchlight. Soft matte clay-like surfaces with a fine subtle texture and smooth rounded edges. Nothing sharp, gory or scary. Soft studio lighting: big key light from the upper left, gentle fill, thin warm rim light. Full body, standing on the ground, facing the viewer and turned slightly to the viewer's right (three-quarter view). The whole character is centered with empty space all around it; nothing is cropped. Square 1:1 image. Background: plain solid flat pure white, with no floor, no shadow, no props, no text and no border.
```

**Snowy Mistwalker** (`snowwalker`)

```text
If an image is attached, match its art style, lighting and finish exactly, but draw this new character. Create one character image for a cozy children's board game set in Scotland. A Snowy Mistwalker: a soft, droopy, sleepy creature made of pale icy-white mist, with a fluffy cap of snow on its head and a few tiny icicles. Pear-shaped body with wispy foggy edges, heavy sleepy half-closed eyes, a small round shivering "O" mouth, arms stretched forward like a sleepwalker. Silly, not scary. Style: a stylized 3D render of a premium soft-vinyl collectible toy figure, like a character from a Pixar short. Chunky, rounded, huggable proportions: big head, short sturdy limbs, large glossy friendly eyes with a bright catchlight. Soft matte clay-like surfaces with a fine subtle texture and smooth rounded edges. Nothing sharp, gory or scary. Soft studio lighting: big key light from the upper left, gentle fill, thin warm rim light. Full body, standing on the ground, facing the viewer and turned slightly to the viewer's right (three-quarter view). The whole character is centered with empty space all around it; nothing is cropped. Square 1:1 image. Background: plain solid flat dark slate blue (#2b3a4a), with no floor, no shadow, no props, no text and no border.
```

**Bog Mistwalker** (`bogwalker`)

```text
If an image is attached, match its art style, lighting and finish exactly, but draw this new character. Create one character image for a cozy children's board game set in Scotland. A Bog Mistwalker: a soft, droopy, sleepy creature made of murky green-grey swamp mist, with pondweed draped over its head and a lily pad worn like a hat. Pear-shaped body with drippy wispy edges, heavy sleepy half-closed eyes, a small round "O" mouth, arms stretched forward like a sleepwalker. Silly, not scary. Style: a stylized 3D render of a premium soft-vinyl collectible toy figure, like a character from a Pixar short. Chunky, rounded, huggable proportions: big head, short sturdy limbs, large glossy friendly eyes with a bright catchlight. Soft matte clay-like surfaces with a fine subtle texture and smooth rounded edges. Nothing sharp, gory or scary. Soft studio lighting: big key light from the upper left, gentle fill, thin warm rim light. Full body, standing on the ground, facing the viewer and turned slightly to the viewer's right (three-quarter view). The whole character is centered with empty space all around it; nothing is cropped. Square 1:1 image. Background: plain solid flat pure white, with no floor, no shadow, no props, no text and no border.
```

**Captain Rattlebones** (`rattlebones`)

```text
If an image is attached, match its art style, lighting and finish exactly, but draw this new character. Create one character image for a cozy children's board game set in Scotland. Captain Rattlebones, a lanky, comical misty pirate captain. Pale blue-grey misty skin, a long droopy moustache, a big rattly navy tricorn hat with a gold trim, a long navy-and-purple captain's coat with gold buttons. He is blowing a small golden kazoo with puffed-out cheeks. Goofy and theatrical, not scary. Style: a stylized 3D render of a premium soft-vinyl collectible toy figure, like a character from a Pixar short. Chunky, rounded, huggable proportions: big head, short sturdy limbs, large glossy friendly eyes with a bright catchlight. Soft matte clay-like surfaces with a fine subtle texture and smooth rounded edges. Nothing sharp, gory or scary. Soft studio lighting: big key light from the upper left, gentle fill, thin warm rim light. Full body, standing on the ground, facing the viewer and turned slightly to the viewer's right (three-quarter view). The whole character is centered with empty space all around it; nothing is cropped. Square 1:1 image. Background: plain solid flat pure white, with no floor, no shadow, no props, no text and no border.
```

**Grumbleguts the Troll** (`grumbleguts`)

```text
If an image is attached, match its art style, lighting and finish exactly, but draw this new character. Create one character image for a cozy children's board game set in Scotland. Grumbleguts, a round, mossy bridge troll. Earthy green-brown skin covered in patches of soft moss and little tufts of grass, a huge lumpy potato nose, small tusks, bushy eyebrows, a grumpy-but-lovable pout. He holds up a single shiny gold coin and admires it. A little leather coin pouch on his belt. Style: a stylized 3D render of a premium soft-vinyl collectible toy figure, like a character from a Pixar short. Chunky, rounded, huggable proportions: big head, short sturdy limbs, large glossy friendly eyes with a bright catchlight. Soft matte clay-like surfaces with a fine subtle texture and smooth rounded edges. Nothing sharp, gory or scary. Soft studio lighting: big key light from the upper left, gentle fill, thin warm rim light. Full body, standing on the ground, facing the viewer and turned slightly to the viewer's right (three-quarter view). The whole character is centered with empty space all around it; nothing is cropped. Square 1:1 image. Background: plain solid flat pure white, with no floor, no shadow, no props, no text and no border.
```

**Ogre Grunt** (`ogre`)

```text
If an image is attached, match its art style, lighting and finish exactly, but draw this new character. Create one character image for a cozy children's board game set in Scotland. An Ogre Grunt: a small, chubby, clumsy ogre with olive-green skin, a big underbite with two little tusks, and an upside-down dented saucepan worn as a helmet. A patched brown tunic. He waves a big wooden spoon like a sword. Goofy, not scary. Style: a stylized 3D render of a premium soft-vinyl collectible toy figure, like a character from a Pixar short. Chunky, rounded, huggable proportions: big head, short sturdy limbs, large glossy friendly eyes with a bright catchlight. Soft matte clay-like surfaces with a fine subtle texture and smooth rounded edges. Nothing sharp, gory or scary. Soft studio lighting: big key light from the upper left, gentle fill, thin warm rim light. Full body, standing on the ground, facing the viewer and turned slightly to the viewer's right (three-quarter view). The whole character is centered with empty space all around it; nothing is cropped. Square 1:1 image. Background: plain solid flat pure white, with no floor, no shadow, no props, no text and no border.
```

**Mudge the ogre twin** (`mudge`)

```text
If an image is attached, match its art style, lighting and finish exactly, but draw this new character. Create one character image for a cozy children's board game set in Scotland. Mudge, a big round hungry ogre cook. Tan-orange skin, a bald head with one curl of hair, a wide toothy grin with two small tusks. Wears a red-and-white striped apron and holds a giant wooden soup ladle. Licking his lips, very hungry. Style: a stylized 3D render of a premium soft-vinyl collectible toy figure, like a character from a Pixar short. Chunky, rounded, huggable proportions: big head, short sturdy limbs, large glossy friendly eyes with a bright catchlight. Soft matte clay-like surfaces with a fine subtle texture and smooth rounded edges. Nothing sharp, gory or scary. Soft studio lighting: big key light from the upper left, gentle fill, thin warm rim light. Full body, standing on the ground, facing the viewer and turned slightly to the viewer's right (three-quarter view). The whole character is centered with empty space all around it; nothing is cropped. Square 1:1 image. Background: plain solid flat pure white, with no floor, no shadow, no props, no text and no border.
```

**Fudge the ogre twin** (`fudge`)

```text
If an image is attached, match its art style, lighting and finish exactly, but draw this new character. Create one character image for a cozy children's board game set in Scotland. Fudge, the twin of the ogre Mudge (same face and body), a big round hungry ogre cook. Tan-orange skin, a bald head with one curl of hair, a wide toothy grin with two small tusks. Wears a blue-and-white striped apron and hugs a giant steaming iron soup pot. Rubbing his belly, very hungry. Style: a stylized 3D render of a premium soft-vinyl collectible toy figure, like a character from a Pixar short. Chunky, rounded, huggable proportions: big head, short sturdy limbs, large glossy friendly eyes with a bright catchlight. Soft matte clay-like surfaces with a fine subtle texture and smooth rounded edges. Nothing sharp, gory or scary. Soft studio lighting: big key light from the upper left, gentle fill, thin warm rim light. Full body, standing on the ground, facing the viewer and turned slightly to the viewer's right (three-quarter view). The whole character is centered with empty space all around it; nothing is cropped. Square 1:1 image. Background: plain solid flat pure white, with no floor, no shadow, no props, no text and no border.
```

**Sorcha the Unicorn** (`sorcha`)

```text
If an image is attached, match its art style, lighting and finish exactly, but draw this new character. Create one character image for a cozy children's board game set in Scotland. Sorcha, a gentle, magical white unicorn. Soft white coat, a flowing lilac-and-gold mane and tail, a shining golden spiral horn, big kind eyes with long lashes, small golden hooves. A little tartan ribbon in blue and white is tied in her mane. Standing proudly. Style: a stylized 3D render of a premium soft-vinyl collectible toy figure, like a character from a Pixar short. Chunky, rounded, huggable proportions: big head, short sturdy limbs, large glossy friendly eyes with a bright catchlight. Soft matte clay-like surfaces with a fine subtle texture and smooth rounded edges. Nothing sharp, gory or scary. Soft studio lighting: big key light from the upper left, gentle fill, thin warm rim light. Full body, standing on the ground, facing the viewer and turned slightly to the viewer's right (three-quarter view). The whole character is centered with empty space all around it; nothing is cropped. Square 1:1 image. Background: plain solid flat dark slate blue (#2b3a4a), with no floor, no shadow, no props, no text and no border.
```

**Happy villager** (`villager`)

```text
If an image is attached, match its art style, lighting and finish exactly, but draw this new character. Create one character image for a cozy children's board game set in Scotland. A cheerful Scottish villager who has just been freed from the mist: a round friendly little woman with rosy cheeks, curly brown hair, a knitted tartan scarf and a wicker basket, waving hello with a huge happy smile. Style: a stylized 3D render of a premium soft-vinyl collectible toy figure, like a character from a Pixar short. Chunky, rounded, huggable proportions: big head, short sturdy limbs, large glossy friendly eyes with a bright catchlight. Soft matte clay-like surfaces with a fine subtle texture and smooth rounded edges. Nothing sharp, gory or scary. Soft studio lighting: big key light from the upper left, gentle fill, thin warm rim light. Full body, standing on the ground, facing the viewer and turned slightly to the viewer's right (three-quarter view). The whole character is centered with empty space all around it; nothing is cropped. Square 1:1 image. Background: plain solid flat pure white, with no floor, no shadow, no props, no text and no border.
```

**Castle guard** (`guard`)

```text
If an image is attached, match its art style, lighting and finish exactly, but draw this new character. Create one character image for a cozy children's board game set in Scotland. A sleepy Edinburgh Castle guard who looks like a toy soldier: a tall fluffy black bearskin hat, a navy-blue coat with gold buttons, white belt, holding a long pike. Yawning with one eye closed. Style: a stylized 3D render of a premium soft-vinyl collectible toy figure, like a character from a Pixar short. Chunky, rounded, huggable proportions: big head, short sturdy limbs, large glossy friendly eyes with a bright catchlight. Soft matte clay-like surfaces with a fine subtle texture and smooth rounded edges. Nothing sharp, gory or scary. Soft studio lighting: big key light from the upper left, gentle fill, thin warm rim light. Full body, standing on the ground, facing the viewer and turned slightly to the viewer's right (three-quarter view). The whole character is centered with empty space all around it; nothing is cropped. Square 1:1 image. Background: plain solid flat pure white, with no floor, no shadow, no props, no text and no border.
```

**The last dragon egg** (`egg`)

```text
If an image is attached, match its art style, lighting and finish exactly, but draw this new character. Create one character image for a cozy children's board game set in Scotland. A magical dragon egg sitting in a cosy nest of twigs and heather. The egg is cream with warm orange speckles, softly glowing from inside, with one tiny crack at the top. (An object, not a character: show the egg and nest only.) Style: a stylized 3D render of a premium soft-vinyl collectible toy figure, like a character from a Pixar short. Chunky, rounded, huggable proportions: big head, short sturdy limbs, large glossy friendly eyes with a bright catchlight. Soft matte clay-like surfaces with a fine subtle texture and smooth rounded edges. Nothing sharp, gory or scary. Soft studio lighting: big key light from the upper left, gentle fill, thin warm rim light. Full body, standing on the ground, facing the viewer and turned slightly to the viewer's right (three-quarter view). The whole character is centered with empty space all around it; nothing is cropped. Square 1:1 image. Background: plain solid flat pure white, with no floor, no shadow, no props, no text and no border.
```

### Batch 3: The twelve dragons

_Attach Ember when you make the big dragons so they look like family._

**Bramble, the river dragon** (`bramble`)

```text
If an image is attached, match its art style, lighting and finish exactly, but draw this new character. Create one character image for a cozy children's board game set in Scotland. Bramble, a gentle mossy river dragon. Soft green (#5d8f57) body with patches of moss, smooth river pebbles along its back, little lily-pad-shaped wings, webbed feet, a sleepy sweet smile. Style: a stylized 3D render of a premium soft-vinyl collectible toy figure, like a character from a Pixar short. Chunky, rounded, huggable proportions: big head, short sturdy limbs, large glossy friendly eyes with a bright catchlight. Soft matte clay-like surfaces with a fine subtle texture and smooth rounded edges. Nothing sharp, gory or scary. Soft studio lighting: big key light from the upper left, gentle fill, thin warm rim light. Full body, standing on the ground, facing the viewer and turned slightly to the viewer's right (three-quarter view). The whole character is centered with empty space all around it; nothing is cropped. Square 1:1 image. Background: plain solid flat pure white, with no floor, no shadow, no props, no text and no border.
```

**Thistle, the heather dragon** (`thistle`)

```text
If an image is attached, match its art style, lighting and finish exactly, but draw this new character. Create one character image for a cozy children's board game set in Scotland. Thistle, a small purple (#8a6bb8) dragon with soft spikes that look like Scottish thistle flowers along its head and back, leaf-green wings shaped like thistle leaves, a cheeky grin. Style: a stylized 3D render of a premium soft-vinyl collectible toy figure, like a character from a Pixar short. Chunky, rounded, huggable proportions: big head, short sturdy limbs, large glossy friendly eyes with a bright catchlight. Soft matte clay-like surfaces with a fine subtle texture and smooth rounded edges. Nothing sharp, gory or scary. Soft studio lighting: big key light from the upper left, gentle fill, thin warm rim light. Full body, standing on the ground, facing the viewer and turned slightly to the viewer's right (three-quarter view). The whole character is centered with empty space all around it; nothing is cropped. Square 1:1 image. Background: plain solid flat pure white, with no floor, no shadow, no props, no text and no border.
```

**Corrie, the cloud dragon** (`corrie`)

```text
If an image is attached, match its art style, lighting and finish exactly, but draw this new character. Create one character image for a cozy children's board game set in Scotland. Corrie, a fluffy cloud dragon. A puffy white body made of soft clouds, pale sky-blue horns and claws, wispy cloud wings, a tiny rainbow arching over its tail, dreamy happy eyes. Style: a stylized 3D render of a premium soft-vinyl collectible toy figure, like a character from a Pixar short. Chunky, rounded, huggable proportions: big head, short sturdy limbs, large glossy friendly eyes with a bright catchlight. Soft matte clay-like surfaces with a fine subtle texture and smooth rounded edges. Nothing sharp, gory or scary. Soft studio lighting: big key light from the upper left, gentle fill, thin warm rim light. Full body, standing on the ground, facing the viewer and turned slightly to the viewer's right (three-quarter view). The whole character is centered with empty space all around it; nothing is cropped. Square 1:1 image. Background: plain solid flat dark slate blue (#2b3a4a), with no floor, no shadow, no props, no text and no border.
```

**Frost, the ice dragon** (`frost`)

```text
If an image is attached, match its art style, lighting and finish exactly, but draw this new character. Create one character image for a cozy children's board game set in Scotland. Frost, an ice dragon. Glossy pale icy-blue body with sparkly frost crystals, small icicle spikes down its back, translucent ice-crystal wings, a frosty breath puff, bright friendly blue eyes. Style: a stylized 3D render of a premium soft-vinyl collectible toy figure, like a character from a Pixar short. Chunky, rounded, huggable proportions: big head, short sturdy limbs, large glossy friendly eyes with a bright catchlight. Soft matte clay-like surfaces with a fine subtle texture and smooth rounded edges. Nothing sharp, gory or scary. Soft studio lighting: big key light from the upper left, gentle fill, thin warm rim light. Full body, standing on the ground, facing the viewer and turned slightly to the viewer's right (three-quarter view). The whole character is centered with empty space all around it; nothing is cropped. Square 1:1 image. Background: plain solid flat dark slate blue (#2b3a4a), with no floor, no shadow, no props, no text and no border.
```

**Puffer, the steam-engine dragon** (`puffer`)

```text
If an image is attached, match its art style, lighting and finish exactly, but draw this new character. Create one character image for a cozy children's board game set in Scotland. Puffer, a steam-engine dragon. A deep green and shiny brass body like an old Highland steam locomotive, a little chimney on its head puffing white steam, red wheel-shaped cheeks, rivets for scales, a big cheerful grin. Style: a stylized 3D render of a premium soft-vinyl collectible toy figure, like a character from a Pixar short. Chunky, rounded, huggable proportions: big head, short sturdy limbs, large glossy friendly eyes with a bright catchlight. Soft matte clay-like surfaces with a fine subtle texture and smooth rounded edges. Nothing sharp, gory or scary. Soft studio lighting: big key light from the upper left, gentle fill, thin warm rim light. Full body, standing on the ground, facing the viewer and turned slightly to the viewer's right (three-quarter view). The whole character is centered with empty space all around it; nothing is cropped. Square 1:1 image. Background: plain solid flat pure white, with no floor, no shadow, no props, no text and no border.
```

**Selkie, the sea dragon** (`selkie`)

```text
If an image is attached, match its art style, lighting and finish exactly, but draw this new character. Create one character image for a cozy children's board game set in Scotland. Selkie, a silver sea dragon. Shimmering silver-grey body with sea-green highlights, fin-shaped wings, a sweet round seal-like face with whiskers, a curly fish tail, tiny bubbles around it. Style: a stylized 3D render of a premium soft-vinyl collectible toy figure, like a character from a Pixar short. Chunky, rounded, huggable proportions: big head, short sturdy limbs, large glossy friendly eyes with a bright catchlight. Soft matte clay-like surfaces with a fine subtle texture and smooth rounded edges. Nothing sharp, gory or scary. Soft studio lighting: big key light from the upper left, gentle fill, thin warm rim light. Full body, standing on the ground, facing the viewer and turned slightly to the viewer's right (three-quarter view). The whole character is centered with empty space all around it; nothing is cropped. Square 1:1 image. Background: plain solid flat dark slate blue (#2b3a4a), with no floor, no shadow, no props, no text and no border.
```

**Granite, the stone dragon** (`granite`)

```text
If an image is attached, match its art style, lighting and finish exactly, but draw this new character. Create one character image for a cozy children's board game set in Scotland. Granite, a stone dragon. A chunky body of speckled grey granite with little patches of moss and lichen, carved stone patterns, stubby stone wings, warm golden eyes and a solid, proud smile. Style: a stylized 3D render of a premium soft-vinyl collectible toy figure, like a character from a Pixar short. Chunky, rounded, huggable proportions: big head, short sturdy limbs, large glossy friendly eyes with a bright catchlight. Soft matte clay-like surfaces with a fine subtle texture and smooth rounded edges. Nothing sharp, gory or scary. Soft studio lighting: big key light from the upper left, gentle fill, thin warm rim light. Full body, standing on the ground, facing the viewer and turned slightly to the viewer's right (three-quarter view). The whole character is centered with empty space all around it; nothing is cropped. Square 1:1 image. Background: plain solid flat pure white, with no floor, no shadow, no props, no text and no border.
```

**Ailsa, the Dragon Mother** (`ailsa`)

```text
If an image is attached, match its art style, lighting and finish exactly, but draw this new character. Create one character image for a cozy children's board game set in Scotland. Ailsa, the great Dragon Mother. Larger and more grown-up than the baby dragons but still soft and round. A warm golden-red body with a cream belly, big gentle wings, elegant curved horns, wise kind eyes and a loving smile. Sitting tall and proud. Style: a stylized 3D render of a premium soft-vinyl collectible toy figure, like a character from a Pixar short. Chunky, rounded, huggable proportions: big head, short sturdy limbs, large glossy friendly eyes with a bright catchlight. Soft matte clay-like surfaces with a fine subtle texture and smooth rounded edges. Nothing sharp, gory or scary. Soft studio lighting: big key light from the upper left, gentle fill, thin warm rim light. Full body, standing on the ground, facing the viewer and turned slightly to the viewer's right (three-quarter view). The whole character is centered with empty space all around it; nothing is cropped. Square 1:1 image. Background: plain solid flat pure white, with no floor, no shadow, no props, no text and no border.
```

**Stonewing, the oldest dragon** (`stonewing`)

```text
If an image is attached, match its art style, lighting and finish exactly, but draw this new character. Create one character image for a cozy children's board game set in Scotland. Stonewing, the oldest dragon of all. A weathered grey-green stone body with softly glowing blue runes carved into it, wings like standing stones, long white whiskers like a wizard's beard, a twinkly wise old smile. Style: a stylized 3D render of a premium soft-vinyl collectible toy figure, like a character from a Pixar short. Chunky, rounded, huggable proportions: big head, short sturdy limbs, large glossy friendly eyes with a bright catchlight. Soft matte clay-like surfaces with a fine subtle texture and smooth rounded edges. Nothing sharp, gory or scary. Soft studio lighting: big key light from the upper left, gentle fill, thin warm rim light. Full body, standing on the ground, facing the viewer and turned slightly to the viewer's right (three-quarter view). The whole character is centered with empty space all around it; nothing is cropped. Square 1:1 image. Background: plain solid flat dark slate blue (#2b3a4a), with no floor, no shadow, no props, no text and no border.
```

**Ember grown into a small dragon** (`ember_small`)

```text
If an image is attached, match its art style, lighting and finish exactly, but draw this new character. Create one character image for a cozy children's board game set in Scotland. Ember the dragon, now a little older: about the size of a dog. Warm orange (#e0703a) body with a cream belly, cream horns, bigger wings, brown aviator goggles on its head, a confident happy grin. Style: a stylized 3D render of a premium soft-vinyl collectible toy figure, like a character from a Pixar short. Chunky, rounded, huggable proportions: big head, short sturdy limbs, large glossy friendly eyes with a bright catchlight. Soft matte clay-like surfaces with a fine subtle texture and smooth rounded edges. Nothing sharp, gory or scary. Soft studio lighting: big key light from the upper left, gentle fill, thin warm rim light. Full body, standing on the ground, facing the viewer and turned slightly to the viewer's right (three-quarter view). The whole character is centered with empty space all around it; nothing is cropped. Square 1:1 image. Background: plain solid flat pure white, with no floor, no shadow, no props, no text and no border.
```

**Ember grown into a big dragon** (`ember_big`)

```text
If an image is attached, match its art style, lighting and finish exactly, but draw this new character. Create one character image for a cozy children's board game set in Scotland. Ember the dragon, now big enough for a child to ride. Warm orange (#e0703a) body with a cream belly, cream horns, large strong wings spread wide, a small leather saddle, brown aviator goggles on its head, a heroic happy grin. Style: a stylized 3D render of a premium soft-vinyl collectible toy figure, like a character from a Pixar short. Chunky, rounded, huggable proportions: big head, short sturdy limbs, large glossy friendly eyes with a bright catchlight. Soft matte clay-like surfaces with a fine subtle texture and smooth rounded edges. Nothing sharp, gory or scary. Soft studio lighting: big key light from the upper left, gentle fill, thin warm rim light. Full body, standing on the ground, facing the viewer and turned slightly to the viewer's right (three-quarter view). The whole character is centered with empty space all around it; nothing is cropped. Square 1:1 image. Background: plain solid flat pure white, with no floor, no shadow, no props, no text and no border.
```

### Batch 4: Act 2 and 3 bosses and the finale

**Ogre King Bogroot** (`bogroot`)

```text
If an image is attached, match its art style, lighting and finish exactly, but draw this new character. Create one character image for a cozy children's board game set in Scotland. Ogre King Bogroot, a big-bellied swampy ogre king. Murky blue-green skin, a wonky tiny gold crown, a royal cape made of pondweed, a big lumpy nose and a smug grin. He clutches a lumpy sack with a few colourful dragon eggs peeking out. Pompous and silly, not scary. Style: a stylized 3D render of a premium soft-vinyl collectible toy figure, like a character from a Pixar short. Chunky, rounded, huggable proportions: big head, short sturdy limbs, large glossy friendly eyes with a bright catchlight. Soft matte clay-like surfaces with a fine subtle texture and smooth rounded edges. Nothing sharp, gory or scary. Soft studio lighting: big key light from the upper left, gentle fill, thin warm rim light. Full body, standing on the ground, facing the viewer and turned slightly to the viewer's right (three-quarter view). The whole character is centered with empty space all around it; nothing is cropped. Square 1:1 image. Background: plain solid flat pure white, with no floor, no shadow, no props, no text and no border.
```

**Gorm the Giant** (`gorm`)

```text
If an image is attached, match its art style, lighting and finish exactly, but draw this new character. Create one character image for a cozy children's board game set in Scotland. Gorm, a huge, sleepy mountain giant. Pale icy-blue skin, a long striped nightcap with a pom-pom, cosy pyjamas, a bushy white beard, eyes closed, mid-yawn and sleepwalking. He holds a big snowball in one hand. Style: a stylized 3D render of a premium soft-vinyl collectible toy figure, like a character from a Pixar short. Chunky, rounded, huggable proportions: big head, short sturdy limbs, large glossy friendly eyes with a bright catchlight. Soft matte clay-like surfaces with a fine subtle texture and smooth rounded edges. Nothing sharp, gory or scary. Soft studio lighting: big key light from the upper left, gentle fill, thin warm rim light. Full body, standing on the ground, facing the viewer and turned slightly to the viewer's right (three-quarter view). The whole character is centered with empty space all around it; nothing is cropped. Square 1:1 image. Background: plain solid flat pure white, with no floor, no shadow, no props, no text and no border.
```

**Snow Troll** (`snowtroll`)

```text
If an image is attached, match its art style, lighting and finish exactly, but draw this new character. Create one character image for a cozy children's board game set in Scotland. A Snow Troll: a fluffy, round white troll with long shaggy fur, an icicle beard, a blue nose, little horns and grumpy but cute eyes. Arms up as if about to throw a snowball. Style: a stylized 3D render of a premium soft-vinyl collectible toy figure, like a character from a Pixar short. Chunky, rounded, huggable proportions: big head, short sturdy limbs, large glossy friendly eyes with a bright catchlight. Soft matte clay-like surfaces with a fine subtle texture and smooth rounded edges. Nothing sharp, gory or scary. Soft studio lighting: big key light from the upper left, gentle fill, thin warm rim light. Full body, standing on the ground, facing the viewer and turned slightly to the viewer's right (three-quarter view). The whole character is centered with empty space all around it; nothing is cropped. Square 1:1 image. Background: plain solid flat dark slate blue (#2b3a4a), with no floor, no shadow, no props, no text and no border.
```

**Gloom Tentacle** (`tentacle`)

```text
If an image is attached, match its art style, lighting and finish exactly, but draw this new character. Create one character image for a cozy children's board game set in Scotland. A Gloom Tentacle rising straight up out of a small swirl of dark loch water: a soft, wiggly tentacle in deep purple-teal with a faint gloomy glow, curling at the tip, with a pair of sulky droopy eyes. Glum, not scary. Style: a stylized 3D render of a premium soft-vinyl collectible toy figure, like a character from a Pixar short. Chunky, rounded, huggable proportions: big head, short sturdy limbs, large glossy friendly eyes with a bright catchlight. Soft matte clay-like surfaces with a fine subtle texture and smooth rounded edges. Nothing sharp, gory or scary. Soft studio lighting: big key light from the upper left, gentle fill, thin warm rim light. Full body, standing on the ground, facing the viewer and turned slightly to the viewer's right (three-quarter view). The whole character is centered with empty space all around it; nothing is cropped. Square 1:1 image. Background: plain solid flat pure white, with no floor, no shadow, no props, no text and no border.
```

**Nessie, Queen of the Loch** (`nessie`)

```text
If an image is attached, match its art style, lighting and finish exactly, but draw this new character. Create one character image for a cozy children's board game set in Scotland. Nessie, the Loch Ness monster as a gentle queen. Soft teal (#3f8f8a) body with a long graceful neck, small flippers, big sad watery eyes, a little silver crown with a glowing grey-purple Gloom Pearl set in it. She looks lonely and sad, not evil. Style: a stylized 3D render of a premium soft-vinyl collectible toy figure, like a character from a Pixar short. Chunky, rounded, huggable proportions: big head, short sturdy limbs, large glossy friendly eyes with a bright catchlight. Soft matte clay-like surfaces with a fine subtle texture and smooth rounded edges. Nothing sharp, gory or scary. Soft studio lighting: big key light from the upper left, gentle fill, thin warm rim light. Full body, standing on the ground, facing the viewer and turned slightly to the viewer's right (three-quarter view). The whole character is centered with empty space all around it; nothing is cropped. Square 1:1 image. Background: plain solid flat pure white, with no floor, no shadow, no props, no text and no border.
```

**Old Fergus the mapmaker** (`fergus`)

```text
If an image is attached, match its art style, lighting and finish exactly, but draw this new character. Create one character image for a cozy children's board game set in Scotland. Old Fergus, Isla's grandfather and the first mapmaker. A small, round, cheerful old man with a long white beard, round spectacles, a green tweed jacket and a tartan cap, holding a quill pen and an unrolled old map. Style: a stylized 3D render of a premium soft-vinyl collectible toy figure, like a character from a Pixar short. Chunky, rounded, huggable proportions: big head, short sturdy limbs, large glossy friendly eyes with a bright catchlight. Soft matte clay-like surfaces with a fine subtle texture and smooth rounded edges. Nothing sharp, gory or scary. Soft studio lighting: big key light from the upper left, gentle fill, thin warm rim light. Full body, standing on the ground, facing the viewer and turned slightly to the viewer's right (three-quarter view). The whole character is centered with empty space all around it; nothing is cropped. Square 1:1 image. Background: plain solid flat pure white, with no floor, no shadow, no props, no text and no border.
```
