// App controller: screens, input, event playback. Rules live in src/engine.
import { createGame, apply, clone, options, activeHero, partnerOf, teamUpStatus, canHighFive, goalOf, scenarioDef,
  SCENARIOS, HEROES, POWERS, LUCK_LABEL, TEAMUPS, coordName, DIR_WORDS, chooseAction, reachable, key, COLS, ROWS, dist } from '../engine/index.js';
import { BoardScene } from './scene.js';
import { ICON, heroFace } from './icons.js';
import { sfx, unlockAudio, setSound, startDrone, stopDrone } from './audio.js';
import { speak, setVoice, stop as stopVoice } from './narrator.js';
import { loadSave, writeSave } from './save.js';
import { initSync, signIn, syncStatus } from './sync.js';
import { newProgress, campaignFor, applyOutcome, available, stickerDef, PLACES, PAIR_TOKENS, travelDirection, lastPlace,
  ACT_OF, ACT_END, UPGRADES, applyBadge, DRAGONS, DRAGON_CARDS } from '../engine/index.js';
import { mapSVG, driveVehicle, vehicleFor, DIR_LONG } from './livingmap.js';

export const VERSION = '0.2.0 · Act 1 preview';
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
  migrateSave(app.save);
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

// Saves from the Scenario 1 preview had a smaller progress object. Fill in the new fields.
function migrateSave(save) {
  if (!save.progress) return;
  const p = save.progress;
  if (!p.order) {
    const np = newProgress();
    save.progress = Object.assign(np, p, { order: Object.keys(p.done || {}).map(Number), stickers: (p.stickers || []).map(x => x === 's1-egg' ? 's1' : x), cards: p.cards || (p.done?.[1] ? ['ember'] : []) });
    for (const [id, m] of Object.entries(save.progress.medals || {})) save.progress.medals[id] = m === 'medalGold' ? 'gold' : m === 'medalSilver' ? 'silver' : m;
  }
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
    app.save.progress = newProgress();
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
  const campaign = campaignFor(p, id, { helper });
  app.state = createGame({ scenario: sc, heroes: app.save.heroes, seed: app.seed, campaign });
  app.helper = helper;
  app.scene.setMargins(158, 176);
  app.scene.build(app.state);
  const paras = [sc.arrive];
  const toks = campaign.tokens.map(t => Object.values(PAIR_TOKENS).find(x => x.id === t)).filter(Boolean);
  for (const t of toks) paras.push(`You brought the ${t.name}! ${t.help}`);
  if (helper) paras.push('The dragons sent a helper: an extra Dragon Spark card is in your luck deck. You can do it!');
  storySequence(`Scenario ${sc.id} · ${sc.place}`, sc.name, paras, () => beginPlay());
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
  $('goals').innerHTML = goalOf(st).map(g => `<div class="goal ${g.done ? 'done' : ''} ${g.meter >= 0.6 || /scared/.test(g.text) ? 'alert' : ''}">${ICON[g.icon] || ''}<span>${g.text}</span>${g.meter != null ? `<span class="meter"><i style="width:${Math.round(g.meter * 100)}%"></i></span>` : ''}</div>`).join('');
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
  for (const id of o.uses) {
    const ob = st.objects.find(x => x.id === id);
    btns.push(`<button class="act hot" data-use="${id}">${ICON[ob.type] || ICON.hand}<span>${ob.useLabel || 'Use'}</span></button>`);
  }
  if (o.cards.length) btns.push(`<button class="act team" data-act="cards">${ICON.card}<span>Dragon Card</span></button>`);
  for (const p of o.powers) {
    const def = POWERS[p.power];
    btns.push(`<button class="act hot ${app.armed === p.power ? 'armed' : ''}" data-power="${p.power}" ${p.ok ? '' : 'data-why="' + esc(p.why) + '"'} ${p.ok ? '' : 'style="opacity:.45"'}>${ICON[def.icon] || ICON.star}<span>${def.name}</span></button>`);
  }
  const tu = o.teamup;
  if (tu.t) btns.push(`<button class="act team ${app.armed === 'teamup' ? 'armed' : ''}" data-act="teamup" ${tu.ok ? '' : 'data-why="' + esc(tu.why) + '" style="opacity:.45"'}>${ICON.star}<span>${tu.t.name}</span></button>`);
  if (o.highfive || btns.length < 3) btns.push(`<button class="act" data-act="highfive" ${o.highfive ? '' : 'data-why="Stand next to your friend for a High Five!" style="opacity:.45"'}>${ICON.hand}<span>High Five</span></button>`);
  btns.push(`<button class="act" data-act="huddle" ${h.acted ? 'disabled' : ''}>${ICON.hug}<span>Huddle +2</span></button>`);
  btns.push(`<button class="act go" data-act="end">${ICON.check}<span>Done</span></button>`);
  bar.innerHTML = btns.join('');
  bar.classList.toggle('many', btns.length > 5);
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
  const ob = st.objects.find(x => !x.gone && x.x === p.x && x.y === p.y && o.uses.includes(x.id));
  if (ob) return act({ t: 'use', id: ob.id });
  const near = st.objects.find(x => !x.gone && x.use && x.x === p.x && x.y === p.y);
  if (near && !o.moves.some(m => m.x === p.x && m.y === p.y)) { toastHint(h.acted ? 'You already did your action. Tap Done!' : `Walk next to it first, then tap ${near.useLabel || 'Use'}!`); return; }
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
  if (b.dataset.use) return act({ t: 'use', id: b.dataset.use });
  if (a === 'cards') return openCards();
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
    use: () => { const ob = st.objects.find(x => x.id === a.id); return `Hoo! Tap ${ob?.useLabel || 'Use'}!`; },
    end: () => `Hoo. Nothing more to do, ${h.name}. Tap Done!`,
    card: () => `Hoo! Play a Dragon Card: ${DRAGON_CARDS[a.id]?.name || ''}!`,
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
  $('choice-kicker').textContent = c.kid ? 'Young hero, you answer!' : 'Team choice · decide together';
  $('choice-prompt').textContent = c.prompt;
  $('scr-choice').querySelector('.sheet').classList.toggle('kid', !!c.kid);
  $('choice-options').innerHTML = c.options.map(o => `<button class="opt" data-opt="${o.id}"><b>${o.label}</b>${o.help ? `<span>${o.help}</span>` : ''}</button>`).join('');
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
      case 'terrain': {
        for (const [x, y] of e.tiles) sc.setTile(x, y, e.to);
        if (e.to === 'water') sfx.splash(); else sfx.good();
        await sc.wait(0.35);
        break;
      }
      case 'smash': { sc.setTile(e.x, e.y, 'cobble'); sc.puff(e.x, e.y, ['#9a958a', '#c9c2b2', '#ffffff']); break; }
      case 'rumble': { sfx.boom(); sc.shakeCam(0.5); await sc.wait(0.4); break; }
      case 'floataway': {
        const fo = sc.foeObjs.get(e.uid);
        if (fo) { fo.userData.dying = true; const from = fo.position.clone(); await sc.tween(1.2, k => { fo.position.set(from.x + k * 5, Math.sin(k * 12) * 0.1 - 0.2, from.z + k * 1.5); fo.rotation.z = Math.sin(k * 10) * 0.3; }); sc.ents.remove(fo); sc.foeObjs.delete(e.uid); }
        break;
      }
      case 'befriend': {
        sfx.highfive(); confetti(30);
        const fo = sc.foeObjs.get(e.uid);
        if (fo) { sc.floatText(Math.round(fo.position.x + (COLS - 1) / 2), Math.round(-fo.position.z + (ROWS - 1) / 2), '♥', '#e2506b', 1.6); await sc.hop(fo, 2, 0.4); sc.ents.remove(fo); sc.foeObjs.delete(e.uid); }
        break;
      }
      case 'untie': {
        sfx.good();
        const o = sc.objObjs.get(e.id);
        if (o) { o.userData.dying = true; await sc.tween(0.4, k => { o.scale.setScalar(1 - k); o.rotation.y = k * 8; }); sc.ents.remove(o); sc.objObjs.delete(e.id); }
        renderHUD();
        break;
      }
      case 'sorchafree': {
        sfx.hatch(); confetti(60);
        const ob = st.objects.find(o => o.type === 'sorcha');
        const o = ob && sc.objObjs.get(ob.id);
        if (o) { o.userData.free = true; sc.puff(ob.x, ob.y, ['#e8a0c8', '#c8b4ff', '#9fd0ea', '#ffffff']); await sc.hop(o, 2, 0.5); }
        break;
      }
      case 'noise': {
        renderHUD();
        if (e.n >= e.of - 1 && e.n < e.of) bubbleQuick('Shhh! The ogres are stirring...');
        await sc.wait(0.15);
        break;
      }
      case 'wake': {
        const fo = sc.foeObjs.get(e.uid), f = st.foes.find(x => x.uid === e.uid);
        if (fo) { fo.userData.sleeping = false; sfx.groan(); if (f) sc.floatText(f.x, f.y, '!', '#e0703a', 1.8); await sc.hop(fo, 1, 0.4); }
        break;
      }
      case 'reveal': {
        const fo = sc.foeObjs.get(e.uid);
        if (fo) { fo.visible = true; fo.scale.setScalar(0.01); sfx.groan(); await sc.tween(0.35, k => fo.scale.setScalar(Math.max(0.01, k) * (fo.userData.baseScale || 1))); }
        break;
      }
      case 'unfog': { sc.clearFog(e.x, e.y); revealAt(e.x, e.y); break; }
      case 'unfogmany': {
        sfx.heal();
        for (const [x, y] of e.tiles) { sc.clearFog(x, y); revealAt(x, y); if (e.path) sc.markTiles([[x, y]], 'path'); await sc.wait(0.06); }
        await sc.wait(0.4);
        break;
      }
      case 'mapread': sfx.good(); for (const [x, y] of e.tiles || []) { sc.clearFog(x, y); revealAt(x, y); } break;
      case 'found': {
        sfx.good();
        const o = sc.objObjs.get(e.id), ob = st.objects.find(x => x.id === e.id);
        if (o) { o.visible = true; o.userData.found = true; if (ob) sc.floatText(Math.round(o.position.x + (COLS - 1) / 2), Math.round(-o.position.z + (ROWS - 1) / 2), '♥', '#e2506b', 1.2); await sc.hop(o, 1, 0.4); }
        break;
      }
      case 'objmove': {
        const o = sc.objObjs.get(e.id);
        if (o) await sc.walk(o, e.path, 0.16);
        break;
      }
      case 'saved': {
        sfx.good(); confetti(35);
        const o = sc.objObjs.get(e.id);
        if (o) { o.userData.dying = true; await sc.hop(o, 2, 0.5); await sc.tween(0.3, k => o.scale.setScalar(1 - k)); sc.ents.remove(o); sc.objObjs.delete(e.id); }
        renderHUD();
        break;
      }
      case 'recharge': {
        const h = st.heroes[e.hero];
        sfx.heal(); sc.floatText(h.x, h.y, 'Rune ✦', '#8a6bb8', 1.5);
        break;
      }
      case 'card': {
        const c = DRAGON_CARDS[e.id] || { name: 'Dragon Card', help: '' };
        sfx.spark(); confetti(30);
        await banner(c.name, c.help, (Object.values(DRAGONS).find(d => d.id === e.id) || { color: '#8a6bb8' }).color, 1500);
        break;
      }
      case 'use': break;
      default: break;
    }
  }
}

