// Tester dashboard numbers, worked out from the play notes (pure: runs in Node for the test).
// A note: { at, client_at, eid, device, session, email, kind, data, app }

export const WIN = new Set(['full', 'misty']);

const when = n => Date.parse(n.client_at || n.at) || Date.parse(n.at) || 0;

// one list: a note sent twice counted once, oldest first, each tagged with its player
export function prepare(notes) {
  const seen = new Set(), list = [];
  for (const n of notes || []) {
    if (!n || !n.eid || seen.has(n.eid)) continue;
    seen.add(n.eid);
    list.push({ ...n, data: n.data || {}, t: when(n) });
  }
  list.sort((a, b) => a.t - b.t);
  // a phone used signed out and signed in is one player: the account it was signed in with
  const emailOf = {};
  for (const n of list) if (n.email) emailOf[n.device] = n.email;
  for (const n of list) n.player = n.email || emailOf[n.device] || 'device:' + n.device;
  return list;
}

export function filterNotes(list, { player = '', since = 0, hideEmail = '' } = {}) {
  return list.filter(n => (!player || n.player === player) && (!since || n.t >= since) && (!hideEmail || n.player !== hideEmail));
}

function heroText(hs) { return Array.isArray(hs) && hs.length ? hs.map(h => h.name || h.id).join(' + ') : ''; }

export function players(list) {
  const by = new Map();
  for (const n of list) {
    let p = by.get(n.player);
    if (!p) {
      p = { key: n.player, email: n.player.startsWith('device:') ? '' : n.player, devices: new Set(), sessions: new Set(),
        first: n.t, last: n.t, secs: 0, starts: 0, wins: 0, retreats: 0, stops: 0, errors: 0, best: 0, done: 0,
        heroes: '', os: '', browser: '', app: '', now: null };
      by.set(n.player, p);
    }
    const d = n.data;
    p.devices.add(n.device); p.sessions.add(n.session);
    p.last = Math.max(p.last, n.t); p.first = Math.min(p.first, n.t);
    if (n.app) p.app = n.app;
    if (d.heroes && heroText(d.heroes)) p.heroes = heroText(d.heroes);
    if (typeof d.done === 'number') p.done = Math.max(p.done, d.done);
    else if (Array.isArray(d.done)) p.done = Math.max(p.done, d.done.length);
    if (n.kind === 'open') { p.os = d.os || p.os; p.browser = d.browser || p.browser; }
    if (n.kind === 'away') p.secs += Number(d.secs) || 0;
    if (n.kind === 'start') { p.starts++; p.now = { s: d.s, t: n.t, state: 'playing' }; }
    if (n.kind === 'resume') p.now = { s: d.s, t: n.t, state: 'playing' };
    if (n.kind === 'stop') p.now = { s: d.s, t: n.t, state: 'stopped' };
    if (n.kind === 'end') {
      if (WIN.has(d.result)) { p.wins++; p.best = Math.max(p.best, Number(d.s) || 0); } else p.retreats++;
      p.now = { s: d.s, t: n.t, state: WIN.has(d.result) ? 'won' : 'retreated' };
    }
    if (n.kind === 'stop') p.stops++;
    if (n.kind === 'error' || n.kind === 'board_lost' || n.kind === 'no3d') p.errors++;
  }
  return [...by.values()].map(p => ({ ...p, devices: p.devices.size, sessions: p.sessions.size, mins: Math.round(p.secs / 60) }))
    .sort((a, b) => b.last - a.last);
}

export function scenarios(list, count = 12) {
  const rows = [];
  for (let s = 1; s <= count; s++) rows.push({ s, starts: 0, firstStarts: 0, wins: 0, full: 0, retreats: 0, stops: 0, helper: 0, rounds: [], mins: [], scores: [], players: new Set(), firstWinPlayers: new Set(), medals: { gold: 0, silver: 0, bronze: 0 } });
  for (const n of list) {
    const d = n.data, row = rows[(Number(d.s) || 0) - 1];
    if (!row) continue;
    if (n.kind === 'start') { row.starts++; if (!d.replay) row.firstStarts++; if (d.helper) row.helper++; row.players.add(n.player); }
    if (n.kind === 'stop') row.stops++;
    if (n.kind === 'end') {
      if (WIN.has(d.result)) {
        row.wins++; if (d.result === 'full') row.full++;
        if (d.r) row.rounds.push(d.r);
        if (d.score) row.scores.push(d.score);
        if (d.medal && row.medals[d.medal] != null) row.medals[d.medal]++;
        if (!d.replay) row.firstWinPlayers.add(n.player);
      } else row.retreats++;
      if (d.mins) row.mins.push(d.mins);
    }
  }
  const avg = a => a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length * 10) / 10 : null;
  return rows.map(r => {
    const ended = r.wins + r.retreats;
    return { s: r.s, starts: r.starts, firstStarts: r.firstStarts, wins: r.wins, full: r.full, retreats: r.retreats, stops: r.stops,
      helper: r.helper, ended, winPct: ended ? Math.round(r.wins / ended * 100) : null, avgRounds: avg(r.rounds), avgMins: avg(r.mins),
      avgScore: avg(r.scores), medals: r.medals, players: r.players.size, cleared: r.firstWinPlayers.size };
  });
}

