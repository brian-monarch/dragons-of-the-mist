// Writes docs/ART_GUIDE.md (and, with --html <path>, a phone-friendly copy page) from tools/art/characters.mjs.
// Run: node tools/art/build-guide.mjs [--html out.html]
import { writeFileSync } from 'node:fs';
import { STYLE, BACKGROUNDS, BATCHES, CHARACTERS, promptFor } from './characters.mjs';

const md = [];
md.push(`# Character Art Guide

_Generated from \`tools/art/characters.mjs\` by \`node tools/art/build-guide.mjs\`. Edit that file, not this one._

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
3. **Import** (Claude): \`python3 tools/art/import.py <id>=<image> ...\` cuts out the background, trims, writes \`assets/art/<id>.webp\` plus a card portrait, and updates \`src/ui/art-manifest.js\`.
4. The game picks the art up automatically. Any character without art keeps its old toy model, so batches can land one at a time.

## Editing a picture (no Gemini chat needed)

Long Gemini chats run out of room once a few pictures pile up. To change a finished picture, use the **Edit art** workflow instead (Actions → Edit art → Run workflow, or ask Claude to run it). Each run is one fresh call to Gemini's image model with the picture, the change you typed, its original brief from this guide and Rory as the style anchor, so it never hits a limit and always keeps the house style. It works for story backdrops too. Set **mode** to *restyle* when the change text is a whole new art direction rather than one fix.

- Takes land on the \`art-review\` branch, never in the game. Pick one and Claude imports it.
- Keep each change to one thing ("make his beard bushier"). To build on a take, run again with **source** set to that take's path.
- Needs the repo secret \`DRAGONS_IMAGE_GEMINI_API_KEY\` (a free key from Google AI Studio).

## Shared style text (already inside every prompt)

> ${STYLE}
>
> ${BACKGROUNDS.white}

## Prompts
`);
for (const b of BATCHES) {
  md.push(`### Batch ${b.n}: ${b.title}\n`);
  if (b.note) md.push(`_${b.note}_\n`);
  CHARACTERS.filter(c => c.batch === b.n).forEach(c => {
    md.push(`**${c.name}** (\`${c.id}\`)\n\n\`\`\`text\n${promptFor(c)}\n\`\`\`\n`);
  });
}
writeFileSync(new URL('../../docs/ART_GUIDE.md', import.meta.url), md.join('\n'));

const i = process.argv.indexOf('--html');
if (i > 0) writeFileSync(process.argv[i + 1], html());

function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

