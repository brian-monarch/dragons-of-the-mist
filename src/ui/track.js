// Play notes for the tester dashboard (dragonsofthemist.com/dash): a few small notes at big moments (an adventure
// starts or ends, heroes picked, a badge, a crash). The game never waits for this. Every call returns at once, never
// throws, and the notes wait on the phone (no signal, or the table not set up yet) and go out in small batches.
// Off on a developer's own computer (localhost) and under test robots (navigator.webdriver); ?track turns it on there.
const QKEY = 'dragonsMist.notes', DKEY = 'dragonsMist.device';
const MAX_KEEP = 200;   // notes kept on the phone while they can't be sent (oldest dropped first)
const BATCH = 25;       // notes per send
const WAIT = 15000;     // a quiet note waits up to 15 s to share a send with others
const MAX_ERRORS = 8;   // crash notes per visit (the same message only once)

let on = false, queue = [], getClient = () => null, version = '', device = '', session = '';
let timer = null, sending = false, backoff = WAIT, stopped = false, errors = 0;
const seenErrors = new Set();
let shownAt = 0, activeMs = 0;
let where = () => ({});

function rid() {
  try { return crypto.randomUUID(); } catch { return Date.now().toString(36) + Math.random().toString(36).slice(2, 10); }
}
function keep() { try { localStorage.setItem(QKEY, JSON.stringify(queue)); } catch { /* storage full or blocked: notes stay in memory */ } }

export function trackingOn() { return on; }

// opts: { version, client: () => supabase client or null, where: () => { s, r } (the adventure on the board now) }
export function initTrack(opts = {}) {
  try {
    const host = location.hostname;
    const local = host === 'localhost' || host === '127.0.0.1' || host === '[::1]' || host.endsWith('.local') || location.protocol === 'file:';
    on = /[?&]track\b/.test(location.search) || (!local && !navigator.webdriver);
    if (!on) return;
    version = String(opts.version || '').slice(0, 60);
    if (opts.client) getClient = opts.client;
    if (opts.where) where = opts.where;
    try { device = localStorage.getItem(DKEY) || ''; } catch { /* private browsing */ }
    if (!device) { device = rid(); try { localStorage.setItem(DKEY, device); } catch { /* new id each visit then */ } }
    session = rid();
    try { const old = JSON.parse(localStorage.getItem(QKEY) || '[]'); if (Array.isArray(old)) queue = old.slice(-MAX_KEEP); } catch { queue = []; }
    shownAt = document.hidden ? 0 : Date.now();
    addEventListener('error', e => crash(e.message, e.filename, e.lineno, e.colno, e.error && e.error.stack));
    addEventListener('unhandledrejection', e => {
      const r = e.reason;
      if (r && (r.name === 'NotAllowedError' || r.name === 'AbortError')) return; // a sound the phone wouldn't play yet: normal
      crash(r && r.message || String(r), '', 0, 0, r && r.stack);
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { pause(); flush(); } else shownAt = Date.now();
    });
    addEventListener('pagehide', () => { pause(); flush(); });
    addEventListener('online', () => { stopped = false; backoff = WAIT; flush(); });
    if (queue.length) schedule(4000);
  } catch { on = false; }
}

// a note: kind is a short word, data a small object
export function track(kind, data = {}) {
  if (!on) return;
  try {
    let safe; try { safe = JSON.parse(JSON.stringify(data ?? {})); } catch { safe = { unreadable: true }; } // a plain copy: later changes to the game's objects don't leak in
    if (!safe || typeof safe !== 'object') safe = { value: safe };
    queue.push({ eid: rid(), kind: String(kind).slice(0, 32), data: safe, client_at: new Date().toISOString(), device, session, app: version });
    if (queue.length > MAX_KEEP) queue.splice(0, queue.length - MAX_KEEP);
    keep();
    schedule(queue.length >= BATCH ? 0 : WAIT);
  } catch { /* never in the game's way */ }
}

// time actually on screen; noted each time the game is put away, with where they were
function pause() {
  if (!shownAt) return;
  activeMs += Date.now() - shownAt; shownAt = 0;
  let w = {}; try { w = where() || {}; } catch { /* fine */ }
  track('away', { secs: Math.round(activeMs / 1000), ...w });
  activeMs = 0;
}

function crash(message, file, line, col, stack) {
  try {
    const msg = String(message || 'error').slice(0, 300);
    if (errors >= MAX_ERRORS || seenErrors.has(msg)) return;
    seenErrors.add(msg); errors++;
    let w = {}; try { w = where() || {}; } catch { /* fine */ }
    const f = String(file || '').replace(location.origin, '').slice(0, 120);
    track('error', { msg, at: f ? `${f}:${line || 0}:${col || 0}` : '', stack: String(stack || '').slice(0, 900), ...w });
    schedule(2000);
  } catch { /* never in the game's way */ }
}

// a problem the game already handles (e.g. a story picture that would not show): noted, never shown
export function trackProblem(what, err) {
  try { crash(`${what}: ${err && err.message || err || ''}`, '', 0, 0, err && err.stack); } catch { /* fine */ }
}

function schedule(ms) {
  if (!on || stopped) return;
  if (timer && ms > 0) return;
  clearTimeout(timer);
  timer = setTimeout(() => { timer = null; flush(); }, ms);
  if (timer && timer.unref) timer.unref(); // Node (the test) only: a waiting send doesn't keep it running
}

export async function flush() {
  if (!on || sending || stopped || !queue.length) return;
  let client = null; try { client = getClient(); } catch { /* not ready */ }
  if (!client) { schedule(WAIT); return; }
  const batch = queue.slice(0, BATCH);
  sending = true;
  let status = 0, ok = false;
  try {
    const r = await client.from('play_events').insert(batch);
    status = r.status || 0; ok = !r.error;
  } catch { ok = false; }
  sending = false;
  if (ok) {
    const sent = new Set(batch.map(n => n.eid));
    queue = queue.filter(n => !sent.has(n.eid)); keep();
    backoff = WAIT;
    if (queue.length) schedule(1000);
    return;
  }
  if (status === 400 || status === 409 || status === 413 || status === 422) {
    // the server will never take these notes (too big, bad shape): drop them so they don't hold up the rest
    const bad = new Set(batch.map(n => n.eid));
    queue = queue.filter(n => !bad.has(n.eid)); keep();
    if (queue.length) schedule(backoff);
    return;
  }
  if (status === 401 || status === 403 || status === 404) { stopped = true; return; } // not set up yet: try next visit
  backoff = Math.min(backoff * 2, 10 * 60 * 1000); // no signal or server busy: wait longer each time
  schedule(backoff);
}

// for the test only
export function _state() { return { on, queue, device, session, stopped, backoff }; }
