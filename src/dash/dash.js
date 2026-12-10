// Tester dashboard: sign in with Google, then read the play notes (only dash_owners can; see supabase/play-notes.sql).
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from '../ui/config.js';
import { PLACES } from '../engine/campaign.js';
import { HEROES } from '../engine/data.js';
import { prepare, filterNotes, players, scenarios, heroPicks, errors, perDay, totals, describe } from './stats.js';

const $ = id => document.getElementById(id);
const main = $('main');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const place = s => PLACES[s] ? `${s}. ${PLACES[s].name}` : `Scenario ${s}`;
const ago = t => {
  const m = Math.round((Date.now() - t) / 60000);
  return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 48 * 60 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`;
};
const stamp = t => new Date(t).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

let client = null, me = null, all = [];
const view = { player: '', days: 14, hideMe: false };

function msg(html) { main.innerHTML = `<div class="msg">${html}</div>`; }

function loadScript(src) {
  return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
}

async function start() {
  try { await loadScript('vendor/supabase-2.119.2.umd.js'); } catch { return msg('Could not load the sign-in code. Check your connection and reload.'); }
  client = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, { auth: { persistSession: true, detectSessionInUrl: true, flowType: 'pkce' } });
  const { data } = await client.auth.getSession();
  me = data.session?.user || null;
  $('btn-out').onclick = async () => { await client.auth.signOut(); location.reload(); };
  $('btn-refresh').onclick = () => load();
  if (!me) return signInCard();
  $('who').textContent = me.email || '';
  $('btn-out').hidden = false;
  const own = await client.from('dash_owners').select('user_id').eq('user_id', me.id).maybeSingle();
  if (own.error) {
    return msg(`The dashboard tables aren't set up yet.<br><br>Paste <code>supabase/play-notes.sql</code> into Supabase &gt; SQL Editor and click Run.<br><br><span class="muted">${esc(own.error.message)}</span>`);
  }
  if (!own.data) return msg(`Signed in as <b>${esc(me.email)}</b>, which isn't a dashboard owner.<br><br>Run the last line of <code>supabase/play-notes.sql</code> with this email in Supabase &gt; SQL Editor, then reload.`);
  $('btn-refresh').hidden = false;
  await load();
}

function signInCard() {
  msg(`<b>Sign in to see how your testers are getting on.</b><br><br>
    <button id="btn-in">Sign in with Google</button><br><br>
    <span class="muted">Only the game's owner can see the notes. If Google sends you back to the game instead of here, just open this page again.</span>`);
  $('btn-in').onclick = () => client.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + '/dash' } });
}

async function load() {
  msg('Reading the play notes…');
  const rows = [];
  for (let page = 0; page < 60; page++) {
    const { data, error } = await client.from('play_events').select('at,client_at,eid,device,session,email,kind,data,app')
      .order('id', { ascending: false }).range(page * 1000, page * 1000 + 999);
    if (error) return msg(`Could not read the notes: ${esc(error.message)}`);
    rows.push(...data);
    if (data.length < 1000) break;
  }
  all = prepare(rows);
  render();
}

function playerName(p) {
  if (p.email) return p.email;
  return `Phone ${p.key.slice(7, 11)}${p.heroes ? ` (${p.heroes})` : ''}`;
}

