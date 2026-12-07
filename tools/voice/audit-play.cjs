// Voice audit: plays every scenario with the AI in the real game (?dev) and walks the menus, logging every line
// handed to the narrator (window.__dotmSaid). Then audit-check.mjs says which lines have no recorded clip.
//   node tools/voice/audit-play.cjs            (env: SEQ=1 keeps every line in order, repeats too;  SC=1,2  MENUS=1  FOES=slow|quick  PAIRS='[[{"id":"rory","name":"Nolan"},...]]'  OUT=file)
//   node tools/voice/audit-check.mjs /tmp/said.json [--all]
// Takes about 10 minutes for all 12 scenarios. Needs Playwright (preinstalled in Claude's cloud sessions).
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..');
const LIST = (process.env.SC || '1,2,3,4,5,6,7,8,9,10,11,12').split(',').map(Number);
const PAIRS = JSON.parse(process.env.PAIRS || '[[{"id":"rory","name":"Rory"},{"id":"hamish","name":"Hamish"}]]');
const TYPES = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.webmanifest': 'application/json' };
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist'] });
  const all = [];
  for (const pair of PAIRS) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
    await ctx.route('http://dotm.local/**', r => {
      const u = new URL(r.request().url()); let p = decodeURIComponent(u.pathname); if (p === '/') p = '/index.html';
      const f = path.join(ROOT, p);
      if (!fs.existsSync(f) || p.endsWith('.mp3')) return r.fulfill({ status: 404, body: '' });
      r.fulfill({ status: 200, body: fs.readFileSync(f), headers: { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' } });
    });
    await ctx.route(/supabase\.co/, r => r.abort());
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    const saveJSON = JSON.stringify({ v: 1, heroes: pair.map((h, i) => ({ ...h, cloak: i ? '#2f6b3f' : '#c4542a' })), progress: null, run: null, settings: { sound: false, voice: false, calm: false, foes: process.env.FOES || 'slow', seenHelp: false }, updatedAt: 0 });
    await page.addInitScript(`localStorage.setItem('dragonsMist.v1', ${JSON.stringify(saveJSON)});`);
    await page.goto('http://dotm.local/index.html?dev');
    await page.waitForFunction(() => window.__dotm && window.__dotm.app && window.__dotm.app.scene && document.querySelector('#scr-title.show'), null, { timeout: 60000 });
    if (process.env.MENUS) {
      await page.evaluate(async () => {
        const sleep = ms => new Promise(r => setTimeout(r, ms)), $ = id => document.getElementById(id), d = window.__dotm;
        const clickAll = async sel => { for (const el of [...document.querySelectorAll(sel)]) { el.click(); await sleep(40); } };
        d.startCreate(); await sleep(200);
        for (let step = 0; step < 2; step++) {
          for (let i = 0; i < 8; i++) { const r = document.querySelectorAll('#role-row [data-role]')[i]; if (!r) break; r.click(); await sleep(40); await clickAll('#name-row [data-name]'); }
          if (!step) { $('btn-create-next').click(); await sleep(200); }
        }
        $('btn-create-back').click(); await sleep(100); $('btn-create-back').click(); await sleep(200);
        $('btn-more').click(); await sleep(100); $('btn-more-howto').click(); await sleep(200);
        for (let i = 0; i < 12; i++) { const t = document.getElementById('ht-throw'); for (let k = 0; t && k < 6; k++) { t.click(); await sleep(30); } $('btn-howto-next').click(); await sleep(120); }
        $('btn-more').click(); await sleep(100); $('btn-more-chars').click(); await sleep(200);
        await clickAll('#chars-body [data-cast]'); $('btn-chars-close').click(); await sleep(100);
        // a save with some of everything, for the Record Book and the freed Characters
        const E = await import('/src/engine/index.js'); const p = E.newProgress();
        for (let s = 1; s <= 6; s++) { p.done[s] = 'full'; p.order.push(s); }
        d.app.save.progress = p;
        $('btn-more').click(); await sleep(100); $('btn-more-chars').click(); await sleep(200);
        await clickAll('#chars-body [data-cast]'); $('btn-chars-close').click(); await sleep(100);
        d.openRecord(); await sleep(200); await clickAll('#record-body [data-badge], #record-body [data-item], #record-body .award'); $('btn-record-close').click();
        d.showMap(); await sleep(300);
      });
      console.error('menus done');
    }
    for (const id of LIST) {
      await page.evaluate(async (id) => {
        const E = await import('/src/engine/index.js');
        const d = window.__dotm, app = d.app, p = E.newProgress();
        for (let s = 1; s < id; s++) { p.done[s] = 'full'; p.order.push(s); }
        p.ember = id > 9 ? 'big' : id > 5 ? 'small' : id > 1 ? 'hatchling' : 'egg';
        app.save.progress = p; window.__dotmFast(0.01); d.startScenario(id);
      }, id);
      for (let i = 0; i < 80; i++) {
        const st = await page.evaluate(() => {
          const sk = document.getElementById('reel-skip'), reel = document.getElementById('reel');
          if (reel && !reel.hidden) { sk.click(); const go = document.getElementById('reel-go'); if (go && !go.hidden) go.click(); return 'reel'; }
          const pk = document.getElementById('scr-pack'); if (pk && pk.classList.contains('show')) { document.getElementById('btn-pack-go').click(); return 'pack'; }
          const sn = document.getElementById('btn-story-next'); if (sn && sn.offsetParent) { sn.click(); return 'story'; }
          return window.__dotm.app.state && !document.getElementById('hud').hidden ? 'play' : 'wait';
        });
        if (st === 'play') break;
        await page.waitForTimeout(150);
      }
      const res = await page.evaluate(async (max) => {
        const E = await import('/src/engine/index.js');
        const d = window.__dotm, app = d.app; let steps = 0;
        const sleep = ms => new Promise(r => setTimeout(r, ms));
        while (steps < max) {
          let g = 0; while (app.busy && g++ < 3000) await sleep(10);
          const st = app.state; if (!st || st.phase === 'over') break;
          for (const id of ['scr-choice', 'scr-card']) document.getElementById(id).classList.remove('show');
          const a = E.chooseAction(E.clone(st), { bot: { s: 1 + steps }, mistake: 0.15 });
          if (!a) break;
          await window.__dotmAct(a); steps++;
          await sleep(30);
        }
        return { steps, outcome: app.state && app.state.outcome && app.state.outcome.result };
      }, 600);
      await page.waitForTimeout(2500);
      await page.evaluate(() => { document.querySelectorAll('.screen.show').forEach(s => s.classList.remove('show')); });
      console.error(pair.map(h => h.name).join('+'), 'S' + id, JSON.stringify(res));
    }
    all.push(...await page.evaluate(() => window.__dotmSaid));
    if (errors.length) console.error('ERRORS', errors.slice(0, 10));
    await ctx.close();
  }
  fs.writeFileSync(process.env.OUT || "/tmp/said.json", JSON.stringify(process.env.SEQ ? all : [...new Set(all)], null, 1));
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
