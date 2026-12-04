// Shared by the game (narrator.js) and the voice tools (tools/voice/*): turns a spoken line into a stable clip key.
// Pure: no DOM, runs in Node.

// what the listener actually hears: no markup, no asterisks, single spaces
export function spokenText(text) {
  return String(text).replace(/<[^>]*>/g, '').replace(/\*/g, '').replace(/([!?])\./g, '$1').replace(/(\d)\/(\d)/g, '$1 of $2').replace(/\s+/g, ' ').trim();
}

// sentences with their start offset in the original text: "Hi! I'm Adam." → [{text:'Hi!',start:0},{text:"I'm Adam.",start:4}]
export function splitSentences(text) {
  const out = [], re = /[^.!?…]+(?:[.!?…]+["'”’)]*|$)/g;
  let m;
  while ((m = re.exec(text))) {
    if (!m[0]) { re.lastIndex++; continue; }
    const lead = m[0].length - m[0].trimStart().length, t = m[0].trim();
    if (t) out.push({ text: t, start: m.index + lead });
  }
  return out;
}

// cyrb53: small, fast 53-bit string hash
function cyrb53(str, seed = 0) {
  let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return 4294967296 * (2097151 & h2) + (h1 >>> 0);
}

export function voiceKey(text) { return cyrb53(spokenText(text)).toString(36); }
