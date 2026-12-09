// The story reel player: full-screen, narrated storybook "video".
// Each panel slowly pans across a painted backdrop while characters slide, fly or snore in,
// the narrator reads the caption (words light up as they are spoken), then it moves on by itself.
// Tap = next picture · tap the left edge = back · ⏸ = pause · Skip = jump to the end.
import { backdropSVG } from './storyart.js';
import { artURL, hasArt } from './art.js';
import { ART_MANIFEST } from './art-manifest.js';
import { ICON } from './icons.js';
import { speak, stop as stopVoice, voiceOn, preload } from './narrator.js';
import { sfx, startTheme, stopTheme, unlockAudio, stopDrone, startMusic, musicWanted } from './audio.js';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function root() {
  let r = $('reel');
  if (r) return r;
  r = document.createElement('section');
  r.id = 'reel'; r.className = 'reel'; r.hidden = true;
  r.innerHTML = `
    <div class="reel-fill" id="reel-fill" aria-hidden="true"></div>
    <div class="reel-stage" id="reel-stage"></div>
    <div class="reel-top">
      <div class="reel-bars" id="reel-bars"></div>
      <div class="reel-ctl">
        <button class="reel-btn" id="reel-pause" aria-label="Pause">❚❚</button>
        <button class="reel-btn wide" id="reel-skip">Skip ⏭</button>
      </div>
    </div>
    <div class="reel-cap" id="reel-cap">
      <p class="reel-kicker" id="reel-kicker"></p>
      <p class="reel-text" id="reel-text"></p>
      <button class="btn big primary reel-go" id="reel-go" hidden>Let's go!</button>
      <p class="reel-hint" id="reel-hint">Tap the picture to go on</p>
    </div>`;
  document.body.appendChild(r);
  return r;
}

// Cast members live in the picture's own coordinates (x, y, h = % of the painted backdrop, y = where the feet touch),
// so they stay on the ground they were placed on at any screen size and move with the camera.
// Grounded characters get a soft contact shadow; wade (0..1) hides that much of the feet in water, snow or grass.
function castHTML(c, i) {
  if (!hasArt(c.art)) return '';
  const air = c.anim === 'fly';
  const style = `left:${c.x}%;top:${c.y}%;height:${c.h}%;--d:${(c.delay || 0) + 0.2}s;--i:${i}${c.wade ? `;--wade:${c.wade}` : ''}`;
  const z = c.anim === 'sleep' ? `<span class="zzz" style="--d:${(c.delay || 0) + 0.8}s">z<b>z</b><i>z</i></span>` : '';
  const cls = `rc a-${c.anim || 'pop'}${c.wade ? ' wade' : ''}${air ? ' air' : ''}${c.shine ? ' shine' : ''}`;
  const m = ART_MANIFEST[c.art];
  // from: a misty picture that melts away into this one (a Mist victim turning back into their true self)
  const from = c.from && hasArt(c.from) ? `<img src="${artURL(c.from)}" alt="" class="rc-from ${c.flip ? 'flip' : ''}" draggable="false"><i class="rc-burst"></i>` : '';
  return `<div class="${cls}${from ? ' morph' : ''}" style="${style}" data-x="${c.x}" data-h="${c.h}" data-ar="${(m.w / m.h).toFixed(3)}">${air || c.shine ? '' : '<i class="rc-sh"></i>'}${c.shine ? '<i class="rc-shine"></i>' : ''}${from}<img src="${artURL(c.art)}" alt="" class="${c.flip ? 'flip' : ''}${from ? ' rc-to' : ''}" draggable="false">${z}</div>`;
}

function fxHTML(fx = [], glow = [50, 60]) {
  let s = '';
  if (fx.includes('sparkle')) for (let i = 0; i < 14; i++) s += `<span class="fx-spark" style="left:${(i * 37) % 96 + 2}%;top:${(i * 53) % 70 + 6}%;--d:${(i * 0.37) % 2.4}s">✦</span>`;
  if (fx.includes('hearts')) for (let i = 0; i < 8; i++) s += `<span class="fx-heart" style="left:${12 + i * 11}%;--d:${i * 0.4}s">${ICON.heart}</span>`;
  if (fx.includes('fire')) s += `<div class="fx-fire" style="--gx:${glow[0]}%;--gy:${glow[1]}%"></div>`;
  if (fx.includes('pearl')) s += '<div class="fx-pearl"></div>';
  if (fx.includes('flash')) s += '<div class="fx-flash"></div>';
  if (fx.includes('rays')) s += '<div class="fx-rays"></div>';
  if (fx.includes('gloom')) for (let i = 0; i < 10; i++) s += `<span class="fx-gloom" style="left:${18 + (i * 41) % 64}%;top:${30 + (i * 23) % 40}%;--d:${(i * 0.17).toFixed(2)}s;--dx:${(i % 2 ? 1 : -1) * (120 + i * 30)}px"></span>`;
  if (fx.includes('goldwave')) s += '<div class="fx-goldwave"></div>';
  if (fx.includes('confetti')) for (let i = 0; i < 30; i++) s += `<span class="fx-conf" style="left:${(i * 29) % 100}%;--d:${(i * 0.13) % 2}s;background:${['#e0703a', '#e8b64a', '#8a6bb8', '#4f86a8', '#5d8159', '#e2506b'][i % 6]}"></span>`;
  return s;
}