function render() {
  const since = view.days ? Date.now() - view.days * 864e5 : 0;
  const allPlayers = players(filterNotes(all, { since, hideEmail: view.hideMe ? me.email : '' }));
  if (view.player && !allPlayers.some(p => p.key === view.player)) view.player = '';
  const notes = filterNotes(all, { since, player: view.player, hideEmail: view.hideMe ? me.email : '' });
  const tot = totals(notes), ps = players(notes), sc = scenarios(notes), hp = heroPicks(notes), errs = errors(notes);
  const days = perDay(notes, Math.min(view.days || 30, 30));
  const maxDay = Math.max(1, ...days.map(d => d.starts));
  const pct = v => v == null ? '<span class="muted">-</span>' : `<span class="pct"><i><em style="width:${v}%"></em></i>${v}%</span>`;

  main.innerHTML = `
  <div class="filters">
    <label>Player <select id="f-player"><option value="">Everyone (${allPlayers.length})</option>${allPlayers.map(p => `<option value="${esc(p.key)}" ${p.key === view.player ? 'selected' : ''}>${esc(playerName(p))}</option>`).join('')}</select></label>
    <label>Time <select id="f-days">${[[1, 'Today and yesterday'], [7, 'Last 7 days'], [14, 'Last 14 days'], [30, 'Last 30 days'], [0, 'All time']].map(([v, t]) => `<option value="${v}" ${v === view.days ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
    <label><input type="checkbox" id="f-me" ${view.hideMe ? 'checked' : ''}> Hide my own plays</label>
  </div>
  <div class="tiles">
    ${[['Players', tot.players], ['Visits', tot.visits], ['Adventures started', tot.starts], ['Wins', tot.wins], ['Retreats', tot.retreats], ['Hours played', tot.hours], ['Errors', tot.errors]]
      .map(([k, v]) => `<div class="tile"><b>${v}</b><span>${k}</span></div>`).join('')}
  </div>

  <section>
    <h2>Adventures started per day</h2>
    <p class="note">Last ${days.length} days. Hover a bar for the day.</p>
    <div class="days">${days.map(d => `<div data-tip="${esc(new Date(d.day).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' }))}: ${d.starts} started, ${d.players} player${d.players === 1 ? '' : 's'}"><i style="height:${Math.round(d.starts / maxDay * 100)}%"></i></div>`).join('')}</div>
    <div class="days-axis"><span>${new Date(days[0].day).toLocaleDateString([], { month: 'short', day: 'numeric' })}</span><span>today</span></div>
  </section>

  <section>
    <h2>Players</h2>
    <p class="note">Tap a player to see only their games. Signed-out phones show as "Phone" with their hero names. "Furthest win" is the highest scenario won.</p>
    <div class="scroll"><table>
      <tr><th>Player</th><th>Heroes</th><th class="num">Won so far</th><th>Furthest win</th><th>Now</th><th class="num">Wins</th><th class="num">Retreats</th><th class="num">Minutes</th><th class="num">Visits</th><th class="num">Errors</th><th>Device</th><th>Last seen</th></tr>
      ${ps.map(p => `<tr class="pick" data-player="${esc(p.key)}">
        <td>${esc(playerName(p))}</td><td>${esc(p.heroes)}</td><td class="num">${p.done} of 12</td><td>${p.best ? esc(place(p.best)) : '<span class="muted">none yet</span>'}</td>
        <td>${p.now ? `${esc(p.now.state)} ${esc(place(p.now.s))}` : ''}</td>
        <td class="num">${p.wins}</td><td class="num">${p.retreats}</td><td class="num">${p.mins}</td><td class="num">${p.sessions}</td>
        <td class="num ${p.errors ? 'warn' : ''}">${p.errors}</td><td>${esc([p.os, p.browser].filter(Boolean).join(', '))}</td><td>${ago(p.last)}</td></tr>`).join('') || '<tr><td colspan="12" class="muted">No notes yet.</td></tr>'}
    </table></div>
  </section>

  <section>
    <h2>Scenarios</h2>
    <p class="note">Win % = wins out of finished games (wins + retreats). "Stopped" = left with "Stop for now" (they can Continue later). "Cleared by" = players who won it the first time through.</p>
    <div class="scroll"><table>
      <tr><th>Scenario</th><th class="num">Started</th><th class="num">Wins</th><th class="num">Retreats</th><th>Win %</th><th class="num">Full victories</th><th class="num">Stopped</th><th class="num">With helper</th><th class="num">Avg rounds (wins)</th><th class="num">Avg minutes</th><th class="num">Avg score</th><th>Medals G/S/B</th><th class="num">Cleared by</th></tr>
      ${sc.map(r => `<tr><td>${esc(place(r.s))}</td><td class="num">${r.starts}</td><td class="num">${r.wins}</td><td class="num">${r.retreats}</td><td>${pct(r.winPct)}</td>
        <td class="num">${r.full}</td><td class="num">${r.stops}</td><td class="num">${r.helper}</td><td class="num">${r.avgRounds ?? '-'}</td><td class="num">${r.avgMins ?? '-'}</td><td class="num">${r.avgScore ?? '-'}</td>
        <td>${r.medals.gold}/${r.medals.silver}/${r.medals.bronze}</td><td class="num">${r.cleared}</td></tr>`).join('')}
    </table></div>
  </section>

  <div class="two">
    <section>
      <h2>Hero picks</h2>
      <p class="note">Each time someone starts a new adventure. ${hp.players} player${hp.players === 1 ? '' : 's'} picked heroes in this time.</p>
      <table><tr><th>Hero</th><th class="num">Picked</th></tr>
        ${hp.heroes.map(([id, c]) => `<tr><td>${esc(HEROES[id]?.names?.[0] || id)} <span class="muted">(${esc(HEROES[id]?.role || id)})</span></td><td class="num">${c}</td></tr>`).join('') || '<tr><td colspan="2" class="muted">None yet.</td></tr>'}
      </table>
    </section>
    <section>
      <h2>Names picked</h2>
      <p class="note">The name button chosen for each hero.</p>
      <table><tr><th>Name</th><th>For hero</th><th class="num">Picked</th></tr>
        ${hp.names.map(([name, id, c]) => `<tr><td>${esc(name)}</td><td class="muted">${esc(HEROES[id]?.names?.[0] || id)}</td><td class="num">${c}</td></tr>`).join('') || '<tr><td colspan="3" class="muted">None yet.</td></tr>'}
      </table>
    </section>
  </div>

  <section>
    <h2>Errors</h2>
    <p class="note">Crashes the game caught, the same message grouped. The game keeps going after most of these.</p>
    <div class="scroll"><table>
      <tr><th>Message</th><th class="num">Times</th><th class="num">Players</th><th>Where</th><th>Version</th><th>Last</th></tr>
      ${errs.map(e => `<tr><td class="err">${esc(e.msg)}${e.at ? `<code>${esc(e.at)}</code>` : ''}${e.stack ? `<code>${esc(e.stack.split('\n').slice(0, 4).join('\n'))}</code>` : ''}</td>
        <td class="num">${e.count}</td><td class="num">${e.players}</td><td>${e.s ? esc(place(e.s)) : ''}</td><td>${esc(e.app.split(' ')[0])}</td><td>${ago(e.last)}</td></tr>`).join('') || '<tr><td colspan="6" class="good">No errors. 🎉</td></tr>'}
    </table></div>
  </section>

  <section>
    <h2>${view.player ? 'Timeline for ' + esc(playerName(ps[0] || { key: view.player, email: '' })) : 'Latest activity'}</h2>
    <p class="note">Newest first${view.player ? '' : ', everyone, last 150 notes'}.</p>
    <div class="scroll"><table class="timeline">
      ${notes.slice(-(view.player ? 500 : 150)).reverse().map(n => `<tr><td class="muted">${stamp(n.t)}</td>${view.player ? '' : `<td>${esc(playerName({ key: n.player, email: n.player.startsWith('device:') ? '' : n.player }))}</td>`}<td>${esc(describe(n, place))}</td></tr>`).join('') || '<tr><td class="muted">Nothing yet.</td></tr>'}
    </table></div>
  </section>`;

  $('f-player').onchange = e => { view.player = e.target.value; render(); };
  $('f-days').onchange = e => { view.days = Number(e.target.value); render(); };
  $('f-me').onchange = e => { view.hideMe = e.target.checked; render(); };
  main.querySelectorAll('tr.pick').forEach(tr => { tr.onclick = () => { view.player = view.player === tr.dataset.player ? '' : tr.dataset.player; render(); scrollTo(0, 0); }; });
  const tip = $('tip');
  main.querySelectorAll('[data-tip]').forEach(el => {
    el.onmousemove = e => { tip.textContent = el.dataset.tip; tip.style.display = 'block'; tip.style.left = Math.min(e.clientX + 12, innerWidth - 220) + 'px'; tip.style.top = (e.clientY + 14) + 'px'; };
    el.onmouseleave = () => { tip.style.display = 'none'; };
    el.onclick = e => el.onmousemove(e);
  });
}

start().catch(e => msg(`Something went wrong: ${esc(e && e.message || e)}`));
