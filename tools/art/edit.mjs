// Edit one painted picture (character or story backdrop) with Gemini's image model, with no chat history.
// Every run is a single fresh call: the picture to change, a short change request, the picture's original
// brief from characters.mjs / backdrops.mjs, and 1-2 finished pictures as style anchors. Nothing builds up,
// so there is no conversation limit to hit, and every edit is held to the same style text.
//
//   GEMINI_API_KEY=... node tools/art/edit.mjs --id=hamish --change="make his beard bushier" [--refs=rory]
//        [--takes=2] [--model=gemini-3.1-flash-image] [--source=/path/to/picture.png] [--out=art-review]
//
// Writes <out>/<id>/<stamp>-take<n>.png and prints the paths. It never touches the game's art:
// once Brian picks a take, Claude imports it with tools/art/import.py or import_backdrop.py.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as chars from './characters.mjs';
import * as backs from './backdrops.mjs';
import * as texs from './textures.mjs';
import * as icons from './icons.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const args = Object.fromEntries(process.argv.slice(2).map(a => {
  const m = a.match(/^--([^=]+)=?(.*)$/s);
  return m ? [m[1], m[2]] : [a, ''];
}));

const id = (args.id || '').trim();
const change = (args.change || '').trim();
const takes = Math.min(4, Math.max(1, parseInt(args.takes || '2', 10) || 2));
const model = (args.model || 'gemini-3.1-flash-image').trim();
const size = (args.size || '').trim(); // 1K, 2K or 4K; empty = the model's default
const outDir = path.resolve(ROOT, args.out || 'art-review');
// tweak (default): change one thing, keep the house style. restyle: the change text is the whole brief
// (new art direction), so the house-style text is left out and no style anchor is sent unless asked for.
const mode = (args.mode || 'tweak').trim();
const key = process.env.GEMINI_API_KEY;

function fail(msg) { console.error(msg); process.exit(1); }
if (!id) fail('Missing --id (a character or backdrop id, e.g. hamish or glencoe-day).');
if (!change) fail('Missing --change (what to change, in plain words).');
if (!key && args['dry-run'] === undefined) fail('Missing GEMINI_API_KEY.');

const ch = chars.CHARACTERS.find(c => c.id === id);
const bd = backs.BACKDROPS.find(b => b.id === id);
const tx = texs.TEXTURES.find(t => t.id === id) || icons.ICONS.find(t => t.id === id);
const isIcon = !!icons.ICONS.find(t => t.id === id);
if (!ch && !bd && !tx) fail(`Unknown id "${id}". Characters: ${chars.CHARACTERS.map(c => c.id).join(', ')}. Backdrops: ${backs.BACKDROPS.map(b => b.id).join(', ')}.`);

const kind = ch ? 'character' : bd ? 'backdrop' : isIcon ? 'icon' : 'texture';
const brief = ch
  ? `${ch.desc} ${chars.STYLE} ${chars.BACKGROUNDS[ch.bg]}`
  : bd ? `${bd.desc} ${backs.STYLE} ${backs.FRAMING}` : isIcon ? `${tx.desc}. ${icons.STYLE}` : `${tx.desc} ${texs.STYLE}`;
const aspect = bd ? '9:16' : '1:1';

// make: a brand-new picture from the brief, with no picture to edit (textures, or redrawing from scratch).
const making = mode === 'make';
const srcPath = making ? null : args.source ? path.resolve(args.source)
  : path.join(ROOT, 'art-source', ch ? '' : 'story', `${id}.png`);
if (!making && !fs.existsSync(srcPath)) fail(`No picture to edit at ${srcPath}.`);

// Style anchors: finished character pictures. Rory is the house style; skip the picture being edited.
const refIds = (args.refs ?? (mode === 'restyle' ? '' : 'rory')).split(',').map(s => s.trim()).filter(Boolean).filter(r => r !== id).slice(0, 2);
// A ref is a character id (art-source/<id>.png) or a picture path such as anchors/ogre.png, read from
// --ref-root (the art-review branch in the workflow) so new-style anchors never have to live on main.
const refRoot = path.resolve(ROOT, args['ref-root'] || '.');
const refs = refIds.map(r => {
  const p = /[/.]/.test(r) ? path.resolve(refRoot, r) : path.join(ROOT, 'art-source', `${r}.png`);
  if (!fs.existsSync(p)) fail(`Style anchor "${r}" has no picture at ${p}.`);
  return p;
});