// make anything sitting on a newly cleared fog tile visible (without snapping positions mid-animation)
function revealAt(x, y) {
  const sc = app.scene, st = app.state;
  for (const f of st.foes) if (f.hp > 0 && f.x === x && f.y === y) { const o = sc.foeObjs.get(f.uid); if (o) o.visible = true; }
  for (const ob of st.objects) if (!ob.gone && !ob.hidden && !ob.hiddenUntil && ob.x === x && ob.y === y) { const o = sc.objObjs.get(ob.id); if (o) o.visible = true; }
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
const VICTORY_LINES = {
  1: 'Ember is safe, the Living Map is found, and colour is coming back to Edinburgh.',
  2: 'You crossed Stirling Bridge, and Bramble the river dragon wakes up with a big mossy yawn!',
  3: 'Sorcha is free! She sails away with you, and Thistle the prickly dragon pops out of the heather.',
  4: 'Every villager is home, and Corrie the cloud dragon floats out from behind the waterfall!',
};
const STICKER_ICON = { egg: 'egg', bridge: 'bridge', star: 'star', coin: 'coin', unicorn: 'unicorn', heart: 'heart', mist: 'mist', hug: 'hug' };

async function showOutcome() {
  const st = app.state, sc = scenarioDef(st), r = st.outcome.result;
  const p = app.save.progress;
  $('hud').hidden = true;
  stopDrone();
  app.scene.clearMarks();
  const res = applyOutcome(p, sc, st);
  app.save.run = null;
  persist();
  if (r === 'retreat') {
    $('outcome-badge').innerHTML = ICON.campfire;
    $('outcome-title').textContent = 'Great try!';
    $('outcome-text').textContent = 'The Mist was too thick this time, so the heroes went back to camp for cocoa. The dragons are sending a helper. Try again!';
    $('outcome-stickers').innerHTML = `<div class="sticker-wrap"><div class="sticker">${ICON.card}</div>Helper Spark card</div>`;
    $('btn-outcome-replay').hidden = false;
    $('btn-outcome-replay').textContent = 'Living Map';
    $('btn-outcome-replay').onclick = () => { sfx.tap(); overlay('scr-outcome', false); showMap(); };
    $('btn-outcome-next').textContent = 'Try again!';
    $('btn-outcome-next').onclick = () => { sfx.good(); overlay('scr-outcome', false); startScenario(sc.id, { helper: true }); };
    overlay('scr-outcome', true);
    speak($('outcome-text').textContent);
    return;
  }
  // victory: the dragon wakes, everyone dances
  confetti(90);
  sfx.victory();
  await app.scene.wakeDragon();
  app.scene.heroObjs.forEach((o, i) => app.scene.dance(o, i ? 'wiggle' : 'spin'));
  await app.scene.wait(1.1);
  const full = r === 'full';
  $('outcome-badge').innerHTML = ICON[res.medal === 'gold' ? 'medalGold' : res.medal === 'silver' ? 'medalSilver' : 'medalBronze'];
  $('outcome-title').textContent = full ? 'Full Victory!' : 'Misty Victory!';
  const names = app.save.heroes.map(h => h.name).join(' and ');
  const line = VICTORY_LINES[sc.id] || 'Another dragon is awake!';
  $('outcome-text').textContent = full ? `${names} did it together! ${line}` : `${names} did it, just in time! ${line} But the Mist crept a little closer.`;
  const bits = [];
  for (const sid of res.stickers) { const d = stickerDef(sid); bits.push(`<div class="sticker-wrap"><div class="sticker">${ICON[STICKER_ICON[d.icon] || d.icon] || ICON.star}</div>${d.name}</div>`); }
  if (res.dragon && DRAGON_CARDS[res.dragon.id]) bits.push(`<div class="sticker-wrap"><div class="sticker">${ICON.card}</div>${DRAGON_CARDS[res.dragon.id].name}</div>`);
  if (res.token) bits.push(`<div class="sticker-wrap"><div class="sticker">${ICON[res.token.id === 'shinycoin' ? 'coin' : res.token.id === 'whistle' ? 'whistle' : 'pebble']}</div>${res.token.name}</div>`);
  $('outcome-stickers').innerHTML = bits.join('');
  $('btn-outcome-replay').hidden = false;
  $('btn-outcome-replay').textContent = 'Play again';
  $('btn-outcome-replay').onclick = () => { sfx.tap(); overlay('scr-outcome', false); startScenario(sc.id); };
  $('btn-outcome-next').textContent = 'Onward!';
  $('btn-outcome-next').onclick = () => { sfx.good(); overlay('scr-outcome', false); nextAfter(sc.id, res); };
  overlay('scr-outcome', true);
  let say = `${$('outcome-title').textContent} ${$('outcome-text').textContent}`;
  if (res.token) say += ` You found the ${res.token.name}. ${res.token.help}`;
  speak(say);
}

// ---------------------------------------------------------------- between scenarios
const ACT_REVEAL = {
  1: ['That night, the villagers of Glencoe light a big campfire. "We know where the Mist comes from," whispers an old shepherd.',
    '"Deep in Loch Ness lives Nessie. She found a glowing Gloom Pearl, and ever since, the grey Mist has crept out of the loch."',
    'Ember puffs a brave little smoke ring. Four dragons are awake! The Living Map glows, and a new road climbs north into the Highlands...'],
};

async function nextAfter(id, res) {
  const act = res && res.actEnd;
  if (act) {
    for (let slot = 0; slot < 2; slot++) {
      const h = app.save.heroes[slot];
      const pick = await pickSheet(`Clan Badge! ${h.name}, pick your upgrade.`, UPGRADES.map(u => ({ id: u.id, label: u.name, help: u.help })), { kicker: `End of Act ${act}`, speakIt: true });
      applyBadge(app.save.progress, h.id, pick, act);
      sfx.teamup(); confetti(40);
    }
    persist();
    if (ACT_REVEAL[act]) return storySequence(`End of Act ${act}`, 'The Gloom Pearl', ACT_REVEAL[act], () => showMap());
  }
  showMap();
}

function continueCampaign() { showMap(); }

// pick one option on the choice sheet (used for badges and Dragon Cards)
function pickSheet(prompt, options, { kicker = '', speakIt = false, cancel = null } = {}) {
  return new Promise(res => {
    $('choice-kicker').textContent = kicker;
    $('choice-prompt').textContent = prompt;
    $('scr-choice').querySelector('.sheet').classList.remove('kid');
    $('choice-options').innerHTML = options.map(o => `<button class="opt ${o.cls || ''}" data-opt="${o.id}"><b>${o.label}</b>${o.help ? `<span>${o.help}</span>` : ''}</button>`).join('')
      + (cancel ? `<button class="opt ghost-opt" data-opt="__cancel"><b>${cancel}</b></button>` : '');
    overlay('scr-choice', true);
    if (speakIt) speak(prompt);
    $('choice-options').onclick = e => {
      const b = e.target.closest('[data-opt]'); if (!b) return;
      sfx.good(); overlay('scr-choice', false);
      res(b.dataset.opt === '__cancel' ? null : b.dataset.opt);
    };
  });
}

async function openCards() {
  const o = options(app.state);
  const opts = o.cards.map(id => ({ id, label: DRAGON_CARDS[id].name, help: DRAGON_CARDS[id].help, cls: 'card-opt' }));
  const id = await pickSheet('Play a Dragon Card? Each one works once per adventure.', opts, { kicker: 'Dragon Cards', cancel: 'Not now' });
  if (id) act({ t: 'card', id });
}

// ---------------------------------------------------------------- Living Map + travel
function showMap() {
  const p = app.save.progress;
  stopVoice();
  $('hud').hidden = true;
  const open = available(p).filter(id => SCENARIOS[id]);
  $('map-wrap').innerHTML = mapSVG(p, { highlight: open });
  $('map-choices').innerHTML = '';
  $('map-kicker').textContent = `The Living Map · World Mist ${p.worldMist}/5`;
  if (!Object.keys(p.done).length) {
    $('map-title').textContent = 'Edinburgh Castle';
    $('map-text').textContent = 'Your adventure starts at the castle. Tap it on the map!';
  } else if (open.length > 1) {
    $('map-title').textContent = 'Where next?';
    $('map-text').textContent = `Two places need you. You can go to either one first! Tap ${PLACES[open[0]].name} or ${PLACES[open[1]].name}.`;
  } else if (open.length === 1) {
    $('map-title').textContent = PLACES[open[0]].name;
    $('map-text').textContent = `A new path glows on the map. Tap ${PLACES[open[0]].name}!`;
  } else {
    const nextId = available(p)[0];
    $('map-title').textContent = nextId ? 'Coming soon!' : 'Scotland is saved!';
    $('map-text').textContent = nextId ? `The road to ${PLACES[nextId].name} is still being built. Come back soon, heroes!` : 'Every dragon is awake. What an adventure!';
    if (nextId) open.length = 0;
  }
  show('scr-map');
  speak(`${$('map-title').textContent}. ${$('map-text').textContent}`);
  $('map-wrap').onclick = e => {
    const g = e.target.closest('[data-place]'); if (!g) return;
    const id = +g.dataset.place;
    if (open.includes(id)) { sfx.good(); return travelTo(id); }
    sfx.nope();
    g.classList.remove('wiggle'); void g.getBBox; g.classList.add('wiggle');
    const msg = p.done[id] ? `You already woke the dragon at ${PLACES[id].name}!` : open.length ? `Not yet! The glowing circle shows where to go.` : 'That road is still being built!';
    $('map-text').textContent = msg; speak(msg);
  };
}

function travelTo(id) {
  const p = app.save.progress;
  const from = lastPlace(p);
  if (!from) return startScenario(id);
  const dir = travelDirection(from, id);
  const diag = dir.length === 2;
  // In 4-way acts, a trip that is really north-west accepts North or West (the kid is right either way).
  const okDirs = [dir];
  if (!diag) {
    const a = PLACES[from], c = PLACES[id];
    const dx = (c.lon - a.lon) * Math.cos(((a.lat + c.lat) / 2) * Math.PI / 180), dy = c.lat - a.lat;
    if (Math.min(Math.abs(dx), Math.abs(dy)) / Math.max(Math.abs(dx), Math.abs(dy)) > 0.6) okDirs.push(dir === 'N' || dir === 'S' ? (dx > 0 ? 'E' : 'W') : (dy > 0 ? 'N' : 'S'));
  }
  const v = vehicleFor(id);
  $('map-title').textContent = `To ${PLACES[id].name}!`;
  const q = `Which way is ${PLACES[id].name} from ${PLACES[from].name}? Look at the map, then tap the compass!`;
  $('map-text').textContent = q;
  const cell = d => d ? `<button class="dir-btn" data-dir="${d}">${d}</button>` : '<span></span>';
  const grid = diag ? ['NW', 'N', 'NE', 'W', null, 'E', 'SW', 'S', 'SE'] : [null, 'N', null, 'W', null, 'E', null, 'S', null];
  $('map-choices').innerHTML = `<div class="compass-grid">${grid.map((d, i) => i === 4 ? `<span class="mid">${ICON.compass}</span>` : cell(d)).join('')}</div>`;
  speak(q);
  let tries = 0;
  $('map-choices').onclick = async e => {
    const b = e.target.closest('[data-dir]'); if (!b) return;
    if (!okDirs.includes(b.dataset.dir)) {
      tries++;
      sfx.nope(); b.classList.remove('wiggle'); void b.offsetWidth; b.classList.add('wiggle');
      const hint = tries >= 2 ? `Hint: try ${DIR_LONG[dir]}! North is up, like the N on the compass.` : `Hmm, not that way. Find ${PLACES[from].name} on the map, then look where ${PLACES[id].name} is. North is up!`;
      $('map-text').textContent = hint; speak(hint);
      return;
    }
    b.classList.add('right'); sfx.good();
    $('map-choices').onclick = null; $('map-wrap').onclick = null;
    const both = okDirs.length > 1 ? (okDirs.includes('N') ? 'North' : 'South') + '-' + (okDirs.includes('E') ? 'East' : 'West') : null;
    const msg = both ? `Yes! ${PLACES[id].name} is ${both} of ${PLACES[from].name}, so ${DIR_LONG[okDirs[0]]} and ${DIR_LONG[okDirs[1]]} both work! All aboard the ${v.name}!`
      : `Yes! ${PLACES[id].name} is ${DIR_LONG[dir]} of ${PLACES[from].name}. All aboard the ${v.name}!`;
    $('map-text').textContent = msg; speak(msg);
    if (v.name.includes('train')) sfx.choo(); else sfx.travel();
    await driveVehicle($('map-wrap'), from, id, 2600);
    startScenario(id);
  };
}

boot();
