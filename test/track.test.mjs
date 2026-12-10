// Play notes (src/ui/track.js) must never get in the game's way, and the dashboard sums (src/dash/stats.js) must add up.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { prepare, players, scenarios, heroPicks, errors, totals, filterNotes, describe } from '../src/dash/stats.js';

// a pretend browser, just enough for track.js
function fakeBrowser({ host = 'www.dragonsofthemist.com', webdriver = false, search = '' } = {}) {
  const store = {}, listeners = {};
  globalThis.location = { hostname: host, search, protocol: 'https:', origin: 'https://' + host };
  Object.defineProperty(globalThis, 'navigator', { value: { webdriver, onLine: true }, configurable: true, writable: true });
  globalThis.localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
  globalThis.document = { hidden: false, addEventListener: (t, f) => { (listeners['doc:' + t] ||= []).push(f); } };
  globalThis.addEventListener = (t, f) => { (listeners[t] ||= []).push(f); };
  return { store, fire: (t, e = {}) => (listeners[t] || []).forEach(f => f(e)), fireDoc: t => (listeners['doc:' + t] || []).forEach(f => f()) };
}
const fresh = async () => import('../src/ui/track.js?' + Math.random());

test('play notes: off on localhost and under test robots, so tests and local runs send nothing', async () => {
  for (const opts of [{ host: 'localhost' }, { host: '127.0.0.1' }, { webdriver: true }]) {
    fakeBrowser(opts);
    const t = await fresh();
    t.initTrack({ version: 'x', client: () => { throw new Error('should not be asked'); } });
    t.track('open', {});
    assert.equal(t.trackingOn(), false);
    assert.equal(t._state().queue.length, 0);
  }
  fakeBrowser({ host: 'localhost', search: '?track' });
  const t = await fresh(); t.initTrack({ version: 'x' });
  assert.equal(t.trackingOn(), true, '?track turns it on for a check');
});

test('play notes: never throw, keep notes until the server takes them, drop only what it refuses', async () => {
  const b = fakeBrowser();
  const t = await fresh();
  const sent = [];
  let reply = { status: 404, error: { message: 'no table' } };
  const client = { from: name => ({ insert: async rows => { assert.equal(name, 'play_events'); sent.push(rows); if (reply === 'throw') throw new Error('offline'); return reply; } }) };
  t.initTrack({ version: '0.9.7', client: () => client, where: () => { throw new Error('where broke'); } });
  // odd input never throws
  t.track('open', { a: 1 }); t.track(null); t.track('x'.repeat(99), undefined);
  const circular = {}; circular.self = circular; t.track('weird', circular);
  assert.ok(t._state().queue.length >= 3);
  assert.deepEqual(t._state().queue.find(n => n.kind === 'weird').data, { unreadable: true });
  assert.equal(JSON.parse(globalThis.localStorage.getItem('dragonsMist.notes')).length, t._state().queue.length);
  assert.ok(b.store['dragonsMist.notes'], 'notes wait on the phone');
  const dev = t._state().device;
  assert.ok(dev && b.store['dragonsMist.device'] === dev);
  // table not made yet (404): stop for this visit, keep the notes
  const n0 = t._state().queue.length;
  await t.flush();
  assert.equal(t._state().stopped, true);
  assert.equal(t._state().queue.length, n0);
  // signal back: sends, and a throwing client (no signal) keeps notes
  reply = 'throw'; b.fire('online');
  await new Promise(r => setTimeout(r, 0));
  assert.equal(t._state().queue.length, n0);
  assert.ok(t._state().backoff > 15000, 'waits longer after a failed send');
  // accepted: removed
  reply = { status: 201, error: null };
  await t.flush();
  assert.equal(t._state().queue.length, 0);
  assert.equal(JSON.parse(b.store['dragonsMist.notes']).length, 0);
  for (const row of sent.at(-1)) { assert.ok(row.eid && row.device === dev && row.session && row.kind.length <= 32); }
  // a note the server refuses for good (400) is dropped so it can't block the rest
  t.track('end', { s: 1 });
  reply = { status: 400, error: { message: 'too big' } };
  await t.flush();
  assert.equal(t._state().queue.length, 0);
  // crashes: noted once per message, at most 8 a visit, even when where() throws
  reply = { status: 201, error: null };
  for (let i = 0; i < 20; i++) b.fire('error', { message: 'boom ' + (i % 12), filename: 'https://www.dragonsofthemist.com/src/ui/main.js', lineno: 3, colno: 4 });
  b.fire('error', { message: 'boom 1' });
  b.fire('unhandledrejection', { reason: { name: 'NotAllowedError', message: 'play() blocked' } });
  const errs = t._state().queue.filter(n => n.kind === 'error');
  assert.equal(errs.length, 8);
  assert.equal(errs[0].data.at, '/src/ui/main.js:3:4');
  // put away: time on screen noted
  b.fireDoc('visibilitychange'); // not hidden: no note
  globalThis.document.hidden = true; b.fireDoc('visibilitychange');
  assert.ok(t._state().queue.some(n => n.kind === 'away'));
});

