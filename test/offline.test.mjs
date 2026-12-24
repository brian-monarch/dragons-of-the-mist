// Play offline: the list of files it downloads must match the game, and cover everything the page loads.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { listText, offlineList } from '../tools/offline/list.mjs';

const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

test('offline-files.json is up to date (npm run offline)', () => {
  assert.ok(read('offline-files.json') === listText(), 'run: npm run offline');
});

test('the offline list has every file index.html loads', () => {
  const { files } = offlineList();
  const used = [...read('index.html').matchAll(/(?:src|href)="((?:src|css|vendor|assets)\/[^"?]+)/g)].map(m => '/' + m[1]);
  assert.ok(used.length > 40);
  assert.deepEqual(used.filter(f => !files[f]), []);
  for (const f of ['/', '/manifest.webmanifest', '/vendor/supabase-2.119.2.umd.js']) assert.ok(files[f], f);
});