function questHTML(q) {
  if (!q) return '';
  return `<div class="reel-quest"><p class="rq-kicker">Your quest</p><h2>${esc(q.title)}</h2><ol>${q.steps.map(s => `<li><span class="rq-ico">${ICON[s.icon] || ICON.star}</span>${esc(s.text)}</li>`).join('')}</ol></div>`;
}

function panelHTML(p) {
  const grey = p.grey || 0, mist = p.mist || 0;
  const style = `--grey:${p.roll ? 0 : grey};--grey-to:${grey};--mist:${p.roll ? 0 : mist};--mist-to:${mist}`;
  return `<div class="rp cam-${p.cam || 'in'} t-${p.bg === 'deep' ? 'deep' : p.time || 'day'} ${p.roll ? 'roll' : ''}" style="${style}">
    <div class="rp-paint"><div class="rp-bg"><div class="rp-world">${backdropSVG(p.bg, p.time)}${(p.cast || []).map(castHTML).join('')}</div></div>
      <div class="rp-frame">${fxHTML(p.fx, p.glow)}${questHTML(p.quest)}</div></div>
    <div class="rp-mist m1"></div><div class="rp-mist m2"></div><div class="rp-mist m3"></div>
    ${p.title ? `<h1 class="rp-title">${esc(p.title)}</h1>` : ''}
  </div>`;
}

// words wrapped in spans so they can light up as the narrator reads them
function captionHTML(text) {
  let idx = 0;
  return text.split(/(\s+)/).map(w => {
    const start = idx; idx += w.length;
    return /\s/.test(w) || !w ? w : `<span data-c="${start}">${esc(w)}</span>`;
  }).join('');
}

const estMs = text => 1400 + text.length * 62;

// The painted picture is 9:16. Size its "world" box like object-fit: cover (anchored 40% from the top),
// so cast positions given in picture % land on the same painted spot at any screen size.
function layoutWorld(panel) {
  const bg = panel.querySelector('.rp-bg'), w = panel.querySelector('.rp-world');
  if (!bg || !w) return;
  const W = bg.offsetWidth, H = bg.offsetHeight;
  const ww = Math.max(W, H * 9 / 16), wh = Math.max(H, W * 16 / 9);
  const left = (W - ww) / 2;
  Object.assign(w.style, { width: `${ww}px`, height: `${wh}px`, left: `${left}px`, top: `${(H - wh) * 0.4}px` });
  // Keep every character fully on screen on narrow phones, even at the end of the slow camera move
  // (zoom up to 1.1 plus a small pan): nudge it sideways only as far as needed.
  const half = (W / 1.12) / 2 / 1.1 - W * 0.04, lo = W / 2 - half, hi = W / 2 + half;
  for (const rc of w.querySelectorAll('.rc')) {
    const cw = (+rc.dataset.h / 100) * wh * +rc.dataset.ar;
    let cx = left + (+rc.dataset.x / 100) * ww;
    if (cw >= hi - lo) cx = W / 2;
    else cx = Math.min(hi - cw / 2, Math.max(lo + cw / 2, cx));
    rc.style.left = `${cx - left}px`;
  }
}
addEventListener('resize', () => document.querySelectorAll('#reel-stage .rp').forEach(layoutWorld));

