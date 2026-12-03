// App controller: screens, input, event playback. Rules live in src/engine.
import { createGame, apply, clone, options, activeHero, partnerOf, teamUpStatus, canHighFive, goalOf, scenarioDef,
  SCENARIOS, HEROES, POWERS, LUCK_LABEL, TEAMUPS, coordName, DIR_WORDS, chooseAction, reachable, key, COLS, ROWS, dist } from '../engine/index.js';
import { BoardScene } from './scene.js';
import { ICON, heroFace } from './icons.js';
import { sfx, unlockAudio, setSound, startDrone, stopDrone } from './audio.js';
import { speak, setVoice, stop as stopVoice } from './narrator.js';
import { loadSave, writeSave } from './save.js';
import { initSync, signIn, syncStatus } from './sync.js';

export const VERSION = '0.1.0 · Scenario 1 preview';
const $ = id => document.getElementById(id);
const PROLOGUE = [
  'Long ago, the dragons of Scotland kept the land warm with their fire. They slept in castles, flew over the glens and played in the lochs.',
  'But one grey morning, a mist rolled out of Loch Ness. Wherever it went, the dragons yawned, curled up and fell fast asleep. Then the Mistwalkers came, groaning "Mmmisty..."',
  'High on Edinburgh Castle, one last dragon egg is wobbling. A blank map is glowing beside it. Heroes, the dragons need you. Will you go together?',
];

const app = {
  save: null, scene: null, state: null, undo: null, busy: false, mode: null, armed: null,
  seed: 0, scenarioId: 1, tapsOnHero: [0, 0],
};
window.__dotm = app; // handy for debugging and automated checks
window.__dotmAct = a => act(a);

// ---------------------------------------------------------------- screens
function show(id) {
  for (const s of document.querySelectorAll('.screen')) if (!s.classList.contains('dim')) s.classList.remove('show');
  if (id) $(id).classList.add('show');
}
function overlay(id, on) { $(id).classList.toggle('show', on); }

async function boot() {
  app.save = loadSave();
  applySettings();
  try {
    app.scene = new BoardScene($('board'));
  } catch (e) {
    $('scr-loading').innerHTML = '<p>Sorry! This device could not start 3D graphics. Try a newer browser.</p>';
    return;
  }
  app.scene.calm = app.save.settings.calm;
  titleBoard();
  $('btn-menu').innerHTML = ICON.menu;
  $('version-line').textContent = 'Version ' + VERSION;
  wireUI();
  initSync(app).then(updateSignin).catch(() => {});
  show('scr-title');
  updateTitle();
}

function titleBoard() {
  // a pretty idle board behind the title: Scenario 1 layout with both heroes
  const st = createGame({ scenario: SCENARIOS[1], heroes: [{ id: 'rory' }, { id: 'hamish' }], seed: 1 });
  st.heroes[0].x = 2; st.heroes[0].y = 3; st.heroes[1].x = 4; st.heroes[1].y = 3;
  app.scene.setMargins(60, 60);
  app.scene.build(st);
}

function updateTitle() {
  const s = app.save;
  $('btn-continue').hidden = !(s.heroes && s.progress && Object.keys(s.progress.done || {}).length + (s.run ? 1 : 0) > 0);
}

function updateSignin() {
  const st = syncStatus();
  $('btn-signin').hidden = !st.available || st.signedIn;
  $('signin-status').textContent = st.signedIn ? `Saving to ${st.email}` : st.available ? 'Playing as guest. Progress saves on this device.' : '';
}

function applySettings() {
  const st = app.save.settings;
  setSound(st.sound); setVoice(st.voice);
  document.body.classList.toggle('calm', st.calm);
  $('set-sound').checked = st.sound; $('set-voice').checked = st.voice; $('set-calm').checked = st.calm;
}

