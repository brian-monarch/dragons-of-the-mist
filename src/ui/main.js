// App controller: screens, input, event playback. Rules live in src/engine.
import { createGame, apply, clone, options, activeHero, partnerOf, goalOf, scenarioDef, guardedNow,
  SCENARIOS, HEROES, POWERS, FOES, ELEMENTS, ELEMENT_INFO, coordName, DIR_WORDS, chooseAction, key, COLS, ROWS, dist,
  attackDice, bestElement, BOSS_OF, PRACTICE_GAME, finishSquares, glideTiles, KID_HEROES, GROWN_HEROES, skimTargets, snareTargets, tuneTiles, previewFoes, previewFollowers, chanceAtLeast, ITEMS, SPARKS_FULL, ROAR_HEARTS, blockingObjectAt } from '../engine/index.js';
import { heroCardHTML, foeCardHTML, elementWheelSVG, eliteTag } from './cards.js';
import { castGalleryHTML, castCardHTML, castCardSay, castMet, castFreed, castIntroSay, castLockedHTML, HOWTO_PAGES, demoThrow } from './extras.js';
import { CAST } from './cast.js';
import { BoardScene } from './scene.js';
import { victoryShow, animateVictoryCard, freedShow } from './celebrate.js';
import { maybePokeEmber, maybeMeetHaggis, placeHaggis, haggisLine, isChristmas, startSnow, putSantaHat, HAGGIS_TOTAL } from './eggs.js';
import { ICON, heroFace as plainFace, dragonDie, mistDie, SPARK_ICON, diceKinds } from './icons.js';
import { faceSVG, hasArt, artURL } from './art.js';
const artURLFor = id => (hasArt(id) ? artURL(id) : null);
const heroFace = (color, id) => faceSVG(id, color) || plainFace(color);
import { sfx, unlockAudio, setSound, setMusic, startDrone, stopDrone, startMusic } from './audio.js';
import { speak, speakAll, setVoice, stop as stopVoice, preload, voiceOn, busy as voiceBusy } from './narrator.js';
import { PRACTICE_SAY, VICTORY_LINES, ACT_REVEAL, RETREAT_TEXT, TEASE, HAGGIS_HELLO, HAGGIS_SAY, FOE_SHORT, foeTurnLine, foeAttackLine, foeRollSay, bannerSay, foeCardSay, heroCardSay, HELP_CARD_SAY, FREED_SAY } from './script.js';
import { loadSave, writeSave, fixNames } from './save.js';
import { initSync, signIn, syncStatus, supabaseClient } from './sync.js';
import { initTrack, track, trackProblem } from './track.js';
import { newProgress, campaignFor, applyOutcome, available, PLACES, PAIR_TOKENS, lastPlace, UPGRADES, applyBadge, upgradeChoices, fixUpgrades, DRAGONS, DRAGON_CARDS, autoPack, validPack, needsPacking, badgeDef } from '../engine/index.js';
import { packHTML, packTap, PACK_SAY, recordBookHTML, recordSay, scoreHTML, awardInfo, awardTile, awardCardHTML, awardSay, recordAward } from './record.js';
import { mapSVG, driveVehicle, vehicleFor, wireMapZoom } from './livingmap.js';
import { playReel } from './storyreel.js';
import { prologueReel, scenarioReel, ACT_REELS, scenarioPlace, epilogueReel } from './reels.js';
import { paintedBackdrop } from './storyart.js';
import { createCoach } from './coach.js';

export const VERSION = '0.9.9 · Practice game in 6 beats';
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
window.__dotmFast = k => { app.fast = k; if (app.scene) app.scene.timeScale = k; };

// ---------------------------------------------------------------- screens
// screens with music (the board has none: startDrone stops it)
const MUSIC_SCREENS = new Set(['scr-title', 'scr-create', 'scr-map', 'scr-story']);
function show(id) {
  for (const s of document.querySelectorAll('.screen')) if (!s.classList.contains('dim')) s.classList.remove('show');
  if (id) $(id).classList.add('show');
  if (MUSIC_SCREENS.has(id)) startMusic('home');
}
function overlay(id, on) { $(id).classList.toggle('show', on); }

async function boot() {
  app.save = loadSave();
  migrateSave(app.save);
  initTrack({ version: VERSION, client: supabaseClient, where: whereNow });
  track('open', openNote());
  applySettings();
  try {
    app.scene = new BoardScene($('board'));
  } catch (e) {
    track('no3d', { msg: String(e && e.message || e).slice(0, 200) });
    $('scr-loading').innerHTML = '<p>Sorry! This device could not start 3D graphics. Try a newer browser.</p>';
    return;
  }
  app.scene.calm = app.save.settings.calm;
  app.scene.onContextLost = boardLost;
  // Don't draw the board while a story reel or the Living Map covers it; behind a card, a slower redraw is plenty.
  const reelEl = () => app.reel || (app.reel = document.getElementById('reel'));
  const opaque = [$('scr-map'), $('scr-loading')], dims = [...document.querySelectorAll('.screen.dim')];
  app.scene.drawGate = () => {
    const r = reelEl();
    if ((r && !r.hidden) || opaque.some(s => s.classList.contains('show'))) return 0;
    return dims.some(s => s.classList.contains('show')) ? 3 : 1;
  };
  if (isChristmas()) {
    startSnow(); app.scene.onEmber = putSantaHat;
    const tg = document.querySelector('#scr-title .tagline'); if (tg) tg.textContent = 'Merry Christmas from the dragons!';
  }
  titleBoard();
  $('btn-menu').innerHTML = ICON.menu;
  $('version-line').textContent = 'Version ' + VERSION;
  wireUI();
  app.coach = createCoach({ app, $, speak, sfx, onSkip: () => endPractice(false) });
  if (/[?&]perf\b/.test(location.search)) perfReadout();
  if (/[?&]dev\b/.test(location.search)) window.__dotm = { app, buildGame, startScenario, startPractice, beginPlay, act, afterEvents, renderActions, playEvents, chooseElement, showCard, foeRosterHTML, foeCard, treasureReveal, attackRoll, teaseHTML, startCreate, showOutcome, openPack, openRecord, showMap };
  app.onCloudSave = () => { if (!app.playing && $('scr-title').classList.contains('show')) updateTitle(); };
  initSync(app).then(() => { updateSignin(); app.onCloudSave(); }).catch(() => {});
  show('scr-title');
  updateTitle();
  // the board was lost and the page reloaded: go straight back to the game
  let back = false; try { back = sessionStorage.getItem(RESUME_KEY) === '1'; sessionStorage.removeItem(RESUME_KEY); } catch { /* fine */ }
  if (back && app.save.run) continueCampaign();
}

// ---------------------------------------------------------------- play notes (tester dashboard, see track.js)
function whereNow() { return app.practice ? { practice: true } : app.playing && app.state ? { s: app.scenarioId, r: app.state.round } : {}; }
function heroNote() { return (app.save.heroes || []).map(h => ({ id: h.id, name: h.name })); }
function openNote() {
  const ua = navigator.userAgent || '';
  const os = /iPhone|iPod/.test(ua) ? 'iPhone' : /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? 'iPad'
    : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Mac/.test(ua) ? 'Mac' : /CrOS/.test(ua) ? 'ChromeOS' : /Linux/.test(ua) ? 'Linux' : 'other';
  const browser = /Edg\//.test(ua) ? 'Edge' : /SamsungBrowser/.test(ua) ? 'Samsung' : /CriOS|Chrome\//.test(ua) ? 'Chrome' : /FxiOS|Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'other';
  const p = app.save.progress;
  let app_ = false; try { app_ = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; } catch { /* fine */ }
  return { os, browser, screen: `${screen.width}x${screen.height}`, view: `${innerWidth}x${innerHeight}`, dpr: devicePixelRatio || 1,
    installed: app_, heroes: heroNote(), done: p ? Object.keys(p.done || {}).map(Number) : [], halfway: app.save.run ? app.save.run.scenarioId : null };
}

// dragonsofthemist.com/?perf shows a small readout in the corner: frames a second, draw calls, pictures and
// shapes on the graphics chip, and memory where the browser tells us. For checking speed on a real phone.
function perfReadout() {
  const d = document.createElement('div');
  d.id = 'perf';
  d.style.cssText = 'position:fixed;left:4px;bottom:calc(4px + env(safe-area-inset-bottom));z-index:300;font:11px/1.3 ui-monospace,monospace;background:rgba(0,0,0,.62);color:#fff;padding:4px 6px;border-radius:6px;pointer-events:none;white-space:pre';
  document.body.appendChild(d);
  let f0 = 0, t0 = performance.now(), low = Infinity;
  setInterval(() => {
    const sc = app.scene, r = sc.renderer, now = performance.now();
    const fps = ((sc.frames || 0) - f0) * 1000 / (now - t0); f0 = sc.frames || 0; t0 = now;
    if (fps > 1) low = Math.min(low, fps);
    const heap = performance.memory ? ` heap ${Math.round(performance.memory.usedJSHeapSize / 1e6)}MB` : '';
    d.textContent = `fps ${fps.toFixed(0)} (low ${low === Infinity ? '-' : low.toFixed(0)})  draws ${sc.lastCalls || 0}\npictures ${r.info.memory.textures}  shapes ${r.info.memory.geometries}${heap}`;
  }, 1000);
}

// The phone took the 3D board away. The game is saved after every move, so a reload puts it all back.
const RESUME_KEY = 'dragonsMist.resume';
function boardLost() {
  const wasPlaying = app.playing && !!app.state && app.state.phase !== 'over';
  if (wasPlaying) saveRun();
  if (document.getElementById('board-lost')) return;
  track('board_lost', whereNow());
  const d = document.createElement('div');
  d.id = 'board-lost'; d.className = 'board-lost';
  d.innerHTML = `<div class="bl-card"><div class="bl-ico">${faceSVG('ember', '#e0703a') || ICON.star}</div><b>The board fell asleep!</b><p>Tap to wake it up.</p></div>`;
  const wake = () => { try { if (wasPlaying) sessionStorage.setItem(RESUME_KEY, '1'); } catch { /* fine */ } location.reload(); };
  d.addEventListener('click', wake);
  document.body.appendChild(d);
  speak('The board fell asleep! Tap to wake it up.');
}

// Saves from the Scenario 1 preview had a smaller progress object. Fill in the new fields.
function migrateSave(save) {
  // names are a fixed choice now (the narrator has each one recorded): an older typed name goes back to the default
  fixNames(save);
  if (!save.progress) return;
  fixUpgrades(save.progress);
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
  app.scene.build(st); homePlace();
}
// title and hero picker: the painted Scenario 1 backdrop, never the old plain rocks and cone trees
function homePlace() {
  const place = scenarioPlace(1);
  app.scene.setPlace(place && paintedBackdrop(place.bg, place.time, true), place && place.time);
}

function updateTitle() {
  const s = app.save;
  $('btn-continue').hidden = !(s.heroes && s.progress && Object.keys(s.progress.done || {}).length + (s.run ? 1 : 0) > 0);
  // a game left halfway says where it will pick up
  const place = s.run && PLACES[s.run.scenarioId];
  $('btn-continue').innerHTML = place ? `Continue<small class="cont-where">Back to ${esc(place.name)}, round ${s.run.state?.round || 1}</small>` : 'Continue';
}

function updateSignin() {
  const st = syncStatus();
  $('btn-signin').hidden = !st.available || st.signedIn;
  $('signin-status').textContent = st.signedIn ? `Saving to ${st.email}` : st.available ? 'Playing as guest. Progress saves on this device.' : '';
}

function applySettings() {
  const st = app.save.settings;
  setSound(st.sound); setMusic(st.music !== false); setVoice(st.voice);
  document.body.classList.toggle('calm', st.calm);
  $('set-sound').checked = st.sound; $('set-music').checked = st.music !== false; $('set-voice').checked = st.voice; $('set-calm').checked = st.calm;
  for (const b of document.querySelectorAll('#set-foes button')) b.classList.toggle('on', b.dataset.v === (st.foes || 'slow'));
}

// ---------------------------------------------------------------- hero creation
const createState = { step: 0, picks: [null, null] };
function startCreate() {
  createState.step = 0; createState.shownStep = -1;
  // every hero wears their own cloak colour (no colour picker), matching their painted picture
  createState.picks = [
    app.save.heroes?.[0] || { id: 'rory', name: 'Rory' },
    app.save.heroes?.[1] || { id: 'hamish', name: 'Hamish' },
  ].map(p => ({ ...p, cloak: HEROES[p.id].cloaks[0] }));
  renderCreate();
  show('scr-create');
}
function renderCreate() {
  const step = createState.step, pick = createState.picks[step];
  $('create-step').textContent = step === 0 ? 'Player 1 · the young hero' : 'Player 2 · the grown-up hero';
  $('create-title').textContent = step === 0 ? 'Pick your hero!' : 'Pick your hero, grown-up!';
  const roles = step === 0 ? KID_HEROES : GROWN_HEROES;
  $('role-row').innerHTML = roles.map(id => {
    const d = HEROES[id];
    const shown = pick.id === id ? pick.name : d.names[0]; // the picked hero shows the name the player chose
    return `<button class="role ${pick.id === id ? 'sel' : ''}" data-role="${id}"><span class="face">${heroFace(d.cloaks[0], id)}</span><div><b class="role-name">${esc(shown)}</b><small>${d.role}</small></div></button>`;
  }).join('');
  const d = HEROES[pick.id];
  $('role-card').innerHTML = heroCardHTML(pick.id, { name: esc(pick.name), cloak: pick.cloak, pick: true });
  $('role-blurb').textContent = d.blurb;
  $('name-pick').hidden = d.names.length < 2;
  $('name-row').innerHTML = d.names.map(n => `<button class="chip ${pick.name === n ? 'sel' : ''}" data-name="${esc(n)}">${esc(n)}</button>`).join('');
  $('btn-create-next').textContent = step === 0 ? 'Next' : 'Begin!';
  if (createState.shownStep !== step) { // new step: start at the top, not halfway down the last card
    createState.shownStep = step;
    speak(step === 0 ? 'Pick your hero! Tap a hero to hear about them.' : 'Pick your hero, grown-up! Tap a hero to hear about them.');
    const sh = $('scr-create').querySelector('.sheet'); if (sh) sh.scrollTop = 0;
  }
  previewHeroes();
}
function previewHeroes() {
  const st = createGame({ scenario: SCENARIOS[1], heroes: createState.picks.map(p => ({ id: p.id, cloak: p.cloak })), seed: 1 });
  st.heroes[0].x = 2; st.heroes[0].y = 3; st.heroes[1].x = 4; st.heroes[1].y = 3;
  app.scene.build(st); homePlace();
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
    speak(heroCardSay(id, d.names[0]));
  });
  $('name-row').addEventListener('click', e => {
    // one name everywhere: the tile, the card and the game all read pick.name
    const b = e.target.closest('[data-name]'); if (!b) return;
    sfx.tap(); createState.picks[createState.step].name = b.dataset.name; renderCreate(); speak(`${b.dataset.name}.`);
  });
  $('btn-create-next').addEventListener('click', () => {
    sfx.good();
    if (createState.step === 0) { createState.step = 1; renderCreate(); return; }
    app.save.heroes = createState.picks.map(p => ({ ...p }));
    track('heroes', { heroes: heroNote() });
    app.save.progress = newProgress();
    app.save.run = null;
    persist();
    playPrologue().then(offerPractice);
  });
  $('btn-create-back').addEventListener('click', () => {
    sfx.tap();
    if (createState.step === 1) { createState.step = 0; renderCreate(); } else { titleBoard(); show('scr-title'); }
  });
}

// ---------------------------------------------------------------- story reels
function reelCtx() {
  const hs = app.save.heroes || [{ id: 'rory', name: 'Rory' }, { id: 'hamish', name: 'Hamish' }];
  return { ids: hs.map(h => h.id), names: hs.map(h => h.name), progress: app.save.progress };
}
function playPrologue() {
  show(null);
  return playReel(prologueReel(reelCtx()), { calm: app.save.settings.calm });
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
    preload(paras[i + 1]);
    i++;
  };
  $('btn-story-next').onclick = () => { sfx.tap(); next(); };
  show('scr-story');
  next();
}

// ---------------------------------------------------------------- scenario lifecycle
function heroIds() { return (app.save.heroes || []).map(h => h.id); }
function buildGame(id, helper, pack) {
  const sc = SCENARIOS[id];
  const campaign = campaignFor(app.save.progress, id, { helper, pack });
  app.state = createGame({ scenario: sc, heroes: app.save.heroes, seed: app.seed, campaign });
  app.scene.setMargins(158, 176);
  app.scene.build(app.state);
  placeHaggis(app.scene, app.state, app.save.progress && app.save.progress.haggis);
  return campaign;
}
function startScenario(id, { helper = false } = {}) {
  const sc = SCENARIOS[id];
  const p = app.save.progress;
  app.scenarioId = id; app.goldPending = false;
  app.seed = (Date.now() & 0xffffff) ^ 0x5eed;
  app.playing = true;
  if (app.save.run) { app.save.run = null; persist(); } // a new start replaces any game left halfway
  // the last pack, topped up with anything new; the "Pack your bag" screen after the story can change it
  app.pack = autoPack(p, heroIds());
  const campaign = buildGame(id, helper, app.pack);
  app.helper = helper;
  track('start', { s: id, helper: !!helper, replay: !!campaign.replay, done: Object.keys(p.done || {}).length, heroes: heroNote() });
  app.scene.resetView(false); $('btn-zoom-reset').hidden = true;
  const place = scenarioPlace(id);
  app.scene.setPlace(place && paintedBackdrop(place.bg, place.time, true), place && place.time);
  const extra = [];
  const toks = campaign.tokens.map(t => Object.values(PAIR_TOKENS).find(x => x.id === t)).filter(Boolean);
  for (const t of toks) extra.push(`You brought the ${t.name}! ${t.help}`);
  if (helper) extra.push("The dragons sent a helper: Ember's meter starts with 2 sparks and the Mist Clock starts one step back. You can do it!");
  if (campaign.replay) extra.push(`Playing again! Your best score here is ${p.best?.[id] || 0}. Can you beat it?`);
  show(null);
  playReel(scenarioReel(sc, { ...reelCtx(), extra }), { calm: app.save.settings.calm })
    .then(() => needsPacking(p) ? openPack() : null)
    .then(pack => {
      if (pack) {
        const changed = JSON.stringify(pack) !== JSON.stringify(app.pack);
        app.pack = pack; p.pack = pack; persist();
        if (changed) { buildGame(id, helper, pack); app.scene.resetView(false); app.scene.setPlace(place && paintedBackdrop(place.bg, place.time, true), place && place.time); }
      }
      beginPlay();
    });
}

