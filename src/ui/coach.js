// The practice game's coach (Dec 11 2026, six beats after Brian's tutorial spec): a big bouncing hand points at the
// one thing to tap, a 3-6 word label sits beside it, and the narrator says one short line. Taps anywhere else get
// a wiggle and "Tap where the big hand points!", never a buzzer. Anything not needed yet is hidden (body classes
// below + css). The board is src/engine/scenarios/tutorial.js (every throw is set ahead, so it can't be failed).
//
//   1 Walk · 2 Bonk (tap the foe, Throw) · 3 Grown-up's turn (chest, Done) · 4 Mist creatures' turn (watch only)
//   5 Dragon Card (card, bonk, Throw) · 6 Finish (goals done, the square turns gold, walk onto it)
//
// Each step is worked out fresh from the game state every few frames (the first step not done yet), so the coach
// can't get lost: if something closes early, the step it belongs to simply comes back.
import { PRACTICE } from '../engine/index.js';
import { PRACTICE_SAY as S, PRACTICE_LABEL as L } from './script.js';
import { faceSVG } from './art.js';

// a storybook pointing hand: warm skin, brown ink outline, a green-and-gold cuff (Brian, Dec 11)
export const HAND = `<svg viewBox="0 0 64 84" aria-hidden="true">
  <defs>
    <linearGradient id="ch-skin" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe3c6"/><stop offset="1" stop-color="#f0b48a"/></linearGradient>
    <linearGradient id="ch-cuff" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a9a62"/><stop offset="1" stop-color="#3a6e45"/></linearGradient>
  </defs>
  <rect x="15" y="64" width="40" height="16" rx="5" fill="url(#ch-cuff)" stroke="#5a3a26" stroke-width="2.6"/>
  <path d="M17 70 H53 M17 75 H53" stroke="#e8b64a" stroke-width="1.8" opacity=".9"/>
  <path d="M22 47 V10 A6 6 0 0 1 34 10 V31 A5 5 0 0 1 44 32 V35 A4.6 4.6 0 0 1 53.2 36 V40 A4 4 0 0 1 61 41 V55 C61 63 56 67 48 67 H27 C21 67 17 64 15 59 L9 50 C6.5 46 10 41.5 14.5 43.5 L22 48 Z"
    fill="url(#ch-skin)" stroke="#5a3a26" stroke-width="2.8" stroke-linejoin="round"/>
  <path d="M34 31 V41 M44 33 V42 M53.2 37 V44" stroke="#9a6446" stroke-width="2" stroke-linecap="round"/>
  <path d="M15 45 Q19 50 22 52" fill="none" stroke="#9a6446" stroke-width="1.8" stroke-linecap="round"/>
  <rect x="25" y="6.5" width="6" height="7.5" rx="3" fill="#fff4ea" stroke="#c98d68" stroke-width="1.2"/>
  <path d="M25.5 18 V40" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".4"/>
  <path d="M40 60 Q50 61 56 55" fill="none" stroke="#d99a72" stroke-width="2" stroke-linecap="round" opacity=".8"/>
</svg>`;

