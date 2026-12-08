// On-device save. Always works, even without sign-in. Wrapped in try/catch for private browsing.
import { HEROES } from '../engine/data.js';
const KEY = 'dragonsMist.v1';
const DEFAULTS = () => ({
  v: 1,
  heroes: null,
  progress: null,
  run: null,
  settings: { sound: true, music: true, voice: true, calm: false, foes: 'slow' },
  updatedAt: 0,
});

export function loadSave() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULTS();
    const s = JSON.parse(raw);
    return Object.assign(DEFAULTS(), s, { settings: Object.assign(DEFAULTS().settings, s.settings || {}) });
  } catch { return DEFAULTS(); }
}

let onWrite = null;
export function onSaveWritten(fn) { onWrite = fn; }

export function writeSave(save) {
  save.updatedAt = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* storage full or blocked: game still works */ }
  if (onWrite) onWrite(save);
}

// Hero names are picked with buttons and the narrator has each one recorded: any other name (an old typed one,
// or a hand-edited save) goes back to the hero's first name, everywhere a save keeps names, half-played game included.
export function fixNames(save) {
  const fix = list => { for (const h of list || []) if (HEROES[h.id] && !HEROES[h.id].names.includes(h.name)) h.name = HEROES[h.id].names[0]; };
  if (!save) return save;
  fix(save.heroes);
  if (save.run) { fix(save.run.state && save.run.state.heroes); fix(save.run.undo && save.run.undo.heroes); }
  return save;
}

// How far along a save is, used to pick between local and cloud copies.
export function progressScore(save) {
  if (!save || !save.progress) return 0;
  return Object.keys(save.progress.done || {}).length * 10 + (save.progress.stickers || []).length;
}
