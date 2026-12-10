// Optional Google sign-in + cloud save through Supabase. If config is blank, everything stays local.
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from './config.js';
import { onSaveWritten, writeSave, progressScore, fixNames } from './save.js';

let client = null, user = null, app = null, pushTimer = null;
let pulledFor = null, pulling = null; // the account already checked this visit, and a check in progress
let unsent = false; // a save that has not reached the cloud yet (no signal): sent with the next one, or when back online

// the Supabase client once it has loaded (null before, or with no config): play notes use it too
export function supabaseClient() { return client; }

export function syncStatus() {
  return { available: !!client, signedIn: !!user, email: user?.email || '' };
}

function loadScript(src) {
  return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
}

export async function initSync(theApp) {
  app = theApp;
  if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) return;
  await loadScript('vendor/supabase-2.119.2.umd.js');
  client = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, { auth: { persistSession: true, detectSessionInUrl: true, flowType: 'pkce' } });
  const { data } = await client.auth.getSession();
  user = data.session?.user || null;
  // Compare with the cloud once per account per visit: Supabase also reports the hourly token refresh and coming
  // back to the tab, and those must never ask "use the cloud save?" again, least of all in the middle of a game.
  client.auth.onAuthStateChange((_e, session) => {
    user = session?.user || null;
    if (!user) { pulledFor = null; return; }
    if (pulledFor !== user.id && !app.playing) setTimeout(pullOnce, 0); // outside Supabase's own lock; never mid-game
  });
  onSaveWritten(save => { if (!user) return; clearTimeout(pushTimer); pushTimer = setTimeout(() => push(save), 800); });
  // a save still waiting (the last 0.8 s, or one that failed) goes out when the app is put away or the signal returns
  const flush = () => { if (user && (pushTimer || unsent)) { clearTimeout(pushTimer); pushTimer = null; push(app.save); } };
  document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
  addEventListener('pagehide', flush);
  addEventListener('online', flush);
  if (user) await pullOnce();
}

export async function signIn() {
  if (!client) return;
  await client.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname } });
}

export async function signOut() { if (client) await client.auth.signOut(); user = null; }

async function push(save) {
  pushTimer = null;
  if (!client || !user) return;
  // run = a game left halfway (the whole board), so it can be picked up on another phone
  const data = { heroes: save.heroes, progress: save.progress, settings: save.settings, run: save.run || null, updatedAt: save.updatedAt };
  try {
    const { error } = await client.from('campaign_saves').upsert({ user_id: user.id, data, version: 1, updated_at: new Date().toISOString() });
    unsent = !!error;
  } catch { unsent = true; } // no signal: the save on the phone is safe, and this one goes out later
}

function pullOnce() {
  if (!user || pulledFor === user.id) return pulling || Promise.resolve();
  if (pulling) return pulling;
  const id = user.id;
  pulling = pullAndMerge().then(ok => { if (ok && user && user.id === id) pulledFor = id; }).finally(() => { pulling = null; });
  return pulling;
}

async function pullAndMerge() {
  let data, error;
  try { ({ data, error } = await client.from('campaign_saves').select('data').eq('user_id', user.id).maybeSingle()); } catch (e) { error = e; }
  if (error) return false; // try again next time the account is reported
  const cloud = data?.data;
  const local = app.save;
  if (!cloud) { if (local.progress) push(local); return true; }
  fixNames(cloud);
  let usedCloud = false;
  if (progressScore(cloud) > progressScore(local) || (!local.progress && cloud.progress)) {
    const ok = !local.progress || confirm('Your Google account has a saved adventure that is further along. Use it on this device?');
    if (ok) {
      Object.assign(local, { heroes: cloud.heroes, progress: cloud.progress, run: cloud.run || null });
      writeSave(local);
      usedCloud = true;
    }
  } else if (progressScore(local) > progressScore(cloud)) { push(local); return true; }
  if (!usedCloud && progressScore(local) === progressScore(cloud)) {
    // same campaign: the newer half-played game wins, unless a game is on the board right now
    const lt = local.run?.savedAt || 0, ct = cloud.run?.savedAt || 0;
    if (ct > lt && !app.playing) { local.run = cloud.run; writeSave(local); usedCloud = true; }
    else if (lt > ct) push(local);
  }
  if (usedCloud && app.onCloudSave) app.onCloudSave();
  return true;
}