export function createCoach({ app, $, speak, sfx, onSkip }) {
  const root = document.createElement('div');
  root.id = 'coach'; root.className = 'coach'; root.hidden = true;
  root.innerHTML = `<div class="coach-hand" id="coach-hand">${HAND}</div>
    <div class="coach-bubble" id="coach-bubble"><span class="coach-face">${faceSVG('ember', '#e0703a') || ''}</span>
      <p id="coach-text"></p><button class="btn primary big coach-ok" id="coach-ok" hidden>Let's go!</button></div>
    <button class="coach-skip" id="coach-skip">Skip</button>`;
  document.body.appendChild(root);
  const hand = root.querySelector('#coach-hand'), bub = root.querySelector('#coach-bubble');
  const txt = root.querySelector('#coach-text'), okBtn = root.querySelector('#coach-ok');

  let on = false, flags = {}, shown = null, said = null, tick = 0, raf = 0, oopsAt = 0, introDone = null, watching = null;
  const isOpen = id => $(id) && $(id).classList.contains('show');
  const vis = id => $(id) && !$(id).hidden;
  const wait = ms => new Promise(r => setTimeout(r, ms * (app.fast ?? 1)));
  const sayThen = (line, ms) => Promise.race([Promise.resolve(speak(line)).catch(() => {}), wait(ms)]);

  // ------------------------------------------------------------ the script
  const ctx = () => {
    const st = app.state, k = st.heroes[0], g = st.heroes[1];
    const card = isOpen('scr-card'), choice = isOpen('scr-choice');
    const picker = choice && $('scr-choice').querySelector('.sheet').classList.contains('picker');
    const ready = !app.busy && !vis('banner') && !vis('dice') && !vis('treasure') && !isOpen('scr-menu') && !isOpen('scr-howto') && !card && st.phase === 'hero';
    const alive = uid => st.foes.some(f => f.uid === uid && f.hp > 0);
    const foeAt = uid => { const f = st.foes.find(x => x.uid === uid); return f ? [f.x, f.y] : null; };
    return { st, k, g, picker, choice, ready, alive, foeAt, a0: st.active === 0, a1: st.active === 1 };
  };
  const u = n => app.state.practiceFoes[n];
  const STEPS = [
    // 1 Walk
    { id: 'move', say: c => S.move(c.k.name), tile: () => PRACTICE.walkTo,
      done: c => c.k.moved || c.st.round > 1 || !c.a0, when: c => c.ready && c.a0 && c.k.stage === 'move' },
    // 2 Bonk
    { id: 'attack1', tile: c => c.foeAt(u(0)), allow: '[data-act="attack"]',
      done: c => c.picker || !c.alive(u(0)), when: c => c.ready && c.a0 && c.k.stage === 'action' && !c.choice },
    { id: 'throw1', target: '.pk-throw', allow: '.pk-throw, #pk-hand',
      done: c => !c.alive(u(0)), when: c => c.picker },
    // 3 Grown-up's turn
    { id: 'chest', say: c => S.chest(c.g.name), tile: () => PRACTICE.chest,
      done: c => !c.st.objects.some(o => o.type === 'treasure' && !o.gone), when: c => c.ready && c.a1 && c.g.stage === 'move' },
    { id: 'done', target: '[data-act="end"]', allow: '[data-act="end"]',
      done: c => c.st.round > 1 || !!watching, when: c => c.ready && c.a1 && c.g.stage === 'action' },
    // 4 Mist creatures' turn: 'watch' is played by watchFoes() just before they go; then the bump, by itself
    { id: 'ouch', say: c => S.ouch(c.k.name), target: '#order [data-card="hero0"]', auto: 3200,
      done: () => flags.ouch, when: c => c.ready && c.a0 && c.st.round > 1 },
    // 5 Dragon Card
    { id: 'card', target: '[data-act="cards"]', allow: '[data-act="cards"]',
      done: c => c.st.cards.every(x => x.used), when: c => c.ready && c.a0 && !c.choice },
    { id: 'attack2', tile: c => c.foeAt(u(1)), allow: '[data-act="attack"]',
      done: c => c.picker || !c.alive(u(1)), when: c => c.ready && c.a0 && !c.choice },
    { id: 'throw2', target: '.pk-throw', allow: '.pk-throw, #pk-hand',
      done: c => !c.alive(u(1)), when: c => c.picker },
    // 6 Finish
    { id: 'gold', tile: () => PRACTICE.finish,
      done: c => c.st.phase === 'over', when: c => c.ready && c.a1 && c.g.stage === 'move' },
  ];
  const lineOf = (s, c) => typeof s.say === 'function' ? s.say(c) : s.say || S[s.id];

  function current() {
    if (!app.state || app.state.phase === 'over') return null;
    const c = ctx();
    const s = STEPS.find(x => !x.done(c));
    return s && s.when(c) ? { s, c } : null;
  }

  // What is on screen grows beat by beat: the goal chip once the first Mistwalker pops, the turn strip from the
  // Mist creatures' turn on. Spare buttons, the owl, Ember's meter and the element tokens never show here.
  function reveal() {
    const st = app.state; if (!st) return;
    const b = document.body.classList;
    b.toggle('pr-goal', !st.foes.some(f => f.uid === u(0) && f.hp > 0));
    b.toggle('pr-strip', !!watching || st.round > 1);
  }

  function update() {
    if (!on || introDone || watching) return;
    reveal();
    const cur = current();
    // only the button the hand points at shows in the action bar
    for (const el of document.querySelectorAll('.coach-want')) if (!cur || !cur.s.allow || !el.matches(cur.s.allow)) el.classList.remove('coach-want');
    if (cur && cur.s.allow) for (const el of document.querySelectorAll(cur.s.allow)) el.classList.add('coach-want');
    if (!cur) { if (shown) hide(); return; }
    const { s, c } = cur;
    if (shown !== s) {
      shown = s;
      show(L[s.id]);
      if (said !== s.id) {
        said = s.id;
        const line = lineOf(s, c);
        if (s.auto) Promise.all([sayThen(line, s.auto), wait(2400)]).then(() => wait(500)).then(() => { flags[s.id] = true; if (shown === s) hide(); update(); });
        else speak(line);
      }
    }
    place(s, c);
  }
  function show(label) {
    txt.textContent = label;
    bub.hidden = false; hand.hidden = false;
    bub.classList.remove('pop'); void bub.offsetWidth; bub.classList.add('pop');
  }
  function hide() { shown = null; bub.hidden = true; hand.hidden = true; }

  // where the hand points: a button or chip on screen, or a square on the board
  function pointOf(s, c) {
    const t = s.tile ? s.tile(c) : s.at;
    if (t) {
      const r = app.scene.canvas.getBoundingClientRect(), p = app.scene.screenOf(t[0], t[1]);
      return { x: r.left + p.x, y: r.top + p.y, board: true };
    }
    const el = s.target && document.querySelector(s.target);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    if (!r.width) return null;
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, h: r.height };
  }
  function place(s, c) {
    const p = pointOf(s, c);
    const H = window.innerHeight, W = window.innerWidth;
    if (!p) { hand.hidden = true; return; }
    hand.hidden = false;
    // The fingertip rests ~10 px off the target and pokes right onto it (css coachPoke). On the board the hand
    // comes in from the side, so it never hides the character standing on the square; buttons get it from above
    // (or from below, near the top of the screen).
    const dir = p.board ? (p.x > W * 0.55 ? 'east' : 'west') : p.y < H * 0.42 ? 'up' : 'down';
    if (!hand.classList.contains(dir)) { const nudge = hand.classList.contains('nudge'); hand.className = `coach-hand ${dir}${nudge ? ' nudge' : ''}`; }
    const cx = dir === 'west' ? p.x + 43 : dir === 'east' ? p.x - 43 : p.x;
    const cy = dir === 'up' ? p.y + 43 : dir === 'down' ? p.y - 43 : p.y;
    hand.style.left = `${Math.round(cx - 28)}px`;
    hand.style.top = `${Math.round(cy - 37)}px`;
    // the label is a small pill in one steady place (top middle), so it never covers the square in play;
    // over the dice sheet it moves right to the top edge
    bub.classList.toggle('over-sheet', !!(s.target && document.querySelector('#scr-choice.show')));
  }

  function loop() {
    if (!on) return;
    if (introDone) { /* the story card */ } else if (++tick % 6 === 0) update(); else if (shown && app.state) place(shown, ctx());
    raf = requestAnimationFrame(loop);
  }

  function oops() {
    hand.classList.remove('nudge'); void hand.offsetWidth; hand.classList.add('nudge');
    bub.classList.remove('wiggle'); void bub.offsetWidth; bub.classList.add('wiggle');
    sfx.nope();
    const now = Date.now();
    if (now - oopsAt > 2500) { oopsAt = now; speak(S.oops); }
  }

  // Taps on the game's buttons and cards: only the one the hand points at goes through.
  const GAME = '#hud, #scr-choice, #scr-card';
  function onClick(e) {
    if (!on || introDone) return;
    if (e.target.closest('#coach-skip, #coach-ok, #btn-menu, #treasure, #banner')) return;
    if (!e.target.closest(GAME)) return;
    if (!shown || watching) {
      // between steps (something is still moving): nothing in the game should take a tap yet
      if (e.target.closest('button')) { e.stopPropagation(); e.preventDefault(); }
      return;
    }
    if (shown.allow && e.target.closest(shown.allow)) return;
    e.stopPropagation(); e.preventDefault();
    if (e.target.closest('button') || e.target.closest('#scr-choice, #scr-card')) oops();
  }
  document.addEventListener('click', onClick, true);
  document.addEventListener('pointerdown', e => {
    // the dice can be swiped up: only on the throw step
    if (on && !introDone && e.target.closest('#pk-hand') && !(shown && shown.allow && /pk-hand/.test(shown.allow))) { e.stopPropagation(); }
  }, true);

  okBtn.onclick = () => {
    if (!introDone) return;
    const d = introDone; introDone = null; sfx.good();
    okBtn.hidden = true; bub.classList.remove('center'); hide(); d();
  };
  root.querySelector('#coach-skip').onclick = () => { sfx.tap(); onSkip(); };

  return {
    get on() { return on; },
    start() {
      on = true; flags = {}; shown = null; said = null; watching = null; root.hidden = false; hide();
      document.body.classList.add('practice');
      document.body.classList.remove('pr-goal', 'pr-strip');
      cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
    },
    // the story card, before the board starts
    intro() {
      return new Promise(res => {
        introDone = res;
        txt.textContent = L.hello; okBtn.hidden = false;
        bub.hidden = false; hand.hidden = true; bub.classList.add('center');
        bub.style.left = ''; bub.style.top = '';
        speak(S.hello);
      });
    },
    // Beat 4: before the Mist creatures go, the hand sits on the one that will walk and its footprints light up
    // and then walks along them, square by square, to show the way it will go
    async watchFoes(from, path = []) {
      if (!on || !from) return;
      watching = { id: 'watch', at: from };
      document.body.classList.add('pr-strip');
      shown = watching; show(L.watch); place(watching);
      const trace = (async () => {
        await wait(900);
        for (const t of path) { if (!watching) return; watching.at = t; place(watching); await wait(650); }
      })();
      await Promise.all([sayThen(S.watch, 3500), wait(2600), trace]);
      await wait(400);
      watching = null; hide();
    },
    stop() {
      on = false; introDone = null; watching = null; cancelAnimationFrame(raf); hide(); root.hidden = true;
      bub.classList.remove('center'); okBtn.hidden = true;
      document.body.classList.remove('practice', 'pr-goal', 'pr-strip');
    },
    // a tap on the board: the square to act on, or null (and a nudge) if it isn't the one the hand points at
    boardTap(cands) {
      if (!shown || watching) return null;
      const t = shown.tile && shown.tile(ctx());
      const hit = t && cands.find(p => p && p.x === t[0] && p.y === t[1]);
      if (hit) return hit;
      oops();
      return null;
    },
    // the one square that glows for a move in this beat
    moveTile() { const st = app.state; return st.active === 0 ? PRACTICE.walkTo : st.round > 1 ? PRACTICE.finish : PRACTICE.chest; },
    update,
    // for automated checks: the step showing and where the hand points
    get step() { return shown ? shown.id : null; },
    point() { return shown && app.state ? pointOf(shown, ctx()) : null; },
  };
}
