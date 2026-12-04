// Runs many edits from one jobs file, a few at a time. Each job is the same as one "Edit art" run.
//   GEMINI_API_KEY=... node tools/art/batch.mjs --jobs=tools/art/batches/x.json --out=/tmp/review [--ref-root=.]
// Jobs file: [{ "id", "change", "mode", "refs", "takes", "model", "size", "source" }, ...]
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const args = Object.fromEntries(process.argv.slice(2).map(a => { const m = a.match(/^--([^=]+)=?(.*)$/); return m ? [m[1], m[2]] : [a, '']; }));
const jobs = JSON.parse(fs.readFileSync(args.jobs, 'utf8'));
const out = args.out || 'art-review';
const refRoot = args['ref-root'] || '.';
const width = Math.max(1, parseInt(args.parallel || '3', 10));
const here = path.dirname(new URL(import.meta.url).pathname);

const run = j => new Promise(done => {
  const a = [path.join(here, 'edit.mjs'), `--id=${j.id}`, `--change=${j.change}`, `--mode=${j.mode || 'restyle'}`,
    `--takes=${j.takes || 2}`, `--model=${j.model || 'gemini-3-pro-image'}`, `--size=${j.size || '2K'}`,
    `--out=${out}`, `--ref-root=${refRoot}`];
  if (j.refs !== undefined) a.push(`--refs=${j.refs}`);
  if (j.source) a.push(`--source=${j.source}`);
  const p = spawn(process.execPath, a, { stdio: ['ignore', 'pipe', 'pipe'] });
  let log = '';
  p.stdout.on('data', d => { log += d; });
  p.stderr.on('data', d => { log += d; });
  p.on('close', code => { console.log(`--- ${j.id}: ${code === 0 ? 'ok' : 'FAILED'}\n${log.trim()}`); done(code === 0); });
});

const queue = [...jobs];
const results = [];
await Promise.all(Array.from({ length: width }, async () => {
  while (queue.length) { const j = queue.shift(); results.push([j.id, await run(j)]); }
}));
const bad = results.filter(r => !r[1]).map(r => r[0]);
console.log(`\nDone: ${results.length - bad.length} of ${results.length} ok.${bad.length ? ' Failed: ' + bad.join(', ') : ''}`);
if (bad.length === results.length) process.exit(1);
