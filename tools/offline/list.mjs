// Writes offline-files.json: every file the game needs to play with no internet, with a fingerprint and size.
// Run `npm run offline` after changing any game file; test/offline.test.mjs fails while the list is out of date.
// Narrator clips are not listed here: the game reads them from assets/voice/*/manifest.json.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const TOP = ['index.html', 'manifest.webmanifest'], DIRS = ['css', 'src/engine', 'src/ui', 'vendor', 'assets'];
const skip = f => f.startsWith('assets/voice/') || /-check\.png$|LICENSE$|\/\./.test(f);
const sha = b => createHash('sha256').update(b).digest('hex').slice(0, 16);

export function offlineList() {
  const found = [...TOP, ...DIRS.flatMap(d => readdirSync(path.join(ROOT, d), { recursive: true, withFileTypes: true })
    .filter(e => e.isFile()).map(e => path.relative(ROOT, path.join(e.parentPath, e.name)).split(path.sep).join('/')))]
    .filter(f => !skip(f)).sort();
  const files = {};
  for (const f of found) { const b = readFileSync(path.join(ROOT, f)); files[f === 'index.html' ? '/' : '/' + f] = [sha(b), b.length]; }
  return { version: sha(JSON.stringify(files)), files };
}
export const listText = () => JSON.stringify(offlineList()).replace(/\],/g, '],\n') + '\n';

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeFileSync(path.join(ROOT, 'offline-files.json'), listText());
  const l = offlineList();
  console.log(`offline-files.json: ${Object.keys(l.files).length} files, ${(Object.values(l.files).reduce((n, f) => n + f[1], 0) / 1e6).toFixed(1)} MB`);
}