// ---------------------------------------------------------------- the practice game
// A two-round board where a pointing hand and the narrator walk a 6-year-old through one whole turn each
// (src/ui/coach.js, src/engine/scenarios/tutorial.js). Offered once after the very first story, and any time from
// the title Menu and How to Play. Nothing in it is saved: no progress, no score, no game left halfway.
async function offerPractice() {
  if (app.save.settings.practiced) return startScenario(1);
  const pick = await pickSheet(PRACTICE_SAY.offer, [
    { id: 'yes', label: 'Yes, practice!', help: 'A big hand shows you what to tap.' },
  ], { kicker: 'Practice game', speakIt: true, cancel: 'Skip, start the adventure' });
  if (pick === 'yes') return startPractice('start');
  app.save.settings.practiced = true; persist();
  startScenario(1);
}
async function startPractice(after = 'title') {
  stopVoice();
  app.practice = { after };
  app.scenarioId = PRACTICE_GAME.id; app.goldPending = false; app.helper = false; app.undo = null;
  app.selected = false; app.mode = null; app.armed = null;
  app.seed = 7;
  app.playing = true;
  const heroes = app.save.heroes || [{ id: 'rory', name: HEROES.rory.names[0] }, { id: 'hamish', name: HEROES.hamish.names[0] }];
  app.state = createGame({ scenario: PRACTICE_GAME, heroes, seed: app.seed, campaign: { ember: 'hatchling', cards: ['ember'] } });
  app.scene.setMargins(158, 176);
  app.scene.build(app.state);
  app.scene.resetView(false); $('btn-zoom-reset').hidden = true;
  const place = scenarioPlace(4);
  app.scene.setPlace(place && paintedBackdrop(place.bg, place.time, true), place && place.time);
  track('practice', { after, heroes: heroNote() });
  show(null);
  app.coach.start();
  await app.coach.intro();
  if (!app.practice) return;
  beginPlay();
}
// won: a quick victory show, then straight on (the first time) or back to the title
async function practiceWon() {
  const after = app.practice.after;
  $('hud').hidden = true; stopDrone();
  app.coach.stop();
  app.scene.clearMarks();
  track('practice_done', { after });
  app.save.settings.practiced = true; app.save.settings.seenHelp = true; persist();
  sfx.victory(); confetti(80);
  await victoryShow(app.scene, { dragon: 'ember', calm: app.save.settings.calm });
  const first = after === 'start';
  const pick = await pickSheet(first ? PRACTICE_SAY.win : PRACTICE_SAY.winAgain, first
    ? [{ id: 'go', label: 'Start the adventure!', help: 'Off to Edinburgh Castle.' }]
    : [{ id: 'title', label: 'Back to the title', help: 'Ready when you are.' }, { id: 'again', label: 'Practice again', help: 'Play it once more.' }],
  { kicker: 'Practice game', speakIt: true });
  app.practice = null; app.playing = false;
  if (pick === 'again') return startPractice(after);
  if (first) return startScenario(1);
  titleBoard(); show('scr-title'); updateTitle();
}
// Skip (or Menu > Stop): leave the practice board without finishing
function endPractice() {
  if (!app.practice) return;
  const after = app.practice.after;
  track('practice_skip', { after, r: app.state ? app.state.round : null });
  app.coach.stop(); leaveBoard(); stopVoice();
  app.practice = null;
  $('hud').hidden = true; stopDrone();
  if (after === 'start') { app.save.settings.practiced = true; persist(); return startScenario(1); }
  titleBoard(); show('scr-title'); updateTitle();
}

// ---------------------------------------------------------------- Pack your bag (after the story, before the board)
function openPack() {
  return new Promise(done => {
    const prog = app.save.progress, heroes = app.save.heroes;
    let pack = validPack(prog, app.pack || autoPack(prog, heroIds()));
    const render = () => { const sh = $('pack-body'); const top = sh.scrollTop; sh.innerHTML = packHTML(prog, heroes, pack); sh.scrollTop = top; };
    $('pack-place').textContent = PLACES[app.scenarioId]?.name || '';
    render();
    overlay('scr-pack', true);
    $('pack-body').scrollTop = 0;
    speak(PACK_SAY);
    $('pack-body').onclick = e => {
      const t = e.target.closest('.pk-tile'); if (!t) return;
      const r = packTap(prog, heroes, pack, t);
      if (r.nope) { sfx.nope(); t.classList.remove('wiggle'); void t.offsetWidth; t.classList.add('wiggle'); }
      else { sfx.tap(); pack = r.pack; render(); }
      if (r.say) { $('pack-say').textContent = r.say; speak(r.say); }
    };
    $('btn-pack-go').onclick = () => { sfx.good(); stopVoice(); overlay('scr-pack', false); $('pack-say').textContent = ''; done(pack); };
  });
}

// ---------------------------------------------------------------- Record Book (title Menu)
function openRecord() {
  $('record-body').innerHTML = recordBookHTML(app.save.progress);
  $('record-body').closest('.sheet').scrollTop = 0;
  overlay('scr-record', true);
  speak('Your Record Book! Medals, best scores, badges and treasure. Tap anything to hear about it.');
}
function replay(id) {
  const p = app.save.progress;
  if (!p || !app.save.heroes || !p.done[id]) return;
  overlay('scr-record', false); overlay('scr-more', false);
  stopVoice();
  startScenario(id);
}

async function beginPlay() {
  app.boardAt = Date.now();
  show(null);
  $('hud').hidden = false;
  unlockAudio(); startDrone();
  app.busy = true;
  renderHUD();
  const gen = app.gen || 0;
  await safePlay(app.state.introEvents || []);
  if (stale(gen)) return;
  app.busy = false;
  afterEvents();
  if (!app.save.settings.seenHelp && !app.practice) { app.save.settings.seenHelp = true; persist(); showCard(howToPlayHTML()); speak(HELP_CARD_SAY); }
}

function persist() { writeSave(app.save); }

// Leaving the board halfway (Menu > Back to title): whatever is still animating belongs to the old game.
// A new generation number tells it to stop, so nothing carries on playing on the title board underneath.
function leaveBoard() {
  app.gen = (app.gen || 0) + 1;
  app.playing = false; app.busy = false; app.selected = false; app.mode = null; app.armed = null;
  clearTimeout(questTimer); clearTimeout(bubbleTimer);
  for (const id of ['banner', 'dice', 'bubble', 'treasure', 'quest']) { const el = $(id); if (el) el.hidden = true; }
  $('dice').classList.remove('drama'); app.bannerDone = null;
  for (const id of ['scr-choice', 'scr-card', 'scr-pack']) overlay(id, false);
  app.scene.spotlight(null); app.scene.showIntents(null); app.scene.showFollows(null); app.scene.clearMarks();
}
const stale = gen => gen !== (app.gen || 0);

// ---------------------------------------------------------------- mid-adventure save
// After every step of play the whole board is saved (on this device, and to Google for signed-in players),
// so closing the tab never loses a game. Continue on the title puts the exact board back.
function saveRun() {
  const st = app.state;
  if (!st || st.phase === 'over' || !app.save.progress || !app.playing || app.practice) return;
  const state = clone(st); delete state.introEvents;
  app.save.run = { v: 1, scenarioId: app.scenarioId, helper: !!app.helper, pack: app.pack || null, seed: app.seed,
    state, undo: app.undo ? clone(app.undo) : null, savedAt: Date.now() };
  persist();
}
function engineVersion() { return createGame({ scenario: SCENARIOS[1], heroes: app.save.heroes, seed: 1 }).v; }
// true if the saved board was put back; false (and the save is dropped) if it can't be used
function resumeRun() {
  const r = app.save.run;
  try {
    if (!r || !r.state || !SCENARIOS[r.scenarioId] || r.state.v !== engineVersion()) throw new Error('no usable run');
    app.scenarioId = r.scenarioId; app.seed = r.seed; app.pack = r.pack; app.helper = !!r.helper;
    app.state = clone(r.state); app.undo = r.undo ? clone(r.undo) : null;
    app.goldPending = false; app.selected = false; app.mode = null; app.armed = null;
    app.questKey = null; app.questSpoken = null; app.questAnswer = null;
    app.scene.setMargins(158, 176);
    app.scene.build(app.state);
    placeHaggis(app.scene, app.state, app.save.progress && app.save.progress.haggis);
    app.scene.resetView(false); $('btn-zoom-reset').hidden = true;
    const place = scenarioPlace(r.scenarioId);
    app.scene.setPlace(place && paintedBackdrop(place.bg, place.time, true), place && place.time);
  } catch (err) {
    if (r) { console.warn('saved game skipped:', err); trackProblem('saved game skipped', err); }
    app.save.run = null; persist(); app.state = null;
    return false;
  }
  app.playing = true;
  app.boardAt = Date.now();
  track('resume', { s: app.scenarioId, r: app.state.round });
  show(null);
  $('hud').hidden = false;
  startDrone();
  afterEvents();
  const st = app.state;
  if (st.phase === 'hero') toastHint(`Welcome back! It's ${activeHero(st).name}'s turn.`);
  else if (st.phase !== 'quest') toastHint('Welcome back, heroes!');
  return true;
}

// ---------------------------------------------------------------- HUD
// The turn has clear board-game steps: 1 Tap your hero · 2 Move · 3 Action · 4 Roll.
function renderHUD() {
  const st = app.state;
  renderOrder();
  const sc = scenarioDef(st);
  let pips = '<span class="label">Mist</span>';
  for (let i = 1; i <= 8; i++) {
    const cls = ['pip', i <= st.mist ? 'on' : '', i === (sc.twistAt || 4) ? 'twist' : '', i === 6 ? 'full' : '', i === 8 ? 'end' : ''].join(' ');
    pips += `<span class="${cls}"></span>`;
  }
  $('mist').innerHTML = pips;
  renderChips();
  if (st.phase === 'quest') {
    // the puzzle prompt pops up when it changes, then folds into the Map puzzle chip (tap it to read again)
    const key = `${st.quest.prompts.join('|')}#${st.quest.progress || 0}`;
    $('quest-text').innerHTML = `<span class="quest-tag">PUZZLE</span>${st.quest.prompts[st.quest.progress || 0]}`;
    $('quest').querySelector('.compass-rose').innerHTML = ICON.star;
    if (app.questKey !== key) { app.questKey = key; showQuest(true); }
  } else { $('quest').hidden = true; app.questKey = null; }
  renderActions();
  fitBoard();
}

// Goals and the map puzzle live in small chips; a tap opens the full text. Space on the board matters most.
function renderChips() {
  const st = app.state, goals = goalOf(st).filter(g => !g.rule); // rule lines only show in the full goal card
  const left = goals.filter(g => !g.done), first = left[0] || goals[goals.length - 1];
  const alert = goals.some(g => g.meter >= 0.6 || /scared/.test(g.text));
  let h = `<button class="chip goal-chip ${alert ? 'alert' : ''}" id="chip-goal" aria-label="Goals">${ICON[first.icon] || ICON.star}<span class="t">${first.text}</span>` +
    (first.meter != null ? `<span class="meter"><i style="width:${Math.round(first.meter * 100)}%"></i></span>` : '') +
    `<span class="n">${goals.length - left.length}/${goals.length}</span></button>`;
  if (st.phase === 'quest') h += `<button class="chip quest-chip" id="chip-quest" aria-label="Read the puzzle">${ICON.star}<span>Puzzle</span></button>`;
  if (st.ember !== 'egg' && st.phase !== 'quest') h += emberChip(st.sparks); // puzzle time: room for the goal's words
  const seen = visibleFoes(st);
  if (seen.length && st.phase !== 'quest') h += `<button class="chip foe-chip" id="chip-foes" aria-label="See the Mist creatures">${ICON.mist}<span>${seen.length}</span></button>`;
  $('chips').innerHTML = h;
}

// Ember's meter: one cell per spark; full means the young hero can ROAR.
function emberChip(n) {
  const full = n >= SPARKS_FULL;
  return `<button class="chip ember-chip ${full ? 'full' : ''}" id="chip-ember" aria-label="Ember's meter: ${n} of ${SPARKS_FULL} sparks">${faceSVG('ember', '#e0703a') || ICON.dragon}<span class="cells">${Array.from({ length: SPARKS_FULL }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>${full ? '<b>ROAR!</b>' : ''}</button>`;
}

// Foes the heroes can see (not hidden in fog, not lurking).
function visibleFoes(st) {
  const fog = st.fog || [];
  return st.foes.filter(f => f.hp > 0 && !(f.lurk && fog[key(f.x, f.y)]) && !f.untargetable);
}

// What a foe will do next, in one short sentence, from the engine's exact preview.
function intentText(st, f, plan) {
  if (FOES[f.type].thing) return 'A crumbly stone in the old wall. Bonk it down!';
  if (f.type === 'nessie') return 'Both heroes strike the Pearl on her crown in the same round!';
  if (f.asleep) return 'Asleep. Shh!';
  const it = (plan || previewFoes(st)).find(x => x.uid === f.uid);
  if (!it) return FOES[f.type].hp >= 8 ? 'Watch out: this one has its own tricks!' : 'Waiting.';
  const steps = it.path.length ? `Moves ${it.path.length} square${it.path.length > 1 ? 's' : ''}` : 'Stays put';
  const tgt = it.target != null ? `, then rolls ${it.bump} Mist ${it.bump === 1 ? 'die' : 'dice'} at ${st.heroes[it.target].name}` : '';
  return `${steps}${tgt}${it.summon ? ', and calls a helper!' : '.'}`;
}

// The Mist creatures at a glance: hearts, element, what each will do next, the best element to use.
function foeRosterHTML() {
  const st = app.state, plan = previewFoes(st), h = activeHero(st);
  const list = visibleFoes(st);
  return `<h2>Mist creatures</h2><p class="muted">Footprints on the board show where each one will walk. A red ring shows who it will bump.</p>
    <div class="roster">${list.map(f => {
      const d = FOES[f.type], info = ELEMENT_INFO[f.el], best = bestElement(st, h, f);
      return `<button class="roster-row" data-uid="${f.uid}" style="--el:${info.color}"><span class="r-el">${ICON['el_' + f.el]}</span>
        <span class="r-main"><b>${d.name}${eliteTag(f)}</b><small>${intentText(st, f, plan)}</small></span>
        <span class="r-hp">${ICON.heart}${f.hp}/${f.maxHp}</span>
        <span class="r-best" title="Best element">${ICON['el_' + best]}</span></button>`;
    }).join('')}</div>`;
}

function goalsHTML() {
  const st = app.state, sc = scenarioDef(st);
  return `<h2>${sc.name}</h2><div class="goal-list">${goalOf(st).map(g => `<div class="goal ${g.done ? 'done' : ''} ${g.rule ? 'rule' : ''} ${g.meter >= 0.6 || /scared/.test(g.text) ? 'alert' : ''}">${ICON[g.done ? 'check' : g.icon] || ''}<span>${g.text}</span>${g.meter != null ? `<span class="meter"><i style="width:${Math.round(g.meter * 100)}%"></i></span>` : ''}</div>`).join('')}</div>` +
    `<p class="muted">Finish every goal before the Mist Clock fills up. Tap a hero or a foe on the board to see their card.</p>`;
}

let questTimer = 0;
function showQuest(auto) {
  const q = $('quest');
  if (!auto) speak(app.state.quest.prompts[app.state.quest.progress || 0]);
  q.hidden = false; q.classList.remove('wiggle'); void q.offsetWidth; q.classList.add('wiggle');
  clearTimeout(questTimer);
  questTimer = setTimeout(() => { q.hidden = true; fitBoard(); }, (auto ? 7000 : 6000) * (app.fast ?? 1));
  fitBoard();
}

// Frame the board between the top and bottom bars, whatever their size right now.
function fitBoard() {
  if ($('hud').hidden) return;
  const top = Math.round($('chips').getBoundingClientRect().bottom + 6);
  const bottom = Math.round(window.innerHeight - $('hud-bottom').getBoundingClientRect().top + 4);
  const m = app.scene.margins;
  if (Math.abs(m.top - top) > 6 || Math.abs(m.bottom - bottom) > 6) app.scene.setMargins(top, bottom);
}

// The Mist Die order: heroes and one Mist creatures chip, in the order this round really goes.
// A hero who dashed wears a boot; each hero chip shows the Dash tokens left as little boots.
function renderSeq() {
  const st = app.state, seq = st.seq;
  const cur = Math.min(st.seqIdx, seq.length);
  const foeAt = seq.findIndex(e => e.f != null);
  const items = [];
  seq.forEach((e, i) => {
    if (e.h != null) items.push({ h: e.h, i });
    else if (i === foeAt) items.push({ f: true, i, last: seq.length - 1 - [...seq].reverse().findIndex(x => x.f != null) });
  });
  if (foeAt < 0) items.push({ f: true, i: seq.length, last: seq.length });
  const playing = st.phase === 'hero' || st.phase === 'choice';
  const chips = items.map(it => {
    if (it.f) {
      const now = st.foeBlock || (st.phase !== 'hero' && st.phase !== 'quest' && st.phase !== 'choice' && st.phase !== 'dash');
      const done = playing && !st.foeBlock && foeAt >= 0 && cur > it.last;
      const face = st.mistRoll != null ? ['first', 'middle', 'last'][st.mistRoll] : null;
      return `<span class="oc foe ${now ? 'now' : done ? 'done' : ''}" aria-label="Mist creatures${face ? ', ' + DIE_LABEL[face].toLowerCase() : ''}">${face ? `<span class="sp">${speedIcon(face)}</span><span class="mb">${ICON.mist}</span>` : ICON.mist}</span>`;
    }
    const h = st.heroes[it.h];
    const now = playing && !st.foeBlock && it.h === st.active && cur === it.i;
    const done = playing && cur > it.i;
    const dashed = st.picks && st.picks[it.h] === true;
    const boots = h.dash > 0 ? `<span class="dashes" aria-label="${h.dash} Dash left">${ICON.boot}${h.dash}</span>` : '';
    return `<button class="oc ${now ? 'now' : done ? 'done' : ''} ${dashed ? 'dashed' : ''}" data-card="hero${it.h}" aria-label="${h.name}">${heroFace(h.cloak, h.id)}${heartsMini(h)}${boots}</button>`;
  });
  $('order').innerHTML = chips.join('<span class="arrow">›</span>');
}

