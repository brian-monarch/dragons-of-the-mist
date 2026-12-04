// Narrator: reads lines aloud with the device voice (prefers British English). Text is always shown too.
let enabled = true, voice = null;

function pickVoice() {
  if (!('speechSynthesis' in window)) return null;
  const vs = speechSynthesis.getVoices();
  const pref = [/en-GB.*(Daniel|Arthur|Serena|Kate|Martha|Google UK English Female)/i, /en-GB/i, /en-IE|en-AU/i, /^en/i];
  for (const re of pref) { const v = vs.find(x => re.test(x.lang + ' ' + x.name)); if (v) return v; }
  return vs[0] || null;
}
if ('speechSynthesis' in window) {
  voice = pickVoice();
  speechSynthesis.onvoiceschanged = () => { voice = pickVoice(); };
}

export function setVoice(on) { enabled = on; if (!on) stop(); }
export function stop() { if ('speechSynthesis' in window) speechSynthesis.cancel(); }

// Returns a promise that resolves when speaking ends (or after a reading-time estimate if voice is off).
export function speak(text, { rate = 0.98, pitch = 1.05, interrupt = true, onWord = null, minMs = 0 } = {}) {
  const est = 600 + text.length * 55;
  if (!enabled || !('speechSynthesis' in window)) return new Promise(r => setTimeout(r, Math.max(minMs, Math.min(est, 3500))));
  return new Promise(resolve => {
    if (interrupt) speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text.replace(/\*/g, ''));
    if (voice) u.voice = voice;
    u.rate = rate; u.pitch = pitch;
    const t0 = Date.now();
    // if the voice fails or ends suspiciously fast, still give readers minMs to read
    let done = false; const fin = () => { if (!done) { done = true; setTimeout(resolve, Math.max(0, minMs - (Date.now() - t0))); } };
    u.onend = fin; u.onerror = fin;
    if (onWord) u.onboundary = e => { if (e.name === 'word' || e.name === undefined) onWord(e.charIndex); };
    setTimeout(fin, est + 2500); // safety for browsers that never fire onend
    speechSynthesis.speak(u);
  });
}

export const voiceOn = () => enabled && 'speechSynthesis' in window;
export function pauseVoice() { if ('speechSynthesis' in window) speechSynthesis.pause(); }
export function resumeVoice() { if ('speechSynthesis' in window) speechSynthesis.resume(); }
