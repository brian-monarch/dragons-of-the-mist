// Paints the pictures in briefs.mjs with Gemini's image model, the same way as Dragons of the Mist:
// every picture is one fresh call with its brief, the shared style text and one to three finished pictures to match.
//
//   GEMINI_API_KEY=... node tools/art/paint/make.mjs --step=cast[,lands] --out=<folder> --refs=<folder> [--only=pip,tank] [--takes=2] [--max=40]
//
// --refs is the folder that holds the style pictures and the chosen takes (chosen/<id>.png), which later steps match.
// --max stops the run before it could make more pictures than that, so a run can never cost more than expected.
import fs from 'node:fs';
import path from 'node:path';
import { PICTURES, STYLES, MODEL } from './briefs.mjs';

const args = Object.fromEntries(process.argv.slice(2).map(a => { const m = a.match(/^--([^=]+)=?(.*)$/s); return m ? [m[1], m[2]] : [a, '']; }));
const dry = args['dry-run'] !== undefined, key = process.env.GEMINI_API_KEY;
if (!key && !dry) { console.error('Missing GEMINI_API_KEY.'); process.exit(1); }
const out = args.out || 'paint-out', refs = args.refs || out, only = (args.only || '').split(',').filter(Boolean), max = +(args.max || 40);
const list = PICTURES.filter(p => (!args.step || args.step.split(',').includes(p.step)) && (!only.length || only.includes(p.id)));
const jobs = list.flatMap(p => Array.from({ length: +(args.takes || p.takes || 2) }, (_, i) => [p, i + 1]));
if (!jobs.length) { console.error('Nothing to paint: check --step and --only.'); process.exit(1); }
if (jobs.length > max) { console.error(`${jobs.length} pictures is over the limit of ${max}.`); process.exit(1); }

const mime = f => (/\.jpe?g$/.test(f) ? 'image/jpeg' : /\.webp$/.test(f) ? 'image/webp' : 'image/png');
const image = f => { const p = path.resolve(refs, f); if (!fs.existsSync(p)) throw new Error(`no picture at ${p}`); return { inlineData: { mimeType: mime(p), data: fs.readFileSync(p).toString('base64') } }; };
const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15);

async function paint([p, n]) {
  const match = p.match || [];
  const text = [p.edit ? 'Edit the FIRST attached picture. Return the edited picture only.' : 'Make a new picture. Return the picture only.', p.brief, STYLES[p.style], p.note].filter(Boolean).join('\n\n');
  if (dry) { console.log(`--- ${p.id} take ${n}\n${text}\nmatch: ${[p.edit, ...match].filter(Boolean).join(', ')}`); return; }
  const body = { contents: [{ role: 'user', parts: [{ text }, ...(p.edit ? [image(p.edit)] : []), ...match.map(image)] }],
    generationConfig: { responseModalities: ['IMAGE'], imageConfig: { aspectRatio: p.aspect || '1:1', imageSize: p.size || '2K' } } };
  for (let go = 1; go <= 3; go++) {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': key }, body: JSON.stringify(body) });
    const json = await res.json().catch(() => ({}));
    const part = json.candidates?.[0]?.content?.parts?.find(q => q.inlineData?.data && !q.thought);
    if (part) {
      const file = path.join(out, p.id, `${stamp}-take${n}.png`);
      fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, Buffer.from(part.inlineData.data, 'base64'));
      return console.log('made', file);
    }
    const why = json.error?.message || json.candidates?.[0]?.finishReason || json.promptFeedback?.blockReason || res.statusText;
    if (go === 3 || (!res.ok && res.status !== 429 && res.status < 500)) throw new Error(`${p.id} take ${n}: ${res.status} ${why}`);
    await new Promise(r => setTimeout(r, 8000 * go));
  }
}

let bad = 0;
await Promise.all(Array.from({ length: +(args.parallel || 8) }, async () => { while (jobs.length) { const j = jobs.shift(); try { await paint(j); } catch (e) { bad++; console.log('FAILED', e.message); } } }));
process.exit(bad ? 1 : 0);
