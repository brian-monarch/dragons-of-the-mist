// Painted ground for the board squares: one top-down picture per kind of ground, made with Gemini
// (node tools/art/edit.mjs --mode=make --id=tex-grass ...) and imported with tools/art/import_texture.py.
// They are drawn on the top of each square in the 3D board, so they must read at about 60 px on a phone.

export const STYLE = 'A square game-board tile texture, seen from straight above: flat top-down view, no perspective, no horizon, no sky, no frame or border, no text, no people, animals or creatures. The ground fills the whole square edge to edge and tiles seamlessly. Even, soft, slightly warm daylight with no strong shadows. Painted in the same rich hand-painted storybook style, colours and brushwork as the attached picture: soft painterly texture, gentle detail, warm and friendly, not photographic. Keep the detail medium-sized so it still reads when the tile is shown very small on a phone. Square 1:1 picture.';

export const TEXTURES = [
  { id: 'tex-grass', desc: 'Short lush Highland meadow grass, fresh spring green with a few tiny white daisies and clover, soft variation in tone.' },
  { id: 'tex-cobble', desc: 'Old rounded cobblestones of pale warm sandstone, a few with moss in the cracks, like a Scottish castle courtyard.' },
  { id: 'tex-heather', desc: 'Dense blooming purple and lilac heather on a moor, small bell flowers over dark green stems.' },
  { id: 'tex-bog', desc: 'Squelchy peat bog: dark brown wet mud with small pools of shiny water, tufts of reed and bright green moss.' },
  { id: 'tex-water', desc: 'Clear calm loch water seen from above: soft blue-teal with gentle ripples and light sparkles, a hint of pebbles deep below.' },
  { id: 'tex-ice', desc: 'A frozen pool: pale blue-white ice with soft cracks, frost feathers and a little snow dusting.' },
  { id: 'tex-snow', desc: 'Fresh soft snow on a mountain path, gentle drifts, a few tiny footprints and sparkles, cool white with pale blue shadows.' },
  { id: 'tex-bridge', desc: 'Weathered wooden bridge planks running left to right, warm brown oak with grain, iron nails and a little moss.' },
  { id: 'tex-flagstone', desc: 'Big flat grey castle flagstones fitted together, worn smooth, with thin mossy joints.' },
  { id: 'tex-crag', desc: 'Rough grey Highland rock with lichen patches and a few cracks, cool grey and blue-green tones.' },
  { id: 'tex-roof', desc: 'The curved roof of a red railway carriage seen from above: painted red metal panels with rivets and a little soot, running left to right.' },
  { id: 'tex-gap', desc: 'Looking down from a high bridge at a valley far below rushing past: blurred green and purple heather moor with a silver stream, soft motion blur.' },
  { id: 'tex-plinth', desc: 'The side of an old mossy stone wall: rough-cut grey stones with green moss and small ferns between them.' },
];