function html() {
  const swatch = { rory: '#d9643a', isla: '#2f9c8f', hamish: '#3f7d4e', morag: '#6a5acd', ember: '#e0703a', mistwalker: '#8fa3a6', snowwalker: '#dfe6ee', bogwalker: '#8aa07c', rattlebones: '#36598f', grumbleguts: '#6f7d3a', ogre: '#7d8a3a', mudge: '#d98a4a', fudge: '#d98a4a', sorcha: '#c8b4ff', villager: '#e2506b', guard: '#36598f', egg: '#f6ead0', bramble: '#5d8f57', thistle: '#8a6bb8', corrie: '#dfe6ee', frost: '#7cc3e6', puffer: '#2f5d3a', selkie: '#a9b7bf', granite: '#8f9888', ailsa: '#d9643a', stonewing: '#6f8a7a', ember_small: '#e0703a', ember_big: '#e0703a', bogroot: '#3f8f8a', gorm: '#a9cde6', snowtroll: '#eef3f7', tentacle: '#4b3f6b', nessie: '#3f8f8a', fergus: '#3f7d4e' };
  let n = 0;
  const batches = BATCHES.map(b => {
    const items = CHARACTERS.filter(c => c.batch === b.n).map(c => {
      n++;
      return `<li class="char" id="c-${c.id}">
  <div class="head"><span class="num" style="--c:${swatch[c.id] || '#8fb08a'}">${n}</span><div class="who"><b>${esc(c.name)}</b><small>${c.bg === 'dark' ? 'Dark background (pale character)' : 'White background'}</small></div>
  <button class="copy" data-id="${c.id}" aria-label="Copy the prompt for ${esc(c.name)}">Copy</button></div>
  <p class="desc">${esc(c.desc)}</p>
  <textarea readonly id="p-${c.id}" aria-label="Prompt">${esc(promptFor(c))}</textarea>
</li>`;
    }).join('\n');
    return `<section class="batch"><h2>Batch ${b.n} · ${esc(b.title)}</h2>${b.note ? `<p class="note">${esc(b.note)}</p>` : ''}<ol class="list">${items}</ol></section>`;
  }).join('\n');
  return `<title>Character Art Prompts</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Nunito:wght@500;700;900&display=swap" rel="stylesheet">
<style>
/* VOICE everyday, a working list Brian uses on his phone
   IDEA a storybook cast list: one card per character, prompt ready to copy
   PICTURE the four heroes as coloured tokens in the header, then the cast cards themselves
   COLOUR ghost white ground, sage ink, ember orange accent, heather support
   TYPE Nunito 900 display + Nunito text
   LAYOUT one column on a phone; two columns of cards from 900px */
:root{color-scheme:light dark;--bg:light-dark(#f7f8f4,#141a16);--card:light-dark(#ffffff,#1d2620);--ink:light-dark(#2c3a30,#e7efe8);--muted:light-dark(#5f6f64,#a6b5aa);--line:light-dark(rgba(52,80,58,.16),rgba(220,235,224,.14));--sage:light-dark(#dfe9dc,#24332a);--ember:#e0703a;--heather:light-dark(#6f55a3,#b9a6e6)}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}
body{background:var(--bg);color:var(--ink);font:16px/1.5 Nunito,ui-rounded,system-ui,sans-serif;overflow-x:clip;margin:0}
.band{padding-block:24px;padding-left:max(5vw,16px,env(safe-area-inset-left,0px));padding-right:max(5vw,16px,env(safe-area-inset-right,0px));max-width:1240px;margin:0 auto}
header.top{background:var(--sage);margin-top:calc(-1*env(safe-area-inset-top,0px));padding-top:calc(env(safe-area-inset-top,0px) + 28px)}
h1{font-weight:900;font-size:clamp(32px,7vw,48px);line-height:1.05;letter-spacing:-.02em;margin:0 0 10px}
.lede{margin:0;max-width:60ch;font-size:17px}
.tokens{display:flex;gap:10px;margin:18px 0 4px;flex-wrap:wrap}
.tok{display:flex;align-items:center;gap:8px;background:var(--card);border-radius:999px;padding:6px 14px 6px 6px;font-weight:700;border:1px solid var(--line)}
.tok i{width:30px;height:30px;border-radius:50%;background:var(--c);display:block}
.steps{display:grid;grid-template-columns:repeat(auto-fit,minmax(15em,1fr));gap:8px;margin:0;padding:0;list-style:none;counter-reset:s}
.steps li{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:10px 14px;counter-increment:s}
.steps li::before{content:counter(s);display:inline-grid;place-items:center;width:28px;height:28px;border-radius:50%;background:var(--ember);color:#fff;font-weight:900;margin-right:8px}
.steps b{font-size:17px}
.steps p{margin:6px 0 0;color:var(--muted)}
h2{font-weight:900;font-size:26px;line-height:1.1;margin:8px 0 4px}
.note{margin:0 0 12px;color:var(--heather);font-weight:700}
.list{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:minmax(0,1fr);gap:12px}
@media(min-width:900px){.list{grid-template-columns:repeat(2,minmax(0,1fr))}}
.char{background:var(--card);border:1px solid var(--line);border-radius:20px;padding:14px}
.head{display:flex;align-items:center;gap:12px}
.num{flex:none;width:44px;height:44px;border-radius:50%;background:var(--c);color:#fff;display:grid;place-items:center;font-weight:900;font-size:18px;text-shadow:0 1px 2px rgba(0,0,0,.35);box-shadow:inset 0 -4px 0 rgba(0,0,0,.12)}
.who{flex:1}
.who b{display:block;font-size:18px;line-height:1.2}
.who small{color:var(--muted);font-size:13px}
.copy{flex:none;min-width:84px;min-height:48px;border-radius:14px;border:0;background:var(--ember);color:#fff;font:900 16px Nunito,system-ui,sans-serif;cursor:pointer}
.copy:active{transform:scale(.96)}
.copy.done{background:#3f7d4e}
.desc{margin:10px 0 8px;font-size:15px}
textarea{width:100%;height:86px;resize:vertical;border:1px solid var(--line);border-radius:12px;background:var(--bg);color:var(--muted);font:13px/1.45 ui-monospace,Menlo,monospace;padding:8px 10px}
.style{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:14px 16px}
.style ul{margin:6px 0 0;padding-left:20px}
footer{color:var(--muted);font-size:14px}
</style>
<header class="top"><div class="band">
<h1>Character art prompts</h1>
<p class="lede">One prompt per character for Gemini. Tap Copy, paste into Gemini, save the picture, then send the batch back in the project thread.</p>
<div class="tokens"><span class="tok" style="--c:#d9643a"><i></i>Rory</span><span class="tok" style="--c:#2f9c8f"><i></i>Isla</span><span class="tok" style="--c:#3f7d4e"><i></i>Hamish</span><span class="tok" style="--c:#6a5acd"><i></i>Morag</span><span class="tok" style="--c:#e0703a"><i></i>Ember</span></div>
</div></header>
<div class="band">
<ol class="steps">
<li><b>Rory first</b><p>Paste prompt 1. Regenerate until he looks right. He sets the style for everyone.</p></li>
<li><b>Attach Rory</b><p>For every later prompt, attach Rory's picture too. Each prompt already asks Gemini to match it.</p></li>
<li><b>Send them back</b><p>Download each picture full size and upload the batch to the thread in this order. Claude does the rest.</p></li>
</ol>
</div>
${batches.replace(/<section class="batch">/g, '<section class="batch band">')}
<div class="band"><div class="style"><b>What every prompt asks for</b><ul>
<li>Soft-vinyl toy look, Pixar-short feel, chunky and huggable, never scary.</li>
<li>Full body, facing us, turned slightly to our right. Square picture, nothing cropped.</li>
<li>Soft light from the upper left. Plain flat background, no floor or shadow, so the cutout is clean.</li>
</ul></div></div>
<footer class="band">${CHARACTERS.length} characters. The same prompts live in the game repo under docs/ART_GUIDE.md.</footer>
<script>{
const copy = async (id, btn) => {
  const t = document.getElementById('p-' + id);
  let ok = false;
  try { await navigator.clipboard.writeText(t.value); ok = true; } catch (e) {}
  if (!ok) { try { t.focus(); t.select(); t.setSelectionRange(0, t.value.length); ok = document.execCommand('copy'); } catch (e) {} }
  btn.textContent = ok ? 'Copied' : 'Select';
  btn.classList.toggle('done', ok);
  if (!ok) { t.focus(); t.select(); }
  setTimeout(() => { btn.textContent = 'Copy'; btn.classList.remove('done'); }, 1800);
};
document.addEventListener('click', e => { const b = e.target.closest('.copy'); if (b) copy(b.dataset.id, b); });
}</script>
`;
}
