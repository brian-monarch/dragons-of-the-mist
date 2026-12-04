// Writes docs/BACKDROP_GUIDE.md (and, with --html <path>, a phone-friendly copy page) from tools/art/backdrops.mjs.
// Run: node tools/art/build-backdrop-guide.mjs [--html out.html]
import { writeFileSync } from 'node:fs';
import { STYLE, FRAMING, GROUPS, BACKDROPS, promptFor } from './backdrops.mjs';
import { BACKDROP_MANIFEST } from '../../src/ui/backdrop-manifest.js';
// --todo: the copy page lists only the scenes that have no painted picture yet
const TODO = process.argv.includes('--todo');
const pageList = TODO ? BACKDROPS.filter(b => !BACKDROP_MANIFEST[b.id]) : BACKDROPS;

const md = [];
md.push(`# Story Backdrop Guide

_Generated from \`tools/art/backdrops.mjs\` by \`node tools/art/build-backdrop-guide.mjs\`. Edit that file, not this one._

## The look

The story reels play like a narrated picture book: each picture slowly pans and zooms while the painted characters fly, waddle or snore in **on top**. These backdrops are the scenery behind them, so they hold **no characters at all**.

- **Finish:** the same Pixar-short, soft-vinyl world as the character art: chunky rounded shapes, matte clay-like surfaces, soft haze in the distance. Warm and cozy, never gloomy.
- **Shape:** tall portrait 9:16, like a phone screen. Landmark in the upper half, open ground or water in the middle (where the characters stand), a simple, slightly darker bottom quarter (captions sit there).
- **Style anchor:** attach Rory's picture to every prompt. Each prompt says to match its look but leave him out.

## How a batch works

1. **Generate** in Gemini: paste one prompt per scene with Rory's picture attached. Do *Alba, golden age* first.
2. **Upload** the pictures to the project thread and say which is which (or keep the order below).
3. **Import** (Claude): \`python3 tools/art/import_backdrop.py <id>=<image> ...\` crops to 9:16, writes \`assets/story/<id>.webp\` and updates \`src/ui/backdrop-manifest.js\`.
4. The reels pick each picture up automatically. Scenes without a picture keep the drawn backdrop, so pictures can land a few at a time.

## Shared text (already inside every prompt)

> ${STYLE}
>
> ${FRAMING}

## Prompts
`);
for (const g of GROUPS) {
  md.push(`### ${g.n}. ${g.title}\n`);
  if (g.note) md.push(`_${g.note}_\n`);
  BACKDROPS.filter(b => b.group === g.n).forEach(b => {
    md.push(`**${b.name}** (\`${b.id}\`) · used in: ${b.used}\n\n\`\`\`text\n${promptFor(b)}\n\`\`\`\n`);
  });
}
writeFileSync(new URL('../../docs/BACKDROP_GUIDE.md', import.meta.url), md.join('\n'));

const i = process.argv.indexOf('--html');
if (i > 0) writeFileSync(process.argv[i + 1], html());

function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

function html() {
  const tint = id => /night/.test(id) ? '#36598f' : /dusk/.test(id) ? '#b9709a' : /deep/.test(id) ? '#1b6680' : /map/.test(id) ? '#b79b62' : /gold/.test(id) ? '#e8b64a' : '#5d8159';
  let n = 0;
  const groups = GROUPS.filter(g => pageList.some(b => b.group === g.n)).map(g => {
    const items = pageList.filter(b => b.group === g.n).map(b => {
      n++;
      return `<li class="char" id="c-${b.id}">
  <div class="head"><span class="num" style="--c:${tint(b.id)}">${n}</span><div class="who"><b>${esc(b.name)}</b><small>${esc(b.used)}</small></div>
  <button class="copy" data-id="${b.id}" aria-label="Copy the prompt for ${esc(b.name)}">Copy</button></div>
  <p class="desc">${esc(b.desc)}</p>
  <textarea readonly id="p-${b.id}" aria-label="Prompt">${esc(promptFor(b))}</textarea>
</li>`;
    }).join('\n');
    return `<section class="batch band"><h2>${g.n} · ${esc(g.title)}</h2>${g.note ? `<p class="note">${esc(g.note)}</p>` : ''}<ol class="list">${items}</ol></section>`;
  }).join('\n');
  return `<title>Story Backdrop Prompts</title>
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
<h1>${TODO ? 'Story backdrops still to make' : 'Story backdrop prompts'}</h1>
<p class="lede">One prompt per story scene for Gemini. These are the scenery behind the narrated story; the characters you already made stand on top, so the pictures have no characters in them.</p>
<div class="tokens"><span class="tok" style="--c:#e8b64a"><i></i>Golden</span><span class="tok" style="--c:#5d8159"><i></i>Day</span><span class="tok" style="--c:#b9709a"><i></i>Dusk</span><span class="tok" style="--c:#36598f"><i></i>Night</span><span class="tok" style="--c:#1b6680"><i></i>Underwater</span></div>
</div></header>
<div class="band">
<ol class="steps">
<li><b>Attach Rory</b><p>Attach Rory's picture to every prompt. It sets the look; each prompt tells Gemini to leave him out.</p></li>
${TODO ? `<li><b>Match the first batch</b><p>Also attach your Alba, golden age picture, so the new scenes match the prologue ones already in the game.</p></li>` : `<li><b>Golden age first</b><p>Do scene 1, Alba, golden age. Regenerate until it feels right, then do the rest.</p></li>`}
<li><b>Tall pictures</b><p>Each prompt asks for 9:16 portrait. If Gemini makes a square, ask it to make it tall like a phone screen.</p></li>
<li><b>Send them back</b><p>Download each one full size and upload to the thread, saying which scene. Claude does the rest.</p></li>
</ol>
</div>
${groups}
<div class="band"><div class="style"><b>What every prompt asks for</b><ul>
<li>The same soft-vinyl, Pixar-short world as the characters. Warm and cozy, never gloomy.</li>
<li>No characters, animals, dragons or text: the game adds the characters on top.</li>
<li>Tall 9:16. Landmark up top, open ground in the middle, a simple bottom quarter for the captions.</li>
</ul></div></div>
<footer class="band">${TODO ? `${pageList.length} scenes left; ${BACKDROPS.length - pageList.length} are already painted and in the game.` : `${BACKDROPS.length} scenes.`} The same prompts live in the game repo under docs/BACKDROP_GUIDE.md.</footer>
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