const mime = p => (/\.jpe?g$/i.test(p) ? 'image/jpeg' : /\.webp$/i.test(p) ? 'image/webp' : 'image/png');
const img = p => ({ inlineData: { mimeType: mime(p), data: fs.readFileSync(p).toString('base64') } });

const keep = kind === 'character'
  ? 'Keep everything else exactly the same: the same character, face, proportions, pose, colours, outfit, lighting, camera angle, framing and plain flat background.'
  : 'Keep everything else exactly the same: the same place, layout, colours, lighting, time of day, 9:16 framing, open middle ground and darker bottom quarter. Do not add any characters, creatures or text.';

const makeBrief = ch ? `${ch.desc} ${chars.BACKGROUNDS[ch.bg]}` : brief;
const prompt = making ? [
  'Make a new picture. Return the picture only.',
  change && change !== '-' ? change : '',
  makeBrief,
  refs.length ? 'The attached pictures are the target art style only: match their painted style, colours and finish, but do not copy what is in them.' : '',
].filter(Boolean).join('\n\n') : mode === 'restyle' ? [
  'Edit the FIRST attached picture. Return the edited picture only.',
  change,
  refs.length ? 'The other attached pictures are the target art style: match their 3D style, lighting and finish exactly, but do not copy their characters into this picture.' : '',
  `For reference, this is who is in the picture: ${ch ? ch.desc : bd ? bd.desc : tx.desc}`,
].filter(Boolean).join('\n\n') : [
  'Edit the FIRST attached picture. Return the edited picture only.',
  `Change only this: ${change}`,
  keep,
  refs.length ? 'The other attached pictures are style references only: match their finish, but do not copy them or their characters into this picture.' : '',
  `For reference, the original brief for this picture was: ${brief}`,
].filter(Boolean).join('\n\n');

if (args['dry-run'] !== undefined) {
  console.log(JSON.stringify({ id, kind, mode, model, size, aspect, source: srcPath, refs, takes, prompt }, null, 2));
  process.exit(0);
}

const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\..*/, '').replace('T', '-');
fs.mkdirSync(path.join(outDir, id), { recursive: true });

const body = {
  contents: [{ role: 'user', parts: [{ text: prompt }, ...(making ? [] : [img(srcPath)]), ...refs.map(img)] }],
  generationConfig: { responseModalities: ['IMAGE'], imageConfig: { aspectRatio: aspect, ...(size ? { imageSize: size } : {}) } },
};

async function oneTake(n) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify(body),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = json.error?.message || res.statusText;
      if ((res.status === 429 || res.status >= 500) && attempt < 3) {
        console.log(`take ${n}: ${res.status} ${msg} — retrying`);
        await new Promise(r => setTimeout(r, 8000 * attempt));
        continue;
      }
      throw new Error(`take ${n}: Gemini said ${res.status}: ${msg}`);
    }
    const part = json.candidates?.[0]?.content?.parts?.find(p => p.inlineData?.data);
    if (!part) {
      const why = json.candidates?.[0]?.finishReason || json.promptFeedback?.blockReason || 'no picture returned';
      if (attempt < 3) { console.log(`take ${n}: ${why} — retrying`); continue; }
      throw new Error(`take ${n}: ${why}`);
    }
    const file = path.join(outDir, id, `${stamp}-take${n}.png`);
    fs.writeFileSync(file, Buffer.from(part.inlineData.data, 'base64'));
    return path.relative(ROOT, file);
  }
}

const results = await Promise.allSettled(Array.from({ length: takes }, (_, i) => oneTake(i + 1)));
const made = results.filter(r => r.status === 'fulfilled').map(r => r.value);
results.filter(r => r.status === 'rejected').forEach(r => console.error(r.reason.message));
fs.writeFileSync(path.join(outDir, id, `${stamp}-request.json`),
  JSON.stringify({ id, kind, mode, change, model, size, refs: refIds, source: srcPath && path.relative(ROOT, srcPath), takes: made }, null, 2));
made.forEach(f => console.log(f));
if (!made.length) process.exit(1);
