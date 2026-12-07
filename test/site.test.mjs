// Checks on the page itself (no browser needed): the code preload list, the board's small pictures, caching.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const read = f => readFileSync(path.join(ROOT, f), 'utf8');

// every module main.js pulls in, following static imports
export function moduleGraph(entry = 'src/ui/main.js') {
  const seen = new Set(), todo = [entry];
  while (todo.length) {
    const f = todo.pop();
    if (seen.has(f)) continue;
    seen.add(f);
    const src = read(f);
    for (const m of src.matchAll(/^\s*(?:import|export)\s[^'"]*?from\s+['"](\.[^'"]+)['"]/gm)) todo.push(path.posix.normalize(path.posix.join(path.posix.dirname(f), m[1])));
    for (const m of src.matchAll(/^\s*import\s+['"](\.[^'"]+)['"]/gm)) todo.push(path.posix.normalize(path.posix.join(path.posix.dirname(f), m[1])));
  }
  return seen;
}

test('index.html preloads exactly the code the game imports (so a phone fetches it all at once)', () => {
  const want = moduleGraph(); want.delete('src/ui/main.js'); // the entry loads itself
  const have = new Set([...read('index.html').matchAll(/<link rel="modulepreload" href="([^"]+)">/g)].map(m => m[1]));
  const missing = [...want].filter(f => !have.has(f)), extra = [...have].filter(f => !want.has(f));
  assert.deepEqual({ missing, extra }, { missing: [], extra: [] }, 'update the modulepreload links in index.html');
});

test('every painted picture has its small board copy (python3 tools/art/small_copies.py)', async () => {
  const { ART_MANIFEST } = await import('../src/ui/art-manifest.js');
  const { BACKDROP_MANIFEST } = await import('../src/ui/backdrop-manifest.js');
  for (const id of Object.keys(ART_MANIFEST)) assert.ok(existsSync(path.join(ROOT, 'assets/art/small', id + '.webp')), `assets/art/small/${id}.webp`);
  for (const id of Object.keys(BACKDROP_MANIFEST)) assert.ok(existsSync(path.join(ROOT, 'assets/story/small', id + '.webp')), `assets/story/small/${id}.webp`);
});

test('versioned pictures are cached for a year', () => {
  const rules = JSON.parse(read('vercel.json')).headers;
  const rule = rules.find(r => r.source.includes('assets/(art|story|tiles|icons)'));
  assert.ok(rule && /immutable/.test(rule.headers.find(h => h.key === 'Cache-Control').value));
});
