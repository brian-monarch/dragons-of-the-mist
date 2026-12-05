# Dragons of the Mist — Product & Game Charter

_Owner: Brian · Builder: Claude · Target: playable QR code in a Christmas card by Dec 20, 2026_

## 1. Vision

A two-player co-op mobile board game that lets a D&D- and Gloomhaven-loving dad share his hobby with his 6-year-old. Two heroes follow a magic Living Map across Alba (mythical Scotland), wake 12 sleeping dragons, and free Nessie from the Gloom Pearl. It plays like a small, friendly Gloomhaven scenario on one phone, with a warm narrator, toy-like 3D characters and lots of celebration.

**One-line pitch:** Gloomhaven's scenario structure, D&D's storytelling, a Pixar picture-book look, built for a parent and a 6-year-old on one phone.

## 2. Who it is for

| Player | What they want | How the game serves them |
|---|---|---|
| Nephew, 6 | Dragons, trains, planes, maps, being the hero, silly monsters | Plays Rory (Dragon Rider) or Isla (Pathfinder): the spotlight heroes who land the big blows and make every map call. Icons over words, narrator reads everything aloud. |
| Brother-in-law, D&D / Gloomhaven fan | Real decisions, a campaign that remembers, teaching his kid | Plays Hamish (Shield) or Morag (Rune-Weaver): the setup and protect roles. Team choices with trade-offs, branching campaign, friends won over return later, a modifier deck that feels like Gloomhaven. |

## 3. Design pillars

1. **Stronger Together.** Shared Courage, Team-Up moves, and a final Pearl that only falls to both heroes at once. The rules carry the theme.
2. **Never scary, never a game over.** Monsters bumble. Beaten Mistwalkers puff back into villagers. Failing means a Retreat and a replay with a free helper.
3. **The kid drives the map.** Every Map Quest, travel direction and the finale grid hunt are the 6-year-old's calls. Difficulty climbs from N/S/E/W to grid squares to diagonals.
4. **Joy over complexity.** One clear goal icon per scenario. Few numbers on screen. Every good thing gets a celebration.
5. **Instant play.** A URL or QR code. No install, no ads. Google sign-in is optional, never a wall in front of play.

## 4. Scope

### In scope (Christmas build)
- 12-scenario branching campaign across real Scottish places, in 3 acts and a finale.
- 4 heroes (two per game). Player 1 picks Rory or Isla, Player 2 picks Hamish or Morag, so every pair has a named Team-Up. Each hero has 5 name options plus a custom name.
- Shared pool of 10 Courage hearts; 8-step Mist Clock; Twist at step 4; one team Choice per scenario; three outcomes (Full Victory, Misty Victory, Retreat).
- Team-Up moves (Flaming Caber, Star Path, Dragon Shield, Trailblazer) and High Fives.
- Gloomhaven-style Luck deck on attacks (with kid-friendly cards like "Dragon Spark x2" and "Whoops!").
- Dragon Cards: each woken dragon gives a once-per-scenario power.
- Living Map overworld that colours in shard by shard, Dragon Roost, Ember growing Hatchling → Small → Big.
- Friends won over by choices return later (Grumbleguts, Gorm, Mudge & Fudge, Sorcha).
- Narrated story (device voice), read-aloud text, stickers, medals, victory dances, Easter eggs.
- Vehicles in the fiction and on screen: Dragon Express steam train (Scenario 6), Ember's aviator-goggles biplane drop for fast travel to Skye, boats for sea travel.
- Optional **Sign in with Google** (Supabase Auth) to back up the campaign and continue on any device. Without signing in, progress saves on the phone and the game plays fully.
- Headless simulator that plays every scenario thousands of times to tune win rates.

### Out of scope (for Christmas)
- Online multiplayer, passwords or custom accounts, leaderboards, in-app purchases, ads, analytics.
- Hand-drawn or AI-generated image assets (see Infrastructure: procedural 3D is the plan).
- App store builds.

## 5. Core game loop

