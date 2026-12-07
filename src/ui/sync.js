// Optional Google sign-in + cloud save through Supabase. If config is blank, everything stays local.
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from './config.js';
import { onSaveWritten, writeSave, progressScore } from './save.js';
import { HEROES } from '../engine/index.js';

let client = null, user = null, app = null, pushTimer = null;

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
  client.auth.onAuthStateChange((_e, session) => { user = session?.user || null; if (user) pullAndMerge(); });
  onSaveWritten(save => { if (!user) return; clearTimeout(pushTimer); pushTimer = setTimeout(() => push(save), 800); });
  if (user) await pullAndMerge();
}

export async function signIn() {
  if (!client) return;
  await client.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname } });
}

export async function signOut() { if (client) await client.auth.signOut(); user = null; }

async function push(save) {
  if (!client || !user) return;
  // run = a game left halfway (the whole board), so it can be picked up on another phone
  const data = { heroes: save.heroes, progress: save.progress, settings: save.settings, run: save.run || null, updatedAt: save.updatedAt };
  await client.from('campaign_saves').upsert({ user_id: user.id, data, version: 1, updated_at: new Date().toISOString() });
}

async function pullAndMerge() {
  const { data, error } = await client.from('campaign_saves').select('data').eq('user_id', user.id).maybeSingle();
  if (error) return;
  const cloud = data?.data;
  const local = app.save;
  if (!cloud) { if (local.progress) push(local); return; }
  let usedCloud = false;
  if (progressScore(cloud) > progressScore(local) || (!local.progress && cloud.progress)) {
    const ok = !local.progress || confirm('Your Google account has a saved adventure that is further along. Use it on this device?');
    if (ok) {
      Object.assign(local, { heroes: cloud.heroes, progress: cloud.progress, run: cloud.run || null });
      for (const h of local.heroes || []) if (HEROES[h.id] && !HEROES[h.id].names.includes(h.name)) h.name = HEROES[h.id].names[0]; // only the recorded names
      writeSave(local);
      usedCloud = true;
    }
  } else if (progressScore(local) > progressScore(cloud)) { push(local); return; }
  if (!usedCloud && progressScore(local) === progressScore(cloud)) {
    // same campaign: the newer half-played game wins, unless a game is on the board right now
    const lt = local.run?.savedAt || 0, ct = cloud.run?.savedAt || 0;
    if (ct > lt && !app.playing) { local.run = cloud.run; writeSave(local); usedCloud = true; }
    else if (lt > ct) push(local);
  }
  if (usedCloud && app.onCloudSave) app.onCloudSave();
}