// play(panels) → Promise that resolves when the reel ends (finished or skipped)
export function playReel(panels, { mood = 'warm', calm = false } = {}) {
  const r = root();
  const stage = $('reel-stage');
  let i = -1, token = 0, paused = false, wordTimer = null, advTimer = null, roared = false;
  unlockAudio(); stopDrone();
  // recorded music if it loads (and Music is on); the old synth harp only if the recording can't load
  if (musicWanted()) startMusic(mood === 'misty' ? 'misty' : 'story', () => startTheme(mood));
  r.hidden = false; r.classList.toggle('calm', calm);
  $('reel-bars').innerHTML = panels.map(() => '<span><i></i></span>').join('');
  return new Promise(resolve => {
    const bars = [...$('reel-bars').children];
    const clearTimers = () => { clearInterval(wordTimer); clearTimeout(advTimer); wordTimer = advTimer = null; };
    const finish = () => {
      token++; clearTimers(); stopVoice(); stopTheme();
      r.classList.add('out');
      setTimeout(() => { r.hidden = true; r.classList.remove('out'); stage.innerHTML = ''; resolve(); }, 350);
      r.onclick = null;
    };
    const narrate = () => {
      const p = panels[i], my = ++token;
      const words = [...$('reel-text').querySelectorAll('span[data-c]')];
      const light = ci => { for (const w of words) w.classList.toggle('lit', +w.dataset.c <= ci); };
      words.forEach(w => w.classList.remove('lit'));
      const dur = estMs(p.text);
      const bar = bars[i].firstElementChild;
      bar.style.transition = 'none'; bar.style.width = '0%'; void bar.offsetWidth;
      bar.style.transition = `width ${dur}ms linear`; bar.style.width = '100%';
      // timed highlight until (and unless) the voice reports real word boundaries
      let real = false, t0 = performance.now();
      wordTimer = setInterval(() => { if (!real) light(((performance.now() - t0) / (dur - 1200)) * p.text.length); }, 120);
      if (panels[i + 1]) preload(panels[i + 1].text, panels[i + 1].voice);
      speak(p.text, { ...(p.voice ? { voice: p.voice } : { rate: 0.92, pitch: 1.04 }), minMs: voiceOn() ? Math.min(dur, 2500) : dur, onWord: ci => { real = true; light(ci); } }).then(() => {
        if (my !== token || paused) return;
        clearInterval(wordTimer); light(1e9);
        bar.style.transition = 'width .3s'; bar.style.width = '100%';
        if (p.final || p.roar) { $('reel-go').hidden = false; $('reel-hint').hidden = true; return; }
        advTimer = setTimeout(() => { if (my === token && !paused) go(i + 1); }, voiceOn() ? 900 : 600);
      });
    };
    const go = n => {
      if (n >= panels.length) return finish();
      if (n < 0) n = 0;
      clearTimers(); stopVoice();
      i = n;
      bars.forEach((b, k) => { b.firstElementChild.style.transition = 'none'; b.firstElementChild.style.width = k < i ? '100%' : '0%'; });
      const p = panels[i];
      const old = stage.firstElementChild;
      stage.insertAdjacentHTML('beforeend', panelHTML(p));
      const el = stage.lastElementChild;
      layoutWorld(el);
      // wide screens show the tall story page in the middle; the sides get a soft, blurred copy of the same picture
      const img = el.querySelector('.rp-img');
      $('reel-fill').style.backgroundImage = img ? `url("${img.src}")` : 'none';
      el.style.setProperty('--dur', `${estMs(p.text) + 1500}ms`);
      requestAnimationFrame(() => el.classList.add('in'));
      if (old) { old.classList.add('leaving'); setTimeout(() => old.remove(), 700); }
      $('reel-kicker').textContent = p.kicker || '';
      $('reel-text').innerHTML = captionHTML(p.text);
      $('reel-go').hidden = true; $('reel-go').textContent = p.roar ? 'ROAR!' : p.final || "Let's go!";
      $('reel-go').classList.toggle('roar', !!p.roar);
      $('reel-hint').hidden = !!(p.final || p.roar);
      if (p.fx?.includes('boom')) sfx.boom();
      else if (p.roll) sfx.mist();
      else if (p.fx?.includes('sparkle')) sfx.spark();
      if (!paused) narrate();
    };
    const setPaused = on => {
      paused = on;
      r.classList.toggle('paused', on);
      $('reel-pause').innerHTML = on ? '▶' : '❚❚';
      $('reel-pause').setAttribute('aria-label', on ? 'Play' : 'Pause');
      if (on) { token++; clearTimers(); stopVoice(); const b = bars[i].firstElementChild; b.style.width = getComputedStyle(b).width; b.style.transition = 'none'; }
      else narrate();
    };
    r.onclick = e => {
      if (e.target.closest('#reel-skip')) { sfx.tap(); return finish(); }
      if (e.target.closest('#reel-pause')) { sfx.tap(); return setPaused(!paused); }
      if (e.target.closest('#reel-go') && panels[i].roar) {
        // the young hero's big moment: Ember's ROAR shakes the whole picture, then the story goes on
        if (roared) return;
        roared = true; $('reel-go').hidden = true;
        sfx.boom(); if (sfx.roar) sfx.roar();
        const el = stage.lastElementChild; el.classList.add('roaring');
        const w = document.createElement('div'); w.className = 'roar-word'; w.textContent = 'ROAR!'; el.appendChild(w);
        const my = token;
        setTimeout(() => { roared = false; if (my === token) go(i + 1); }, 1900);
        return;
      }
      if (e.target.closest('#reel-go')) { sfx.good(); return finish(); }
      if (e.target.closest('.reel-top')) return;
      if ((panels[i].final || panels[i].roar) && !e.target.closest('#reel-go')) { if (paused) setPaused(false); return; }
      sfx.tap();
      if (paused) { paused = false; r.classList.remove('paused'); $('reel-pause').innerHTML = '❚❚'; }
      go(e.clientX < window.innerWidth * 0.22 ? i - 1 : i + 1);
    };
    go(0);
  });
}
