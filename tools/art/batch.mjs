// This branch only (claude/chess-art): the "Edit art (batch)" workflow paints Chess Dinos pictures instead.
// Never merge this into main.
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
const args = Object.fromEntries(process.argv.slice(2).map(a => { const m = a.match(/^--([^=]+)=?(.*)$/); return [m[1], m[2]]; }));
const j = JSON.parse(fs.readFileSync(args.jobs, 'utf8'));
const a = ['chess-paint/make.mjs', '--refs=chess-paint/refs', `--out=${args.out}/chess`, `--max=${j.max}`];
for (const k of ['step', 'only', 'takes']) if (j[k]) a.push(`--${k}=${j[k]}`);
process.exit(spawnSync(process.execPath, a, { stdio: 'inherit' }).status);
