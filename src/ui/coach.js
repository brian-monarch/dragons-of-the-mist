// The practice game's coach (Dec 11 2026): a big bouncing hand points at the one thing to tap next, a speech
// bubble says it in one sentence, and the narrator reads it. Taps anywhere else get a wiggle and "Tap where the
// big hand points!", never a buzzer. The board itself is src/engine/scenarios/tutorial.js (every throw is set ahead).
//
// Each step is worked out fresh from the game state every few frames (the first step not done yet), so the coach
// can't get lost: if something closes early, the step it belongs to simply comes back.
import { PRACTICE } from '../engine/index.js';
import { PRACTICE_SAY as S } from './script.js';
import { faceSVG } from './art.js';

const HAND = `<svg viewBox="0 0 64 80" aria-hidden="true"><g fill="#fffdf6" stroke="#2b3a2e" stroke-width="3.2" stroke-linejoin="round">
  <ellipse cx="13" cy="50" rx="7" ry="12" transform="rotate(-28 13 50)"/>
  <rect x="14" y="34" width="40" height="38" rx="15"/>
  <rect x="25" y="3" width="13" height="44" rx="6.5"/>
  <path d="M38 36 v-6 a6 6 0 0 1 12 0 v10" /></g>
  <path d="M27 46 h10 M38 44 h11" stroke="#2b3a2e" stroke-width="2.4" stroke-linecap="round"/></svg>`;

