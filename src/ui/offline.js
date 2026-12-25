// Play offline: saves the whole game (code, pictures, music, the narrator's clips) on this phone or tablet, and keeps
// that copy up to date. sw.js serves it. Nothing here runs until a player asks for it (see "initOffline").
const CACHE = 'dotm-offline', ACTIVE = '/__offline/active.json';
const VOICES = ['adam', 'haggis'];
const VOICE_BYTES_PER_MS = 8.13; // the clips are 64 kbit mp3s: their length gives their size
const AT_ONCE = 8, TRIES = 5, RECHECK = 60 * 60 * 1000;

// state: 'none' | 'saving' | 'paused' (some of it is saved) | 'ready'; why: 'space' | 'web' after a stop
const st = { state: 'none', done: 0, total: 0, why: '', updated: false };
let job = null, lastCheck = 0, installEvent = null, onChange = () => {};
const set = x => { Object.assign(st, x); onChange(); };

export const offlineState = () => st;
export const offlineSupported = () => 'serviceWorker' in navigator && 'caches' in window && !!(window.crypto && crypto.subtle);
export const isInstalled = () => { try { return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; } catch { return false; } };
export const isApple = () => /iPhone|iPod|iPad/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
export const canInstall = () => !!installEvent;
export async function install() {
  const e = installEvent; if (!e) return;
  installEvent = null;
  try { await e.prompt(); await e.userChoice; } catch { /* the browser's own message is enough */ }
  onChange();
}

const wait = ms => new Promise(r => setTimeout(r, ms));
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const sha = async b => hex(await crypto.subtle.digest('SHA-256', b)).slice(0, 16);
const isFull = e => !!e && (e.name === 'QuotaExceededError' || /quota/i.test(e.message || ''));

async function readActive() {
  try { const r = await (await caches.open(CACHE)).match(ACTIVE); return r ? await r.json() : null; } catch { return null; }
}
async function writeActive(cache, a) {
  await cache.put(ACTIVE, new Response(JSON.stringify(a), { headers: { 'Content-Type': 'application/json' } }));
  const reg = await navigator.serviceWorker.getRegistration();
  for (const w of new Set([reg && reg.active, navigator.serviceWorker.controller])) if (w) w.postMessage('refresh');
}

async function getBytes(path, tag, cache = 'no-store') {
  const r = await fetch(`${path}?dl=${tag}`, { cache });
  if (!r.ok) throw new Error(`${path}: ${r.status}`);
  return { bytes: await r.arrayBuffer(), headers: r.headers };
}
// the saved copy keeps the site's own headers (its security rules too), minus the ones about how it was sent
function copyOf({ bytes, headers }) {
  const h = new Headers(headers);
  for (const k of ['content-encoding', 'content-length', 'transfer-encoding']) h.delete(k);
  return new Response(bytes, { headers: h });
}

// Everything the game needs right now: [{ path, key, size, hash? }], the game itself first, the narrator's clips last.
async function wantedFiles() {
  const list = JSON.parse(new TextDecoder().decode((await getBytes('/offline-files.json', 'list')).bytes));
  const game = Object.entries(list.files).map(([path, [hash, size]]) => ({ path, hash, size, key: `/__offline/${hash}${path}` }));
  const clips = [];
  for (const v of VOICES) {
    const path = `/assets/voice/${v}/manifest.json`, got = await getBytes(path, 'list', 'no-cache'), hash = await sha(got.bytes);
    game.push({ path, hash, size: got.bytes.byteLength, key: `/__offline/${hash}${path}`, got });
    // a clip's name changes whenever it is recorded again, so the name is enough
    for (const c of Object.values(JSON.parse(new TextDecoder().decode(got.bytes)).clips)) {
      const p = `/assets/voice/${v}/${c.f}.mp3`;
      clips.push({ path: p, size: Math.round(c.d * VOICE_BYTES_PER_MS), key: `/__offline/clip${p}` });
    }
  }
  return { version: list.version, game, clips };
}

async function saveOne(cache, f) {
  for (let i = 0; ; i++) {
    try {
      const got = f.got || await getBytes(f.path, f.hash || 'clip');
      // a new version going live halfway through would mix old and new code: stop, and start again with the new list
      if (f.hash && !f.path.startsWith('/assets/') && await sha(got.bytes) !== f.hash) throw new Error(`${f.path} has changed`);
      await cache.put(f.key, copyOf(got));
      return;
    } catch (e) {
      if (isFull(e) || i + 1 >= TRIES) throw e;
      await wait(700 * 2 ** i);
    }
  }
}
async function saveAll(cache, files, tick) {
  let i = 0, bad = null;
  await Promise.all(Array.from({ length: AT_ONCE }, async () => {
    while (i < files.length && !bad) {
      const f = files[i++];
      try { await saveOne(cache, f); tick(f.size); } catch (e) { bad = bad || e; }
    }
  }));
  if (bad) throw bad;
}

async function savedKeys(cache) {
  return new Set((await cache.keys()).map(r => decodeURIComponent(new URL(r.url).pathname)));
}

