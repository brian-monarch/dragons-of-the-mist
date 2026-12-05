# Dragons of the Mist — Phased Build Plan

_Today: Wed Dec 2, 2026 (evening, Central). Ship: QR code in the Christmas card by **Sun Dec 20**._

The podcast's loop drives the plan: **build → test → tweak → put it in front of a human → repeat.** Every phase ends with something Brian can play on his phone.

## Calendar

| Phase | Dates | Goal | Brian's part |
|---|---|---|---|
| **0. Stand-up** | Dec 2–3 | Repo, Vercel URL, Supabase + Google sign-in, docs | One-time setup checklist (~15 min) |
| **1. Engine + Scenario 1** | Dec 3–6 | Playable tutorial scenario on the phone | Play Scenario 1, send notes |
| **2. Act 1 + Living Map** | Dec 7–9 | Scenarios 2–4, map, travel, saves, sign-in | Play Act 1 with the 6-year-old if possible |
| **3. Acts 2–3 + Finale** | Dec 10–14 | Scenarios 5–12 playable end to end | Spot-check a few scenarios |
| **4. Balance** | Dec 13–16 (overlaps) | Simulator hits the win-rate curve | Nothing |
| **5. Polish, joy & delivery** | Dec 16–19 | Dances, stickers, medals, sound, QR code | Final playtest, print QR |
| **Buffer** | Dec 19–20 | Fixes from final playtest | — |

## Phase 0 — Stand-up (Dec 2–3)
- [x] GitHub repo connected; Claude pushes to `main`.
- [x] Charter, story bible, infrastructure, build plan in `docs/`.
- [x] Supabase schema written (`supabase/schema.sql`).
- [ ] Brian: Vercel import, Supabase project, Google OAuth client, run schema, send URL + keys.
- **Milestone:** a live URL that shows the title screen.

## Phase 1 — Engine & Scenario 1 (Dec 3–6)
- Pure rules engine: grid, terrain, movement (BFS), Shared Courage, Mist Clock, Luck deck, foe AI, outcomes, seeded randomness.
- Heroes with powers, Team-Ups and High Five; Dragon Cards.
- Scenario 1 data and scripts: Map Quest, guard choice, egg hatching, One O'Clock Gun twist, Rattlebones.
- Three.js diorama board, procedural toy heroes, Ember egg, Mistwalkers with pop-to-villager.
- Touch UI: tap hero → glowing squares → tap to move → action buttons; pass-and-play banner; undo move.
- Narrator voice and text; hero creation (role and name; each hero keeps their own cloak colour).
- Headless simulator v1 for Scenario 1.
- **Milestone:** Scenario 1 fully playable on a phone, sim shows ≥95% wins.

## Phase 2 — Act 1 & the Living Map (Dec 7–9)
- Living Map overworld (Scotland outline, regions colour in), travel scene with compass answer and vehicles.
- Scenarios 2, 3, 4 including either-order pair and helper tokens, Grumbleguts riddle, Noise meter, fog and Map Read.
- Campaign state: World Mist, choices memory, Ember stage, Dragon Roost, stickers.
- Save: local + Google sign-in sync through Supabase.
- **Milestone:** Act 1 start to finish with saves surviving a page reload and a second device.

## Phase 3 — Acts 2–3 & Finale (Dec 10–14)
- Scenarios 5–8 (giant, train board, Fairy Pools memory game, two-front siege), Ember grows Small.
- Scenarios 9–11 (eggs and herding, stones, castle walls and tail lanes, friends returning), Ember grows Big.
- Scenario 12 three-phase finale; epilogue.
- **Milestone:** whole campaign playable, even if unbalanced.

## Phase 4 — AI play-testing & balance (Dec 13–16)
- Simulator bot plays each scenario 2,000+ times per setting, for all 4 hero pairings, with a "family" mistake rate.
- Auto-balancer nudges foe HP, spawn steps and Mist pacing until each scenario is within ±3% of its target (95 → 50, average ~75).
- Also checks: average rounds 7–9 (15–25 min), no scenario where one pairing is much weaker.
- Results logged in `docs/BALANCE.md`.
- **Milestone:** the curve matches the charter.

## Phase 5 — Polish, joy & delivery (Dec 16–19)
- Victory dances, sticker book, medal pop-ups, Easter eggs, confetti, screen shake (respects calm mode).
- Sound: bagpipe drone, Mistwalker pops, train chuffs, biplane buzz, dragon roars (all synthesized).
- Phone checks at 375×667 and 390×844; load-time and frame-rate check.
- QR code (print-ready) pointing at the Vercel URL, plus a short "how to start" card for the brother-in-law.
- **Milestone:** Brian prints the QR code for the Christmas card.

## How Claude works day to day
- Small, tested pushes to `main`; a short plain-words changelog in the thread after each meaningful build.
- Before each push: engine tests + simulator pass, phone-size screenshots checked.
- Brian's feedback goes straight into the next build; no meetings needed.