function heartsMini(h) { return `<span class="hh">${ICON.heart}${h.hearts}</span>`; }

function renderOrder() {
  const st = app.state;
  if (st.init && st.seq) return renderSeq();
  const order = st.order || [0, 1];
  const idx = order.indexOf(st.active);
  const chips = order.map((slot, i) => {
    const h = st.heroes[slot];
    const cls = st.phase === 'hero' && slot === st.active ? 'now' : (st.phase === 'hero' && i < idx ? 'done' : '');
    return `<button class="oc ${cls}" data-card="hero${slot}" aria-label="${h.name}">${heroFace(h.cloak, h.id)}${heartsMini(h)}</button>`;
  });
  chips.push(`<span class="oc ${st.phase !== 'hero' && st.phase !== 'quest' && st.phase !== 'choice' ? 'now' : ''}" aria-label="Mist creatures">${ICON.mist}</span>`);
  $('order').innerHTML = chips.join('<span class="arrow">›</span>');
}

const STEP_NAMES = ['Move', 'Act', 'Throw'];
function renderSteps(n) {
  if (!$('steps')) return;
  $('steps').innerHTML = n <= 0 ? '' : STEP_NAMES.map((t, i) => `<span class="${i < n - 1 ? 'done' : i === n - 1 ? 'now' : ''}">${i + 1}. ${t}</span>`).join('');
}

function stepIndex(h) {
  if (!app.selected) return 0;
  if (h.stage === 'move') return 1;
  if (h.stage === 'roll') return 3;
  return 2;
}

const USE_ICON = { coal: 'fire', lamp: 'star', poolstone: 'dragon', pillowspot: 'rest', lever: 'shield', ringstone: 'fire', flame: 'fire' };
function renderActions() {
  const st = app.state;
  const bar = $('actions'), chip = $('turn-chip');
  app.scene.clearMarks();
  // the gold finish square: only once every other goal is done (the scenario decides)
  if (app.scene.setGoalSquares(finishSquares(st))) app.goldPending = true;
  if (st.danger && st.danger.length && st.phase !== 'quest') app.scene.markTiles(st.danger, 'danger');
  // always show what the foes will do next (footprints + who they will bump), unless something is mid-animation
  // (the practice game shows them from its Mist creatures' beat on)
  app.scene.showIntents(st.phase === 'hero' && !app.busy && activeHero(st).stage !== 'roll' && (!app.practice || app.practice.feet) ? previewFoes(st) : null);
  // and where each baby dragon will waddle when this hero ends their turn (Scenario 9)
  app.scene.showFollows(st.phase === 'hero' && !app.busy ? previewFollowers(st) : null, st);
  if (st.phase !== 'hero' || app.busy) {
    app.scene.setFocus(st.phase === 'hero' ? st.active : -1, false);
    bar.innerHTML = '';
    renderSteps(-1);
    chip.innerHTML = st.phase === 'quest' ? `<span class="say">${st.quest.chip || 'Puzzle time! The young hero taps the glowing square. Tap Puzzle to hear it again.'}</span>` : '';
    if (st.phase === 'quest' && !app.busy) {
      const q = st.quest;
      if (q.guide) app.scene.markTiles([q.answer[q.progress || 0]], 'quest');
      else if ((q.progress || 0) === 0 && q.from) app.scene.markTiles([q.from], 'quest');
      if (app.questAnswer) app.scene.markTiles([app.questAnswer], 'hint');
      // the finale's hunt: where the ripples came back warm or cold
      for (const t of q.taps || []) app.scene.markTiles([[t.x, t.y]], t.clue);
      if (q.splashAt) app.scene.markTiles([q.splashAt], 'hint');
    }
    return;
  }
  const h = activeHero(st), o = options(st);
  if (app.goldPending && app.practice) app.goldPending = false; // the coach says it
  if (app.goldPending) { app.goldPending = false; setTimeout(() => toastHint(scenarioDef(st).finishSay || 'The gold square is the finish! Get there to win.'), 400); }
  const n = stepIndex(h);
  renderSteps(n);
  app.scene.setFocus(st.active, n === 1);
  const mini = `<button class="mini" data-card="hero${h.slot}">${heroFace(h.cloak, h.id)}<span>${h.name}</span>${heartsMini(h)}<span class="elm">${ICON['el_' + h.main]}</span></button>`;
  const tools = `<button class="icon-btn" id="btn-hint" aria-label="Hint">${ICON.owl}</button>`;
  const canUndo = !!(app.undo && !h.acted && h.stage === 'action');
  const btns = [];
  let say = '';
  if (n === 0) {
    say = `${h.name}'s turn! Tap ${h.name} on the board to start.`;
    btns.push(`<button class="act start" data-act="select">${heroFace(h.cloak, h.id)}<span>Start ${h.name}'s turn</span></button>`);
    app.scene.markTiles([[h.x, h.y]], 'hint');
  } else if (n === 1) {
    say = o.attacks.length ? `Move up to ${h.steps} squares (tap a glowing circle), or tap the red foe to attack from here.` : `Move up to ${h.steps} squares: tap a glowing circle, or Stay here.`;
    app.scene.markTiles(o.attacks.map(u => foeXY(u)), "attack");
    // the practice game lights only the one square the hand points at
    const mt = app.practice && app.coach.moveTile();
    app.scene.markTiles(o.moves.filter(m => !mt || (m.x === mt[0] && m.y === mt[1])).map(m => [m.x, m.y]), 'move');
    if (o.burst) btns.push(`<button class="act team" data-act="burst">${ICON.wind}<span>Burst +2</span></button>`);
    btns.push(`<button class="act" data-act="stay">${ICON.check}<span>Stay here</span></button>`);
  } else if (n === 2) {
    if (app.mode === 'roar') { say = 'Tap any foe for Ember to ROAR at!'; app.scene.markTiles(roarTargets().map(f => [f.x, f.y]), 'target'); }
    else if (app.mode === 'target') { say = TARGET_SAY[app.armed] || 'Tap the foe to toss your caber at!'; app.scene.markTiles(armedTargets().map(u => foeXY(u)), 'target'); }
    else if (app.mode === 'dir') { say = 'Tap an arrow to pick a direction!'; app.scene.markArrows(h.x, h.y, ['N', 'E', 'S', 'W'].filter(d => inBoard(h.x, h.y, d))); }
    else if (app.mode === 'tile') { say = 'Tap a glowing square!'; app.scene.markTiles(app.tileChoices, 'target'); }
    else {
      say = o.attacks.length ? 'Pick one action. Tap a red foe to attack it!' : 'Pick one action, or tap Done.';
      app.scene.markTiles(o.attacks.map(u => foeXY(u)), 'attack');
    }
    if (o.roar) btns.push(`<button class="act roar ${app.mode === 'roar' ? 'armed' : ''}" data-act="roar">${faceSVG('ember', '#e0703a') || ICON.dragon}<span>ROAR!</span></button>`);
    if (o.attacks.length) btns.push(`<button class="act hot" data-act="attack">${ICON.bonk}<span>Attack</span></button>`);
    for (const id of o.uses) {
      const ob = st.objects.find(x => x.id === id);
      btns.push(`<button class="act hot" data-use="${id}">${ICON[USE_ICON[ob.type] || ob.type] || ICON.hand}<span>${ob.useLabel || 'Use'}</span>${ob.free ? '<i class="free-tag">free</i>' : ''}</button>`);
    }
    for (const p of o.powers) {
      const def = POWERS[p.power];
      btns.push(`<button class="act team ${app.armed === p.power ? 'armed' : ''}" data-power="${p.power}" ${p.ok ? '' : 'data-why="' + esc(p.why) + '" style="opacity:.45"'}>${ICON[def.icon] || ICON.star}<span>${def.name}</span></button>`);
    }
    if (o.rest) btns.push(`<button class="act" data-act="rest">${ICON.rest}<span>Rest +2♥</span></button>`);
    // changed your mind about the move? walk back before doing anything else
    if (canUndo) btns.push(`<button class="act undo" data-act="undo">${ICON.undo}<span>Undo move</span></button>`);
    btns.push(`<button class="act go" data-act="end">${ICON.check}<span>Done</span></button>`);
  } else {
    const p = h.pending;
    const info = ELEMENT_INFO[p.el];
    say = 'Throw the dragon dice! Stars hit, sparks wake Ember.';
    btns.push(`<button class="act roll" data-act="roll">${dragonDie(1, p.el || 'fire')}<span>Throw ${p.dice} ${info.name} dice!</span></button>`);
  }
  if (n > 0 && n < 3) {
    if (o.highfive) btns.unshift(`<button class="act" data-act="highfive">${ICON.hand}<span>High Five</span></button>`);
    if (o.cards.length) btns.unshift(`<button class="act team" data-act="cards">${ICON.card}<span>Dragon Card</span></button>`);
  }
  chip.innerHTML = mini + `<span class="say">${say}</span>` + tools;
  bar.innerHTML = btns.join('');
  sayStep(n, h, say);
  bar.classList.toggle('many', btns.length > 5);
}
// The prompt under the hero is read aloud when the step changes, once the narrator is quiet. The young hero hears
// it every turn; the grown-up only the first two times each step comes up in an adventure. Step 0 (whose turn)
// is said by the turn banner, and an armed power already said its own "Tap a foe..." line.
function sayStep(n, h, say) {
  const st = app.state, key = `${st.round}|${st.active}|${n}|${app.mode || ''}|${say}`;
  if (app.stepSaid === key) return;
  app.stepSaid = key;
  if (app.practice) return; // the coach does the talking
  if (n === 0 || ['roar', 'target', 'dir'].includes(app.mode)) return;
  if (!app.stepSeen || app.stepSeen.id !== app.scenarioId) app.stepSeen = { id: app.scenarioId };
  const kind = `${h.slot}|${n}|${app.mode || ''}`;
  app.stepSeen[kind] = (app.stepSeen[kind] || 0) + 1;
  if (h.slot === 1 && app.stepSeen[kind] > 2) return;
  setTimeout(() => { if (app.stepSaid === key && !app.busy && !voiceBusy()) speak(say); }, 700);
}
// how many times something has come up in this adventure (counts this time)
function seenTimes(what) {
  if (!app.sayCount || app.sayCount.id !== app.scenarioId) app.sayCount = { id: app.scenarioId };
  return (app.sayCount[what] = (app.sayCount[what] || 0) + 1);
}
// which of n wordings to use next: any but the one used last time
function pickSay(what, n) {
  app.sayLast = app.sayLast || {};
  const last = app.sayLast[what] ?? -1;
  let k = Math.floor(Math.random() * (n - (last >= 0 ? 1 : 0)));
  if (last >= 0 && k >= last) k++;
  return (app.sayLast[what] = k);
}
const FOE_PHASE_SUB = ['Here they come!', 'Watch out, heroes!', 'Uh oh, here comes the Mist!'];
// foes the armed power can be aimed at: next to you (Caber Toss), in a line (Skimming Stone), or nearby (Bramble Snare)
const TARGET_SAY = { skim: 'Tap a foe in a straight line to skim a stone at!', snare: 'Tap a foe for the brambles to grab!' };
function armedTargets() {
  const st = app.state, h = activeHero(st);
  if (app.armed === 'skim') return skimTargets(st, h);
  if (app.armed === 'snare') return snareTargets(st, h);
  return options(st).attacks;
}
function roarTargets() { return app.state.foes.filter(f => f.hp > 0 && !f.untargetable && !(f.lurk && app.state.fog[key(f.x, f.y)])); }
function foeXY(uid) { const f = app.state.foes.find(x => x.uid === uid); return [f.x, f.y]; }
function inBoard(x, y, d) { const D = { N: [0, 1], S: [0, -1], E: [1, 0], W: [-1, 0] }[d]; const nx = x + D[0], ny = y + D[1]; return nx >= 0 && ny >= 0 && nx < COLS && ny < ROWS; }
function esc(s) { return String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]); }

document.addEventListener('click', e => {
  const r = e.target.closest('.roster-row'); if (!r || !app.state) return;
  const f = app.state.foes.find(x => x.uid === +r.dataset.uid); if (f) { sfx.tap(); showFoeCard(f); }
});
// a foe's card with what it will do next and the best element against it for the hero whose turn it is
function foeCard(f) {
  const st = app.state, h = activeHero(st);
  return foeCardHTML(f, { next: intentText(st, f), best: st.phase === 'hero' ? { el: bestElement(st, h, f), who: h.name } : null });
}

function showFoeCard(f) { showCard(foeCard(f)); speak(foeCardSay(f.type, f.el, !!f.elite)); }
function showCard(html) {
  $('card-body').innerHTML = html;
  overlay('scr-card', true);
}
function howToPlayHTML() {
  return `<h2>How to play</h2>
  <p><b>Each round</b> the Mist Die says when the Mist creatures go: first (fast as a hare), in the middle (a Highland cow) or last (slow as a sloth). The young hero goes before the grown-up. If the creatures go before you, spend a <b>Dash</b> to jump to the front (your Speed is how many Dashes you get). The Mist Clock goes up 1 every round. Finish the goal before it reaches 8!</p>
  <p><b>On your turn:</b> move, then do ONE thing: attack, use your power, rest, or use something next to you (feed the fire, light a lamp, untie a knot, pick heather). <b>Free</b> any time: High Five, Dragon Cards, and opening a chest you walk onto.</p>
  <p><b>One on a square:</b> walk around Mist creatures and things (Isla can glide over them). Friends step aside to let you past, but you can't stop on their square. Walk <b>next to</b> something to find or pick it up: touching a side, not a corner. Treasure chests are the one thing you walk <b>onto</b>.</p>
  <p><b>Attacking:</b> pick an element and throw its dice (your card shows 1 to 5). The right element turns <b>2 dice gold</b> (more double stars). The wrong one turns 2 dice black (no double stars).</p>
  <p class="dice-key"><span>${dragonDie(1, 'fire')} 1 heart</span><span>${dragonDie(2, 'fire')} 2 hearts</span><span>${dragonDie(0, 'fire')} a spark for Ember</span></p>
  <p><b>Ember's meter:</b> ${SPARKS_FULL} sparks fill it. Then the young hero can ROAR: ${ROAR_HEARTS} hearts off any foe.</p>
  <p><b>Mist creatures</b> throw their own dark <b>Mist dice</b> when they bump you: <span class="dice-key mist-key"><span>${mistDie(1)} 1 heart</span><span>${mistDie(2)} 2 hearts</span><span>${mistDie(0)} a miss</span></span> The number by a foe shows how many it will throw.</p>
  <p><b>The Mist Die</b> shows how fast they are this round: a hare is <b>fast</b> (they go first), a Highland cow is <b>medium</b> (in the middle), a sloth is <b>slow</b> (they go last).</p>
  <p><b>Gold square:</b> when only one thing is left to do, a finish square turns gold. Stand on it to win!</p>
  ${elementWheelSVG()}
  <p class="tiny muted">Fire melts Ice · Ice freezes Wind · Wind blows away Earth · Earth soaks up Water · Water puts out Fire</p>`;
}

// ---------------------------------------------------------------- input
function wireUI() {
  $('chips').addEventListener('click', e => {
    if (e.target.closest('#chip-goal')) { sfx.tap(); showCard(goalsHTML()); if (!app.practice) speak('Your goal: ' + goalOf(app.state).filter(g => !g.done).map(g => g.text).join('. ')); }
    else if (e.target.closest('#chip-quest')) { sfx.tap(); showQuest(false); }
    else if (e.target.closest('#chip-ember')) { sfx.tap(); const n = app.state.sparks; toastHint(n >= SPARKS_FULL ? 'Ember is ready! On the young hero\'s turn, tap ROAR!' : `Ember's meter: ${n} of ${SPARKS_FULL} sparks. Every spark on the dice fills it!`); }
    else if (e.target.closest('#chip-foes')) { sfx.tap(); showCard(foeRosterHTML()); speak('Here are the Mist creatures. Tap one to see its card.'); }
  });
  $('quest').addEventListener('click', () => { clearTimeout(questTimer); $('quest').hidden = true; fitBoard(); });
  window.addEventListener('resize', () => setTimeout(fitBoard, 50));
  $('btn-new').onclick = async () => {
    unlockAudio(); sfx.good();
    const s = app.save;
    if (s.heroes && s.progress && (s.run || Object.keys(s.progress.done || {}).length)) {
      const pick = await pickSheet('Start a brand new adventure? Your saved game will be gone.', [
        { id: 'new', label: 'Start new', help: 'Pick heroes and begin at Edinburgh Castle.' },
      ], { kicker: 'New adventure?', speakIt: true, cancel: 'Keep my saved game' });
      if (pick !== 'new') return;
    }
    startCreate();
  };
  $('btn-continue').onclick = () => { unlockAudio(); sfx.good(); continueCampaign(); };
  wireTitleMenu();
  $('btn-signin').onclick = () => signIn();
  wireCreate();
  $('board').addEventListener('pointerup', onBoardTap);
  wireBoardZoom();
  $('btn-zoom-reset').addEventListener('click', () => { sfx.tap(); app.scene.resetView(); $('btn-zoom-reset').hidden = true; });
  $('actions').addEventListener('click', onAction);
  $('turn-chip').addEventListener('click', e => {
    if (e.target.closest('#btn-undo')) return doUndo();
    if (e.target.closest('#btn-hint')) return doHint();
    const c = e.target.closest('[data-card]'); if (c) openCardFor(c.dataset.card);
  });
  $('order').addEventListener('click', e => { const c = e.target.closest('[data-card]'); if (c) openCardFor(c.dataset.card); });
  $('btn-card-close').onclick = () => { sfx.tap(); overlay('scr-card', false); };
  $('btn-menu').onclick = () => { sfx.tap(); openSettings(false); };
  $('btn-menu-close').onclick = () => { sfx.tap(); overlay('scr-menu', false); if (app.settingsFromTitle) overlay('scr-more', true); };
  $('btn-menu-help').onclick = () => { sfx.tap(); overlay('scr-menu', false); openHowTo(); };
  $('btn-menu-restart').onclick = async () => {
    overlay('scr-menu', false);
    if (!app.state || app.busy) return;
    if (app.practice) { const after = app.practice.after; leaveBoard(); return startPractice(after); }
    const pick = await pickSheet('Start this adventure again from the very beginning?', [
      { id: 'restart', label: 'Start again', help: 'The board goes back to the start.' },
    ], { kicker: 'Restart?', speakIt: true, cancel: 'Keep playing' });
    if (pick === 'restart') { track('restart', whereNow()); $('hud').hidden = true; startScenario(app.scenarioId); }
  };
  $('btn-menu-title').onclick = () => {
    overlay('scr-menu', false);
    if (app.practice) return endPractice(false);
    if (app.playing) track('stop', whereNow()); saveRun(); leaveBoard();
    $('hud').hidden = true; stopDrone(); stopVoice(); titleBoard(); show('scr-title'); updateTitle();
  };
  $('btn-map-title').onclick = () => {
    sfx.tap(); stopVoice(); $('map-wrap').onclick = null; titleBoard(); show('scr-title'); updateTitle();
  };
  for (const [id, k] of [['set-sound', 'sound'], ['set-music', 'music'], ['set-voice', 'voice'], ['set-calm', 'calm']]) {
    $(id).onchange = e => { app.save.settings[k] = e.target.checked; applySettings(); app.scene.calm = app.save.settings.calm; persist(); };
  }
  $('set-foes').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    sfx.tap(); app.save.settings.foes = b.dataset.v; applySettings(); persist();
  });
  $('banner').addEventListener('click', () => { if (app.bannerDone) app.bannerDone(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stopVoice(); });
}