test('play notes: the phone keeps at most 200 waiting', async () => {
  fakeBrowser();
  const t = await fresh();
  t.initTrack({ version: 'x', client: () => null });
  for (let i = 0; i < 500; i++) t.track('start', { s: 1, i });
  assert.equal(t._state().queue.length, 200);
  assert.equal(t._state().queue.at(-1).data.i, 499);
});

test('dashboard sums: players, scenarios, heroes, errors', () => {
  let id = 0;
  const n = (kind, data, extra = {}) => ({ eid: 'e' + (++id), at: new Date(Date.UTC(2026, 11, 10, 10, id)).toISOString(), device: 'dev-a', session: 's1', kind, data, app: '0.9.7 · x', ...extra });
  const notes = [
    n('open', { os: 'iPhone', browser: 'Safari', done: [] }),
    n('heroes', { heroes: [{ id: 'rory', name: 'Nolan' }, { id: 'hamish', name: 'Chris' }] }),
    n('start', { s: 1, done: 0 }),
    n('end', { s: 1, result: 'full', r: 6, score: 240, medal: 'gold', mins: 9.5, done: 1 }, { email: 'chris@x.com' }),
    n('start', { s: 2, done: 1 }),
    n('end', { s: 2, result: 'retreat', r: 9, mins: 12, done: 1 }),
    n('start', { s: 2, helper: true, done: 1 }),
    n('end', { s: 2, result: 'misty', r: 8, score: 180, medal: 'bronze', done: 2 }),
    n('away', { secs: 600 }),
    n('error', { msg: 'oops', s: 2 }),
    n('start', { s: 1 }, { device: 'dev-b', session: 's2' }),
    n('stop', { s: 1, r: 3 }, { device: 'dev-b', session: 's2' }),
  ];
  notes.push({ ...notes[3] }); // sent twice: counted once
  const list = prepare(notes);
  assert.equal(list.length, 12);
  assert.equal(list[0].player, 'chris@x.com', 'notes from before sign-in on that phone join the account');
  const ps = players(list);
  assert.equal(ps.length, 2);
  const chris = ps.find(p => p.key === 'chris@x.com');
  assert.deepEqual([chris.wins, chris.retreats, chris.best, chris.done, chris.mins, chris.errors, chris.heroes], [2, 1, 2, 2, 10, 1, 'Nolan + Chris']);
  const sc = scenarios(list);
  assert.deepEqual([sc[0].starts, sc[0].wins, sc[0].stops, sc[0].winPct, sc[0].medals.gold], [2, 1, 1, 100, 1]);
  assert.deepEqual([sc[1].wins, sc[1].retreats, sc[1].winPct, sc[1].helper, sc[1].avgRounds], [1, 1, 50, 1, 8]);
  assert.equal(sc[5].winPct, null);
  const hp = heroPicks(list);
  assert.deepEqual(hp.names[0], ['Nolan', 'rory', 1]);
  assert.equal(errors(list)[0].msg, 'oops');
  const tot = totals(list);
  assert.deepEqual([tot.players, tot.visits, tot.starts, tot.wins, tot.retreats], [2, 2, 4, 2, 1]);
  assert.equal(filterNotes(list, { hideEmail: 'chris@x.com' }).length, 2);
  for (const x of list) assert.equal(typeof describe(x), 'string');
});
