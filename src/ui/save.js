// On-device save. Always works, even without sign-in. Wrapped in try/catch for private browsing.
const KEY = 'dragonsMist.v1';
const DEFAULTS = () => ({
  v: 1,
  heroes: null,
  progress: null,
  run: null,
  settings: { sound: true, voice: true, calm: false, foes: 'slow' },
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

export function clearRun(save) { save.run = null; writeSave(save); }

// How far along a save is, used to pick between local and cloud copies.
export function progressScore(save) {
  if (!save || !save.progress) return 0;
  return Object.keys(save.progress.done || {}).length * 10 + (save.progress.stickers || []).length;
}