// Saves whatever is missing, then switches to it. quiet: keeping a saved copy up to date, with nothing on screen.
// A copy whose narrator clips never finished is what the device plays from too, so its game files are kept up to date as
// well; the clips (most of the 125 MB) still wait for the player to tap "Carry on saving".
async function run(quiet) {
  let lock = null;
  try {
    if (!quiet) {
      await navigator.serviceWorker.register('/sw.js');
      try { await navigator.storage.persist(); } catch { /* the browser decides */ }
      try { lock = await navigator.wakeLock.request('screen'); } catch { /* the screen may sleep: the download carries on later */ }
    }
    const cache = await caches.open(CACHE), before = await readActive();
    if (quiet && !before) return;
    const want = await wantedFiles(), all = [...want.game, ...want.clips], have = await savedKeys(cache);
    const missing = list => list.filter(f => !have.has(f.key));
    const size = list => list.reduce((n, f) => n + f.size, 0);
    const gameOnly = quiet && !before.complete && missing(want.clips).length > 0;
    const total = size(all), todo = size(missing(gameOnly ? want.game : all));
    let done = total - todo;
    if (!quiet) set({ done, total });
    try {
      const { quota, usage } = await navigator.storage.estimate();
      if (quota && quota - usage < todo * 1.05) throw Object.assign(new Error('not enough space'), { name: 'QuotaExceededError' });
    } catch (e) { if (isFull(e)) throw e; }
    const tick = n => { done += n; if (!quiet) set({ done }); };
    const list = complete => ({ version: want.version, complete, files: Object.fromEntries(all.map(f => [f.path, f.key])) });

    await saveAll(cache, missing(want.game), tick);
    // first time: the game can already open offline while the narrator's clips are still coming
    if (!before || !before.complete) await writeActive(cache, list(false));
    if (!gameOnly) {
      await saveAll(cache, missing(want.clips), tick);
      await writeActive(cache, list(true));
    }
    const keep = new Set([ACTIVE, ...all.map(f => f.key)]);
    for (const k of await savedKeys(cache)) if (!keep.has(k)) await cache.delete(encodeURI(k));
    lastCheck = Date.now();
    if (gameOnly) return;
    set({ state: 'ready', why: '', done: total, total, updated: !!before && before.version !== want.version });
  } catch (e) {
    if (!quiet) set({ state: 'paused', why: isFull(e) ? 'space' : 'web' });
  } finally {
    if (lock) lock.release().catch(() => {});
  }
}

export function saveOffline() {
  if (job) return job;
  set({ state: 'saving', why: '' });
  return (job = run(false).finally(() => { job = null; }));
}
function keepUpToDate() {
  if (job || !['ready', 'paused'].includes(st.state) || document.hidden || Date.now() - lastCheck < RECHECK) return;
  lastCheck = Date.now(); // no signal: try again in an hour, or next time the game opens
  job = run(true).finally(() => { job = null; });
}

export async function removeOffline() {
  if (job) return;
  for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister();
  await caches.delete(CACHE);
  set({ state: 'none', done: 0, total: 0, why: '', updated: false });
}

export async function initOffline(changed) {
  onChange = changed;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvent = e; onChange(); });
  addEventListener('appinstalled', () => { installEvent = null; onChange(); });
  if (!offlineSupported()) return;
  const a = await readActive();
  if (job) return;
  if (a) set({ state: a.complete ? 'ready' : 'paused' });
  setTimeout(keepUpToDate, 8000); // well after the game has opened
  document.addEventListener('visibilitychange', keepUpToDate);
}

// ---------------------------------------------------------------- the page
const SHARE = '<svg class="of-share" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 9H6v12h12V9h-2M12 15V3M8 6.5l4-4 4 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const MB = n => Math.round(n / 1e6);
const btn = (id, label, cls = 'big primary') => `<button class="btn ${cls}" id="${id}">${label}</button>`;

export function offlineHTML({ here = false, guestGame = false } = {}) {
  if (!offlineSupported()) return '<p>This browser can\'t save the game. Try Safari on an iPhone or iPad, or Chrome on Android.</p>';
  if (st.state === 'saving') {
    const pct = st.total ? Math.min(99, Math.floor(st.done / st.total * 100)) : 0;
    return `<p><b>Packing the game onto this device...</b></p><div class="of-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></div>
      <p class="of-pct">${st.total ? `${pct}% · ${MB(st.done)} of ${MB(st.total)} MB` : 'Getting ready'}</p><p class="muted small-note">Keep the game open until it finishes.</p>`;
  }
  if (st.state === 'ready') return `<p class="of-ready"><b>Ready to play offline!</b></p><p>The whole game is on this device, with the pictures, music and narrator. Open it any time, even with no internet.</p>
    ${st.updated ? '<p class="muted small-note">A newer version has been saved. It starts the next time you open the game.</p>' : '<p class="muted small-note">When there is internet, it updates itself.</p>'}
    ${canInstall() ? btn('of-install', 'Add to Home Screen') : ''}${btn('of-remove', 'Remove from this device', 'small ghost')}`;
  if (isApple() && !isInstalled() && !here && st.state === 'none') return `<p>First, put the game on your Home Screen:</p>
    <ol class="of-steps"><li>In Safari, tap Share ${SHARE}<small>Can't see it? Tap the ••• button first.</small></li><li>Tap <b>Add to Home Screen</b>, then <b>Add</b>.</li><li>Open the game from its new icon.</li><li>Tap <b>Menu</b>, then <b>Play offline</b> again.</li></ol>
    ${guestGame ? '<p class="of-warn">The game on your Home Screen starts fresh. Your adventure so far stays here in the browser.</p>' : ''}
    ${btn('of-here', 'Save it in this browser instead', 'small ghost')}`;
  const why = st.why === 'space' ? '<p class="of-warn">There isn\'t enough free space on this device. Make some room, then try again.</p>'
    : st.why === 'web' ? '<p class="of-warn">The download stopped. Check the internet, then carry on from where it left off.</p>' : '';
  return `<p>Save the whole game on this device, then play anywhere: in the car, on a plane or up a mountain.</p>${why}
    ${btn('of-save', st.state === 'paused' ? 'Carry on saving' : 'Save the game')}
    <p class="muted small-note">About 125 MB, so use Wi-Fi.</p>${canInstall() ? btn('of-install', 'Add to Home Screen', '') : ''}`;
}