export function createCoach({ app, $, speak, sfx, onSkip }) {
  const root = document.createElement('div');
  root.id = 'coach'; root.className = 'coach'; root.hidden = true;
  root.innerHTML = `<div class="coach-hand" id="coach-hand">${HAND}</div>
    <div class="coach-bubble" id="coach-bubble"><span class="coach-face">${faceSVG('ember', '#e0703a') || ''}</span>
      <p id="coach-text"></p><button class="btn primary coach-ok" id="coach-ok" hidden>OK!</button>
      <button class="coach-skip" id="coach-skip">Skip</button></div>`;
  document.body.appendChild(root);
  const hand = root.querySelector('#coach-hand'), bub = root.querySelector('#coach-bubble');
  const txt = root.querySelector('#coach-text'), okBtn = root.querySelector('#coach-ok');

  let on = false, flags = {}, shown = null, said = null, tick = 0, raf = 0, oopsAt = 0, introDone = null;
  const isOpen = id => $(id) && $(id).classList.contains('show');
  const vis = id => $(id) && !$(id).hidden;

  // ------------------------------------------------------------ the script
  const ctx = () => {
    const st = app.state, k = st.heroes[0], g = st.heroes[1];
    const card = isOpen('scr-card'), choice = isOpen('scr-choice');
    const picker = choice && $('scr-choice').querySelector('.sheet').classList.contains('picker');
    const ready = !app.busy && !vis('banner') && !vis('dice') && !vis('treasure') && !isOpen('scr-menu') && !isOpen('scr-howto') && st.phase === 'hero';
    const alive = uid => st.foes.some(f => f.uid === uid && f.hp > 0);
    const foeAt = uid => { const f = st.foes.find(x => x.uid === uid); return f ? [f.x, f.y] : null; };
    return { st, k, g, card, choice, picker, ready, alive, foeAt, a0: st.active === 0, a1: st.active === 1 };
  };
  const u = n => app.state.practiceFoes[n];
  const STEPS = [
    { id: 'goal', say: S.goal, target: '#chip-goal', allow: '#chip-goal',
      done: () => flags.goal, when: c => c.ready && c.a0 && c.st.round === 1 && !c.card },
    { id: 'goalClose', say: S.goalClose, target: '#btn-card-close', allow: '#btn-card-close', top: true, mini: true,
      done: c => flags.goal && !c.card, when: c => c.card },
    { id: 'move', say: c => S.move(c.k.name), tile: () => PRACTICE.walkTo,
      done: c => c.k.moved || c.st.round > 1 || !c.a0, when: c => c.ready && c.a0 && c.k.stage === 'move' && !c.card },
    { id: 'attack1', say: S.attack1, tile: c => c.foeAt(u(0)), allow: '[data-act="attack"]',
      done: c => c.picker || !c.alive(u(0)), when: c => c.ready && c.a0 && c.k.stage === 'action' && !c.choice && !c.card },
    { id: 'throw1', say: S.throw1, target: '.pk-throw', allow: '.pk-throw, #pk-hand', top: true, mini: true,
      done: c => !c.alive(u(0)), when: c => c.picker },
    { id: 'stars', say: S.stars, target: '#chip-ember', info: true,
      done: () => flags.stars, when: c => c.ready && !c.card },
    { id: 'chest', say: c => S.chest(c.g.name), tile: () => PRACTICE.chest,
      done: c => !c.st.objects.some(o => o.type === 'treasure' && !o.gone), when: c => c.ready && c.a1 && c.g.stage === 'move' && !c.card },
    { id: 'done', say: S.done, target: '[data-act="end"]', allow: '[data-act="end"]',
      done: c => c.st.round > 1, when: c => c.ready && c.a1 && c.g.stage === 'action' && !c.card },
    { id: 'ouch', say: c => S.ouch(c.k.name), target: '#order [data-card="hero0"]', info: true,
      done: () => flags.ouch, when: c => c.ready && c.a0 && !c.card },
    { id: 'mist', say: S.mist, target: '#mist', info: true,
      done: () => flags.mist, when: c => c.ready && c.a0 && !c.card },
    { id: 'card', say: S.card, target: '[data-act="cards"]', allow: '[data-act="cards"]',
      done: c => c.st.cards.every(x => x.used) || (c.choice && !c.picker), when: c => c.ready && c.a0 && !c.choice && !c.card },
    { id: 'cardPick', say: S.cardPick, target: '.card-opt', allow: '.card-opt', top: true, mini: true,
      done: c => c.st.cards.every(x => x.used), when: c => c.choice && !c.picker },
    { id: 'attack2', say: S.attack2, tile: c => c.foeAt(u(1)), allow: '[data-act="attack"]',
      done: c => c.picker || !c.alive(u(1)), when: c => c.ready && c.a0 && !c.choice && !c.card },
    { id: 'throw2', say: S.throw2, target: '.pk-throw', allow: '.pk-throw, #pk-hand', top: true, mini: true,
      done: c => !c.alive(u(1)), when: c => c.picker },
    { id: 'gold', say: c => S.gold(c.g.name), tile: () => PRACTICE.finish,
      done: c => c.st.phase === 'over', when: c => c.ready && c.a1 && c.g.stage === 'move' && !c.card },
  ];

  function current() {
    if (!app.state || app.state.phase === 'over') return null;
    const c = ctx();
    if (c.card && shown && shown.id === 'goal') flags.goal = true; // the goal card opened
    const s = STEPS.find(x => !x.done(c));
    return s && s.when(c) ? { s, c } : null;
  }

  function update() {
    if (!on || introDone) return;
    const cur = current();
    if (!cur) { if (shown) hide(); return; }
    const { s, c } = cur;
    if (shown !== s) {
      shown = s;
      const line = typeof s.say === 'function' ? s.say(c) : s.say;
      txt.textContent = line;
      okBtn.hidden = !s.info;
      bub.classList.toggle('mini', !!s.mini); // over a sheet: a slim strip at the very top, so the sheet stays readable
      bub.hidden = false; hand.hidden = false;
      bub.classList.remove('pop'); void bub.offsetWidth; bub.classList.add('pop');
      if (said !== s.id) { said = s.id; speak(line); }
    }
    place(s, c);
  }
  function hide() { shown = null; bub.hidden = true; hand.hidden = true; }

  // where the hand points: a button or chip on screen, or a square on the board
  function pointOf(s, c) {
    if (s.tile) {
      const t = s.tile(c); if (!t) return null;
      const r = app.scene.canvas.getBoundingClientRect(), p = app.scene.screenOf(t[0], t[1]);
      return { x: r.left + p.x, y: r.top + p.y, board: true };
    }
    const el = document.querySelector(s.target);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    if (!r.width) return null;
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, h: r.height };
  }
  function place(s, c) {
    const p = pointOf(s, c);
    const H = window.innerHeight;
    if (!p) { hand.hidden = true; } else {
      hand.hidden = false;
      // The fingertip rests ~10 px off the target and pokes right onto it (css coachPoke). On the board the hand
      // comes in from the side, so it never hides the character standing on the square; buttons get it from above
      // (or from below, near the top of the screen).
      const W = window.innerWidth;
      const dir = p.board ? (p.x > W * 0.55 ? 'east' : 'west') : p.y < H * 0.42 ? 'up' : 'down';
      if (!hand.classList.contains(dir)) { const nudge = hand.classList.contains('nudge'); hand.className = `coach-hand ${dir}${nudge ? ' nudge' : ''}`; }
      const cx = dir === 'west' ? p.x + 42 : dir === 'east' ? p.x - 42 : p.x;
      const cy = dir === 'up' ? p.y + 42 : dir === 'down' ? p.y - 42 : p.y;
      hand.style.left = `${Math.round(cx - 28)}px`;
      hand.style.top = `${Math.round(cy - 35)}px`;
    }
    // the bubble sits away from what it points at
    const low = s.top ? false : p ? p.y < H * 0.42 : false;
    bub.classList.toggle('low', low);
    if (low) {
      const hb = $('hud-bottom'); const top = hb && !$('hud').hidden ? hb.getBoundingClientRect().top : H;
      bub.style.bottom = `${Math.max(12, Math.round(H - top + 10))}px`; bub.style.top = '';
    } else { bub.style.top = ''; bub.style.bottom = ''; }
  }

  function loop() {
    if (!on) return;
    if (introDone) { /* the hello card */ } else if (++tick % 6 === 0) update(); else if (shown && app.state) place(shown, ctx());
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
    if (!shown) {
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
    if (introDone) { const d = introDone; introDone = null; sfx.good(); okBtn.textContent = 'OK!'; bub.classList.remove('center'); hide(); d(); return; }
    if (!shown || !shown.info) return;
    sfx.good(); flags[shown.id] = true; hide(); update();
  };
  root.querySelector('#coach-skip').onclick = () => { sfx.tap(); onSkip(); };

  return {
    get on() { return on; },
    start() {
      on = true; flags = {}; shown = null; said = null; root.hidden = false; hide();
      cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
    },
    // the hello card, before the board starts
    intro() {
      return new Promise(res => {
        introDone = res;
        txt.textContent = S.hello; okBtn.hidden = false; okBtn.textContent = "Let's go!";
        bub.hidden = false; hand.hidden = true; bub.classList.add('center'); bub.classList.remove('low');
        bub.style.top = ''; bub.style.bottom = '';
        speak(S.hello);
      });
    },
    stop() { on = false; introDone = null; cancelAnimationFrame(raf); hide(); root.hidden = true; bub.classList.remove('center'); okBtn.textContent = 'OK!'; },
    // a tap on the board: the square to act on, or null (and a nudge) if it isn't the one the hand points at
    boardTap(cands) {
      if (!shown) return null;
      const t = shown.tile && shown.tile(ctx());
      const hit = t && cands.find(p => p && p.x === t[0] && p.y === t[1]);
      if (hit) return hit;
      oops();
      return null;
    },
    update,
    // for automated checks: the step showing and where the hand points
    get step() { return shown ? shown.id : null; },
    point() { return shown && app.state ? pointOf(shown, ctx()) : null; },
  };
}