**Campaign loop:** Living Map → pick next scenario (choose-your-path pairs in each act) → Travel scene (kid says the direction) → Scenario → Outcome → Map shard, dragon, stickers → back to the Map.

**Scenario loop (the same 7 beats every time):** Map Quest → Arrive → Goal → (rounds of play) → Twist at Mist step 4 → Choice → Showdown → Outcome.

**Round loop:**
1. Young hero's turn, then grown-up hero's turn. Each turn: move, then one action (Attack, Power, Use, or Huddle). If the heroes stand side by side, they may instead play a **Team-Up** that uses both turns.
2. Foes act (shuffle toward the nearest hero, bump for 1–2 Courage).
3. The Mist Clock ticks up 1. Some steps bring new Mistwalkers. Step 4 triggers the Twist. Step 8 means Retreat.

## 6. Success measures

| Measure | Target |
|---|---|
| Scenario length | 15–25 minutes (8–10 rounds) |
| Win rate, Scenario 1 | ≥ 95% |
| Win rate, average across campaign | ~75% |
| Win rate, Scenario 12 | ~50% |
| Load time on a mid-range phone, 4G | < 3 seconds to title screen |
| Frame rate on a mid-range phone | Smooth (target 60 fps, never below 30) |
| Kid can take a turn without help | By Scenario 2 |
| Taps to start playing from the QR code | ≤ 3 after first setup (sign-in remembered) |

Win rates are measured by the headless simulator using a "reasonable family" play style that makes occasional kid-style mistakes, and confirmed by real playtests.

## 7. Win-rate curve

| # | Scenario | Target win |
|---|---|---|
| 1 | The Sleeping Castle | 95%+ |
| 2 | The Troll's Toll | 90% |
| 3 | Rescue the Unicorn | 86% |
| 4 | Ogre Fog in Glencoe | 88% |
| 5 | The Giant of Ben Nevis | 80% |
| 6 | The Dragon Express | 77% |
| 7 | The Fairy Pools of Skye | 75% |
| 8 | Siege of the Island Castle | 72% |
| 9 | The Dragon Mother | 70% |
| 10 | The Ring of Standing Stones | 66% |
| 11 | The Battle of Urquhart Castle | 62% |
| 12 | Queen of the Loch | 50% |
| | **Average** | **~75%** |

## 8. UX principles

- **Morning Mist palette:** soft sage greens, ghost white, heather purple accents, subtle borders, rounded corners.
- Portrait-first, one-handed. Tap targets ≥ 48 px. No pinch-zoom, no tiny text.
- One sentence per prompt, spoken aloud. Icons do most of the explaining.
- A wrong tap gets a wiggle and a hint, never a buzzer or red X.
- "Pass to {name}!" banner between turns for pass-and-play.
- Sound toggle, voice toggle, calm mode (less shake and flashing), and a grown-up corner behind a simple gate.
- Every turn is undoable until the action is confirmed.

## 9. Privacy and safety

- Sign-in is Google only, through Supabase. The Google app stays in "Testing" mode with only family Gmail addresses allowed, so nobody else can sign in.
- The cloud stores one row per Google account: the campaign save (hero names, shards, badges, choices). Row-level security means each account can only read its own row. No analytics, no ads, no tracking.
- Playing as a guest sends nothing anywhere; the save stays on the device.
- Nothing on screen is scary: groaning "Mmmisty" zombies, sleepy giants, a sad Nessie who just needs friends.

## 10. Risks

| Risk | Mitigation |
|---|---|
| 12 scenarios is a lot of content in 17 days | One shared engine; scenarios are data plus small scripts. Ship Scenario 1 first, then one act at a time. |
| Gameplay may not be "Gloomhaven-good" | Lean on story, celebration, choices that matter, and simulator-tuned balance. Playtest every few days. |
| Phone performance | Low-poly procedural models, capped pixel ratio, no heavy post-processing. Test at phone size every build. |
| Device voice quality varies | Text always on screen; voice optional. |
| Brian's time | Brian only does: Vercel import, playtests, feedback. Everything else is Claude's. |