// ---------------------------------------------------------------- title menu: characters, how to play, story, settings
function openSettings(fromTitle) {
  app.settingsFromTitle = fromTitle;
  for (const id of ['btn-menu-help', 'btn-menu-restart', 'btn-menu-title', 'menu-saved']) $(id).hidden = fromTitle;
  $('btn-menu-close').textContent = fromTitle ? 'Back' : 'Keep playing';
  overlay('scr-menu', true);
}
function wireTitleMenu() {
  $('more-ico').innerHTML = ICON.menu;
  for (const el of document.querySelectorAll('#scr-more [data-ico]')) el.innerHTML = ICON[el.dataset.ico] || '';
  const back = () => overlay('scr-more', true);
  $('btn-more').onclick = () => { unlockAudio(); sfx.tap(); overlay('scr-more', true); };
  $('btn-more-close').onclick = () => { sfx.tap(); overlay('scr-more', false); };
  $('btn-more-settings').onclick = () => { sfx.tap(); overlay('scr-more', false); openSettings(true); };
  $('btn-more-story').onclick = () => { sfx.tap(); overlay('scr-more', false); playPrologue().then(() => { titleBoard(); show('scr-title'); }); };
  $('btn-more-practice').onclick = () => { unlockAudio(); sfx.good(); overlay('scr-more', false); startPractice('title'); };
  $('btn-more-chars').onclick = () => { sfx.tap(); overlay('scr-more', false); openCharacters(); };
  $('btn-more-record').onclick = () => { sfx.tap(); overlay('scr-more', false); openRecord(); };
  $('btn-record-close').onclick = () => { sfx.tap(); stopVoice(); overlay('scr-record', false); back(); };
  $('record-body').addEventListener('click', e => {
    const r = e.target.closest('[data-replay]');
    if (r) { sfx.good(); return replay(+r.dataset.replay); }
    const t = e.target.closest('[data-badge],[data-item],.award'); if (!t) return;
    sfx.tap();
    const a = recordAward(t, app.save.progress);
    if (a) { showAwardCard(a); speak(awardSay(a)); } else speak(recordSay(t, app.save.progress));
    t.classList.remove('wiggle'); void t.offsetWidth; t.classList.add('wiggle');
  });
  $('btn-more-howto').onclick = () => { sfx.tap(); overlay('scr-more', false); openHowTo(back); };
  $('btn-chars-close').onclick = () => { sfx.tap(); stopVoice(); overlay('scr-chars', false); back(); };
  $('chars-body').addEventListener('click', e => {
    const t = e.target.closest('[data-cast]'); if (!t) return;
    sfx.tap();
    const c = CAST.find(x => x.id === t.dataset.cast);
    if (t.dataset.locked) { showCard(castLockedHTML(c.id)); return speak(castIntroSay(c)); }
    showCard(castCardHTML(c.id, castFreed(c, app.save.progress)));
    speak(castCardSay(c, castFreed(c, app.save.progress)));
  });
  $('btn-howto-back').onclick = () => { sfx.tap(); howto.page > 0 ? howtoGo(howto.page - 1) : closeHowTo(); };
  $('btn-howto-next').onclick = () => { sfx.tap(); howto.page < HOWTO_PAGES.length - 1 ? howtoGo(howto.page + 1) : closeHowTo(); };
  $('howto-dots').addEventListener('click', e => { const d = e.target.closest('[data-page]'); if (d) { sfx.tap(); howtoGo(+d.dataset.page); } });
  $('howto-body').addEventListener('click', e => {
    if (e.target.closest('#ht-practice')) { sfx.good(); howto.done = null; stopVoice(); overlay('scr-howto', false); return startPractice('title'); }
    if (!e.target.closest('#ht-throw')) return;
    sfx.hit();
    const r = demoThrow();
    const row = $('ht-try-row');
    row.innerHTML = r.html; row.classList.remove('tumble'); void row.offsetWidth; row.classList.add('tumble');
    $('ht-try-say').textContent = r.say;
    speak(r.say);
  });
}
function openCharacters() {
  // characters you haven't met yet stay a glowing "?" silhouette, like the Next time... preview
  const playing = app.state && app.state.phase !== 'over' ? app.scenarioId : null;
  $('chars-body').innerHTML = castGalleryHTML(c => castMet(c, app.save.progress, playing), c => castFreed(c, app.save.progress));
  $('chars-body').closest('.sheet').scrollTop = 0;
  overlay('scr-chars', true);
}
const howto = { page: 0, done: null };
function openHowTo(done = null) { howto.done = done; howtoGo(0); overlay('scr-howto', true); }
function closeHowTo() { stopVoice(); overlay('scr-howto', false); const d = howto.done; howto.done = null; if (d) d(); }
function howtoGo(i) {
  howto.page = i;
  const p = HOWTO_PAGES[i], last = i === HOWTO_PAGES.length - 1;
  $('howto-step').textContent = `How to play · ${i + 1} of ${HOWTO_PAGES.length}`;
  $('howto-title').textContent = p.title;
  $('howto-body').innerHTML = p.html();
  // from the title, the first page offers the practice game (one tap to learn by playing)
  if (i === 0 && !app.playing) $('howto-body').insertAdjacentHTML('afterbegin', `<button class="btn big primary ht-practice" id="ht-practice">${ICON.star}<span>Play the practice game</span></button>`);
  $('howto-dots').innerHTML = HOWTO_PAGES.map((_, k) => `<button class="dot ${k === i ? 'on' : ''}" data-page="${k}" aria-label="Page ${k + 1}"></button>`).join('');
  $('btn-howto-back').textContent = i === 0 ? 'Close' : 'Back';
  $('btn-howto-next').textContent = last ? 'Got it!' : 'Next';
  $('howto-body').closest('.sheet').scrollTop = 0;
  speak(p.say);
}

function openCardFor(tag) {
  sfx.tap();
  const st = app.state;
  if (tag.startsWith('hero')) { const h = st.heroes[+tag.slice(4)]; showCard(heroCardHTML(h.id, { name: h.name, cloak: h.cloak, live: h })); speak(heroCardSay(h.id, h.name)); }
}

// Easter egg: tap your own hero again and they show off a little dance
const DANCE_LINES = { rory: ['Ember, wings out!', 'Dragon flap!', 'Rawr! That means hello.'], isla: ['Compass spin!', 'North, south, east, WHEE!', 'Follow me!'],
  hamish: ['Highland fling!', 'Hooch!', 'Mind the caber!'], morag: ['Moon twirl!', 'Snowflakes, dance with me!', 'A little frost magic!'],
  callum: ['Splish splash!', 'Skip, skip, skip!', 'Race you!'], flora: ['Heather hop!', 'Grow, little bramble!', 'Hello, flowers!'],
  angus: ['A wee tune!', 'Pipes up!', 'Dance along!'], effie: ['Clang clang!', 'Hammer time!', 'Hot coals, happy feet!'] };
let danceN = 0;
function heroDance(h) {
  const lines = DANCE_LINES[h.id] || ['Hooray!'];
  sfx.good();
  app.scene.dance(app.scene.heroObjs[h.slot], danceN % 2 ? 'wiggle' : 'spin');
  bubbleQuick(lines[danceN++ % lines.length]);
}

function selectHero() {
  app.selected = true; sfx.good();
  const h = activeHero(app.state);
  app.scene.hop(app.scene.heroObjs[h.slot], 1, 0.4);
  renderActions();
  const o = options(app.state);
  if (h.stage === 'move' && !o.moves.length) act({ t: 'stay' });
}

// Pinch (or mouse wheel) to zoom the board, drag to move it around, like the Living Map.
// A drag or pinch never counts as a tap on a square. The corner button shows the whole board again.
function wireBoardZoom() {
  const el = $('board'), pts = new Map();
  let moved = 0, pinch = null, last = null;
  const sync = () => { $('btn-zoom-reset').hidden = !app.scene.zoomed; $('btn-zoom-reset').style.bottom = (app.scene.margins.bottom + 8) + 'px'; };
  el.addEventListener('pointerdown', e => {
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try { el.setPointerCapture(e.pointerId); } catch { /* fine without */ }
    if (pts.size === 1) { moved = 0; last = { x: e.clientX, y: e.clientY }; app.boardDragged = false; }
    if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) }; app.boardDragged = true; }
  });
  el.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size >= 2 && pinch) {
      const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch.d > 10) app.scene.zoomAt(d / pinch.d, (a.x + b.x) / 2, (a.y + b.y) / 2);
      pinch.d = d; sync();
    } else if (pts.size === 1 && last) {
      const dx = e.clientX - last.x, dy = e.clientY - last.y;
      moved += Math.abs(dx) + Math.abs(dy);
      if (moved > 12) { app.boardDragged = true; if (app.scene.zoomed) app.scene.panBy(dx, dy); }
      last = { x: e.clientX, y: e.clientY };
    }
  });
  const end = e => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; if (!pts.size) last = null; };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  el.addEventListener('wheel', e => { e.preventDefault(); app.scene.zoomAt(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX, e.clientY); sync(); }, { passive: false });
  app.syncZoomButton = sync;
}

function onBoardTap(e) {
  unlockAudio();
  if (app.boardDragged) return; // that was a drag or a pinch, not a tap (cleared when the next touch starts)
  const st = app.state;
  // easter egg: poking Ember never uses up the tap
  if (st && !$('hud').hidden) maybePokeEmber(app.scene, e.clientX, e.clientY);
  if (!st || app.busy || $('hud').hidden) return;
  const pk = app.scene.pick(e.clientX, e.clientY);
  if (!pk) return;
  if (st.phase === 'quest') { const g = pk.ground || pk; return act({ t: 'quest', x: g.x, y: g.y }); }
  if (st.phase !== 'hero') return;
  // the finger may touch a tall character standing on the square behind; take whichever square makes sense right now
  const cands = [pk.ground, ...pk.alts].filter(Boolean);
  if (app.practice && app.coach.on) { const t = app.coach.boardTap(cands); if (t) boardTapAt(t); return; }
  const p = cands.find(c => tapMeans(c) !== 'nothing') || cands[0];
  boardTapAt(p);
}

// one of the haggis's lines (script.js HAGGIS_SAY), never the same one twice in a row
const haggisLast = {};
function haggisSays(kind, ok = () => true) {
  const all = HAGGIS_SAY[kind].filter(ok), fresh = all.filter(l => l !== haggisLast[kind]), from = fresh.length ? fresh : all;
  return (haggisLast[kind] = from[Math.floor(Math.random() * from.length)]);
}
const haggisPic = () => hasArt('haggis') ? `<img src="${artURL('haggis', true)}" alt="">` : ICON.haggis;
// he pops his head onto the victory or Retreat card and speaks first, then the narrator carries on
function haggisOnCard(kind) {
  const line = haggisSays(kind);
  $('outcome-haggis').innerHTML = `<div class="hh-pic">${haggisPic()}</div><p><b>The wee haggis</b>“${line}”</p>`;
  return { text: line, voice: 'haggis' };
}

// the wee haggis hides on a random square: land on it or next to it and he pops up to say hullo.
// Meeting him counts once per board; all 12 earn the Haggis Hunter sticker.
async function meetHaggis() {
  if (!app.state || app.state.outcome || app.practice) return;
  let met = null;
  try { met = await maybeMeetHaggis(app.scene, app.state); } catch (err) { console.error('haggis skipped:', err); return; }
  if (!met) return;
  const p = app.save.progress;
  let n = 0, all = false;
  if (met.isNew && p) {
    p.haggis = p.haggis || {};
    p.haggis[app.scenarioId] = true;
    n = Object.keys(p.haggis).length;
    all = n >= HAGGIS_TOTAL && !(p.stickers || []).includes('haggis');
    if (all) (p.stickers = p.stickers || []).push('haggis');
    persist();
  }
  const hello = HAGGIS_HELLO[app.scenarioId] || HAGGIS_HELLO[1];
  // a shy wee squeak first (not "You found me!" twice in a row), then this board's own hello
  const shy = haggisSays(met.isNew ? 'shy' : 'again', l => !(/found me/.test(l) && /found me/.test(hello)));
  preload(hello, 'haggis');
  const t = document.createElement('div');
  t.className = 'haggis-hello';
  t.innerHTML = `<div class="hh-pic">${haggisPic()}</div><div class="hh-say"><b>The wee haggis!</b><span class="hh-line">“${shy}”</span>${met.isNew ? `<span class="hh-count">${all ? 'All 12 found! Haggis Hunter sticker!' : `Found ${n} of ${HAGGIS_TOTAL}`}</span>` : ''}</div>`;
  document.body.appendChild(t);
  const k = app.fast ?? 1;
  const skip = new Promise(r => t.addEventListener('pointerdown', r, { once: true }));
  await Promise.race([speak(shy, { voice: 'haggis' }), new Promise(r => setTimeout(r, 5000 * k)), skip]);
  t.querySelector('.hh-line').textContent = `“${hello}”`;
  await Promise.race([speak(hello, { voice: 'haggis' }), new Promise(r => setTimeout(r, 8000 * k)), skip]);
  const count = haggisLine(n, met.isNew);
  await Promise.race([count ? speak(count) : app.scene.wait(0.5), new Promise(r => setTimeout(r, 5000 * k)), skip]);
  if (all) {
    const line = haggisSays('all');
    t.querySelector('.hh-line').textContent = `“${line}”`;
    await Promise.race([speak(line, { voice: 'haggis' }), new Promise(r => setTimeout(r, 9000 * k)), skip]);
  }
  t.classList.add('bye');
  setTimeout(() => t.remove(), 400);
  await met.bye();
}

function tapMeans(p) {
  const st = app.state, h = activeHero(st);
  const f = st.foes.find(x => x.hp > 0 && x.x === p.x && x.y === p.y);
  const heroHere = st.heroes.find(x => x.x === p.x && x.y === p.y);
  if (!app.selected) return heroHere === h ? 'select' : 'nothing';
  const o = options(st);
  if (app.mode === 'tile') return app.tileChoices.some(([x, y]) => x === p.x && y === p.y) ? 'tile' : 'nothing';
  if (app.mode === 'roar') return f && roarTargets().includes(f) ? 'roar' : 'nothing';
  if (app.mode === 'target') return f && armedTargets().includes(f.uid) ? 'target' : 'nothing';
  if (app.mode === 'dir') return dist(p.x, p.y, h.x, h.y) === 1 ? 'dir' : 'nothing';
  if (f && o.attacks.includes(f.uid)) return 'attack';
  if (h.stage === 'move' && o.moves.some(m => m.x === p.x && m.y === p.y)) return 'move';
  if (st.objects.some(x => !x.gone && x.x === p.x && x.y === p.y && o.uses.includes(x.id))) return 'use';
  return 'nothing';
}

function boardTapAt(p) {
  const st = app.state;
  const h = activeHero(st);
  const f = st.foes.find(x => x.hp > 0 && x.x === p.x && x.y === p.y);
  const heroHere = st.heroes.find(x => x.x === p.x && x.y === p.y);
  // step 1: tap your hero
  if (!app.selected) {
    if (heroHere === h) return selectHero();
    if (f) return showFoeCard(f);
    if (heroHere) return toastHint(`It's ${h.name}'s turn! Tap ${h.name} to start.`);
    return toastHint(`Tap ${h.name} (with the gold ring) to start the turn!`);
  }
  const o = options(st);
  if (h.stage === 'roll') return toastHint('Tap the big Throw button!');
  if (app.mode === 'roar') {
    if (f && roarTargets().includes(f)) { cancelArm(true); return act({ t: 'roar', uid: f.uid }); }
    cancelArm(); return;
  }
  if (app.mode === 'dir') {
    const d = dirFrom(h.x, h.y, p.x, p.y);
    if (!d) { cancelArm(); return; }
    const pw = app.armed; cancelArm(true);
    return act({ t: 'power', power: pw, dir: d });
  }
  if (app.mode === 'target') {
    if (f && armedTargets().includes(f.uid)) { const pw = app.armed; cancelArm(true); return act({ t: 'power', power: pw, uid: f.uid }); }
    cancelArm(); return;
  }
  if (app.mode === 'tile') {
    if (app.tileChoices.some(([x, y]) => x === p.x && y === p.y)) { const pw = app.armed; cancelArm(true); return act({ t: 'power', power: pw, x: p.x, y: p.y, who: h.slot }); }
    cancelArm(); return;
  }
  if (f && o.attacks.includes(f.uid)) return chooseElement(f);
  if (h.stage === 'move' && o.moves.some(m => m.x === p.x && m.y === p.y)) return act({ t: 'move', x: p.x, y: p.y });
  const ob = st.objects.find(x => !x.gone && x.x === p.x && x.y === p.y && o.uses.includes(x.id));
  if (ob) return act({ t: 'use', id: ob.id });
  if (f) return showFoeCard(f);
  if (heroHere === h) return heroDance(h);
  if (heroHere) return openCardFor('hero' + heroHere.slot);
  // a treasure chest opens when you walk onto it
  const chest = st.objects.find(x => !x.gone && x.type === 'treasure' && !x.hidden && x.x === p.x && x.y === p.y);
  if (chest) return toastHint(h.stage === 'move' ? `Walk onto the chest to open it! It is ${dist(h.x, h.y, chest.x, chest.y)} steps away.` : 'Next turn, walk onto the chest to open it!');
  const near = st.objects.find(x => !x.gone && x.use && x.x === p.x && x.y === p.y);
  if (near && guardedNow(st, near)) return toastHint('A Mist creature is right next to it. Bonk it away first!');
  if (near) return toastHint(near.useRange > 1 ? `Get within ${near.useRange} squares of it, then tap ${near.useLabel || 'Use'}!` : `Walk next to it first, then tap ${near.useLabel || 'Use'}!`);
  // one thing per square: things you find are picked up from next to them, everything else you walk around
  const thing = blockingObjectAt(st, p.x, p.y);
  if (thing && FIND_HINT[thing.type]) return toastHint(FIND_HINT[thing.type]);
  if (thing && h.stage === 'move') return toastHint('Only one thing fits on a square. Pick another one!');
  if (h.stage === 'move') toastHint('Too far! Tap one of the glowing circles, or Stay here.');
  else toastHint('You already moved. Pick an action, or tap Done.');
}

