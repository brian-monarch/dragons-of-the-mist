// Play offline: a saved copy must keep up with new versions, also when the narrator's clips never finished saving.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

const sha = s => createHash('sha256').update(s).digest('hex').slice(0, 16);
const site = { down: null, asked: [] };          // the pretend website: path -> text
const release = v => {
  const game = { '/': `page ${v}`, '/src/ui/main.js': `code ${v}`, '/vendor/three.js': 'same in every version' };
  site.files = { ...game, '/offline-files.json': JSON.stringify({ version: v, files: Object.fromEntries(Object.entries(game).map(([p, t]) => [p, [sha(t), t.length]])) }) };
  for (const n of ['adam', 'haggis']) {
    site.files[`/assets/voice/${n}/manifest.json`] = JSON.stringify({ clips: { hi: { f: `${n}-hi`, d: 1000 } } });
    site.files[`/assets/voice/${n}/${n}-hi.mp3`] = `${n} says hi`;
  }
};
const saved = new Map(), keyOf = k => (typeof k === 'string' ? decodeURI(k) : decodeURIComponent(new URL(k.url).pathname));
const cache = {
  match: async k => { const r = saved.get(keyOf(k)); return r && r.clone(); }, put: async (k, r) => { saved.set(keyOf(k), r); },
  delete: async k => saved.delete(keyOf(k)), keys: async () => [...saved.keys()].map(k => ({ url: 'https://game.test' + encodeURI(k) })),
};
const fake = (k, v) => Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true });
const listeners = {};
fake('window', globalThis); fake('caches', { open: async () => cache });
fake('addEventListener', () => {});
fake('document', { hidden: false, addEventListener: (e, f) => { listeners[e] = f; } });
fake('navigator', { userAgent: 'test', storage: { persist: async () => true, estimate: async () => ({ quota: 1e9, usage: 0 }) },
  serviceWorker: { controller: null, register: async () => {}, getRegistration: async () => null, getRegistrations: async () => [] } });
fake('fetch', async u => {
  const p = u.split('?')[0]; site.asked.push(p);
  if (site.down && site.down.test(p)) throw new Error('no signal');
  return new Response(site.files[p], { status: site.files[p] == null ? 404 : 200 });
});
const quick = globalThis.setTimeout; fake('setTimeout', (f, ms, ...a) => quick(f, Math.min(ms, 5), ...a)); // retries without the waiting
const active = async () => (await cache.match('/__offline/active.json')).json();
const served = async p => (await cache.match((await active()).files[p])).text();   // what sw.js would hand out
const settle = () => new Promise(r => quick(r, 80));

test('a copy without its narrator clips still gets the new version, and the clips wait for the player', async () => {
  const { initOffline, saveOffline, offlineState } = await import('../src/ui/offline.js');
  release('one'); site.down = /\.mp3$/;
  await saveOffline();
  assert.equal(offlineState().state, 'paused');
  assert.equal(await served('/src/ui/main.js'), 'code one', 'the game already opens from the saved copy');

  release('two'); site.asked = [];
  await initOffline(() => {}); await settle();
  assert.equal(await served('/src/ui/main.js'), 'code two');
  assert.equal(await served('/'), 'page two');
  assert.equal((await active()).complete, false);
  assert.equal(offlineState().state, 'paused', '"Carry on saving" is still offered');
  assert.ok(!site.asked.some(p => p.endsWith('.mp3')), 'no big download behind the player\'s back');
  assert.ok(![...saved.keys()].some(k => k.includes(sha('code one'))), 'the old code is cleared away');

  site.down = null;
  await saveOffline();
  assert.equal(offlineState().state, 'ready');
  assert.equal((await active()).complete, true);
  assert.equal(await served('/assets/voice/adam/adam-hi.mp3'), 'adam says hi');
});
