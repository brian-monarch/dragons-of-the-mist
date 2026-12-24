# Dragons of the Mist — working rules for Claude

Read `docs/CHARTER.md` and `docs/STORY_BIBLE.md` before changing gameplay. The story bible is the source of truth for rules and scenarios.

## Hard rules
- Static site, **no build step**. ES modules loaded directly by the browser. Node 22 for the simulator only.
- Three.js r170 and supabase-js are **vendored** in `vendor/`. Never load scripts from a CDN at runtime.
- `src/engine/` is **pure**: no DOM, no `window`, no `Math.random` (use the seeded RNG in state). It must run in Node.
- All art is procedural Three.js or inline SVG; all sound is Web Audio synthesis. No image/audio files unless Brian supplies them.
- Character art: Brian generates pictures in Gemini from the prompts in `docs/ART_GUIDE.md` (source: `tools/art/characters.mjs`). Import them with `python3 tools/art/import.py <id>=<image> ...` (needs `pip install rembg onnxruntime`). Art in `assets/art/` shows as standees on the board and on cards; characters without art keep their toy model.
- Supabase: only the Project URL and publishable key in `src/ui/config.js`. Never commit a service-role key or Google client secret.
- Push tested changes straight to `main` (Brian's choice). Small commits with plain messages.

## Kid UX
- Portrait-first, tap targets ≥ 48 px, one sentence per prompt, narrated.
- Wrong tap = wiggle + hint, never a buzzer or red X. No game over: Retreat + helper token.
- Player 1 (young hero) = Rory or Isla; Player 2 (grown-up) = Hamish or Morag.

## Before pushing
1. `npm run offline` if any game file changed (refreshes `offline-files.json`, the list Play offline downloads), then `npm test` (engine checks) passes.
2. `npm run sim` keeps every built scenario within ±5% of its target win rate (targets in `docs/CHARTER.md` §7). Brian is fine with anything inside ±5%: don't tune just to get closer, and don't report it to him.
3. Screenshot at 375×667 and 390×844 with Playwright and look at them.
4. Post a 3–6 line plain-words changelog for Brian.