// attack: pick an element, see its dice, throw. No numbers to read: the dice are the odds, and the foe's
// hearts glow when this pick will probably pop it.
function heartsRow(hp, glow) {
  return `<span class="pk-hearts ${glow ? 'glow' : ''}">${Array.from({ length: hp }, () => `<i>${ICON.heart}</i>`).join('')}</span>`;
}
function chooseElement(f) {
  const st = app.state, h = activeHero(st);
  const foeEl = ELEMENT_INFO[f.el];
  const opts = ELEMENTS.map(el => {
    const d = attackDice(st, h, el, f);
    return { el, n: d.n, m: d.m, gold: d.gold, black: d.black, kinds: diceKinds(d.n, d.gold, d.black), p: chanceAtLeast(d.n, f.hp, d.gold, d.black) };
  });
  let pick = bestElement(st, h, f);
  const name = FOES[f.type].name;
  const sheet = $('scr-choice').querySelector('.sheet');
  sheet.classList.remove('kid'); sheet.classList.add('picker');
  $('choice-kicker').textContent = `${h.name} attacks!`;
  $('choice-options').classList.add('compact');
  const draw = () => {
    const o = opts.find(x => x.el === pick), info = ELEMENT_INFO[pick];
    const sayTxt = o.m > 0 ? `<em>${info.why}</em> 2 gold dice!` : o.m < 0 ? `<span class="w">${foeEl.why}</span> 2 black dice.` : `${info.name}: ${o.n} ${o.n === 1 ? 'die' : 'dice'}.`;
    $('choice-prompt').innerHTML = `<span class="pk-foe">${faceSVG(f.type, foeEl.color) || ICON.mist}<span><b>${name}${eliteTag(f)}</b>${heartsRow(f.hp, o.p >= 0.5)}</span><span class="pk-el">${ICON['el_' + f.el]}</span></span>`;
    const hand = o.kinds.map(k => `<span class="die">${dragonDie(1, pick, k)}</span>`).join('');
    $('choice-options').innerHTML = `<div class="pk-say">${sayTxt}</div>
      <div class="pk-toks">${opts.map(x => `<button class="pk-tok ${x.el === pick ? 'sel' : ''} ${x.m < 0 ? 'dim' : ''}" data-el="${x.el}" aria-label="${ELEMENT_INFO[x.el].name}, ${x.n} dice">
        <span class="ico">${ICON['el_' + x.el]}</span><span class="pips">${x.kinds.map(k => `<i class="${k === 'gold' ? 'gd' : k === 'black' ? 'bk' : ''}" style="background:${k ? '' : ELEMENT_INFO[x.el].color}"></i>`).join('')}</span></button>`).join('')}</div>
      <div class="pk-hand" id="pk-hand">${hand}</div>
      ${st.ember !== 'egg' ? emberChip(st.sparks).replace('<button', '<div').replace('</button>', '</div>') : ''}
      <button class="btn primary big pk-throw" data-opt="throw">Throw ${o.n} ${o.n === 1 ? 'die' : 'dice'}!</button>
      <button class="opt ghost-opt" data-opt="__cancel"><b>Not now</b></button>`;
  };
  draw();
  overlay('scr-choice', true);
  // the swipe-to-throw listener lives on the window while a finger is down: always take it off again
  let swipeOff = null, thrown = false;
  const offSwipe = () => { if (swipeOff) { swipeOff(); swipeOff = null; } };
  const best = opts.find(x => x.el === pick);
  if (!app.practice) speak(best.m > 0 ? `${ELEMENT_INFO[pick].why} 2 gold dice!` : `Which element? ${ELEMENT_INFO[pick].name} is your best throw.`);
  const throwIt = () => {
    offSwipe();
    if (thrown) return; thrown = true;
    sfx.good(); overlay('scr-choice', false); sheet.classList.remove('picker'); $('choice-options').classList.remove('compact');
    $('choice-options').onclick = null; $('choice-options').onpointerdown = null;
    act({ t: 'attack', uid: f.uid, el: pick }).then(() => { if (activeHero(app.state).stage === 'roll') act({ t: 'roll' }); });
  };
  $('choice-options').onclick = e => {
    const t = e.target.closest('[data-el]');
    if (t) { pick = t.dataset.el; sfx.tap(); draw(); const o = opts.find(x => x.el === pick); speak(o.m > 0 ? `${ELEMENT_INFO[pick].why} 2 gold dice!` : o.m < 0 ? `${foeEl.why} 2 black dice.` : `${ELEMENT_INFO[pick].name}: ${o.n} ${o.n === 1 ? 'die' : 'dice'}.`); return; }
    const b = e.target.closest('[data-opt]'); if (!b) return;
    if (b.dataset.opt === '__cancel') { offSwipe(); sfx.tap(); overlay('scr-choice', false); sheet.classList.remove('picker'); $('choice-options').classList.remove('compact'); $('choice-options').onpointerdown = null; return; }
    throwIt();
  };
  // swipe up on the dice in your hand to throw them
  $('choice-options').onpointerdown = e => {
    if (!e.target.closest('#pk-hand')) return;
    offSwipe();
    const y0 = e.clientY;
    const up = ev => { offSwipe(); if (y0 - ev.clientY > 40 && $('scr-choice').classList.contains('show')) throwIt(); };
    const cancel = () => offSwipe();
    window.addEventListener('pointerup', up); window.addEventListener('pointercancel', cancel);
    swipeOff = () => { window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', cancel); };
  };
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
  if (b.dataset.use) return act({ t: 'use', id: b.dataset.use });
  if (b.dataset.power) {
    const pw = b.dataset.power, def = POWERS[pw];
    if (app.armed === pw) return cancelArm();
    if (def.needsDir) { app.mode = 'dir'; app.armed = pw; toastHint(`${def.help} Tap an arrow!`); sfx.tap(); return renderActions(); }
    if (def.needsRanged || def.needsFar) {
      app.armed = pw;
      const ts = armedTargets();
      if (ts.length === 1) { app.armed = null; return act({ t: 'power', power: pw, uid: ts[0] }); }
      app.mode = 'target'; toastHint(TARGET_SAY[pw]); sfx.tap(); return renderActions();
    }
    if (def.needsTarget) {
      const o = options(st);
      if (o.attacks.length === 1) return act({ t: 'power', power: pw, uid: o.attacks[0] });
      app.mode = 'target'; app.armed = pw; toastHint('Tap a foe next to you!'); sfx.tap(); return renderActions();
    }
    if (def.needsTile) {
      app.mode = 'tile'; app.armed = pw;
      if (pw === 'glide') app.tileChoices = glideTiles(st, h);
      else if (pw === 'tune') app.tileChoices = tuneTiles(st, h);
      else { app.tileChoices = []; for (let x = 0; x < COLS; x++) for (let y = 0; y < ROWS; y++) if (dist(h.x, h.y, x, y) <= 5 && dist(h.x, h.y, x, y) > 0) app.tileChoices.push([x, y]); }
      toastHint(pw === 'glide' ? 'Tap where to glide!' : pw === 'tune' ? `Tap where ${partnerOf(st, h).name} should go!` : 'Tap where Sorcha should gallop to!'); sfx.tap(); return renderActions();
    }
    return act({ t: 'power', power: pw });
  }
  const a = b.dataset.act;
  if (a === 'select') return selectHero();
  if (a === 'stay') return act({ t: 'stay' });
  if (a === 'burst') return act({ t: 'burst' });
  if (a === 'attack') {
    const o = options(st);
    if (o.attacks.length === 1) return chooseElement(st.foes.find(f => f.uid === o.attacks[0]));
    return toastHint('Tap the foe with the red ring!');
  }
  if (a === 'roll') return act({ t: 'roll' });
  if (a === 'roar') {
    if (app.mode === 'roar') return cancelArm();
    const ts = roarTargets();
    if (ts.length === 1) return act({ t: 'roar', uid: ts[0].uid });
    app.mode = 'roar'; app.armed = 'roar'; sfx.tap(); toastHint('Tap any foe for Ember to ROAR at!'); return renderActions();
  }
  if (a === 'cards') { if (app.practice) { const o = options(st); if (o.cards.length) return act({ t: 'card', id: o.cards[0] }); } return openCards(); }
  if (a === 'highfive') return act({ t: 'highfive' });
  if (a === 'rest') return act({ t: 'rest' });
  if (a === 'undo') return doUndo();
  if (a === 'end') return confirmDone();
}

// "Done" ends the whole turn. If the hero still has an action to use, check first: it is easy to think
// Done means "OK, I moved there".
async function confirmDone() {
  const st = app.state, h = activeHero(st), o = options(st);
  if (app.practice) {
    // Beat 4: before the Mist creatures go, light their footprints and point at the one that will walk
    app.practice.feet = true;
    const plan = previewFoes(st), mover = plan.find(p => p.path.length || p.target != null);
    app.scene.showIntents(plan);
    app.busy = true;
    await app.coach.watchFoes(mover ? mover.from : null, mover ? mover.path : []);
    app.busy = false;
    return act({ t: 'end' });
  }
  const unused = !h.acted && (o.attacks.length || o.uses.length || o.powers.some(p => p.ok) || o.rest || o.roar);
  if (!unused) return act({ t: 'end' });
  const opts = [{ id: 'back', label: 'Go back', help: 'Pick an action first, like Attack.' }];
  if (app.undo && h.stage === 'action') opts.push({ id: 'undo', label: 'Undo my move', help: 'Walk back and move again.' });
  opts.push({ id: 'end', label: 'End my turn', help: 'Skip my action this time.', cls: 'ghost-opt' });
  const pick = await pickSheet(`${h.name} still has an action! End the turn anyway?`, opts, { kicker: 'Wait a moment!', speakIt: true });
  if (pick === 'end') return act({ t: 'end' });
  if (pick === 'undo') return doUndo();
  renderActions();
}

function doUndo() {
  if (!app.undo || app.busy) return;
  sfx.tap();
  app.state = app.undo; app.undo = null;
  app.scene.sync(app.state); // puts the hero back where they started the turn
  bubbleQuick('Back you go! Move again.');
  renderHUD();
  saveRun();
}

function doHint() {
  const st = app.state;
  sfx.tap();
  const h = activeHero(st);
  if (!app.selected) return toastHint(`Hoo! Tap ${h.name} to start the turn.`);
  const a = chooseAction(clone(st), { bot: { s: 99 }, mistake: 0 });
  if (!a) return;
  const msgs = {
    move: () => { app.scene.clearMarks(); app.scene.markTiles([[a.x, a.y]], 'hint'); return `Hoo hoo! Try walking to ${coordName(a.x, a.y)}.`; },
    stay: () => 'Hoo! Stay where you are this time.',
    attack: () => `Hoo! Attack with ${ELEMENT_INFO[a.el].name}!`,
    power: () => `Hoo! Try ${POWERS[a.power].name}!`,
    rest: () => 'Hoo... Rest to get 2 hearts back.',
    highfive: () => 'Hoo! High Five your friend!',
    use: () => { const ob = st.objects.find(x => x.id === a.id); return `Hoo! Tap ${ob?.useLabel || 'Use'}!`; },
    roll: () => 'Hoo! Throw the dice!',
    roar: () => 'Hoo! Ember is ready. ROAR!',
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
  // snapshot for undo at the start of a hero's turn (before they move or choose to stay)
  const undoable = h && h.stage === 'move' && !h.moved && (a.t === 'move' || (a.t === 'stay' && options(st).moves.length));
  const snap = undoable ? clone(st) : null;
  if (snap) app.undo = snap;
  else if (a.t !== 'highfive' && a.t !== 'card') app.undo = null;
  const ev = apply(st, a);
  if (!ev.length) { sfx.nope(); if (snap) app.undo = null; return; }
  // a move that found something (a treasure, a hidden foe, a puzzle piece) can't be taken back
  if (snap && !ev.every(e => e.e === 'move' || e.e === 'stay' || e.e === 'unfogmany')) app.undo = null;
  app.busy = true; app.mode = null; app.armed = null;
  renderActions();
  const gen = app.gen || 0;
  await safePlay(ev);
  if (stale(gen)) return; // the players left the board while this was playing
  await meetHaggis();
  if (stale(gen)) return;
  app.busy = false;
  afterEvents();
}

// A glitch in an animation must never freeze the game: the rules have already moved on,
// so skip the rest of the show, tidy up and let the players carry on.
async function safePlay(ev) {
  try { await playEvents(ev); }
  catch (err) {
    console.error('animation skipped:', err);
    const tray = $('dice'); if (tray) { tray.hidden = true; tray.classList.remove('drama'); }
  }
}

function afterEvents() {
  const st = app.state;
  saveRun();
  app.scene.sync(st);
  // a new turn starts with that hero already picked up: no extra "tap your hero" step
  if (st.phase === 'hero' && !app.selected) { app.autoSelect = false; app.selected = true; const o = app.scene.heroObjs[activeHero(st).slot]; if (o) app.scene.hop(o, 1, 0.4); }
  renderHUD();
  if (st.phase === 'hero' && app.selected) { const h = activeHero(st); if (h.stage === 'move' && !options(st).moves.length) { act({ t: 'stay' }); return; } }
  if (st.phase === 'choice') return showChoice();
  if (st.phase === 'dash') return showDash();
  if (st.phase === 'over') return showOutcome();
  if (st.phase === 'quest') {
    // read the puzzle out once per step (a wrong tap or a ripple must not start it all over again)
    const k = `${app.scenarioId}#${st.quest.progress || 0}`;
    if (app.questSpoken !== k) { app.questSpoken = k; speak(st.quest.prompts[st.quest.progress || 0]); }
  } else { app.questAnswer = null; app.questSpoken = null; }
}

// ---------------------------------------------------------------- the Mist Die and Dash
const DIE_SAY = (face, kid) => face === 'first' ? 'The Mist creatures go first!'
  : face === 'middle' ? `The Mist creatures go in the middle, after ${kid}!` : 'The Mist creatures go last. Heroes first!';
// Each face shows how fast the Mist creatures are this round: a hare (fast: they go first), a Highland cow
// (medium: in the middle) or a sloth (slow: they go last).
const DIE_LABEL = { first: 'FAST', middle: 'MEDIUM', last: 'SLOW' };
const SPEED_ICON = { first: 'speed_fast', middle: 'speed_medium', last: 'speed_slow' };
const speedIcon = face => ICON[SPEED_ICON[face]] || ICON.mist;
function dieFaceHTML(face) { return `<span class="md-face ${face}">${speedIcon(face)}<b>${DIE_LABEL[face]}</b></span>`; }
async function mistDieRoll(e) {
  const st = app.state, faces = ['first', 'middle', 'last'];
  const b = $('banner');
  b.className = 'banner mistdie';
  $('banner-inner').innerHTML = `<h2>Round ${e.round}</h2><p class="md-kicker">Roll the Mist Die!</p><div class="md-die" id="md-die">${dieFaceHTML('first')}</div><p class="md-say" id="md-say">&nbsp;</p>`;
  b.hidden = false;
  const k = app.fast ?? 1;
  const tumble = app.save.settings.calm ? 3 : 9;
  for (let i = 0; i < tumble; i++) {
    const d = $('md-die'); d.innerHTML = dieFaceHTML(faces[(i + e.v + 1) % 3]); d.style.transform = `rotate(${(i % 2 ? -1 : 1) * (14 - i)}deg) scale(${1 - (i % 2) * 0.06})`;
    if (!i) sfx.diceShake();
    await new Promise(r => setTimeout(r, (70 + i * 18) * k));
  }
  const d = $('md-die'); d.innerHTML = dieFaceHTML(e.face); d.style.transform = ''; d.classList.add('landed');
  sfx.dieLand();
  if (e.face === 'first') { sfx.mist(); if (!app.save.settings.calm) app.scene.shakeCam(0.2); } else sfx.good();
  const line = DIE_SAY(e.face, st.heroes[0].name);
  $('md-say').textContent = line;
  await new Promise(res => {
    let done = false;
    const fin = () => { if (done) return; done = true; b.hidden = true; b.className = 'banner'; app.bannerDone = null; res(); };
    app.bannerDone = fin;
    speak(line);
    setTimeout(fin, 2300 * k);
  });
}

function showDash() {
  const st = app.state;
  const slot = st.picks.findIndex(p => p === null);
  if (slot < 0) return;
  const h = st.heroes[slot];
  // the Mist Die just said the creatures go before this hero, so only the question is asked
  const prompt = `Dash to the front, ${h.name}?`;
  $('choice-kicker').textContent = slot === 0 ? 'Young hero, you choose!' : 'Grown-up, you choose!';
  $('choice-prompt').textContent = prompt;
  $('scr-choice').querySelector('.sheet').classList.toggle('kid', slot === 0);
  $('choice-options').innerHTML = `<button class="opt dash-opt" data-dash="1"><b>${ICON.boot} Dash!</b><span>Use 1 of your ${h.dash} Dash token${h.dash === 1 ? '' : 's'} and go before them.</span></button>` +
    `<button class="opt" data-dash="0"><b>Wait</b><span>Save your Dash for later.</span></button>`;
  overlay('scr-choice', true);
  speak(prompt);
  $('choice-options').onclick = ev => {
    const b = ev.target.closest('[data-dash]'); if (!b) return;
    sfx.good(); overlay('scr-choice', false);
    act({ t: 'dash', slot, yes: b.dataset.dash === '1' });
  };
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
// Mist creatures' turns: 'slow' (the default) spotlights each creature, says whose turn it is, shows where it
// will walk and who it will bump, then plays it out at a pace you can follow. 'quick' is the old brisk version.
const slowFoes = () => (app.save.settings.foes || 'slow') === 'slow';
const FOE_EVENTS = new Set(['foeturn', 'foemove', 'foeattack', 'hurt', 'block', 'tired', 'foehit', 'pop', 'defeat', 'say', 'spawn', 'shove', 'heal']);
const FOE_CHIP = `<span class="say foe-say">${ICON.mist}<span><b>Mist creatures' turn</b> Watch them move and bump.</span></span>`;
async function endFoeSpot() {
  if (!app.scene.spotObj) return;
  app.scene.spotlight(null); app.scene.showIntents(null); app.scene.showFollows(null);
  $('turn-chip').innerHTML = ''; // their go is over: don't leave the "creatures' turn" line hanging around
  if (slowFoes()) await app.scene.wait(0.35);
}

// A newcomer's story line comes first ("Stomp, stomp! More of Bogroot's army..."), then it appears on the board.
function narrateFirst(evs) {
  const out = evs.slice();
  for (let i = 0; i < out.length; i++) {
    if (out[i].e !== 'spawn') continue;
    let j = i; while (j < out.length && out[j].e === 'spawn') j++;
    if (out[j] && out[j].e === 'say') out.splice(i, 0, out.splice(j, 1)[0]);
    i = j;
  }
  return out;
}
async function playEvents(evs) {
  const sc = app.scene;
  evs = narrateFirst(evs);
  // the rules have already added every newcomer: keep each one off the board until its own arrival plays
  for (const e of evs) if (e.e === 'spawn') sc.pendingSpawn.add(e.uid);
  try { await playEventList(evs); } finally { sc.pendingSpawn.clear(); }
}
async function playEventList(evs) {
  const sc = app.scene, st = app.state, gen = app.gen || 0;
  for (const e of evs) {
    if (stale(gen)) return;
    if (sc.spotObj && !FOE_EVENTS.has(e.e)) await endFoeSpot();
    switch (e.e) {
      case 'say': {
        await bubble(e.text, e.who !== 'narrator');
        break;
      }
      case 'round': break;
      case 'turn': {
        const h = st.heroes[e.hero];
        app.undo = null; app.selected = false;
        renderOrder();
        if (app.practice) { /* the coach says whose turn it is */ }
        else if (st.init) {
          // "Rory's turn! Young hero, it's you!" the first 2 times in an adventure, then just "Rory's turn!";
          // after a Dash the narrator already said "Rory dashes to the front!"
          const dashed = st.picks && st.picks[e.hero] === true, title = `${h.name}'s turn!`;
          const sub = dashed ? 'Dash! Straight to the front!' : e.hero === 1 ? 'Grown-up, it\'s you!' : 'Young hero, it\'s you!';
          await banner(title, sub, h.cloak, 1000, '', dashed || seenTimes(`turn${e.hero}`) > 2 ? title : null);
        }
        else if (e.first) await banner(`Round ${e.round}`, `${h.name} is fastest, so ${h.name} goes first!`, h.cloak, 1100);
        else await banner(`${h.name}'s turn!`, e.hero === 1 ? 'Grown-up, it\'s you!' : 'Young hero, it\'s you!', h.cloak, 1000);
        app.autoSelect = true;
        sfx.turn();
        break;
      }
      case 'skipturn': await bubble(`${st.heroes[e.hero].name} is busy waking the guards!`); break;
      case 'move': {
        const o = sc.heroObjs[e.hero];
        // a soft wooden tap on each square and a firmer one where the piece is set down
        await sc.walk(o, e.path, e.slide ? 0.12 : 0.17, (i, last) => last ? sfx.land() : e.slide ? null : sfx.step());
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
      case 'aim': break;
      case 'secret': {
        sfx.good(); sc.floatText(e.x, e.y, '✨ ?', '#e8b64a', 0.9);
        await bubble('Something sparkly is hiding here! Step on it!', false, 1200); break;
      }
      case 'treasure': {
        const h = st.heroes[e.hero], it = ITEMS[e.item];
        sfx.victory(); confetti(50);
        sc.dance(sc.heroObjs[e.hero], 'spin');
        await treasureReveal(h, it, e.secret);
        break;
      }
      case 'stay': break;
      case 'roll': {
        const h = st.heroes[e.hero];
        const f = e.uid != null ? st.foes.find(x => x.uid === e.uid) : null;
        const fo = e.uid != null ? sc.foeObjs.get(e.uid) : null;
        const what = e.kind === 'firepuff' ? 'Fire Puff' : e.kind === 'caber' ? 'Caber Toss' : e.kind === 'skim' ? 'Skimming Stone' : e.kind === 'smash' ? 'Anvil Smash' : `${ELEMENT_INFO[e.el].name} attack`;
        if (e.kind === 'attack' || e.kind === 'caber' || e.kind === 'skim') {
          await attackRoll(e, h, f, what);
          if (fo) await sc.lunge(sc.heroObjs[e.hero], Math.round(fo.position.x + (COLS - 1) / 2), Math.round(-fo.position.z + (ROWS - 1) / 2));
          else if (f) await sc.lunge(sc.heroObjs[e.hero], f.x, f.y);
          break;
        }
        const tag = e.m > 0 ? ' <span class="strong">Super strong!</span>' : e.m < 0 ? ' <span class="weak">Weak...</span>' : '';
        const spk = e.sparks ? ` +${e.sparks} spark${e.sparks > 1 ? 's' : ''} for Ember!` : '';
        await rollTray(`${h.name}'s ${what}: ${e.faces.length} dice`, e.faces, e.stars ? `${e.stars} heart${e.stars > 1 ? 's' : ''} for every foe ${e.kind === 'smash' ? 'around her' : 'in the line'}!${e.kind === 'firepuff' ? ' Ice foes melt: double!' : ''}${spk}${tag}` : `No stars this time.${spk}${tag}`, false, e.el || 'fire', e.gold || 0);
        if (fo) await sc.lunge(sc.heroObjs[e.hero], Math.round(fo.position.x + (COLS - 1) / 2), Math.round(-fo.position.z + (ROWS - 1) / 2));
        else if (f) await sc.lunge(sc.heroObjs[e.hero], f.x, f.y);
        break;
      }
      case 'glide': { sfx.travel(); await sc.arc(sc.heroObjs[e.hero], e.to[0], e.to[1], 2.4, 0.8); break; }
      case 'rest': await bubble(`${st.heroes[e.hero].name} rests. +2 hearts`, false, 800); break;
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
      case 'rune': sfx.heal(); break;
      case 'unicorn': {
        // Sorcha carries the hero to the chosen square right away (like Isla's glide), with a sparkle where they land
        sfx.travel();
        await sc.arc(sc.heroObjs[e.hero], e.to[0], e.to[1], 2.0, 0.9);
        sc.puff(e.to[0], e.to[1], ['#ffffff', '#e8a0c8', '#cbb6f0']);
        sfx.heal();
        break;
      }
      case 'smash': {
        // Anvil Smash (a hero's power), or a crumbly wall stone in Urquhart Castle coming down
        sfx.hit(); sc.shakeCam(0.25);
        if (e.wall) sc.puff(e.x, e.y, ['#9a958a', '#c9c2b2', '#ffffff']);
        break;
      }
      case 'snare': {
        sfx.good();
        sc.floatText(e.x, e.y, 'Held!', '#5d8f57', 1.1);
        await bubble(`Brambles grab it! It can't move or bump next turn.`, false, 1100);
        break;
      }
      case 'snared': break;
      case 'tune': {
        sfx.highfive();
        sc.hop(sc.heroObjs[e.hero], 1, 0.35);
        await bubble(`${st.heroes[e.hero].name} plays a rousing tune! ${st.heroes[e.partner].name} gets a move and 1 more die!`, false, 1200);
        break;
      }
      case 'heal': {
        sfx.heal();
        const h = st.heroes[e.hero];
        sc.floatText(h.x, h.y, '+' + e.amount + ' ♥', '#e2506b', 1.3);
        renderOrder(); await sc.wait(0.3);
        break;
      }
      case 'highfive': {
        sfx.highfive(); confetti(18);
        for (const o of sc.heroObjs) sc.hop(o, 1, 0.35);
        await bubble('High Five! +1 heart each', false, 700);
        break;
      }
      case 'foephase': {
        app.scene.clearMarks(); app.scene.showIntents(null); app.scene.showFollows(null); $('actions').innerHTML = ''; renderSteps(-1);
        $('turn-chip').innerHTML = FOE_CHIP;
        $('order').querySelectorAll('.oc').forEach(c => c.classList.toggle('now', c.getAttribute('aria-label') === 'Mist creatures'));
        if (st.foes.some(f => f.hp > 0 && !f.asleep && !f.lurk)) {
          // the full line once per adventure, then a short one that changes from round to round
          if (slowFoes()) { sfx.mist(); const first = seenTimes('foephase') === 1; await banner('Mist creatures\' turn', first ? 'Watch closely: one at a time!' : FOE_PHASE_SUB[pickSay('phase', 3)], '#8d96a0', first ? 1500 : 1000); }
          else await banner('Mist creatures\' turn', 'They move, then bump', '#8d96a0', 800);
        }
        break;
      }
      case 'mistroll': { renderOrder(); if (!app.practice) await mistDieRoll(e); break; }
      case 'burst': {
        const h = st.heroes[e.hero];
        sfx.travel(); sc.hop(sc.heroObjs[e.hero], 1, 0.5);
        await bubble(`${h.name} bursts ahead! 2 more squares!`, false, 1100);
        break;
      }
      case 'dash': {
        const h = st.heroes[e.hero];
        if (e.yes) { sfx.travel(); sc.hop(sc.heroObjs[e.hero], 1, 0.5); await bubble(`${h.name} dashes to the front!`, false, 1100); }
        break;
      }
      case 'foeturn': {
        await endFoeSpot();
        const fo = sc.foeObjs.get(e.uid);
        const name = FOE_SHORT[e.type] || 'A Mist creature';
        $('turn-chip').innerHTML = `<span class="say"><b>${name}'s turn!</b>${e.target != null ? ` Watch out, ${st.heroes[e.target].name}!` : ''}</span>`;
        if (!fo || fo.visible === false) break;
        sc.spotlight(fo);
        if (!slowFoes()) break;
        // who it is, where it will walk and who it will bump, before it does it
        sc.showIntents([{ from: e.from, path: e.path, target: e.target, dice: e.bump }]);
        sfx.groan();
        sc.floatText(e.from[0], e.from[1], name, '#c2334f', 1.6);
        sc.hop(fo, 1, 0.35);
        await Promise.all([bubble(foeTurnLine(e.type), false, 1300), sc.wait(1.1)]);
        break;
      }
      case 'foemove': {
        const fo = sc.foeObjs.get(e.uid);
        if (fo && slowFoes()) {
          // one heavy step at a time, with a footstep for each
          for (const p of e.path) await sc.walk(fo, [p], 0.34, () => sfx.thud());
          sc.showIntents(null);
          await sc.wait(0.25);
        } else if (fo) await sc.walk(fo, e.path, 0.22, (i, last) => last && sfx.thud());
        break;
      }
      case 'foeattack': {
        const fo = sc.foeObjs.get(e.uid), h = st.heroes[e.hero];
        const f = st.foes.find(x => x.uid === e.uid);
        const slow = slowFoes();
        if (fo && slow) {
          // wind up... then bump
          sc.floatText(f ? f.x : h.x, f ? f.y : h.y, '!', '#ff5a3c', 1.9);
          await sc.tween(0.35, k => { const b = fo.userData.body || fo; b.scale.set(1 + k * 0.12, 1 + k * 0.12, 1 + k * 0.12); });
          const b = fo.userData.body || fo; b.scale.set(1, 1, 1);
        }
        if (e.faces && e.faces.length) await foeDiceRoll(e, f, h, slow);
        if (fo && e.what !== 'snowball' && e.what !== 'splash') { sfx.groan(); await sc.lunge(fo, h.x, h.y); } // a snowball already flew
        if (slow) sc.showIntents(null);
        const res = foeAttackLine(f && f.type, e.what, h.name, e.dmg, e.shield, pickSay('hit', 3));
        await bubble(res, false, slow ? null : 650);
        break;
      }
      case 'hurt': {
        sfx.hurt(); sc.shakeCam(0.12);
        const h = st.heroes[e.hero];
        sc.floatText(h.x, h.y, '-' + e.amount + ' ♥', '#e2506b');
        const chip = $('order').querySelector(`[data-card="hero${e.hero}"] .hh`);
        if (chip) chip.innerHTML = ICON.heart + e.hearts;
        await sc.squash(sc.heroObjs[e.hero]);
        break;
      }
      case 'block': {
        if (e.by === 'miss') break;
        sfx.block();
        const h = st.heroes[e.hero];
        sc.floatText(h.x, h.y, e.by === 'shield' ? 'SHIELD!' : 'BLOCKED!', '#5d8159');
        await sc.wait(0.3);
        break;
      }
      case 'tired': { const h = st.heroes[e.hero]; await banner(`${h.name} is too tired!`, `Back up with ${e.hearts} hearts. The Mist creeps closer...`, '#8d96a0', 1400); renderOrder(); break; }
      case 'mist': {
        if (e.to > e.from) sfx.mist();
        renderMist(e.to); sc.setMistLevel(e.to);
        $('mist').classList.remove('pulse'); void $('mist').offsetWidth; $('mist').classList.add('pulse');
        await sc.wait(0.35);
        break;
      }
      case 'spawn': {
        sc.pendingSpawn.delete(e.uid);
        app.scene.sync(st);
        const fo = sc.foeObjs.get(e.uid);
        if (fo && sc.train && st.phase !== 'quest') { if (e.type === 'ogre') sfx.boom(); else sfx.groan(); await sc.climbAboard(e.uid, e.x, e.y, e.type === 'ogre'); break; }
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
      case 'eggwarm': {
        const ob = st.objects.find(o => o.type === 'egg' && !o.gone);
        const o = ob && sc.objObjs.get(ob.id);
        sfx.heal(); sc.puff(e.x, e.y, ['#ffc35a', '#ffe9a8', '#ffffff']);
        sc.floatText(e.x, e.y, e.n >= 2 ? 'x2!' : 'warm!', '#e0703a', 1.6);
        if (o) await sc.hop(o, 2, 0.35);
        break;
      }
      case 'hatchtick': { sfx.tap(); await sc.wait(0.2); break; }
      case 'hatch': {
        sfx.hatch(); confetti(60); sc.shakeCam(0.15);
        const ob = st.objects.find(o => o.type === 'egg');
        const o = ob && sc.objObjs.get(ob.id);
        if (o) { o.userData.dying = true; await sc.tween(0.5, k => { o.scale.setScalar(1 + k * 0.4); o.rotation.y = k * 6; }); sc.ents.remove(o); sc.objObjs.delete(ob.id); }
        sc.puff(e.x, e.y, ['#e0703a', '#ffc35a', '#ffffff']);
        sc.attachEmber(st);
        await banner('Ember hatched!', 'A baby dragon joins your team!', '#e0703a', 1600, '', ''); // the story line just said it
        break;
      }
      case 'guardblock': sfx.block(); break;
      case 'questok': {
        sfx.good();
        app.scene.clearMarks();
        app.scene.markTiles([[e.x, e.y]], 'quest');
        app.scene.floatText(e.x, e.y, '✓', '#5d8159', 0.8);
        if (e.step < e.of) { renderHUD(); app.scene.markTiles([[e.x, e.y]], 'quest'); app.questSpoken = `${app.scenarioId}#${st.quest.progress || 0}`; speak(st.quest.prompts[Math.min(e.step, st.quest.prompts.length - 1)]); }
        await sc.wait(0.4);
        break;
      }
      case 'questmiss': {
        sfx.nope();
        $('quest').classList.remove('wiggle'); void $('quest').offsetWidth; $('quest').classList.add('wiggle');
        app.scene.floatText(e.x, e.y, '?', '#8a6bb8', 0.8);
        if (e.answer) { app.questAnswer = e.answer; toastHint('Here it is, glowing gold. Tap it!'); }
        else toastHint(e.hint);
        break;
      }
      case 'chose': break;
      case 'outcome': {
        if (e.result === 'retreat') sfx.retreat(); else sfx.victory();
        break;
      }
      case 'terrain': {
        if (e.to === 'gap' && sc.train) { sfx.boom(); await sc.uncouple(e.tiles); break; }
        for (const [x, y] of e.tiles) sc.setTile(x, y, e.to);
        if (e.to === 'water') sfx.splash(); else if (e.to === 'gap') { sfx.boom(); sc.shakeCam(0.4); } else sfx.good();
        await sc.wait(0.35);
        break;
      }
      case 'rumble': { sfx.boom(); sc.shakeCam(0.5); await sc.wait(0.4); break; }
      case 'floataway': {
        const fo = sc.foeObjs.get(e.uid);
        if (e.off) { sfx.whoops(); if (fo) bubbleQuick('Bye bye! Off the train!'); }
        if (e.sneeze) { sfx.boom(); if (fo) bubbleQuick('ACHOO! Puffer sneezes it away!', false); } // the story line right after says it
        if (fo && sc.train) { await sc.fallOff(e.uid, e.sneeze ? 1.3 : 1); break; }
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
      // ---- Act 2
      case 'roar': {
        const h = st.heroes[e.hero];
        sfx.fire(); sc_shake(); flash();
        sc.puff(e.x, e.y, ['#e0703a', '#ffc35a', '#ffffff']);
        sc.floatText(e.x, e.y, 'ROAR!', '#e0703a', 1.6);
        await banner('Ember ROARS!', `${ROAR_HEARTS} hearts off!`, '#e0703a', 1100);
        renderChips();
        break;
      }
      case 'aimsnow': {
        sfx.tap();
        sc.markTiles(e.tiles, 'danger');
        for (const [x, y] of e.tiles) sc.floatText(x, y, '❄', '#5fb3ff', 0.9);
        if (e.at) sc.floatText(e.at[0], e.at[1], '❄❄', '#2f86e0', 1.3);
        await sc.wait(0.4);
        break;
      }
      case 'snowball': {
        // Gorm winds up (a big stretch), hurls it high, and it goes SPLAT over all the blue squares
        const g = st.foes.find(x => x.type === 'gorm' && x.x === e.from[0] && x.y === e.from[1]);
        const go = g && sc.foeObjs.get(g.uid), at = e.at || e.tiles[0];
        if (go) {
          const b = go.userData.body || go;
          sc.floatText(e.from[0], e.from[1], e.big ? 'GIANT SNOWBALL!' : 'SNOWBALL!', '#1f6fd0', 2.4, 1.0);
          await sc.tween(0.4, k => b.scale.set(1 - k * 0.1, 1 + k * 0.16, 1 - k * 0.1));
          sc.tween(0.25, k => b.scale.set(0.9 + k * 0.1, 1.16 - k * 0.16, 0.9 + k * 0.1));
        }
        sfx.whoosh();
        const fly = sc.snowball(e.from, at, e.tiles, e.big);
        await sc.wait(e.big ? 1.0 : 0.85);
        sfx.splat(); if (!app.save.settings.calm) flash();
        for (const [x, y] of e.tiles) sc.puff(x, y, ['#ffffff', '#dcecf5', '#9fd0ea']);
        await fly;
        sc.clearMarks();
        break;
      }
      case 'feed': { sfx.fire(); sc.feedFire(e.x, e.y); sc.puff(e.x, e.y, ['#ff9a4a', '#ffc35a', '#3a3a42']); sc.floatText(e.x, e.y, 'Shovel!', '#e0703a', 1.2); await sc.wait(0.3); break; }
      case 'chug': {
        sfx.choo(); sc.shakeCam(0.15);
        if (sc.train) sc.train.userData.boost();
        const pf = st.objects.find(o => o.type === 'sleepdragon');
        if (pf) sc.puff(pf.x, pf.y, ['#ffffff', '#e8eef2', '#c9d6df']);
        renderHUD();
        await banner(`Chug ${e.n}!`, e.n >= e.of ? 'Full steam to Glenfinnan!' : `${e.of - e.n} more to go`, '#e0703a', 900);
        break;
      }
      case 'lampneed': {
        sfx.tap();
        sc.markTiles([[e.x, e.y]], 'hint');
        sc.floatText(e.x, e.y, 'The lamp!', '#e8b64a', 2.2);
        await sc.wait(0.5);
        break;
      }
      case 'lamp': { sfx.fire(); sc.puff(e.x, e.y, ['#ffd27a', '#ffffff']); await bubble('The lamp is lit! Puffer can see the track!', false, 1300); break; }
      case 'flip': {
        sfx.tap(); app.scene.sync(st);
        const o = sc.objObjs.get(e.id);
        if (o) await sc.hop(o, 1, 0.3);
        if (e.right) { sfx.good(); confetti(20); }
        break;
      }
      case 'clue': { sfx.spark(); confetti(20); break; }
      case 'pebblepop': { sfx.good(); confetti(25); sc.floatText(e.x, e.y, '✦ Pebble!', '#7fd1d8', 1.4); await sc.wait(0.3); break; }
      case 'selkie': { sfx.splash(); app.scene.sync(st); await sc.wakeDragon(); confetti(60); break; }
      case 'gift': { sfx.heal(); confetti(25); break; }
      case 'vision': {
        sfx.mist(); flash();
        await banner('A vision in the pool...', 'Nessie needs help!', '#4f86a8', 1600, 'twist');
        break;
      }
      // ---- Act 2 finale and Act 3
      case 'bannerfly': {
        sfx.good(); renderHUD();
        const ob = st.objects.find(o => o.type === 'banner');
        if (ob) sc.floatText(ob.x, ob.y, e.bonus ? `+${e.bonus}` : '+1', '#2f6b3f', 1.7);
        await sc.wait(0.3);
        break;
      }
      case 'bannertug': { sfx.groan(); app.scene.sync(st); await sc.wait(0.3); break; }
      case 'gate': {
        app.scene.sync(st);
        if (e.closed) { sfx.boom(); sc.shakeCam(0.2); sc.puff(e.x, e.y, ['#a8a194', '#ffffff']); }
        else if (e.smashed) { sfx.boom(); sc.shakeCam(0.5); sc.puff(e.x, e.y, ['#a8a194', '#6b5a48', '#ffffff']); }
        else sfx.tap();
        await sc.wait(0.5);
        break;
      }
      case 'eggpick': { sfx.good(); app.scene.sync(st); const h = st.heroes[e.hero]; sc.floatText(h.x, h.y, 'Egg!', '#e0703a', 1.6); await sc.hop(sc.heroObjs[e.hero], 1, 0.3); break; }
      case 'eggnest': {
        sfx.heal(); confetti(30); renderHUD();
        const o = sc.objObjs.get(e.id);
        if (o) { o.userData.dying = true; await sc.tween(0.4, k => { o.position.y = k * 1.2; o.scale.setScalar(Math.max(0.01, (1 - k) * 0.7)); }); sc.ents.remove(o); sc.objObjs.delete(e.id); }
        break;
      }
      case 'hatchbaby': {
        sfx.hatch();
        const o = sc.objObjs.get(e.egg);
        if (o) { sc.ents.remove(o); sc.objObjs.delete(e.egg); }
        app.scene.sync(st);
        sc.puff(e.x, e.y, ['#e0703a', '#ffc35a', '#ffffff']);
        const b = sc.objObjs.get(e.id);
        if (b) await sc.hop(b, 2, 0.4);
        break;
      }
      case 'babyfollow': { sfx.tap(); const o = sc.objObjs.get(e.id); if (o) await sc.hop(o, 1, 0.3); break; }
      case 'stonelit': {
        sfx.fire(); app.scene.sync(st); renderHUD();
        sc.puff(e.x, e.y, ['#e0703a', '#ffc35a', '#ffffff']);
        if (e.n >= e.of) confetti(50);
        await sc.wait(0.4);
        break;
      }
      case 'stoneout': { sfx.mist(); app.scene.sync(st); renderHUD(); const ob = st.objects.find(o => o.id === e.id); if (ob) sc.puff(ob.x, ob.y, ['#cfd6da', '#ffffff']); await sc.wait(0.4); break; }
      case 'stonesafe': { sfx.heal(); break; }
      // ---- Urquhart Castle (11) and the Finale (12)
      case 'boulder': {
        sfx.boom(); sc_shake();
        sc.puff(e.x, e.y, ['#9a958a', '#c9c2b2', '#ffffff']);
        sc.floatText(e.x, e.y, 'WHUMP!', '#8e6a45', 1.4);
        await sc.wait(0.3);
        break;
      }
      case 'rollcall': {
        sfx.teamup(); app.scene.sync(st); confetti(50);
        await banner('Dragon Roll Call!', 'Every dragon has come to help!', '#e0703a', 1500);
        break;
      }
      case 'tailrise': { sfx.splash(); sc_shake(); await banner("Nessie's tail!", 'It sweeps a row of the shore every round', '#2e8b9a', 1500, 'twist'); break; }
      case 'aimtail': {
        sfx.tap();
        sc.markTiles(e.tiles, 'danger');
        for (const [x, y] of e.tiles) sc.floatText(x, y, '〰', '#5fb3ff', 0.9);
        await sc.wait(0.4);
        break;
      }
      case 'tailsweep': {
        sfx.splash(); sc_shake();
        for (const [x, y] of e.tiles) sc.puff(x, y, ['#7fd1d8', '#ffffff', '#2e8b9a']);
        await sc.wait(0.35);
        break;
      }
      case 'ripple': {
        if (e.clue === 'warm') sfx.good(); else sfx.tap();
        sc.puff(e.x, e.y, e.clue === 'warm' ? ['#ff8a3a', '#ffc35a', '#ffffff'] : ['#9fc6e8', '#ffffff', '#5fb3ff']);
        sc.floatText(e.x, e.y, e.clue === 'warm' ? 'Warm!' : 'Cold', e.clue === 'warm' ? '#e0703a' : '#4f86a8', 1.0);
        await sc.wait(0.3);
        break;
      }
      case 'nessierise': {
        sfx.splash(); sc_shake(); flash();
        sc.puff(e.x, e.y, ['#7fd1d8', '#ffffff', '#2e8b9a']);
        app.scene.sync(st);
        await banner('Nessie rises!', 'Queen of the Loch', '#2e8b9a', 1600, 'twist');
        break;
      }
      case 'crownopen': {
        sfx.hatch(); flash(); confetti(30);
        await banner('The crown opens!', 'Strike the Pearl together!', '#8a6bb8', 1600);
        break;
      }
      case 'flame': { sfx.fire(); flash(); const n = st.foes.find(f => f.type === 'nessie'); if (n) sc.puff(n.x, n.y, ['#ff9a4a', '#ffd35a', '#c4542a']); await sc.wait(0.3); break; }
      case 'pearlstrike': {
        sfx.spark ? sfx.spark() : sfx.good();
        const n = st.foes.find(f => f.type === 'nessie');
        if (n) sc.floatText(n.x, n.y, '1 of 2!', '#8a6bb8', 2.2);
        break;
      }
      case 'pearlcrack': {
        sfx.boom(); sc_shake(); flash(); confetti(30);
        renderHUD();
        await banner('WHOOSH!', e.n < e.of ? 'The Pearl glows warmer. Once more, together!' : 'The Pearl glows gold!', '#e0a83a', 1300);
        break;
      }
      case 'pearlfree': {
        sfx.hatch(); flash(); confetti(80);
        sc.puff(e.x, e.y, ['#ffffff', '#e8b64a', '#7fd1d8', '#c8b4ff']);
        app.scene.sync(st);
        await banner('Nessie is free!', 'The Pearl is warm and gold again', '#2e8b9a', 1800);
        break;
      }
      case 'fergus': {
        sfx.hatch(); flash(); app.scene.sync(st);
        sc.puff(e.x, e.y, ['#c8b4ff', '#ffffff', '#e8b64a']);
        await banner('Old Fergus is free!', 'The lost mapmaker wakes up', '#8a6bb8', 1500, 'twist');
        break;
      }
      default: break;
    }
  }
  await endFoeSpot();
}

// make anything sitting on a newly cleared fog tile visible (without snapping positions mid-animation)
function revealAt(x, y) {
  const sc = app.scene, st = app.state;
  for (const f of st.foes) if (f.hp > 0 && f.x === x && f.y === y) { const o = sc.foeObjs.get(f.uid); if (o) o.visible = true; }
  for (const ob of st.objects) if (!ob.gone && !ob.hidden && !ob.hiddenUntil && ob.x === x && ob.y === y) { const o = sc.objObjs.get(ob.id); if (o) o.visible = true; }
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
    b.classList.add('skip'); // tappable only while it holds up the story; after that taps go through to the board
    b.hidden = false; b.style.animation = 'none'; void b.offsetWidth; b.style.animation = '';
    const p = speak(text);
    const k = app.fast ?? 1;
    const wait = (ms ?? Math.min(4200, 900 + text.length * 38)) * k;
    let done = false;
    const fin = () => { if (done) return; done = true; b.classList.remove('skip'); clearTimeout(bubbleTimer); bubbleTimer = setTimeout(() => { b.hidden = true; }, 1600); res(); };
    // the next thing waits until the narrator has finished the line (a tap on the bubble skips ahead),
    // so a line is never cut off in the middle by the next pop-up
    const spoken = voiceOn() && k >= 1 ? Promise.race([p, new Promise(r => setTimeout(r, 12000))]) : null;
    Promise.all([new Promise(r => setTimeout(r, wait)), spoken]).then(fin);
    b.onclick = () => { stopVoice(); fin(); };
  });
}
function bubbleQuick(text, say = true) { const b = $('bubble'); $('bubble-text').textContent = text; b.classList.remove('foe', 'skip'); b.hidden = false; clearTimeout(bubbleTimer); bubbleTimer = setTimeout(() => { b.hidden = true; }, say ? 1800 : 1100); if (say) speak(text); }
// what happens when you walk next to something you are looking for
const FIND_HINT = {
  lost: 'Walk next to the villager to find them!',
  livingmap: 'Walk next to the Living Map to catch it!',
  pebble: 'Walk next to the Star Pebble to pick it up!',
  egg: 'Walk next to the egg to pick it up!',
  baby: 'Walk next to the baby dragon, and it will follow you!',
};
function toastHint(text) { bubbleQuick(text, false); clearTimeout(bubbleTimer); bubbleTimer = setTimeout(() => { $('bubble').hidden = true; }, 2600); speak(text); }

function banner(title, sub, color, ms = 1000, cls = '', say = null) {
  return new Promise(res => {
    const b = $('banner');
    b.className = 'banner ' + cls;
    $('banner-inner').innerHTML = `<h2><span class="swatch-dot" style="background:${color}"></span>${title}</h2>${sub ? `<p>${sub}</p>` : ''}`;
    b.hidden = false;
    let done = false;
    const fin = () => { if (done) return; done = true; b.hidden = true; app.bannerDone = null; res(); };
    app.bannerDone = () => { stopVoice(); fin(); };
    // the narrator reads the banner, and it stays up until the line is finished (a tap skips ahead)
    const k = app.fast ?? 1;
    const p = speak(say ?? bannerSay(title, sub)); // say '' = shown, not read
    const spoken = voiceOn() && k >= 1 ? Promise.race([p, new Promise(r => setTimeout(r, 8000))]) : null;
    Promise.all([new Promise(r => setTimeout(r, ms * k)), spoken]).then(fin);
  });
}

// The big moment: the two elements clash, the dragon dice tumble and land one by one with a running count of
// hearts, sparks fly to Ember's meter, then the verdict: POP! or how many hearts came off.
function dieHTML(face, el, plus, cls = '') { return `<span class="die big ${cls}">${dragonDie(face, el, plus)}</span>`; }
async function attackRoll(e, h, f, what) {
  // the foe may already be gone from the board (popped or knocked off by the hit), so the roll carries its element
  const fel = (f && f.el) || e.foeEl;
  const tray = $('dice'), A = ELEMENT_INFO[e.el], D = fel ? ELEMENT_INFO[fel] : null;
  const clash = e.m > 0 ? `<b class="s">${A.why}</b>` : e.m < 0 && D ? `<b class="w">${D.why}</b>` : `<b>${A.name}${D ? ` vs ${D.name}` : ''}</b>`;
  $('dice-title').innerHTML = `<span class="clash ${e.m > 0 ? 'strong' : e.m < 0 ? 'weak' : ''}"><span class="ce a">${ICON['el_' + e.el]}</span><span class="vs">VS</span>${D ? `<span class="ce d">${ICON['el_' + fel]}</span>` : ''}</span><span class="clash-say">${h.name}'s ${what}! ${clash}</span>`;
  $('dice-result').innerHTML = '';
  const kinds = diceKinds(e.faces.length, e.gold || 0, e.black || 0);
  $('dice-row').innerHTML = e.faces.map((_, i) => dieHTML(1, e.el, kinds[i], 'spin')).join('');
  tray.hidden = false; tray.classList.add('drama'); tray.style.transform = 'scale(1)';
  sfx.diceShake();
  await app.scene.wait(0.85);
  const dice = $('dice-row').children;
  let hearts = 0, sparks = 0;
  const tally = () => `<span class="count">${hearts ? `${ICON.star}<b>${hearts}</b>` : ''}${sparks ? `<span class="spk">${SPARK_ICON}<b>${sparks}</b></span>` : ''}</span>`;
  for (let i = 0; i < e.faces.length; i++) {
    const v = e.faces[i];
    dice[i].outerHTML = dieHTML(v, e.el, kinds[i], v ? 'star' : 'spark');
    if (!i) sfx.diceLand();
    if (v) { hearts += v; sfx.good(); } else { sparks++; sfx.spark ? sfx.spark() : sfx.tap(); }
    $('dice-result').innerHTML = tally();
    await app.scene.wait(0.24);
  }
  const popped = e.hpBefore > 0 && e.stars >= e.hpBefore; // the foe may already be off the board
  const left = Math.max(0, e.hpBefore - e.stars);
  const sparkTxt = e.sparks ? ` +${e.sparks} spark${e.sparks > 1 ? 's' : ''} for Ember!` : '';
  let verdict, line;
  if (popped) { verdict = `<span class="verdict pop">POP!</span>`; line = 'POP!'; confetti(24); }
  else if (e.stars) { line = `${e.stars} heart${e.stars > 1 ? 's' : ''} off! ${left} left.`; verdict = `<span class="verdict">${line}</span>`; }
  else { line = e.sparks ? 'No stars this time...' : 'No stars! Whoops!'; verdict = `<span class="verdict miss">${line}</span>`; }
  if (sparkTxt) verdict += `<span class="verdict spark">${sparkTxt.trim()}</span>`;
  if (e.meter >= SPARKS_FULL && e.sparks) verdict += `<span class="verdict roar">Ember is ready to ROAR!</span>`;
  $('dice-result').innerHTML = verdict;
  speak([line, sparkTxt.trim(), e.meter >= SPARKS_FULL && e.sparks ? 'Ember is ready to roar!' : ''].filter(Boolean).join(' '));
  renderChips();
  await app.scene.wait(popped ? 1.6 : 1.4);
  tray.hidden = true; tray.classList.remove('drama');
}
// A Mist creature throws its Mist dice at a hero: dark violet dice tumble, land one by one with a running count
// of hearts (a puff of mist is a miss), then the shield, if any, and how many hearts it takes.
async function foeDiceRoll(e, f, h, slow) {
  const tray = $('dice'), n = e.faces.length;
  const who = e.what === 'tail' ? "Nessie's tail" : (FOE_SHORT[f && f.type] || 'The Mist creature');
  $('dice-title').innerHTML = `<span class="clash-say">${foeRollSay(who, n).slice(0, -1)} at ${h.name}!</span>`;
  $('dice-result').innerHTML = '';
  const blackFrom = e.faces.length - (e.black || 0);
  $('dice-row').innerHTML = e.faces.map((_, i) => `<span class="die big mdie spin">${mistDie(null, i >= blackFrom)}</span>`).join('');
  tray.hidden = false; tray.classList.add('drama', 'foe'); tray.style.transform = `scale(${slow ? 1 : 0.85})`;
  sfx.diceShake();
  await app.scene.wait(slow ? 0.75 : 0.4);
  const dice = $('dice-row').children;
  let hearts = 0;
  for (let i = 0; i < n; i++) {
    const v = e.faces[i];
    dice[i].outerHTML = `<span class="die big mdie ${v ? 'hit' : 'miss'}">${mistDie(v, i >= blackFrom)}</span>`;
    hearts += v;
    if (!i) sfx.diceLand();
    if (v) sfx.groan(); else sfx.dieTick();
    $('dice-result').innerHTML = `<span class="count foe">${ICON.heart}<b>${hearts}</b></span>`;
    await app.scene.wait(slow ? 0.26 : 0.12);
  }
  let verdict;
  if (!e.stars) verdict = `<span class="verdict miss">Just mist! A miss!</span>`;
  else if (e.shield && !e.dmg) verdict = `<span class="verdict good">${h.name}'s shield blocks it all!</span>`;
  else verdict = `<span class="verdict hurt">${e.shield ? `Shield blocks ${e.shield}. ` : ''}${e.dmg} heart${e.dmg === 1 ? '' : 's'}!</span>`;
  $('dice-result').innerHTML = verdict;
  await app.scene.wait(slow ? 1.0 : 0.55);
  tray.hidden = true; tray.classList.remove('drama', 'foe');
}
function sc_shake() { if (!app.save.settings.calm) app.scene.shakeCam(0.15); }

// A treasure chest opens: the item, who keeps it, and what it does, forever.
async function treasureReveal(h, it, secret) {
  const t = $('treasure');
  t.innerHTML = `<div class="tr-card"><div class="tr-kicker">${secret ? 'Secret treasure!' : 'Treasure!'}</div>
    <div class="tr-ico">${ICON['item_' + it.id] || ICON.star}</div><b>${it.name}</b><p>${it.help}</p><small>${h.name} keeps it for the whole adventure.</small>
    <button class="btn primary" id="btn-treasure-ok">Hooray!</button></div>`;
  t.hidden = false;
  speak(`${secret ? 'A secret treasure! ' : 'Treasure! '}${h.name} found the ${it.name}! ${it.help}`);
  await new Promise(res => { $('btn-treasure-ok').onclick = () => { sfx.good(); res(); }; setTimeout(res, (app.practice ? 3500 : 9000) * (app.fast ?? 1)); });
  t.hidden = true;
}

async function rollTray(title, faces, result, small = false, el = 'fire', gold = 0) {
  const kinds = diceKinds(faces.length, gold, 0);
  const tray = $('dice');
  $('dice-title').textContent = title;
  $('dice-result').innerHTML = '';
  $('dice-row').innerHTML = faces.map((_, i) => `<span class="die spin">${dragonDie(1, el, kinds[i])}</span>`).join('');
  tray.hidden = false; tray.style.transform = `scale(${small ? 0.85 : 1})`;
  sfx.tap();
  await app.scene.wait(small ? 0.45 : 0.7);
  const dice = $('dice-row').children;
  for (let i = 0; i < faces.length; i++) {
    dice[i].outerHTML = `<span class="die ${faces[i] ? 'star' : 'spark'}">${dragonDie(faces[i], el, kinds[i])}</span>`;
    if (faces[i]) sfx.good(); else sfx.tap();
    await app.scene.wait(small ? 0.08 : 0.14);
  }
  $('dice-result').innerHTML = result;
  if (!small) speak($('dice-result').textContent);
  renderChips();
  await app.scene.wait(small ? 0.9 : 1.4);
  tray.hidden = true;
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

// A Record Book tile was tapped: its card floats at the bottom of the screen until tapped away.
function showAwardCard(a) {
  document.querySelectorAll('.aw-float').forEach(x => x.remove());
  const d = document.createElement('div');
  d.className = 'aw-float'; d.innerHTML = awardCardHTML(a);
  d.onclick = () => d.remove();
  document.body.appendChild(d);
  setTimeout(() => d.remove(), 12000);
}

// Tap an award on the victory card: a little card says what it is and how to earn it (and the narrator reads it).
function awardTaps(extras) {
  const row = $('outcome-stickers');
  row.querySelectorAll('.aw-card').forEach(c => c.remove());
  row.onclick = e => {
    const b = e.target.closest('.award'), cur = row.querySelector('.award.on');
    row.querySelectorAll('.aw-card').forEach(c => c.remove());
    if (cur) cur.classList.remove('on');
    if (!b || b === cur) return;
    const a = awardInfo(b.dataset.kind, b.dataset.id, extras[b.dataset.kind + ':' + b.dataset.id]);
    if (!a) return;
    sfx.tap();
    b.classList.add('on');
    row.insertAdjacentHTML('beforeend', awardCardHTML(a));
    row.querySelector('.aw-card').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    speak(awardSay(a));
  };
}

async function showOutcome() {
  if (app.practice) return practiceWon();
  const st = app.state, sc = scenarioDef(st), r = st.outcome.result;
  const p = app.save.progress;
  $('hud').hidden = true;
  stopDrone();
  app.scene.clearMarks();
  const res = applyOutcome(p, sc, st);
  app.save.run = null; app.playing = false;
  persist();
  track('end', { s: sc.id, result: r, r: st.round, mist: st.mist, hearts: st.outcome.hearts, maxHearts: st.outcome.maxHearts,
    score: res.score ? res.score.total : null, medal: res.medal || null, replay: !!res.replay, helper: !!app.helper,
    mins: app.boardAt ? Math.round((Date.now() - app.boardAt) / 6000) / 10 : null, pack: app.pack || null,
    badges: (res.badges || []).map(b => b.id), done: Object.keys(p.done || {}).length });
  if (r === 'retreat') {
    $('outcome-badge').innerHTML = ICON.campfire;
    $('outcome-title').textContent = 'Great try!';
    $('outcome-text').textContent = RETREAT_TEXT;
    // a Brave Try sticker and a helper are kept; a treasure goes back in its chest until you win
    const kept = [awardTile('helper')];
    for (const sid of res.stickers) kept.push(awardTile('sticker', sid));
    $('outcome-stickers').innerHTML = `<div class="kept-title">You keep</div>` + kept.join('');
    awardTaps({});
    $('outcome-score').innerHTML = (st.found || []).length ? `<p class="sc-back">The treasure hops back in its chest. Win the adventure to keep it!</p>` : '';
    $('outcome-tease').innerHTML = '';
    $('btn-outcome-replay').hidden = false;
    $('btn-outcome-replay').textContent = 'Living Map';
    $('btn-outcome-replay').onclick = () => { sfx.tap(); overlay('scr-outcome', false); showMap(); };
    $('btn-outcome-next').textContent = 'Try again!';
    $('btn-outcome-next').onclick = () => { sfx.good(); overlay('scr-outcome', false); startScenario(sc.id, { helper: true }); };
    const nearly = haggisOnCard('nearly');
    overlay('scr-outcome', true);
    speakAll([nearly, { text: $('outcome-text').textContent + ((st.found || []).length ? ' The treasure hops back in its chest. Win the adventure to keep it!' : '') }]);
    return;
  }
  // victory (already saved above): the Victory Show on the board, then the card. A tap skips to the card.
  sfx.victory();
  await victoryShow(app.scene, { dragon: sc.dragon, calm: app.save.settings.calm });
  // this scenario's boss turns back into their true self (the finale has its own big moment in the epilogue)
  const bossId = BOSS_OF[sc.id], boss = CAST.find(c => c.id === bossId);
  if (boss && boss.freed && sc.id !== 12) {
    try { await freedShow({ misty: bossId, freed: boss.freed.art, name: `${boss.freed.name} is free!`, line: FREED_SAY[sc.id], calm: app.save.settings.calm, say: t => speak(t) }); }
    catch (err) { console.warn('freed show skipped', err); trackProblem('freed show skipped', err); }
  }
  startMusic('victory'); // a lively tune under the victory card (dips while Adam cheers)
  const full = r === 'full';
  $('outcome-badge').innerHTML = ICON[res.medal === 'gold' ? 'medalGold' : res.medal === 'silver' ? 'medalSilver' : 'medalBronze'];
  $('outcome-title').textContent = full ? 'Full Victory!' : 'Misty Victory!';
  const names = app.save.heroes.map(h => h.name).join(' and ');
  const line = VICTORY_LINES[sc.id] || 'Another dragon is awake!';
  $('outcome-text').textContent = full ? `${names} did it together! ${line}` : `${names} did it, just in time! ${line} But the Mist crept a little closer.`;
  const bits = [], extras = {};
  const tile = (kind, id, extra) => { if (extra) extras[kind + ':' + id] = extra; return awardTile(kind, id, extra); };
  for (const sid of res.stickers) bits.push(tile('sticker', sid));
  if (res.dragon && DRAGON_CARDS[res.dragon.id]) bits.push(tile('dragon', res.dragon.id, { scenario: sc.name }));
  if (res.unlocks.includes('ember-small') || res.unlocks.includes('ember-big')) bits.push(tile('ember', 'ember'));
  if (res.token) bits.push(tile('token', res.token.id, { name: res.token.name, help: res.token.help, icon: ICON[res.token.id === 'shinycoin' ? 'coin' : res.token.id === 'whistle' ? 'whistle' : 'pebble'] }));
  for (const t of res.items || []) bits.push(tile('item', t.item));
  for (const b of res.badges || []) {
    bits.push(tile('badge', b.id));
    if (b.reward) bits.push(tile('item', b.reward));
  }
  $('outcome-stickers').innerHTML = bits.join('') + (bits.length ? '<p class="aw-hint">Tap one to see what it is</p>' : '');
  awardTaps(extras);
  $('outcome-score').innerHTML = scoreHTML(res);
  $('outcome-tease').innerHTML = teaseHTML(p);
  $('btn-outcome-replay').hidden = false;
  $('btn-outcome-replay').textContent = 'Play again';
  $('btn-outcome-replay').onclick = () => { sfx.tap(); overlay('scr-outcome', false); startScenario(sc.id); };
  $('btn-outcome-next').textContent = 'Onward!';
  $('btn-outcome-next').onclick = () => { sfx.good(); overlay('scr-outcome', false); res.replay ? showMap() : nextAfter(sc.id, res); };
  const cheer = haggisOnCard(p.haggis && p.haggis[sc.id] ? 'cheer' : 'missed');
  overlay('scr-outcome', true);
  animateVictoryCard($('scr-outcome').querySelector('.sheet'), $('outcome-badge'), [...$('outcome-stickers').querySelectorAll('.sticker-wrap')], { calm: app.save.settings.calm });
  let say = `${$('outcome-title').textContent} ${$('outcome-text').textContent}`;
  if (res.token) say += ` You found the ${res.token.name}. ${res.token.help}`;
  if (res.score && res.score.total) say += ` Your score is ${res.score.total}!${res.newBest && res.replay ? ' A new best!' : ''} ${res.medal === 'gold' ? 'A gold medal!' : res.medal === 'silver' ? 'A silver medal!' : ''}`;
  for (const b of res.badges || []) { const d = badgeDef(b.id); say += ` New badge: ${d.name}!${b.reward ? ` It gives you the ${ITEMS[b.reward].name}.` : ''}`; }
  const tz = $('outcome-tease').querySelector('.tz-q');
  if (tz) say += ` Next time... ${[...$('outcome-tease').querySelectorAll('.tz-q')].map(x => x.textContent).join(' Or... ')}`;
  speakAll([cheer, { text: say }]);
}

// "Next time...": the next creature as a glowing silhouette and one story question
function teaseHTML(progress) {
  const next = available(progress).filter(id => !progress.done[id] && TEASE[id] && SCENARIOS[id]).slice(0, 1);
  if (!next.length) return '';
  return `<div class="tz-title">Next time...</div><div class="tz-row">${next.map(id => `<div class="tz"><div class="tz-sil">${cardArt(TEASE[id].art)}<span class="tz-mark">?</span></div><p class="tz-q">${TEASE[id].q}</p></div>`).join('')}</div>`;
}
function cardArt(id) { const u = artURLFor(id); return u ? `<img src="${u}" alt="">` : ICON.mist; }

// ---------------------------------------------------------------- between scenarios

async function nextAfter(id, res) {
  // the very end: the Mist lifts, Nessie says thank you, and the heroes become Dragon Wardens of Alba
  if (id === 12) { show(null); return playReel(epilogueReel(reelCtx()), { calm: app.save.settings.calm }).then(() => showMap()); }
  const act = res && res.actEnd;
  if (act) {
    for (let slot = 0; slot < 2; slot++) {
      const h = app.save.heroes[slot];
      const pick = await pickSheet(`Hero upgrade! ${h.name}, pick one.`, upgradeOpts(h.id), { kicker: `End of Act ${act}`, speakIt: true });
      if (!applyBadge(app.save.progress, h.id, pick, act)) continue;
      track('upgrade', { hero: h.id, pick, act });
      sfx.teamup(); confetti(40);
    }
    persist();
    if (ACT_REELS[act]) { show(null); return playReel(ACT_REELS[act](reelCtx()), { mood: 'misty', calm: app.save.settings.calm }).then(() => showMap()); }
    if (ACT_REVEAL[act]) return storySequence(`End of Act ${act}`, 'The Gloom Pearl', ACT_REVEAL[act], () => showMap());
  }
  showMap();
}

// the upgrade sheet: one a hero already has shows greyed out with "Yours!" and can't be picked again
function upgradeOpts(heroId) {
  return upgradeChoices(app.save.progress, heroId).map(u => ({ id: u.id, label: u.name, help: u.taken ? 'You have this one!' : u.help, off: u.taken }));
}

// An older save where a hero took the same upgrade twice: keep one, and that hero picks a new one now.
async function repickUpgrades() {
  const p = app.save.progress;
  for (const slot of [0, 1]) {
    const h = app.save.heroes && app.save.heroes[slot];
    while (h && p.repick && p.repick[h.id]) {
      const pick = await pickSheet(`${h.name}, you can only have each upgrade once now. Pick a new one!`, upgradeOpts(h.id), { kicker: 'Hero upgrade', speakIt: true });
      if (!applyBadge(p, h.id, pick, null)) break;
      track('upgrade', { hero: h.id, pick, act: 'repick' });
      sfx.teamup(); confetti(40);
      persist();
    }
  }
}

function continueCampaign() { if (!resumeRun()) showMap(); }

// pick one option on the choice sheet (used for badges and Dragon Cards)
function pickSheet(prompt, options, { kicker = '', speakIt = true, cancel = null } = {}) {
  return new Promise(res => {
    $('choice-kicker').textContent = kicker;
    $('choice-prompt').textContent = prompt;
    $('scr-choice').querySelector('.sheet').classList.remove('kid');
    $('choice-options').innerHTML = options.map(o => `<button class="opt ${o.cls || ''} ${o.off ? 'opt-off' : ''}" ${o.off ? 'data-off="1" aria-disabled="true"' : `data-opt="${o.id}"`}><b>${o.label}</b>${o.help ? `<span>${o.help}</span>` : ''}</button>`).join('')
      + (cancel ? `<button class="opt ghost-opt" data-opt="__cancel"><b>${cancel}</b></button>` : '');
    overlay('scr-choice', true);
    if (speakIt) speak(prompt);
    $('choice-options').onclick = e => {
      const off = e.target.closest('[data-off]');
      if (off) { off.classList.remove('wiggle'); void off.offsetWidth; off.classList.add('wiggle'); sfx.nope(); const t = 'You have that one already. Pick another!'; off.querySelector('span').textContent = t; return speak(t); }
      const b = e.target.closest('[data-opt]'); if (!b) return;
      sfx.good(); overlay('scr-choice', false);
      res(b.dataset.opt === '__cancel' ? null : b.dataset.opt);
    };
  });
}

async function openCards() {
  const o = options(app.state);
  const opts = o.cards.map(id => ({ id, label: DRAGON_CARDS[id].name, help: DRAGON_CARDS[id].help, cls: 'card-opt' }));
  const id = await pickSheet('Play a Dragon Card? Each one works once per adventure.', opts, { kicker: 'Dragon Cards', cancel: 'Not now', speakIt: !app.practice });
  if (id) act({ t: 'card', id });
}

// ---------------------------------------------------------------- Living Map + travel
function showMap() {
  const p = app.save.progress;
  stopVoice();
  $('hud').hidden = true;
  const open = available(p).filter(id => SCENARIOS[id]);
  $('map-wrap').innerHTML = mapSVG(p, { highlight: open });
  wireMapZoom($('map-wrap'));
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
    $('map-text').textContent = `A new path glows on the map. Tap ${PLACES[open[0]].name}!${Object.keys(p.done).length > 1 ? ' Or tap a place you saved to play it again.' : ''}`;
  } else {
    const nextId = available(p)[0];
    $('map-title').textContent = nextId ? 'Coming soon!' : 'Scotland is saved!';
    $('map-text').textContent = nextId ? `The road to ${PLACES[nextId].name} is still being built. Come back soon, heroes!` : 'Every dragon is awake. What an adventure!';
    if (nextId) open.length = 0;
  }
  show('scr-map');
  // an older save where a hero took one upgrade twice: pick a new one first (fixUpgrades also covers a cloud save)
  if (fixUpgrades(p).length) { persist(); return void repickUpgrades().then(() => showMap()); }
  speak(`${$('map-title').textContent}. ${$('map-text').textContent}`);
  $('map-wrap').onclick = e => {
    const g = e.target.closest('[data-place]'); if (!g) return;
    const id = +g.dataset.place;
    if (open.includes(id)) { sfx.good(); return travelTo(id); }
    if (p.done[id] && SCENARIOS[id]) return offerReplay(id);
    sfx.nope();
    g.classList.remove('wiggle'); void g.getBBox; g.classList.add('wiggle');
    const msg = p.done[id] ? `You already woke the dragon at ${PLACES[id].name}!` : open.length ? `Not yet! The glowing circle shows where to go.` : 'That road is still being built!';
    $('map-text').textContent = msg; speak(msg);
  };
}

async function offerReplay(id) {
  sfx.tap();
  const best = app.save.progress.best?.[id];
  const medal = app.save.progress.medals?.[id];
  const pick = await pickSheet(`Play ${SCENARIOS[id].name} again?`, [
    { id: 'go', label: 'Play again!', help: best ? `Best score ${best}${medal ? `, ${medal} medal` : ''}. Beat it, or find treasure you missed!` : 'Beat your score, or find treasure you missed!' },
  ], { kicker: PLACES[id].name, speakIt: true, cancel: 'Not now' });
  if (pick === 'go') travelTo(id);
}

async function travelTo(id) {
  const p = app.save.progress;
  const from = lastPlace(p);
  if (!from) return startScenario(id);
  const v = vehicleFor(id);
  $('map-wrap').onclick = null;
  $('map-wrap').resetZoom?.();
  $('map-title').textContent = `To ${PLACES[id].name}!`;
  const msg = `All aboard the ${v.name}! Next stop, ${PLACES[id].name}!`;
  $('map-text').textContent = msg; speak(msg);
  if (v.name.includes('train')) sfx.choo(); else sfx.travel();
  await driveVehicle($('map-wrap'), from, id, 2600);
  startScenario(id);
}

boot();