// hero picks: every "new adventure" pick, and each player's latest pair
export function heroPicks(list) {
  const picks = {}, names = {}, latest = new Map();
  for (const n of list) {
    if (n.kind !== 'heroes' || !Array.isArray(n.data.heroes)) continue;
    latest.set(n.player, n.data.heroes);
    for (const h of n.data.heroes) {
      picks[h.id] = (picks[h.id] || 0) + 1;
      const k = `${h.id}:${h.name}`; names[k] = (names[k] || 0) + 1;
    }
  }
  const sort = o => Object.entries(o).sort((a, b) => b[1] - a[1]);
  return { heroes: sort(picks), names: sort(names).map(([k, c]) => [k.split(':')[1], k.split(':')[0], c]), players: latest.size };
}

export function errors(list) {
  const groups = new Map();
  for (const n of list) {
    if (n.kind !== 'error' && n.kind !== 'board_lost' && n.kind !== 'no3d') continue;
    const msg = n.kind === 'error' ? n.data.msg || 'error' : n.kind === 'board_lost' ? 'The board fell asleep (3D lost)' : `No 3D: ${n.data.msg || ''}`;
    let g = groups.get(msg);
    if (!g) { g = { msg, count: 0, players: new Set(), last: 0, at: '', stack: '', s: null, app: '', os: '' }; groups.set(msg, g); }
    g.count++; g.players.add(n.player);
    if (n.t >= g.last) { g.last = n.t; g.at = n.data.at || ''; g.stack = n.data.stack || ''; g.s = n.data.s ?? null; g.app = n.app || ''; }
  }
  return [...groups.values()].map(g => ({ ...g, players: g.players.size })).sort((a, b) => b.last - a.last);
}

// scenario starts per day, for the last `days` days ending today
export function perDay(list, days, now = Date.now()) {
  const day = 864e5, end = Math.floor(now / day) * day, out = [];
  for (let i = days - 1; i >= 0; i--) out.push({ day: end - i * day, starts: 0, players: new Set() });
  for (const n of list) {
    const i = Math.floor((n.t - (end - (days - 1) * day)) / day);
    if (i < 0 || i >= days) continue;
    out[i].players.add(n.player);
    if (n.kind === 'start') out[i].starts++;
  }
  return out.map(d => ({ day: d.day, starts: d.starts, players: d.players.size }));
}

export function totals(list) {
  const ps = new Set(), ss = new Set();
  let starts = 0, wins = 0, retreats = 0, secs = 0, errs = 0;
  for (const n of list) {
    ps.add(n.player); ss.add(n.session);
    if (n.kind === 'start') starts++;
    if (n.kind === 'end') { if (WIN.has(n.data.result)) wins++; else retreats++; }
    if (n.kind === 'away') secs += Number(n.data.secs) || 0;
    if (n.kind === 'error' || n.kind === 'board_lost' || n.kind === 'no3d') errs++;
  }
  return { players: ps.size, visits: ss.size, starts, wins, retreats, hours: Math.round(secs / 360) / 10, errors: errs };
}

// one plain line per note, for a player's timeline
export function describe(n, placeName = s => `Scenario ${s}`) {
  const d = n.data || {}, at = d.s ? placeName(d.s) : '';
  switch (n.kind) {
    case 'open': return `Opened the game (${[d.os, d.browser].filter(Boolean).join(', ')}${d.installed ? ', home-screen app' : ''})${Array.isArray(d.done) ? `, ${d.done.length} won so far` : ''}`;
    case 'heroes': return `New adventure: picked ${heroText(d.heroes)}`;
    case 'start': return `Started ${at}${d.replay ? ' (replay)' : ''}${d.helper ? ' with a helper' : ''}`;
    case 'resume': return `Continued ${at}, round ${d.r}`;
    case 'stop': return `Stopped for now in ${at}, round ${d.r}`;
    case 'restart': return `Restarted ${at} from round ${d.r}`;
    case 'end': return WIN.has(d.result)
      ? `${d.result === 'full' ? 'Full' : 'Misty'} victory in ${at}: round ${d.r}, score ${d.score ?? '-'}${d.medal ? `, ${d.medal}` : ''}${d.mins ? `, ${d.mins} min` : ''}${d.badges && d.badges.length ? `, badge ${d.badges.join(', ')}` : ''}`
      : `Retreated in ${at} at round ${d.r}${d.mins ? ` after ${d.mins} min` : ''}`;
    case 'upgrade': return `Act ${d.act} upgrade: ${d.hero} took ${d.pick}`;
    case 'away': return `Put the game away after ${Math.round((d.secs || 0) / 60)} min${at ? ` (in ${at}, round ${d.r})` : ''}`;
    case 'error': return `Error: ${d.msg}${at ? ` (in ${at})` : ''}`;
    case 'board_lost': return `The 3D board fell asleep${at ? ` in ${at}` : ''}`;
    case 'no3d': return `This device could not start 3D: ${d.msg || ''}`;
    default: return n.kind;
  }
}