// ---------------------------------------------------------------- hero creation
const createState = { step: 0, picks: [null, null] };
function startCreate() {
  createState.step = 0;
  createState.picks = [
    app.save.heroes?.[0] || { id: 'rory', name: 'Rory', cloak: HEROES.rory.cloaks[0] },
    app.save.heroes?.[1] || { id: 'hamish', name: 'Hamish', cloak: HEROES.hamish.cloaks[0] },
  ];
  renderCreate();
  show('scr-create');
}
function renderCreate() {
  const step = createState.step, pick = createState.picks[step];
  $('create-step').textContent = step === 0 ? 'Player 1 · the young hero' : 'Player 2 · the grown-up hero';
  $('create-title').textContent = step === 0 ? 'Pick your hero!' : 'Pick your hero, grown-up!';
  const roles = step === 0 ? ['rory', 'isla'] : ['hamish', 'morag'];
  $('role-row').innerHTML = roles.map(id => {
    const d = HEROES[id];
    return `<button class="role ${pick.id === id ? 'sel' : ''}" data-role="${id}"><div class="face">${heroFace(d.cloaks[0])}</div><b>${d.names[0]}</b><small>${d.role}</small></button>`;
  }).join('');
  const d = HEROES[pick.id];
  $('role-blurb').textContent = d.blurb;
  $('name-row').innerHTML = d.names.map(n => `<button class="chip ${pick.name === n ? 'sel' : ''}" data-name="${n}">${n}</button>`).join('');
  $('name-custom').value = d.names.includes(pick.name) ? '' : pick.name;
  $('cloak-row').innerHTML = d.cloaks.map(c => `<button class="swatch ${pick.cloak === c ? 'sel' : ''}" data-cloak="${c}" style="background:${c}" aria-label="cloak colour"></button>`).join('');
  $('btn-create-next').textContent = step === 0 ? 'Next' : 'Begin!';
  // show the chosen hero on the board
  previewHeroes();
}
function previewHeroes() {
  const st = createGame({ scenario: SCENARIOS[1], heroes: createState.picks.map(p => ({ id: p.id, cloak: p.cloak })), seed: 1 });
  st.heroes[0].x = 2; st.heroes[0].y = 3; st.heroes[1].x = 4; st.heroes[1].y = 3;
  app.scene.build(st);
  const o = app.scene.heroObjs[createState.step];
  app.scene.hop(o, 1, 0.4);
}
function wireCreate() {
  $('role-row').addEventListener('click', e => {
    const b = e.target.closest('[data-role]'); if (!b) return;
    sfx.tap();
    const id = b.dataset.role, d = HEROES[id];
    createState.picks[createState.step] = { id, name: d.names[0], cloak: d.cloaks[0] };
    renderCreate();
  });
  $('name-row').addEventListener('click', e => {
    const b = e.target.closest('[data-name]'); if (!b) return;
    sfx.tap(); createState.picks[createState.step].name = b.dataset.name; renderCreate();
  });
  $('name-custom').addEventListener('input', e => {
    const v = e.target.value.replace(/[^\p{L}\p{N} '\-]/gu, '').slice(0, 12).trim();
    if (v) { createState.picks[createState.step].name = v; for (const c of document.querySelectorAll('#name-row .chip')) c.classList.remove('sel'); }
  });
  $('cloak-row').addEventListener('click', e => {
    const b = e.target.closest('[data-cloak]'); if (!b) return;
    sfx.tap(); createState.picks[createState.step].cloak = b.dataset.cloak; renderCreate();
  });
  $('btn-create-next').addEventListener('click', () => {
    sfx.good();
    if (createState.step === 0) { createState.step = 1; renderCreate(); return; }
    app.save.heroes = createState.picks.map(p => ({ ...p }));
    app.save.progress = { done: {}, ember: 'egg', worldMist: 0, stickers: [], medals: {}, flags: {} };
    app.save.run = null;
    persist();
    storySequence('Prologue', 'The Mist Rises', PROLOGUE, () => startScenario(1));
  });
  $('btn-create-back').addEventListener('click', () => {
    sfx.tap();
    if (createState.step === 1) { createState.step = 0; renderCreate(); } else { titleBoard(); show('scr-title'); }
  });
}

// ---------------------------------------------------------------- story cards
function storySequence(kicker, title, paras, done) {
  let i = 0;
  const next = () => {
    if (i >= paras.length) { stopVoice(); show(null); done(); return; }
    $('story-kicker').textContent = kicker;
    $('story-title').textContent = title;
    $('story-text').innerHTML = `<p>${paras[i]}</p>`;
    $('btn-story-next').textContent = i === paras.length - 1 ? "Let's go!" : 'Next';
    speak(paras[i]);
    i++;
  };
  $('btn-story-next').onclick = () => { sfx.tap(); next(); };
  show('scr-story');
  next();
}

// ---------------------------------------------------------------- scenario lifecycle
function startScenario(id, { helper = false } = {}) {
  const sc = SCENARIOS[id];
  const p = app.save.progress;
  app.scenarioId = id;
  app.seed = (Date.now() & 0xffffff) ^ 0x5eed;
  const campaign = {
    ember: p.ember, cards: p.cards || [], helper, sparks: 0,
    mistStart: p.mistyNext ? 1 : 0, flags: p.flags || {}, upgrades: p.upgrades || {}, unicorn: !!p.unicorn,
  };
  app.state = createGame({ scenario: sc, heroes: app.save.heroes, seed: app.seed, campaign });
  app.helper = helper;
  app.scene.setMargins(158, 176);
  app.scene.build(app.state);
  storySequence(`Scenario ${sc.id} · ${sc.place}`, sc.name, [sc.arrive], () => beginPlay());
}

async function beginPlay() {
  show(null);
  $('hud').hidden = false;
  unlockAudio(); startDrone();
  app.busy = true;
  renderHUD();
  await playEvents(app.state.introEvents || []);
  app.busy = false;
  afterEvents();
}

function persist() { writeSave(app.save); }

// ---------------------------------------------------------------- HUD
function renderHUD() {
  const st = app.state;
  // courage
  let hearts = '';
  for (let i = 0; i < st.maxCourage; i++) hearts += ICON.heart.replace('<svg', `<svg class="${i < st.courage ? '' : 'lost'}"`);
  $('courage').innerHTML = hearts;
  // mist clock
  const sc = scenarioDef(st);
  let pips = '<span class="label">Mist</span>';
  for (let i = 1; i <= 8; i++) {
    const cls = ['pip', i <= st.mist ? 'on' : '', i === (sc.twistAt || 4) ? 'twist' : '', i === 6 ? 'full' : '', i === 8 ? 'end' : ''].join(' ');
    pips += `<span class="${cls}"></span>`;
  }
  $('mist').innerHTML = pips;
  // goals
  $('goals').innerHTML = goalOf(st).map(g => `<div class="goal ${g.done ? 'done' : ''}">${ICON[g.icon] || ''}<span>${g.text}</span></div>`).join('');
  // quest
  if (st.phase === 'quest') {
    $('quest').hidden = false;
    $('quest-text').textContent = st.quest.prompts[st.quest.progress || 0];
    $('quest').querySelector('.compass-rose').innerHTML = ICON.compass;
  } else $('quest').hidden = true;
  renderActions();
}

function renderActions() {
  const st = app.state;
  const bar = $('actions'), chip = $('turn-chip');
  if (st.phase !== 'hero' || app.busy) {
    bar.innerHTML = ''; chip.innerHTML = st.phase === 'quest' ? '<span>Map Quest! Tap the board.</span>' : '';
    return;
  }
  const h = activeHero(st), o = options(st);
  chip.innerHTML = `<span class="dot" style="background:${h.cloak}"></span><span>${h.name}'s turn</span>` +
    `<span class="steps">${h.acted ? '' : h.steps + ' step' + (h.steps === 1 ? '' : 's') + ' left'}</span>` +
    `<button class="icon-btn" id="btn-hint" aria-label="Hint" style="margin-left:6px">${ICON.owl}</button>` +
    (app.undo && !h.acted && h.moved ? `<button class="icon-btn" id="btn-undo" aria-label="Undo">${ICON.undo}</button>` : '');
  const btns = [];
  for (const p of o.powers) {
    const def = POWERS[p.power];
    btns.push(`<button class="act hot ${app.armed === p.power ? 'armed' : ''}" data-power="${p.power}" ${p.ok ? '' : 'data-why="' + esc(p.why) + '"'} ${p.ok ? '' : 'style="opacity:.45"'}>${ICON[def.icon] || ICON.star}<span>${def.name}</span></button>`);
  }
  const tu = o.teamup;
  if (tu.t) btns.push(`<button class="act team ${app.armed === 'teamup' ? 'armed' : ''}" data-act="teamup" ${tu.ok ? '' : 'data-why="' + esc(tu.why) + '" style="opacity:.45"'}>${ICON.star}<span>${tu.t.name}</span></button>`);
  btns.push(`<button class="act" data-act="highfive" ${o.highfive ? '' : 'data-why="Stand next to your friend for a High Five!" style="opacity:.45"'}>${ICON.hand}<span>High Five</span></button>`);
  btns.push(`<button class="act" data-act="huddle" ${h.acted ? 'disabled' : ''}>${ICON.hug}<span>Huddle +2</span></button>`);
  btns.push(`<button class="act go" data-act="end">${ICON.check}<span>Done</span></button>`);
  bar.innerHTML = btns.join('');
  // board marks
  app.scene.clearMarks();
  if (!h.acted) {
    if (app.mode === 'dir') app.scene.markArrows(h.x, h.y, ['N', 'E', 'S', 'W'].filter(d => inBoard(h.x, h.y, d)));
    else if (app.mode === 'target') app.scene.markTiles(o.attacks.map(u => { const f = st.foes.find(x => x.uid === u); return [f.x, f.y]; }), 'target');
    else if (app.mode === 'tile') app.scene.markTiles(app.tileChoices, 'target');
    else {
      app.scene.markTiles(o.moves.map(m => [m.x, m.y]), 'move');
      app.scene.markTiles(o.attacks.map(u => { const f = st.foes.find(x => x.uid === u); return [f.x, f.y]; }), 'attack');
    }
  }
}
function inBoard(x, y, d) { const D = { N: [0, 1], S: [0, -1], E: [1, 0], W: [-1, 0] }[d]; const nx = x + D[0], ny = y + D[1]; return nx >= 0 && ny >= 0 && nx < COLS && ny < ROWS; }
function esc(s) { return String(s || '').replace(/"/g, '&quot;'); }

// ---------------------------------------------------------------- input
function wireUI() {
  $('btn-new').onclick = () => { unlockAudio(); sfx.good(); startCreate(); };
  $('btn-continue').onclick = () => { unlockAudio(); sfx.good(); continueCampaign(); };
  $('btn-settings-title').onclick = () => { sfx.tap(); overlay('scr-menu', true); };
  $('btn-signin').onclick = () => signIn();
  wireCreate();
  $('board').addEventListener('pointerup', onBoardTap);
  $('actions').addEventListener('click', onAction);
  $('turn-chip').addEventListener('click', e => {
    if (e.target.closest('#btn-undo')) doUndo();
    if (e.target.closest('#btn-hint')) doHint();
  });
  $('btn-menu').onclick = () => { sfx.tap(); overlay('scr-menu', true); };
  $('btn-menu-close').onclick = () => { sfx.tap(); overlay('scr-menu', false); };
  $('btn-menu-restart').onclick = () => { overlay('scr-menu', false); if (app.state) { $('hud').hidden = true; startScenario(app.scenarioId); } };
  $('btn-menu-title').onclick = () => { overlay('scr-menu', false); $('hud').hidden = true; stopDrone(); stopVoice(); titleBoard(); show('scr-title'); updateTitle(); };
  for (const [id, k] of [['set-sound', 'sound'], ['set-voice', 'voice'], ['set-calm', 'calm']]) {
    $(id).onchange = e => { app.save.settings[k] = e.target.checked; applySettings(); app.scene.calm = app.save.settings.calm; persist(); };
  }
  $('banner').addEventListener('click', () => { if (app.bannerDone) app.bannerDone(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stopVoice(); });
}

function onBoardTap(e) {
  unlockAudio();
  const st = app.state;
  if (!st || app.busy || $('hud').hidden) return;
  const p = app.scene.pick(e.clientX, e.clientY);
  if (!p) return;
  if (st.phase === 'quest') return act({ t: 'quest', x: p.x, y: p.y });
  if (st.phase !== 'hero') return;
  const h = activeHero(st);
  // victory-dance easter egg handled elsewhere; here: normal play
  if (app.mode === 'dir') {
    const d = dirFrom(h.x, h.y, p.x, p.y);
    if (!d) { cancelArm(); return; }
    const a = app.armed === 'teamup' ? { t: 'teamup', dir: d } : { t: 'power', power: app.armed, dir: d };
    cancelArm(true);
    return act(a);
  }
  if (app.mode === 'target') {
    const f = st.foes.find(x => x.hp > 0 && x.x === p.x && x.y === p.y);
    if (f) { const pw = app.armed; cancelArm(true); return act({ t: 'power', power: pw, uid: f.uid }); }
    cancelArm(); return;
  }
  if (app.mode === 'tile') {
    if (app.tileChoices.some(([x, y]) => x === p.x && y === p.y)) { const pw = app.armed; cancelArm(true); return act(pw === 'teamup' ? { t: 'teamup', x: p.x, y: p.y } : { t: 'power', power: pw, x: p.x, y: p.y, who: h.slot }); }
    cancelArm(); return;
  }
  const o = options(st);
  const f = st.foes.find(x => x.hp > 0 && x.x === p.x && x.y === p.y);
  if (f && o.attacks.includes(f.uid)) return act({ t: 'attack', uid: f.uid });
  if (o.moves.some(m => m.x === p.x && m.y === p.y)) return act({ t: 'move', x: p.x, y: p.y });
  // gentle feedback
  if (f) toastHint(h.acted ? 'You already did your action. Tap Done!' : 'Walk next to the Mistwalker first, then tap it!');
  else if (p.x === h.x && p.y === h.y) toastHint(`That's you, ${h.name}! Tap a glowing circle to walk.`);
  else if (!h.acted) toastHint('Too far! Tap one of the glowing circles.');
}

function dirFrom(hx, hy, x, y) {
  const dx = x - hx, dy = y - hy;
  if (dx === 0 && dy === 0) return null;
  if (Math.abs(dx) >= Math.abs(dy)) return dx > 0 ? 'E' : 'W';
  return dy > 0 ? 'N' : 'S';
}

function cancelArm(silent) { app.mode = null; app.armed = null; if (!silent) sfx.tap(); renderActions(); }

function onAction(e) {
  const b = e.target.closest('button'); if (!b || app.busy) return;
  unlockAudio();
  const st = app.state, h = activeHero(st);
  if (b.dataset.why) { b.classList.remove('wiggle'); void b.offsetWidth; b.classList.add('wiggle'); toastHint(b.dataset.why); sfx.nope(); return; }
  if (b.dataset.power) {
    const pw = b.dataset.power, def = POWERS[pw];
    if (app.armed === pw) return cancelArm();
    if (def.needsDir) { app.mode = 'dir'; app.armed = pw; toastHint(`${def.help} Tap an arrow!`); sfx.tap(); return renderActions(); }
    if (def.needsTarget) { app.mode = 'target'; app.armed = pw; toastHint('Tap a foe next to you!'); sfx.tap(); return renderActions(); }
    if (def.needsTile) {
      app.mode = 'tile'; app.armed = pw;
      app.tileChoices = [];
      for (let x = 0; x < COLS; x++) for (let y = 0; y < ROWS; y++) if (dist(h.x, h.y, x, y) <= 5 && dist(h.x, h.y, x, y) > 0) app.tileChoices.push([x, y]);
      toastHint('Tap where Sorcha should gallop to!'); return renderActions();
    }
    return act({ t: 'power', power: pw });
  }
  const a = b.dataset.act;
  if (a === 'teamup') {
    const tu = teamUpStatus(st);
    if (app.armed === 'teamup') return cancelArm();
    if (tu.t.needsDir) { app.mode = 'dir'; app.armed = 'teamup'; toastHint(`${tu.t.help} Tap an arrow!`); sfx.tap(); return renderActions(); }
    if (tu.t.needsTile) {
      app.mode = 'tile'; app.armed = 'teamup';
      const mor = st.heroes.find(x => x.id === 'morag');
      app.tileChoices = [];
      for (let x = 0; x < COLS; x++) for (let y = 0; y < ROWS; y++) if (dist(mor.x, mor.y, x, y) <= 6 && dist(mor.x, mor.y, x, y) > 1) app.tileChoices.push([x, y]);
      toastHint('Tap where to leap together!'); return renderActions();
    }
    return act({ t: 'teamup' });
  }
  if (a === 'highfive') return act({ t: 'highfive' });
  if (a === 'huddle') return act({ t: 'huddle' });
  if (a === 'end') return act({ t: 'end' });
}

function doUndo() {
  if (!app.undo || app.busy) return;
  sfx.tap();
  app.state = app.undo; app.undo = null;
  app.scene.sync(app.state);
  app.state.heroes.forEach((h, i) => app.scene.heroObjs[i].position.copy(app.scene.w(h.x, h.y)));
  renderHUD();
}

function doHint() {
  const st = app.state;
  const a = chooseAction(clone(st), { bot: { s: 99 }, mistake: 0 });
  sfx.tap();
  if (!a) return;
  const h = activeHero(st);
  const msgs = {
    move: () => { app.scene.clearMarks(); app.scene.markTiles([[a.x, a.y]], 'hint'); return `Hoo hoo! Try walking to ${coordName(a.x, a.y)}.`; },
    attack: () => 'Hoo! Bonk that foe next to you!',
    power: () => `Hoo! Try ${POWERS[a.power].name}${a.dir ? ' to the ' + DIR_WORDS[a.dir] : ''}!`,
    teamup: () => `Hoo hoo! Team-Up time! ${teamUpStatus(st).t.name}!`,
    huddle: () => 'Hoo... maybe Huddle to get Courage back.',
    highfive: () => 'Hoo! High Five your friend!',
    use: () => 'Hoo! Use the thing next to you!',
    end: () => `Hoo. Nothing more to do, ${h.name}. Tap Done!`,
    card: () => 'Hoo! Play a Dragon Card!',
  };
  toastHint((msgs[a.t] || (() => 'Hoo?'))());
}

// ---------------------------------------------------------------- acting
async function act(a) {
  const st = app.state;
  if (app.busy) return;
  const h = st.phase === 'hero' ? activeHero(st) : null;
  // snapshot for undo at the start of a hero's turn (before their first move)
  if (a.t === 'move' && h && !h.moved) app.undo = clone(st);
  if (a.t !== 'move') app.undo = (a.t === 'highfive') ? app.undo : null;
  const ev = apply(st, a);
  if (!ev.length) { sfx.nope(); return; }
  app.busy = true; app.mode = null; app.armed = null;
  renderActions();
  await playEvents(ev);
  app.busy = false;
  afterEvents();
}

function afterEvents() {
  const st = app.state;
  app.scene.sync(st);
  renderHUD();
  if (st.phase === 'choice') return showChoice();
  if (st.phase === 'over') return showOutcome();
  if (st.phase === 'quest') {
    app.scene.clearMarks();
    const q = st.quest;
    if (q.progress === 0 && q.from) app.scene.markTiles([q.from], 'quest');
    speak(q.prompts[q.progress || 0]);
  }
}

function showChoice() {
  const c = app.state.choice;
  $('choice-prompt').textContent = c.prompt;
  $('choice-options').innerHTML = c.options.map(o => `<button class="opt" data-opt="${o.id}"><b>${o.label}</b><span>${o.help}</span></button>`).join('');
  overlay('scr-choice', true);
  speak(c.prompt);
  $('choice-options').onclick = e => {
    const b = e.target.closest('[data-opt]'); if (!b) return;
    sfx.good(); overlay('scr-choice', false);
    act({ t: 'choose', option: b.dataset.opt });
  };
}

// ---------------------------------------------------------------- event playback
async function playEvents(evs) {
  const sc = app.scene, st = app.state;
  for (const e of evs) {
    switch (e.e) {
      case 'say': {
        await bubble(e.text, e.who !== 'narrator');
        break;
      }
      case 'turn': {
        const h = st.heroes[e.hero];
        app.undo = null;
        if (e.hero === 0 && e.round > 1) await banner(`Round ${e.round}`, `${h.name} goes first`, h.cloak, 900);
        else if (e.hero === 1) await banner(`${h.name}'s turn!`, 'Pass the phone if you need to', h.cloak, 900);
        else await banner(`${h.name}'s turn!`, 'Walk, then do one thing', h.cloak, 900);
        sfx.turn();
        break;
      }
      case 'skipturn': await bubble(`${st.heroes[e.hero].name} is busy waking the guards!`); break;
      case 'move': {
        const o = sc.heroObjs[e.hero];
        sfx.step();
        await sc.walk(o, e.path, e.slide ? 0.12 : 0.17);
        break;
      }
      case 'eggfound': sfx.good(); break;
      case 'pickup': {
        sfx.good();
        const o = sc.objObjs.get(e.id);
        if (o) { o.userData.dying = true; await sc.tween(0.4, k => { o.position.y = k * 1.5; o.scale.setScalar(1 - k); }); sc.ents.remove(o); sc.objObjs.delete(e.id); }
        confetti(30);
        break;
      }
      case 'attack': {
        const o = sc.heroObjs[e.hero];
        const f = st.foes.find(x => x.uid === e.uid) || { x: 0, y: 0 };
        await luckCard(e.card);
        const fo = sc.foeObjs.get(e.uid);
        await sc.lunge(o, fo ? Math.round(fo.position.x + 3) : f.x, fo ? Math.round(-fo.position.z + 4) : f.y);
        break;
      }
      case 'foehit': {
        const fo = sc.foeObjs.get(e.uid);
        sfx.hit();
        if (fo) {
          const gx = Math.round(fo.position.x + (COLS - 1) / 2), gy = Math.round(-fo.position.z + (ROWS - 1) / 2);
          sc.floatText(gx, gy, '-' + e.dmg, '#e0703a');
          await sc.squash(fo);
        }
        break;
      }
      case 'whoops': sfx.whoops(); break;
      case 'pop': { sfx.pop(); await sc.popFoe(e.uid, e.uid); bubbleQuick('Thank you!'); break; }
      case 'defeat': { sfx.pop(); await sc.removeFoe(e.uid); break; }
      case 'firepuff': {
        sfx.fire();
        const h = st.heroes[e.hero];
        await sc.fireLine(h.x, h.y, e.tiles);
        break;
      }
      case 'compass': { await bubble(`${DIR_WORDS[e.dir]}!`, false, 700); break; }
      case 'caber': { sfx.hit(); sc.shakeCam(0.2); break; }
      case 'shove': {
        const fo = sc.foeObjs.get(e.uid);
        if (fo) { const from = fo.position.clone(), to = sc.w(e.x, e.y); await sc.tween(0.15, k => fo.position.lerpVectors(from, to, k)); }
        break;
      }
      case 'rune': case 'unicorn': sfx.heal(); break;
      case 'heal': {
        sfx.heal();
        for (const h of st.heroes) sc.floatText(h.x, h.y, '+' + e.amount, '#e2506b', 1.3);
        renderCourage(); await sc.wait(0.35);
        break;
      }
      case 'huddle': await bubble('Group hug! +2 Courage', false, 700); break;
      case 'highfive': {
        sfx.highfive(); confetti(18);
        for (const o of sc.heroObjs) sc.hop(o, 1, 0.35);
        await bubble('High Five! +1 Courage', false, 700);
        break;
      }
      case 'teamup': {
        sfx.teamup(); sc.shakeCam(0.3); confetti(40);
        await banner((Object.values(TEAMUPS).find(t => t.id === e.id) || {}).name || 'Team-Up!', 'Stronger Together!', '#e8b64a', 900);
        if (e.tiles) { const ham = st.heroes.find(h => h.id === 'hamish'); await sc.fireLine(e.from ? e.from[0] : ham.x, e.from ? e.from[1] : ham.y, e.tiles, '#ff6a2a'); }
        if (e.to) for (const [slot, x, y] of e.to) await sc.arc(sc.heroObjs[slot], x, y, 2.2, 0.6);
        break;
      }
      case 'foephase': app.scene.clearMarks(); $('actions').innerHTML = ''; $('turn-chip').innerHTML = '<span>The Mist creatures move...</span>'; await sc.wait(0.2); break;
      case 'foemove': {
        const fo = sc.foeObjs.get(e.uid);
        if (fo) await sc.walk(fo, e.path, 0.22);
        break;
      }
      case 'foeattack': {
        const fo = sc.foeObjs.get(e.uid), h = st.heroes[e.hero];
        if (fo) { sfx.groan(); await sc.lunge(fo, h.x, h.y); }
        break;
      }
      case 'hurt': {
        sfx.hurt(); sc.shakeCam(0.12);
        const h = st.heroes[e.hero];
        sc.floatText(h.x, h.y, '-' + e.amount + ' ♥', '#e2506b');
        await sc.squash(sc.heroObjs[e.hero]);
        renderCourage(Math.max(0, e.courage));
        break;
      }
      case 'block': {
        sfx.block();
        const h = st.heroes[e.hero];
        sc.floatText(h.x, h.y, e.by === 'shieldwall' ? 'BLOCKED!' : 'SHIELD!', '#5d8159');
        await sc.wait(0.3);
        break;
      }
      case 'tired': { await banner('Too tired!', 'Huddle up... the Mist creeps closer', '#8d96a0', 1300); renderCourage(e.courage); break; }
      case 'mist': {
        if (e.to > e.from) sfx.mist();
        renderMist(e.to); sc.setMistLevel(e.to);
        $('mist').classList.remove('pulse'); void $('mist').offsetWidth; $('mist').classList.add('pulse');
        await sc.wait(0.35);
        break;
      }
      case 'spawn': {
        app.scene.sync(st);
        const fo = sc.foeObjs.get(e.uid);
        if (fo) { fo.scale.setScalar(0.01); await sc.tween(0.35, k => fo.scale.setScalar(k)); }
        if (e.type === 'rattlebones') sfx.kazoo(); else sfx.groan();
        break;
      }
      case 'twist': { await banner('Twist!', 'The Mist Clock hit 4...', '#8a6bb8', 1100, 'twist'); break; }
      case 'boom': { sfx.boom(); sc.shakeCam(0.6); flash(); await sc.wait(0.4); break; }
      case 'mapflies': {
        app.scene.sync(st);
        const ob = st.objects.find(o => o.type === 'livingmap' && !o.gone);
        const o = ob && sc.objObjs.get(ob.id);
        if (o) { const h = st.heroes[0]; o.position.copy(sc.w(h.x, h.y)); await sc.arc(o, e.x, e.y, 3.5, 1.2); }
        break;
      }
      case 'hatchtick': { const egg = [...sc.objObjs.values()][0]; sfx.tap(); await sc.wait(0.2); break; }
      case 'hatch': {
        sfx.hatch(); confetti(60); sc.shakeCam(0.15);
        const ob = st.objects.find(o => o.type === 'egg');
        const o = ob && sc.objObjs.get(ob.id);
        if (o) { o.userData.dying = true; await sc.tween(0.5, k => { o.scale.setScalar(1 + k * 0.4); o.rotation.y = k * 6; }); sc.ents.remove(o); sc.objObjs.delete(ob.id); }
        sc.puff(e.x, e.y, ['#e0703a', '#ffc35a', '#ffffff']);
        sc.attachEmber(st);
        await banner('Ember hatched!', 'A baby dragon joins your team!', '#e0703a', 1600);
        break;
      }
      case 'guardblock': sfx.block(); break;
      case 'questok': {
        sfx.good();
        app.scene.clearMarks();
        app.scene.markTiles([[e.x, e.y]], 'quest');
        app.scene.floatText(e.x, e.y, '✓', '#5d8159', 0.8);
        if (e.step < e.of) { renderHUD(); app.scene.markTiles([[e.x, e.y]], 'quest'); speak(st.quest.prompts[e.step]); }
        await sc.wait(0.4);
        break;
      }
      case 'questmiss': {
        sfx.nope();
        $('quest').classList.remove('wiggle'); void $('quest').offsetWidth; $('quest').classList.add('wiggle');
        app.scene.floatText(e.x, e.y, '?', '#8a6bb8', 0.8);
        toastHint(e.hint);
        break;
      }
      case 'chose': break;
      case 'outcome': {
        if (e.result === 'retreat') sfx.retreat(); else sfx.victory();
        break;
      }
      default: break;
    }
  }
}

function renderCourage(n) {
  const st = app.state; const c = n ?? st.courage;
  const svgs = $('courage').querySelectorAll('svg');
  svgs.forEach((s, i) => { s.classList.toggle('lost', i >= c); });
}
function renderMist(n) {
  $('mist').querySelectorAll('.pip').forEach((p, i) => p.classList.toggle('on', i < n));
}

let bubbleTimer = null;
function bubble(text, foe = false, ms = null) {
  return new Promise(res => {
    const b = $('bubble');
    $('bubble-text').textContent = text;
    b.classList.toggle('foe', foe);
    b.hidden = false; b.style.animation = 'none'; void b.offsetWidth; b.style.animation = '';
    const p = speak(text);
    const wait = ms ?? Math.min(4200, 900 + text.length * 38);
    let done = false;
    const fin = () => { if (done) return; done = true; clearTimeout(bubbleTimer); bubbleTimer = setTimeout(() => { b.hidden = true; }, 1600); res(); };
    setTimeout(fin, wait);
    b.onclick = fin;
  });
}
function bubbleQuick(text) { const b = $('bubble'); $('bubble-text').textContent = text; b.classList.remove('foe'); b.hidden = false; clearTimeout(bubbleTimer); bubbleTimer = setTimeout(() => { b.hidden = true; }, 1100); }
function toastHint(text) { bubbleQuick(text); clearTimeout(bubbleTimer); bubbleTimer = setTimeout(() => { $('bubble').hidden = true; }, 2600); speak(text); }

function banner(title, sub, color, ms = 1000, cls = '') {
  return new Promise(res => {
    const b = $('banner');
    b.className = 'banner ' + cls;
    $('banner-inner').innerHTML = `<h2><span class="swatch-dot" style="background:${color}"></span>${title}</h2>${sub ? `<p>${sub}</p>` : ''}`;
    b.hidden = false;
    let done = false;
    const fin = () => { if (done) return; done = true; b.hidden = true; app.bannerDone = null; res(); };
    app.bannerDone = fin;
    setTimeout(fin, ms);
  });
}

async function luckCard(card) {
  const label = LUCK_LABEL[card];
  if (card === 'x2') { sfx.spark(); confetti(25); }
  if (card === 'miss') sfx.whoops();
  await bubble(card === 'x2' ? 'DRAGON SPARK! Double damage!' : card === 'miss' ? 'Whoops! A miss!' : `Luck card: ${label}`, false, card === 'x2' || card === 'miss' ? 900 : 500);
}

function flash() {
  if (app.save.settings.calm) return;
  const f = document.createElement('div');
  f.style.cssText = 'position:fixed;inset:0;background:#fff;z-index:80;pointer-events:none;transition:opacity .5s';
  document.body.appendChild(f);
  requestAnimationFrame(() => { f.style.opacity = '0'; setTimeout(() => f.remove(), 600); });
}

function confetti(n = 40) {
  if (app.save.settings.calm) n = Math.min(n, 10);
  const box = $('confetti');
  const colors = ['#e2506b', '#e8b64a', '#4f86a8', '#8fb08a', '#8a6bb8', '#e0703a'];
  for (let i = 0; i < n; i++) {
    const c = document.createElement('i');
    c.style.left = Math.random() * 100 + 'vw';
    c.style.background = colors[i % colors.length];
    c.style.setProperty('--dx', (Math.random() * 120 - 60) + 'px');
    c.style.setProperty('--rot', (Math.random() * 720) + 'deg');
    c.style.animationDuration = (1.4 + Math.random() * 1.4) + 's';
    c.style.animationDelay = (Math.random() * 0.3) + 's';
    box.appendChild(c);
    setTimeout(() => c.remove(), 3400);
  }
}

// ---------------------------------------------------------------- outcome
const STICKERS = {
  1: { id: 's1-egg', name: 'Egg-cellent!', icon: 'egg' },
};

async function showOutcome() {
  const st = app.state, sc = scenarioDef(st), r = st.outcome.result;
  const p = app.save.progress;
  $('hud').hidden = true;
  stopDrone();
  app.scene.clearMarks();
  if (r === 'retreat') {
    $('outcome-badge').innerHTML = ICON.campfire;
    $('outcome-title').textContent = 'Great try!';
    $('outcome-text').textContent = 'The Mist was too thick this time, so the heroes went back to camp. Every sleeping dragon gives you a spark. Try again with a helper token!';
    $('outcome-stickers').innerHTML = `<div class="sticker">${ICON.dragon}</div>`;
    $('btn-outcome-replay').hidden = true;
    $('btn-outcome-next').textContent = 'Try again!';
    $('btn-outcome-next').onclick = () => { sfx.good(); overlay('scr-outcome', false); startScenario(sc.id, { helper: true }); };
    p.worldMist = Math.min(5, (p.worldMist || 0) + 1);
    persist();
    overlay('scr-outcome', true);
    speak($('outcome-text').textContent);
    return;
  }
  // victory: dance!
  const medal = st.courage >= 6 ? 'medalGold' : 'medalSilver';
  const full = r === 'full';
  confetti(90);
  app.scene.heroObjs.forEach((o, i) => app.scene.dance(o, i ? 'wiggle' : 'spin'));
  await app.scene.wait(1.1);
  $('outcome-badge').innerHTML = ICON[medal];
  $('outcome-title').textContent = full ? 'Full Victory!' : 'Misty Victory!';
  const names = app.save.heroes.map(h => h.name).join(' and ');
  $('outcome-text').textContent = full
    ? `${names} did it together! Ember is safe, the Living Map is found, and colour is coming back to Edinburgh.`
    : `${names} did it, just in time! Ember is safe and the map is found, but the Mist crept a little closer.`;
  const stk = STICKERS[sc.id];
  $('outcome-stickers').innerHTML = stk ? `<div class="sticker" title="${stk.name}">${ICON[stk.icon]}</div>` : '';
  // campaign progress
  p.done[sc.id] = r;
  if (sc.id === 1) { p.ember = p.ember === 'egg' ? 'hatchling' : p.ember; p.cards = Array.from(new Set([...(p.cards || []), 'ember'])); }
  p.worldMist = Math.max(0, (p.worldMist || 0) + (full ? -1 : 1));
  p.mistyNext = !full;
  if (stk && !p.stickers.includes(stk.id)) p.stickers.push(stk.id);
  p.medals[sc.id] = medal;
  p.flags = Object.assign(p.flags || {}, prefixFlags(sc.id, st.flags));
  app.save.run = null;
  persist();
  $('btn-outcome-replay').hidden = false;
  $('btn-outcome-replay').onclick = () => { sfx.tap(); overlay('scr-outcome', false); startScenario(sc.id); };
  $('btn-outcome-next').textContent = 'Onward!';
  $('btn-outcome-next').onclick = () => { sfx.good(); overlay('scr-outcome', false); nextAfter(sc.id); };
  overlay('scr-outcome', true);
  speak(`${$('outcome-title').textContent} ${$('outcome-text').textContent}`);
}

function prefixFlags(id, flags) { const o = {}; for (const [k, v] of Object.entries(flags || {})) if (typeof v !== 'object') o[`s${id}.${k}`] = v; return o; }

function nextAfter(id) {
  if (SCENARIOS[id + 1]) return startScenario(id + 1);
  storySequence('Coming soon', 'The Troll\'s Toll', [
    'Ember flaps his tiny wings and sneezes a smoke ring. The Living Map glows, and a new path appears, going West towards Stirling Bridge...',
    'Grumbleguts the Troll is waiting. That adventure is being built right now. Come back soon!',
  ], () => { titleBoard(); show('scr-title'); updateTitle(); });
}

function continueCampaign() {
  const p = app.save.progress;
  const next = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].find(i => !p.done[i] && SCENARIOS[i]);
  if (next) startScenario(next); else nextAfter(Math.max(...Object.keys(p.done).map(Number)));
}

boot();
