# Dragons of the Mist — Story Bible & Scenario Book

_Built from Brian's storyboard (Dec 2, 2026). This is the source of truth for story, rules and all 12 scenarios. Numbers marked ⚖ are starting values; the simulator tunes them and `docs/BALANCE.md` records the final ones._

---

## 1. The big picture

**Logline.** The Pearl, the Heart of Alba, was kept warm by the dragons at the Clava stones. Lonely Nessie borrowed it to light her dark loch, but away from the dragons it went cold (the Gloom Pearl) and breathed out the Mist. Ever since, a sleepy grey Mist has crept over Scotland. The Mist sends the dragons to sleep and wakes the shuffling Mistwalkers. Only a team of two can bring the dragon fire back.

**Theme: Stronger Together.** Almost every big win needs both heroes acting at once. Nobody is ever knocked out: a tired hero bounces back and the Mist creeps closer instead.

**Central question.** Can two heroes, working as one team, wake the dragons before the Mist covers Scotland?

**Tone.** Brave, silly and warm, never truly scary. Monsters bumble. Beaten Mistwalkers puff back into grateful villagers. Even the final boss is saved, not destroyed. Every foe is a Mist victim: when its land's dragon wakes, it is freed and turns back into its real, kind self (see the freed forms in §5). The finale is about warming the Pearl together and giving it back, never smashing it.

**The promise.** Every scenario wakes one dragon and adds one shard to the Living Map. After 11 shards, the map shows the way into Nessie's Lair. The 12th piece is the Gloom Pearl itself.

### Prologue (narrated at first launch)

> Long ago, the dragons of Scotland kept the land warm with their fire. They slept in castles, flew over the glens and played in the lochs.
>
> But one grey morning, a mist rolled out of Loch Ness. Wherever it went, the dragons yawned, curled up and fell fast asleep. Then the Mistwalkers came, groaning "Mmmisty..."
>
> High on Edinburgh Castle, one last dragon egg is wobbling. A blank map is glowing beside it. Heroes, the dragons need you. Will you go together?

### Practice game (Dec 11, 2026; six beats after Brian's tutorial spec the same day)

Offered once right after the prologue ("Want a quick practice game first?", with Skip), and any time from the title Menu (Practice game) and the first page of How to Play. A one-tap story card ("Mistwalkers are sneaking into Ember's meadow! Shoo them!"), then six beats on a meadow with the family's own heroes. A big bouncing hand points at the one thing to tap, a 3-6 word label sits at the top, and the narrator says one line under 10 words. Wrong taps wiggle ("Tap where the big hand points!"). No OK stops; about 11 taps, under 2 minutes, first pop at about 30 seconds. Nothing is saved; Skip leaves at any time.

The HUD grows beat by beat: only the hero, the target and the one button needed show at first; the goal chip slides in after the first pop; the turn strip and Mist Clock from Beat 4. Ember's meter, the owl, element tokens, the Mist Die banner, Dash and the card pick sheet never show in practice.

1. **Walk**: tap the one glowing square.
2. **Bonk**: tap the Mistwalker, then Throw on a cut-down dice sheet. POP.
3. **Grown-up's turn**: walk onto the chest (opens itself), tap Done.
4. **Mist creatures' turn** (watch only): the hand sits on the Mistwalker and walks its footprints ("Footprints show where it walks."), then it walks, bumps and the young hero loses a heart.
5. **Dragon Card**: tap the card (plays at once: Ember's Warm Puff, a gold die), bonk, Throw.
6. **Finish**: every goal done, so the square turns gold; the grown-up walks onto it. Victory show, then Start the adventure (first time) or back to the title.

The board is `src/engine/scenarios/tutorial.js` (not in the campaign list); every throw and Mist Die roll is set ahead (`state.rig`), so it plays the same for all 16 hero pairs (`test/practice.test.mjs`). The coach is `src/ui/coach.js`; its lines are `PRACTICE_SAY` in `src/ui/script.js`.

---

## 2. The world: Alba, the Misty Kingdom

Alba is the old name for Scotland: castles on rocks, deep lochs, purple heather, snowy mountains and wild islands. Every place is a real place, so the map the nephew learns is the real map of Scotland. As the heroes win, colour comes back to the map.

### How the world pushes back

| Force | In play | Story reason |
|---|---|---|
| **Mist Clock** | 8 steps. +1 at the end of every round. Some steps bring new Mistwalkers. Step 4 = the Twist. Step 8 = Retreat. Dragon fire and some Dragon Cards push it back 1. | Nessie's Mist is always creeping closer. |
| **Highland Weather** | One card per scenario, shown at Arrive. **Drizzle:** bog costs 2 steps. **Gale:** flying costs 1 extra. **Snow:** ice tiles slide you 1 more square. **Sunny Spell:** +1 Courage each round. | Scotland's weather changes every hour. |
| **Terrain** | **Heather:** foes can't see you from 2+ squares away. **Bog:** stop moving. **Loch water:** needs Big Ember, Sorcha or a boat. **Crags:** walls unless you have the rope. **Standing stones:** recharge magic. **Castle walls:** block movement and foes. **Fog:** hides what is under it until revealed. | The land is part of the adventure. |
| **World Mist** | A 0–5 meter on the Living Map. Retreat or Misty Victory: +1. Full Victory: −1. In the finale a World Mist of 3+ adds a little Gloom Tentacle. | Losing a place lets the Mist spread. |
| **Shifting friends** | Grumbleguts, Gorm, Mudge & Fudge can be won over by choices and return to help in Scenario 11 and the epilogue. | Not every monster is bad, just misty. |

---

## 3. The heroes

Two heroes per game. **Player 1 (the young hero)** picks Rory or Isla, the spotlight heroes. **Player 2 (the grown-up)** picks Hamish or Morag, who protect and set up big moments so the 6-year-old lands the winning blows. Every pairing has its own named Team-Up.

Each hero offers **5 names** (the first is the default) plus a **type-your-own** name. Each hero also picks one of **3 colour styles** for their cloak.

Every hero has a **character card** (shown when picking heroes and any time in play by tapping their portrait): Hearts, Move, Speed, a **5-4-3-2-1 dice ladder** across the **5 elements** (Dec 9, 2026: the number is the dice; 5 in their own element, 4 in the element that beats their weakness, 1 in the element that beats them), one special power, what they are strong and weak against.

| Hero (role) | Main element | Hearts | Move | Speed | Fire | Water | Earth | Wind | Ice | Power | Weakness |
|---|---|---|---|---|---|---|---|---|---|---|---|
| **Rory** (Dragon Rider) | Fire | 7 | 4 | 3 | 5 | 1 | 4 | 3 | 2 | **Fire Puff:** Ember throws 3 Fire dice (4 Small, 5 Big); every foe in a line of 3 loses the stars, ice foes double, water foes 1 fewer (needs Ember hatched). Recharges in 2 turns. | Water foes hit harder. |
| **Isla** (Sky Pathfinder) | Wind | 6 | 4 | 4 | 4 | 3 | 2 | 5 | 1 | **Glide:** fly up to 4 more squares over water, walls and foes. **Map Read** in fog. | Ice foes hit harder; fewest hearts. |
| **Hamish** (Shield of the Glen) | Earth | 10 | 3 | 1 | 3 | 2 | 5 | 1 | 4 | **Caber Toss:** Earth dice +2 and knock the foe back 2. **Shield:** blocks 1 heart of every bump. | Slow, goes last; wind foes hit harder. |
| **Morag** (Frost Rune-Weaver) | Ice | 8 | 3 | 2 | 1 | 4 | 2 | 3 | 5 | **Healing Rune:** both heroes +3 hearts. **Unicorn Call** after Scenario 3. | Fire foes hit harder. |
| **Callum** (Loch Skimmer, young) | Water | 6 | 4 | 5 | 2 | 5 | 1 | 4 | 3 | **Skimming Stone:** Water dice at the first foe in a straight line up to 3 away. Wades across 1 water square. | Earth foes hit harder; fewest hearts. |
| **Flora** (Heather Keeper, young) | Earth | 8 | 4 | 2 | 2 | 3 | 5 | 1 | 4 | **Bramble Snare:** a foe up to 3 away skips its next move and bump. Not slowed by bog. | Wind foes hit harder. |
| **Angus** (Castle Piper, grown-up) | Wind | 8 | 3 | 3 | 4 | 3 | 2 | 5 | 1 | **Rousing Tune:** the partner moves now and gets 1 more die on their next throw. High Five from 2 squares. | Ice foes hit harder. |
| **Effie** (Engine Smith, grown-up) | Fire | 10 | 3 | 2 | 5 | 1 | 4 | 2 | 3 | **Anvil Smash:** 4 Fire dice at every foe next to her. Double damage to things (walls, stones). | Water foes hit harder. |

All eight heroes are open from the start: young hero = Rory, Isla, Callum or Flora; grown-up = Hamish, Morag, Angus or Effie. Name buttons: Callum/Nolan, Flora/Julia/Lydia, Angus/Chris, Effie/Sarah/Jess. Every power recharges in 2 turns.

### Ember's growth (shown on Rory's model, the Roost and the map)

| Stage | When | Fire Puff | Extra |
|---|---|---|---|
| Egg | Scenario 1 | none | Wobbles in the Great Hall |
| Hatchling | after Scenario 1 | line of 3, Rory's Fire dice | Rides on Rory's shoulder, aviator goggles |
| Small Dragon | after Scenario 5 | line of 3, +1 die | Rory can glide over 1 gap or wall per turn |
| Big Dragon | after Scenario 9 | line of 4, +2 dice | Rory flies: ignores water and terrain |

Fire Puff (Dec 6, 2026 playtest: it was never worth using): one throw of Rory's whole Fire dice; every foe in the line loses the stars thrown, ice foes lose double, water foes one fewer. It also lights lamps and stones.

### Team-Ups

Parked in v0.3 to keep the first turns simple. They come back once the basic turn is second nature.

**High Five.** Whenever a hero ends a turn next to their partner, they can tap the High Five button: +1 heart for both heroes (once per round) and a little celebration. It teaches "stay together" through joy rather than rules.

### Clan Badges (between acts)

At the end of each act each hero earns a Clan Badge and picks one upgrade, **each one only once** (three acts, three upgrades): **Burst of Speed** (once each adventure, before moving, tap Burst +2 to walk 2 more squares that turn; replaced the always-on +1 Move on Dec 11, 2026, because +1 Move twice let heroes fly across the board), **Golden Touch** (one of your dice is always gold; replaced +1 Attack on Dec 9, 2026, so dice no longer pile up), or **Power+** (Fire Puff +1 square, Compass Call +1 square, Caber knocks back 3, Rune heals 4). Older saves that took one upgrade twice keep it once and pick a new one on the map.

---

## 4. Core rules for the screen

**A round (board-game style).** 1) Roll the **Mist Die**: the Mist creatures go **first** (a hare: fast), in the **middle** (a Highland cow: medium; after the young hero, before the grown-up) or **last** (a sloth: slow) (one face each). 2) The heroes go young hero, then grown-up. A hero the creatures would go before may spend a **Dash** token to jump to the very front; a hero's **Speed** is how many Dash tokens they get per adventure (Isla 4, Rory 3, Morag 2, Hamish 1), and treasures can add more. Nobody is asked when a Dash would not help. 3) On the **Mist creatures' turn** they act one at a time, strongest first: each moves and bumps an adjacent hero. When a foe bumps (or grabs, throws a snowball, or Nessie's tail sweeps) it throws **Mist dice**: dark violet dice with 1 mist puff (a miss), 4 one-heart faces and 1 two-heart face, so each die takes 1 heart on average. It throws as many dice as its old fixed bump (small foes 1, big 2, +1 if its element beats the hero's), so the odds match the old fixed hits; the number of dice shows ahead of time. Shields and blocks then take hearts off the total. Dragon-card shields last until the creatures have had their go. 4) The **Mist Clock** goes up 1. A turn-order strip at the top of the screen always shows this round's order and each hero's Dashes left.

**A turn: Move, then Act.** **1. Tap your hero** to start. **2. Move** once, up to your Move (tap a glowing circle) or **Stay here**. **3. Pick ONE action:** Attack (tap an adjacent foe), Power, Use (an object next to you), **Rest** (+2 hearts), **ROAR** (young hero, when Ember's meter is full) or Done. An attack ends with throwing the dragon dice (tap Throw or swipe up). Free any time: Dragon Card, High Five, opening a chest you walk onto.

**One on a square (Dec 7, 2026).** Only one thing fits on a square: heroes, Mist creatures, friends, and every object that stands up (villagers, eggs, babies, the Living Map, pebbles, knots, stones, lamps, sleeping dragons, signposts aside). Heroes never walk through Mist creatures or obstacles. Your partner and friendly characters (villagers, sleeping dragons, the unicorn, a befriended troll or giant, baby dragons, guards) step aside to let you by, but you never stop on their square (Brian, Dec 8). Flying over things is a power: Isla's Glide and Sorcha's ride jump to an empty square. Only these share a square: a **treasure chest** (walk onto it and it opens by itself, free), marks on the ground (hoofprints), the Glencoe way-out signpost and doorways (portcullis, water gate). **"Next to" means the same thing everywhere:** one of the 4 squares touching its sides, not a corner (like bumping a foe). Find or pick up a thing by walking next to it (automatic, free: villagers, the Living Map, Star Pebbles, eggs, baby dragons). Use a thing by standing next to it and tapping its button (your one action: untie, warm, pick, light, feed, drop the gate). Gold finish squares are always squares you stand on: next to the map, the boat, the nest or Selkie's stone. Character pictures are painted back to front by where they stand, so overlaps always stack the same way.

**What counts as your action (Dec 6, 2026 playtest).** Everything you *do* to a thing on the board is your one action: feed the fire, light a lamp, untie a knot, pick heather, warm the egg, pull a lever, light a stone. Nothing is a hidden "quick" action any more. Some goal objects are **guarded**: you can't use them while a Mist creature stands next to them (bonk it first).

**Pacing rules (Brian, Dec 6, 2026).** No scenario can be won in 3 rounds; round 4 only with perfect play and luck; about 90% of wins take rounds 5–8 (a few run to 9 when the Mist is pushed back). Fighting is needed everywhere except Scenario 3, the sneaking level. `npm run pacing` checks this (rounds to win, fastest win with best play, and a never-fight bot).

**Elements (the 5-way wheel).** Fire melts **Ice** · Ice freezes **Wind** · Wind blows away **Earth** · Earth soaks up **Water** · Water puts out **Fire**. Each element beats the next one on the wheel **hard** and the one after that **a little**; the two behind it beat it back the same way (Dec 13, 2026). A little: Fire fans in the wind, Ice cracks Earth, Wind whips up Water, Earth smothers Fire, Water melts Ice. Every foe has one element (Mistwalkers are Wind, trolls and ogres Earth, Bogroot Water, Rattlebones Ice).

**Dragon dice (decided Dec 5, 2026).** There is ONE kind of die, coloured like the element you throw. Its six faces: **3 stars, 1 double star, 2 sparks** (changed Dec 8, was 2 stars and 3 sparks). Every star is 1 heart off the foe (a double star is 2). Sparks hit nothing, but each one fills a cell of **Ember's meter**.

**Dice per element (Dec 9, 2026).** Every hero card shows 5, 4, 3, 2 and 1 dice: the hero's own element is always 5. Treasures add +1 die to their element. **The element wheel (Brian, Dec 13, 2026).** Next on the wheel (beats it hard): **2 of your dice turn GOLD** (a gold die has a second double star where a spark was: 3 stars, 2 double stars, 1 spark), line "Fire melts ice! 2 gold dice!". Two steps ahead (beats it a little): **1 die turns gold** ("The wind fans the fire! 1 gold die!"). Two steps back: **1 die turns BLACK** (the double star becomes a spark: 3 stars, 3 sparks). Directly countered: **2 dice turn black**. So Fire gets 2 gold vs Ice, 1 gold vs Wind, 1 black vs Earth, 2 black vs Water; the same element is plain. Mist creatures' bumps and the hero powers (Fire Puff, Anvil Smash) and the Gloom Tentacles' grabs still use only the hard counters. A gold and a black cancel out. **Never more than 6 dice** in a throw: an extra past 6 (treasure, Tune, caber) turns a die gold instead. Thistle Brooch: +1 gold die for the right element. Golden Touch badge: 1 die always gold. Dragon cards: Ember's Warm Puff and Stonewing's Glow give both heroes a gold die on their next throw; Thistle's Prickles makes every Mist creature throw one black Mist die this round (its double claw is a puff). Every Mist creature's hearts were raised x1.3 (rounded) to match.

**Ember's ROAR.** Ember's meter has 6 cells. When it is full (and Ember has hatched), the young hero can use their action to **ROAR**: tap any foe and it loses 3 hearts. The meter then empties. Helper tokens, Lucky White Heather and Dragon Spark rewards each start the meter with 2 sparks.

**Picking an element.** Tapping a foe opens one sheet: the foe and its hearts, 5 element tokens with their dice pips, the dice you are about to throw, Ember's meter and one big **Throw N dice!** button. The foe's hearts glow when the throw is more likely than not to pop it. No percentages on screen.

**See the foes.** Tap any foe to open its card (hearts, element, next move). Footprints on the board show where each foe will walk on the Mist creatures' turn and a red ring shows who it will bump and how many Mist dice it will throw (worked out from the rules: where foes walk is never random, only their dice). The **Foes** chip lists every foe with hearts, its next move and the best element to use. The board itself stays clear: no heart bars over the foes.

**Treasures.** Scenarios 2–9 each hide one chest in a far corner or edge of the board, somewhere the heroes would not naturally go, so fetching it is a risky detour. Walk onto it to open it (free). Secret chests (3, 5, 7, 9) only show as a faint twinkle until a hero stands next to them. The treasure is kept (in the team's bag) only if you open the chest **and win** the scenario. Open it and Retreat, and it hops back in its chest; win without opening it, and the chest is still there next time:

| Scenario | Treasure | Where | Does |
|---|---|---|---|
| 2 | Selkie Shell | A8, across the river in the troll's corner | +1 Water die |
| 3 (secret) | Golden Eagle Feather | B1, down by the loch shore | +1 Wind die |
| 4 | Lucky White Heather | A8, deep in the fog | Ember's meter starts with 2 sparks |
| 5 (secret) | Frost Crystal | G1, a pocket behind the crags | +1 Ice die |
| 6 | Ember Stone | B1, the treasure wagon | +1 Fire die |
| 7 (secret) | Knotwork Pebble | G7, the far edge between the pools | +1 Earth die |
| 8 | Tartan Shield | F8, by the water gate at the back | Blocks 1 heart of the first bump each round |
| 9 (secret) | Grannie's Bannock | A8, the snowy corner | +1 heart |

**Boards you can read at a glance.** Water boards (2, 3, 7, 8) stand the land up as islands with earthy banks, with living water (ripples, sparkles, foam along the banks) lying lower down; bridges stand on posts above the river. The castle courtyard in 1 stands on the Castle Rock above the grassy slopes, and Ben Nevis (5) rises in steps to its snowy summit. Raised squares play exactly like flat ones. The Mist over hidden squares (Glencoe) is soft, slowly flowing cloud.

**Hearts.** Each hero has their own hearts. At 0 a hero is "Too tired!": back up at half hearts and the Mist Clock moves up 1. No one is ever out.

**The Mist Creature Rule (Dec 9, 2026, Frosthaven basics).** Every walking creature: 1) picks a **focus**: the hero it can reach and bump in the fewest steps (tie: closer as the crow flies, then the young hero); 2) walks the shortest way to a square next to its focus, passing through other creatures but never stopping on one; 3) if it can't get there this turn it gets as close as it can on that path and never ends farther away; 4) if it is already next to its focus it stays and bumps (its focus first). 5) **Objective creatures** (puffer raiders, banner grabbers, flame blowers, egg guards) use the objective as their focus, unless a hero is right next to them or stands in their way: then that hero is the focus. Where foes walk is never random, so the grown-up can plan.

**Dragon Cards.** Each dragon woken gives one card, usable once per scenario, by either hero, as a free action. (List in §7.)

**Pack your bag.** After a scenario's story and before the board, the team picks up to **3 dragons** (their Dragon Cards) and each hero picks up to **2 items** from the shared treasure bag (2 + 2). The screen is filled in with last time's pack, so one tap on Go! starts; tap a tile to swap. It is skipped when there is nothing to choose. The bot's best packs differ by scenario: crowd control (Puffer, Frost, Corrie, Bramble) and Mist control (Ember, Ailsa) matter most.

**Replays.** Tap a finished place on the Living Map, or Play in the Record Book. A replay brings every dragon and item you have now and Ember at his current size (Scenario 1 keeps the egg). It can raise the best score and medal, earn badges and stickers and keep that chest, but never changes the story: no new choices, World Mist, helper tokens or Act-end upgrades, and a Retreat on a replay costs nothing.

**Outcomes.**

| Outcome | When | What happens |
|---|---|---|
| **Full Victory** | Goal done at Mist step 0–5 | Dragon wakes, Map Shard, World Mist −1, bonus sticker. |
| **Misty Victory** | Goal done at Mist step 6–7 | Dragon wakes, Map Shard, World Mist +1, next scenario starts 1 step mistier. |
| **Retreat** | Mist Clock reaches 8 | Back to camp, World Mist +1. Replay with a free **helper token**: a sleepy dragon's spark (Ember's meter starts with 2 sparks and the Mist Clock starts at −1). Treasures opened go back in their chests, and the first Retreat in a scenario earns a **Brave Try** sticker. |

Every outcome screen ends with **Next time...**: the next scenario's creature as a glowing silhouette and one story question (two when the map offers two paths).

---

## 5. Friends & foes

### Friends

| Creature | Who they are | What they do |
|---|---|---|
| The 12 Dragons | One asleep in every scenario, each matching its land | Each gives a Dragon Card and joins the Dragon Roost. All return for the finale. |
| Ember | The baby dragon who hatches in Scenario 1; wears aviator goggles | Rory's companion; grows Hatchling → Small → Big. Flies the little red biplane on the fast-travel map. |
| Ailsa the Dragon Mother | The oldest, biggest dragon, asleep in the Cairngorms | Gives the Dragon Mother's Flame for the finale. |
| Sorcha the Unicorn | Guardian of Loch Lomond, Scotland's real national animal | Unicorn Call: carries heroes over water and heals. |
| Old Fergus | Isla's grandfather, the first mapmaker | Gives the final clue in Scenario 10. |
| Freed villagers | Mistwalkers who puffed back | Say thank you; line the Royal Mile in the epilogue. |

### Foes (⚖ starting stats)

Freed forms (bosses on the "is free!" screen when you win their scenario; ordinary Mist creatures only in the finale): Sir Clank (1), Grey Stag → White Stag (4), Smudge → Stoker (6), Kelpie → Silver Kelpie (7), Blue Man → Keeper of the Calm Sea (8), Mistwalkers → villagers, Snowy → mountain shepherds (5), Bog → fisher folk (7), Rattlebones → Captain Rab the ferry captain (10), Grumbleguts → the Bridge-Keeper (2), Mudge & Fudge → inn cooks (9), Ogre Grunts → ogre farmers (11), Bogroot → Chief Bogroot (11), Gorm → Gorm the Gentle (5), Snow Trolls → snow-sweepers (9), tentacles → waterweed (12), Nessie → freed Nessie (12). Ogre Grunts in Scenario 8 have 4 hearts. Scenario 10's Light reaches 2 squares.

| Foe | Look (Pixar-toy) | HP | Move | Hit | Behaviour | Beat or befriend |
|---|---|---|---|---|---|---|
| **Mistwalker** | Grey, droopy, big sleepy eyes, arms out, groans "Mmmisty" | 2 | 1 | 1 | Shuffles toward nearest hero. | Any hit; puffs back into a villager. |
| **Wisp** (fire) | Little floating Mist flame, violet eyes | 2 | 3 | 1 | Fast; floats over water. Scenarios 1, 6, 10, 11, 12. | Any hit. Freed form: Glimmer, a warm lantern-light. |
| **Cairnie** (earth) | Heap of mossy stones, violet eyes | 4 | 1 | 1 | Sleeps until a hero is within 2; can't be pushed. Scenarios 2, 4, 5, 11. | Any hit. Freed form: a friendly trail cairn that points the way. |
| **Snowy / Bog Mistwalker** | Snow-capped or weed-draped | 3 | 1 | 1 | As above. | As above. |
| **Captain Rattlebones** | Lanky misty captain with a rattly tricorn hat and a kazoo | 6 | 2 | 2 | Blows his kazoo every 2 rounds: 1 new Mistwalker beside him. | Beaten in 10 for good. |
| **Grumbleguts the Troll** | Mossy, round, huge nose, loves shiny coins and riddles | 8 | 0 | 2 | Guards the bridge; hits anyone next to him. | Riddle or toll makes him a friend. |
| **Mudge & Fudge** | Twin ogres in aprons with a giant soup pot | 6 | 2 | 2 | Asleep until the Noise meter fills, then stomp and grab. | Sneak past, or feed them your lunch. |
| **Ogre Grunt** | Small ogres in saucepan helmets | 4 | 2 | 2 | Patrols, then chases. | Any hits. |
| **Ogre King Bogroot** | Big belly, wonky crown, egg sack | 12 | 2 | 2 | Summons a Grunt every 3 rounds. | Beaten in 8, 9 or 11 depending on choices. |
| **Gorm the Giant** | Snoring mountain of a man in a nightcap | 12 | 0 | 2 | Sleep-throws a snowball each round at the nearest hero within 5. | Fight him, or bring 3 heather for a pillow and win a friend. |
| **Snow Troll** | Fluffy white, icicle beard | 4 | 1 | 1 | Chases. | Any hits. |
| **Gloom Tentacle** | Grey-teal, curling up out of the loch floor | 4 | 0 | 1 | Grabs any hero within 2 squares. Water (loch water: Earth soaks it up). | Any hits. |
| **Nessie, Queen of the Loch** | Teal, long-necked, sad eyes, Gloom Pearl on her crown | — | — | — | Three-phase finale (§8). | Both heroes warm the Pearl in the same round; she is freed, never destroyed, and the Pearl goes home to Clava. |

---

## 6. The Living Map and travel

The Living Map is the spine of the game: a real map of Scotland that starts grey and colours in one region per shard, with a dragon icon at each place.

**Route (always in this order, 1 to 12):** Edinburgh → Stirling → Loch Lomond → Glencoe → Ben Nevis → Glenfinnan → Skye → Eilean Donan → Cairngorms → Clava Cairns → Urquhart Castle → under Loch Ness.

**Travel scene (between scenarios):** the kid taps the glowing place on the Living Map and the vehicle drives there. No compass question (Brian, 2026-12-03: directions added little and confused play). The map can be pinched/zoomed to explore real towns, roads and landmarks. Vehicles:

| Leg | Vehicle |
|---|---|
| Lowlands legs | Pony cart along a dotted road |
| To Glenfinnan | The **Dragon Express** steam train across the curved viaduct |
| To/from Skye | Ember in aviator goggles flies the little red **biplane** and drops a parachute crate; later a **boat** for sea travel |
| To the Cairngorms / Clava | Gorm carries the heroes if befriended; otherwise the train |
| Into Loch Ness | A dragon dive |

**Map skills climb by act:** Act 1 N/S/E/W and counting; Act 2 grid squares (B4); Act 3 diagonals (NE, SW); Finale grid coordinates.

**No compass directions** in puzzles or travel (Brian, 2026-12-03). Later Map Quests should use glowing squares, map-key symbols or grid letters/numbers instead of North/East.

**Board coordinates:** every scenario board is a grid with columns **A–G** (west → east) and rows **1–9** (south → north), drawn along the edges.

---

## 7. Campaign structure and branching

| Act | Scenarios | Region | Story beat | Unlocks |
|---|---|---|---|---|
| **Act 1: The Gloom Rises** | 1, 2, 3, 4 | Lowlands to Glencoe | Ember hatches, the team forms, the villain is named. | Living Map, Sorcha, first Clan Badges |
| **Act 2: Into the Highlands** | 5, 6, 7, 8 | Ben Nevis, west coast, Skye | Giants and sea dragons; a vision shows Nessie is trapped, not evil. | Ember grows Small, Gorm, sea travel |
| **Act 3: The Dragon Lands** | 9, 10, 11 | Cairngorms to Loch Ness | Dragon Mother wakes, stones relit, the shore stormed. | Ember grows Big, Mother's Flame, final clue |
| **Finale** | 12 | Under Loch Ness | Free Nessie from the Gloom Pearl. | Epilogue, full-colour map |

**One path, in order.** Scenarios are always played 1 to 12, so the map shows one glowing place and "Next time..." asks one question. Three scenarios hand a **helper token** to the one after:

| From → to | Helper token |
|---|---|
| Stirling → Loch Lomond | **Bramble's River Pebble** (the loch at Loch Lomond floods more slowly) |
| Glenfinnan → Skye | **Train Whistle** (on Skye, scares a Bog Mistwalker back into the pools every third round) |
| Cairngorms → Clava | **Dragon Egg Warmth** (Ember's meter starts with 2 sparks at Clava) |

### Choices that matter later (the "campaign memory")

| Choice in | Option | Effect later |
|---|---|---|
| 1 Castle guards | Wake the guards | The castle guards cheer at the epilogue bonfire. |
| 2 Grumbleguts | Toll or riddle → friend | **Scenario 11:** Grumbleguts holds up one crumbly stone of the first wall. Epilogue cameo. |
| 3 Ogres | Give lunch → they stay asleep | **Scenario 9:** Mudge & Fudge refuse to fight for Bogroot (2 fewer grunts). Epilogue cameo. |
| 4 Glencoe | Stay together | Ember's meter starts with 2 sparks for the rest of Act 1 → shows the theme. Split: faster but each hero is hit +1 while apart. |
| 5 Gorm | Heather pillow → friend | **Scenario 11:** Gorm throws a boulder at a wall on round 2. Epilogue cameo. |
| 6 Treasure carriage | Keep it | +1 sticker and a Dragon Spark for Scenario 8. |
| 7 Star Pebble | Gift one to Nessie | **Finale:** −1 Gloom Tentacle (kindness). |
| 8 Defend | Tower (banner safe) | Hamish's clan joins the epilogue. Bridge: Bogroot loses 3 HP for Scenario 9. |
| 9 Bogroot | Chase him | Bogroot is gone from Scenario 11; one egg rolls into a snowdrift (no Every Egg Home sticker). Save eggs: all eggs safe, Bogroot returns in 11. |
| 10 Stones | Keep them lit | **Finale:** Nessie's Pearl phase needs 1 fewer hit. Chase: more villagers freed (sticker). |
| 11 Rest or press on | Press on | **Finale:** −1 Gloom Tentacle. Rest: both heroes start the finale with 2 extra hearts (and heal up at once, but the Mist creeps 1). |

---

## 8. The 12 scenarios

Every scenario follows the same 7 beats: **Map Quest → Arrive → Goal → Twist (Mist step 4) → Choice → Showdown → Outcome.** Read-aloud lines are in quotes; the narrator speaks them.

### Act 1: The Gloom Rises

#### 1 · The Sleeping Castle — Edinburgh Castle (tutorial) · target 95%+
- **Arrive:** "The castle dragons are snoring on the walls, and Mistwalkers are climbing the Castle Rock! Somewhere inside, the last dragon egg is wobbling."
- **Map Quest:** "Something is wiggling inside the castle!" The kid taps the glowing square and finds the egg.
- **Board:** Castle Gate at C1, Great Hall around E4, castle walls, the half-moon battery on the east.
- **Goal:** Reach the egg, then hatch it: a round counts when a hero is next to the egg **and no Mist creature is 2 steps or closer** ("Brrr! Too cold!"). 4 rounds hatch it (Dec 7: once heroes had to stand on the egg's sides, both could warm it from round 1 and it hatched before any foe arrived). **Warm the egg** (Use): +1 heart and a happy wiggle; if both heroes warm it in the same round it counts double (Stronger Together).
- **Foes:** 1 Mistwalker to start; a Mistwalker climbs in at Mist step 2 (stopped by the guards) and a Wisp at step 5. **Boss: Sir Clank**, a misty suit of armour (ice), clanks in from the far corner at the twist.
- **Twist (step 4):** "BOOM! The One O'Clock Gun! The Living Map flies out of Isla's hands!" The map flutters to a far corner. A hero walks next to it to catch it.
- **Choice (after the Map Quest):** **Wake the castle guards** (the grown-up hero spends their first turn; two guards hold the gate, so no Mistwalkers climb from the south) or **Run for the egg** (no delay).
- **Win:** Egg hatched **and** map caught.
- **Dragon woken:** **Ember** hatches and becomes Rory's dragon (if Isla is playing, Ember picks Isla's team anyway and rides with whichever hero is next to him).
- **Reward:** The Living Map, Shard 1, sticker "Egg-cellent!". Tutorial tips appear the first time each button is used.
- **Dragon Card — Ember's Warm Puff:** clear 1 fog area and push the Mist Clock back 1.

#### 2 · The Troll's Toll — Stirling Bridge · travel West · target 90%
- **Arrive:** "Nobody crosses Stirling Bridge without paying Grumbleguts the Troll. Today he wants something shiny, and he is very stubborn."
- **Map Quest:** "Only some stepping stones are safe. Find them, and you have a secret way across if the troll won't let you pass!" Kid taps each glowing stone in turn.
- **Board (Dec 6, 2026):** the river in the middle, muddy banks on the far side (bog: you stop), then Stirling's town wall across row 8 with a two-square gate at D8–E8, and the town street on row 9. Chest at A8, a pocket off the far bank.
- **Goal:** Both heroes into Stirling town (row 9). Two Cairnies sit in the town gate and never leave it: bonk one out of the way (5 hearts each; wind beats earth).
- **Foes:** Grumbleguts on the bridge middle; 2 Mistwalkers on the far bank; one more at Mist step 3. Toll costs 3 hearts each. A befriended troll lumbers off the bridge at the end of the round.
- **Twist:** Half the bridge crumbles into the river. The stepping stones from the Map Quest are now the only way.
- **Choice (when a hero first reaches Grumbleguts):** **Pay the toll** (lose 1 treasure; he steps aside, friend), **Answer his riddle** (the kid answers a picture riddle; he steps aside, friend), or **Fight** (9 HP).
- **Dragon woken:** **Bramble**, a mossy river dragon under the bridge. **Card — Bramble's Splash:** every foe next to a hero is pushed 2 squares away.
- **Reward:** Shard 2, sticker "Riddle Master" or "Troll Toll Paid".

#### 3 · Rescue the Unicorn — Loch Lomond · target 86%
- **Arrive:** "Sorcha the unicorn is caught in an ogre net on the bonnie banks of Loch Lomond. Mudge and Fudge are fast asleep beside her. Shhh!"
- **Map Quest:** Read the map key: follow the hoofprint symbols to Sorcha.
- **Goal:** Untie 3 knots of the net (Use action on each knot), then **one** hero stands next to the boat at A1 (the gold square, B1), back down the shore (before the flood cuts it off): Sorcha gallops back and carries the other (Sorcha's Ride).
- **The sneaking level.** This is the one scenario that can be won without a fight. Sneak all the way (no lunch, ogres never wake) for the **Quiet as a Mouse** sticker.
- **Foes:** Mudge & Fudge asleep (sleeping ogres can't be attacked). A **Noise meter** fills by 1 for every hit within 3 squares of a sleeping ogre (fights far away are quiet; the meter no longer rises by itself); at 5 they wake. 4 Mistwalkers. Extra Mistwalkers squelch out at Mist steps 1–6 (a Bog Mistwalker at step 1 since Dec 8).
- **Twist:** The loch rises in the Mist. One island square floods each round.
- **Choice (at start):** **Give the ogres your packed lunch** (−2 Courage; they stay asleep the whole scenario and remember the kindness) or **Sneak past** (keep your Courage; the Noise meter is live).
- **Dragon woken:** **Thistle**, a purple, prickly dragon hidden in the heather. **Card — Thistle's Prickles:** for one round, any foe that hits a hero takes 1 back.
- **Reward:** Shard 3, Sorcha joins: **Unicorn Call unlocks** for Morag (and Sorcha appears to help any team in Act 2+ once per scenario).

#### 4 · Ogre Fog in Glencoe — Glencoe · travel North · target 88%
- **Arrive:** "In Glencoe the mountains are so tall the fog gets stuck. Three paths lead through the valley. Only one is safe."
- **Map Quest (first grid puzzle):** "The safe path starts at A1 and ends at F6." Fog covers the board until Isla reads the map (or heroes walk next to fog).
- **Goal:** Find 3 lost villagers by walking next to them. Villagers start at B5, G3 and C7. From the round after they're found, at the end of every round each found villager walks 3 squares toward the way out (F9 or a square touching it; G8 once the waterfall path opens) by the shortest way no Mist creature stands in, and keeps to a way round once picked, so they never dither (Dec 8). Heroes step aside to let them by but they never stop on anyone's square. A Mist creature next to a villager scares them still, unless a hero is beside them (brave); a villager who bumps into a creature hiding in the fog gives it away. 3 creatures hide in the fog (Dec 7, was 4). One Mistwalker drifts in at Mist 6 and a Wisp at Mist 5; the Grey Stag blocks the exit (Dec 9, was Bogroot; he calls no helpers).
- **Foes:** 2 Ogre Grunt patrols, Mistwalkers hiding under fog (revealed when uncovered).
- **Twist (Mist step 3, and always by the end of round 3 even if the Mist was pushed back; Dec 11):** **The Grey Stag** (boss, 9 hearts, Wind) leaps down from the crags and blocks the exit. The secret path behind the waterfall (column G) opens. Saving all 3 villagers only wins once the twist has happened.
- **Choice (at the twist):** **Split up** (each hero takes a path: both move +1, but each is hit +1 while apart) or **Stay together** (Ember's meter starts with 2 sparks for the rest of Act 1).
- **Dragon woken:** **Corrie**, a cloud dragon at the top of the waterfall (G9, clear of the secret path). **Card — Corrie's Cloud:** both heroes are hidden for one round (foes don't move toward them).
- **Reward:** Shard 4. **Act 1 reveal:** the villagers tell of Nessie and the glowing Pearl. The villain is named. Clan Badges.

### Act 2: Into the Highlands

#### 5 · The Giant of Ben Nevis — Ben Nevis · travel North · target 80% (built: 83%)
- **Arrive:** "Ben Nevis is the tallest mountain in all of Britain. Snoring on top is Gorm the Giant, and he is VERY grumpy."
- **Story link:** freed, the Grey Stag turns white and bows; Bogroot's army is heard stomping north; the Living Map now glows on Ben Nevis.
- **Map Quest:** Climb the zig-zag path by grid squares: B2 → B4 → D4 → D6 → E7.
- **Goal:** Climb to Gorm (D9) and make friends (heather pillow) or beat him (10 HP).
- **Foes:** Snowy Mistwalkers (ice) and Mistwalkers (wind), 2 at the start (Dec 8). Gorm never swats: each round he sleep-aims a snowball, shown as a **blue square** one round ahead. Step off it to dodge (neutral dice, Hamish's shield works).
- **Twist:** **Avalanche!** Heroes slide down one row, a Snowy Mistwalker tumbles in, and Gorm's snowballs get big (they splash a plus shape).
- **Choice (after the quest):** **Gather heather** (3 glowing patches; stand next to one and tap Pick, which is your action; a Snowy Mistwalker naps by the top patch at C8 and must be bonked first; then tap Pillow at Gorm) or **Be brave** (fight Gorm).
- **Dragon woken:** **Frost**, asleep in the summit cairn. **Card — Frost's Freeze:** all foes skip their next move.
- **Reward:** Shard 5. **Ember grows to Small Dragon.** Gorm hints that an old man with a glowing map (Fergus) walked east into the Mist.
- **Spotlight:** Rory (fire beats ice).

#### 6 · The Dragon Express — Glenfinnan Viaduct · travel West · target 77% (built: 77%)
- **Arrive:** "A steam train is puffing across the great curved bridge of Glenfinnan. Its engine dragon is falling asleep, and Mistwalkers are climbing aboard!"
- **Map Quest:** Grid squares (no compass): Puffer D8, the coal tender E6, the treasure chest B1.
- **Board:** The board is the roof of a moving train on the viaduct: the green engine at the top (smokestack puffing steam), the coal tender, the passenger carriage, and the wooden treasure wagon at the back, joined by plank walkways. Beside the train you look down past the spinning wheels to the track rushing by. The coal heap at E6 sits right in front of Puffer's firebox: shovel it in and the fire roars.
- **Treasure:** The real treasure chest (Ember Stone) sits in the treasure wagon at B1: walk onto it to open it. Going back for it costs steps away from the coal and Puffer, so it is a choice between the treasure and helping your partner. Unhooking the wagon loses it.
- **Climbing on and falling off:** A ladder and a misty Mistwalker peeking over the edge show where the next one will climb up. Knocked-off foes tumble over the side and are left behind on the track.
- **Goal:** Help Puffer **chug 5 times**. A round chugs only if the coal was fed (Feed is the hero's action for the turn, and so is lighting the lamp), no Mistwalker is next to Puffer's nose, and (after the twist) the lamp is lit. An unfed round also lets the Mist catch up (+1). A pest that spoils a chug gets sneezed off the train.
- **Foes:** From round 2 a Mistwalker climbs aboard near the engine every round (a Wisp every third round) and creeps toward Puffer. **Boss: Smudge the Soot Bogle** (5 hearts, Fire) hops out of the coal tender at round 4 and calls a Wisp every 3 rounds: "Hee hee! Ogre King Bogroot says STOP THIS TRAIN!" A hit on a foe at the roof edge knocks it off the train.
- **Twist:** The track ahead vanishes in Mist. Light Puffer's lamp at D9 (a quick action) or puff dragon fire at it.
- **Choice:** **Unhook the treasure carriage** (Mist −1, lose the treasure) or **Keep it** (sticker, +1 Spark at Eilean Donan). Unhook is the easier road today (about 81% vs 73%).
- **Dragon woken:** **Puffer**, the steam-engine dragon. **Card — Puffer's Steam:** blow away every foe within 2 squares.
- **Reward:** Shard 6.

#### 7 · The Fairy Pools of Skye — Isle of Skye · fly North-West (biplane) · target 75% (built: 76%)
- **Arrive:** "The Fairy Pools are the clearest blue water in Scotland. Every pool is a secret doorway, and a sea dragon is hiding in one of them."
- **Map Quest:** Grid squares to the three Star Pebbles: one on the ground at G6, two glowing inside Bog Mistwalkers (7 hearts each). Walk next to a pebble to pick it up.
- **Goal:** Gather 3 Star Pebbles (bonk a glowing Mistwalker and its pebble pops out). The first pebble shows a picture (fish, seashell, moon, star or heart). Stand next to a pool stone to turn it over; the stone with the matching picture is Selkie's pool. Tap Wake Selkie there.
- **Foes:** A Bog Mistwalker rises from a far pool every round. **Boss: the Kelpie** (13 hearts, Water, swims) rises out of a pool at the vision and calls a Bog Mistwalker every 2 rounds: "Neeeigh! No peeking! The Gloom Pearl is a SECRET!"
- **Twist (campaign midpoint):** At Mist 4 or the second pebble, a pool shows Nessie crying, the Gloom Pearl grey on her crown. Morag hears her sad song. "Is Nessie bad... or trapped?"
- **Choice:** **Throw one in for Nessie** (sticker; finale: −1 Gloom Tentacle; a new pebble twinkles next to the young hero) or **Keep all the pebbles** (+1 Spark for the rest of Act 2).
- **Dragon woken:** **Selkie**, a silver sea dragon. **Card — Selkie's Wave:** both heroes heal 3 and may swim this round.
- **Reward:** Shard 7, sea travel (boat). Selkie: "Nessie is not bad. The Gloom Pearl has trapped her. And Bogroot's army is marching to Eilean Donan!"
- **Spotlight:** Isla.

#### 8 · Siege of the Island Castle — Eilean Donan · travel East (boat) · target 72% (built: 74%)
- **Arrive:** "The castle sits on a tiny island at the end of a stone bridge. Ogre King Bogroot's army is marching across it!" Selkie gives the heroes a ride there. If Hamish is playing, it is his family's castle.
- **Map Quest:** Grid squares: the Clan Banner D7, the gate lever E5, the gate D4.
- **Board:** Castle courtyard at the top, the gatehouse at D4, a one-lane stone bridge down to the shore, the loch all round.
- **Goal:** The Clan Banner flies 6 rounds. A round counts when it ends with no foe next to the banner (one rule; standing guard no longer cancels a foe).
- **The lever:** Pull it (an action) and the portcullis drops: foes can't get through for 2 rounds (heroes can). It rests 2 rounds before it can drop again. Bogroot smashes it open if he reaches it.
- **Foes:** A Mistwalker and an Ogre Grunt (4 hearts here) march up from the shore every round. Bogroot arrives on round 2 (8 hearts, calls more grunts). **Boss: the Blue Man of the Minch** (6 hearts, Wind, swims) rides a wave in through the back water gate at the twist and goes for the banner: two fronts.
- **Twist:** Bog Mistwalkers wade in through the water gate at the back, one every round. Two fronts.
- **Choice (at the twist):** **Defend the bridge** (the clan splashes everyone on the bridge into the loch, no more shore waves, Bogroot loses 3 hearts now and is bruised for Scenario 9) or **Defend the tower** (+1 banner round now). About 76% vs 71%.
- **Dragon woken:** **Granite**, carved beside the gate. **Card — Granite's Wall:** foes next to you are stuck for a round.
- **Reward:** Shard 8. **Act 2 reel:** bonfires on the walls; Bogroot stomps east with a glowing sack of stolen eggs; Nessie's song; the map points to the Dragon Lands. Clan Badges.

### Act 3: The Dragon Lands

#### 9 · The Dragon Mother of the Cairngorms — Cairngorms · fly East · target 70% (built: 73%)
- **Arrive:** "High in the snowy Cairngorms sleeps Ailsa, the great Dragon Mother. Her nest is empty. The ogres stole her eggs." Ember knows it is home (Rory's hook: a Dragon Rider helps a dragon find its family).
- **Map Quest:** Grid squares: the three ogre camps B2, F4, A6.
- **Goal:** Walk next to an egg to pick it up (you move 1 slower while carrying), and bring it next to the nest at D8. Three eggs.
- **Foes:** A guard at each camp (Ogre Grunt, Snow Troll, and the boss **Fudge**); a guard chases you once its egg is taken. Snow Trolls on Mist 2, 3 and 5. **Campaign memory:** if you left lunch for Mudge & Fudge in Scenario 3, Fudge won't fight.
- **Twist:** The eggs hatch! Babies can't be carried but follow the hero who walks next to them (up to 3 squares a turn); once that hero is next to the nest, the baby runs for a free side of the nest. Guards have 12 hearts (Dec 9). Bogroot climbs up (8 hearts, 2 fewer if you defended the bridge in 8).
- **Choice (at the twist):** **Chase Bogroot** (bonk him now; he's gone from Scenario 11; the egg furthest from the nest rolls into a snowdrift for Ailsa to find, so you need 2) or **Save every egg** (he stomps off to Urquhart; bring all 3; sticker). About 65% vs 80%.
- **Dragon woken:** **Ailsa, the Dragon Mother.** **Card — Mother's Wing:** both heroes heal 3 and the Mist goes back 1.
- **Reward:** Shard 9, the **Dragon Mother's Flame** (finale), **Ember grows to Big Dragon.**

#### 10 · The Ring of Standing Stones — Clava Cairns · travel North-West · target 66% (built: 68%)
- **Arrive:** "Long ago, dragons lit these stone circles like candles to keep the Mist away. Now every stone is cold and dark."
- **Map Quest:** Grid squares, in lighting order round the ring: B3, B6, D8, F6, F3.
- **Goal:** Light all 5 stones in order (the next one glows). Tap Light from up to 2 squares away, or puff dragon fire at it. **A stone won't light while a Mist creature is next to it** (bonk it away first). A Mistwalker next to the **newest** flame after the creatures' turn blows it out, unless as many heroes stand guard beside it.
- **Foes:** A Mistwalker and a Wisp to start; one more creeps out of the trees every round (a Wisp every third), and two on rounds 4 and 7 (Dec 8). They head for the stone that changed last (a new flame, or the stone they just blew out) and never turn back to an older one. **Boss: Captain Rattlebones** (5 hearts, Dec 11) leads the march from round 1, and **the last stone will not light until he is popped** (Dec 9 twist).
- **Twist:** The lit stones shine the Living Map into the sky; the centre stone cracks open and **Old Fergus** steps out ("Grandpa!" if Isla plays: Isla's hook): "The Gloom Pearl falls only when two heroes strike it together."
- **Choice:** **Chase the fleeing Mistwalkers** (free villagers: sticker; both heroes move +1) or **Keep the stones lit** (the flames lit now can't be blown out; finale: the Pearl needs 1 fewer hit). About 74% vs 65%.
- **Dragon woken:** **Stonewing**, the oldest dragon of all. **Card — Stonewing's Glow:** recharge every power.
- **Reward:** Shard 10.

#### 11 · The Battle of Urquhart Castle — Loch Ness shore · travel West · target 62% (built: 64%)
- **Arrive:** "The ruined castle on the shore of Loch Ness is Nessie's front door. Every monster that's left is waiting there."
- **Map Quest:** Plan the attack with grid squares (no compass): the three crumbly walls C3, E5, D7, then the water gate F9.
- **Board:** The castle ruins on their point in the loch. The loch runs down the east side (F–G); the courtyard (rows 8–9) stands up on its rock. Three old walls cross the board, each with **two crumbly stones** side by side (pale, cracked, a gold ring underneath): C3+D3, D5+E5, C7+D7. The water gate (a stone arch with steps down into the loch) is at F9. Sorcha waits on the shore at A1.
- **Goal:** Bonk both crumbly stones of every wall (4 hearts each; the heroes bash side by side), then get a hero to the water gate (it turns into the gold finish square once the last wall falls).
- **Foes:** A Mistwalker and an Ogre Grunt behind the walls; a Bog Mistwalker wades out of the loch beside the heroes every third round until the walls are down. **Boss: Ogre King Bogroot** comes for the heroes (Dec 9; he used to stand guard), with 2 fewer hearts if you chased him in the Cairngorms. Bog Mistwalkers wade in every fourth round.
- **Payoff (campaign memory):** **Grumbleguts** (befriended at Stirling) holds up one stone of the first wall, so only one is left to bonk. **Gorm** (pillow pal) throws a boulder at the next wall on round 2 (3 hearts off a stone). **Mudge & Fudge** (fed at Loch Lomond) bring soup on round 3: 2 hearts each. **Sorcha** heals the most tired hero 1 heart every round.
- **Twist:** Nessie's tail rises from the loch. Every round it sweeps one row of the shore (2 hearts to a hero in it, 1 to a foe), shown a round ahead as a glowing blue row: step off it. **Once the last wall falls, it sweeps 2 rows** (Dec 9 twist): a dash for the water gate.
- **Choice (when the last wall falls):** **Rest at the castle** (everyone heals up now and starts the finale with 2 extra hearts, but the Mist creeps 1 closer) or **Press on** (both heroes run 1 extra square; the finale has 1 fewer Gloom Tentacle).
- **Dragon Roll Call:** reaching the water gate brings every dragon the heroes packed swooping down beside it.
- **Reward:** Shard 11, sticker "Castle Stormers". The map shows the way under the loch. End of Act 3: hero upgrades and the Act 3 reel (the dragons circle the castle; the Pearl glows; "Two heroes, together").
- **Balance by memory (sim):** no friends 64%; Grumbleguts 83%; Gorm 80%; Bogroot chased 89%.

### Finale

#### 12 · Queen of the Loch — under Loch Ness · dive down · target 50% (built: 52%)
- **Arrive:** "The water of Loch Ness is dark and deep. Somewhere below, a Pearl is glowing, and a great shape is moving. All your dragons are with you. Dive!"
- **Board:** The muddy, weedy floor of the loch with a few round boulders; bubbles drift up. The heroes start at the top (C9, E9).
- **Phase 1: Find Nessie (the Map Quest).** Nessie hides under one of the squares A1–F6. The young hero taps a square and the ripples answer: **warm** (2 squares away or closer, an orange ring), **cold** (a blue ring) or **SPLASH** (found her: she dives off to a new spot 2–3 squares away). Three splashes and she rises. Every 5 taps the Mist creeps 1 closer.
- **Phase 2: The Gloom Tentacles.** Nessie settles at D4 with **3 Gloom Tentacles** (5 hearts each) around her; kindness removes one each (the Star Pebble gift at Skye, Press On at Urquhart), never fewer than 2. A World Mist of 3 or more adds a little one (1 heart). Tentacles never move, but grab any hero within 2 squares (1 heart, 2 if their element beats the hero's). All tentacles are loch water, so Earth is the element to use. A Bog Mistwalker drifts in every round from round 2.
- **Phase 3: The Pearl.** When the last tentacle is gone, Nessie's crown opens. The Pearl only cracks when **both heroes strike it in the same round** (any throw with a star, Fire Puff or a Roar counts; Old Fergus's clue). It needs **2 cracks** (1 if the stones at Clava were kept lit). The **Dragon Mother's Flame** (Ailsa's gift) is a sure strike, once, for a hero next to Nessie.
- **The Pearl fights back (Dec 9 twist):** once the crown is open, every round the Pearl is not cracked, a Gloom Tentacle (3 hearts) grows back near the heroes (never more than 2 at once).
- **Twist (Mist 4):** the Pearl pulses: one more tentacle grows (if the crown is still shut) and Nessie's tail starts sweeping a row each round (shown a round ahead).
- **Win:** The Pearl cracks before Mist step 8. "The Gloom Pearl breaks into twelve little lights, and they zoom away to the twelve dragons. Nessie blinks, and smiles a shy smile."
- **Reward:** sticker "Friend of the Loch", then the Epilogue reel.
- **Retreat here** is still never a game over: helper token as usual.
- **Balance by memory (sim):** typical 52%; World Mist 3+ about 40%; one kindness 66%; stones kept lit 82%; rested 56%.

### Epilogue: "Dawn over Alba" (a narrated reel after the finale, Dec 9 2026)
- **The Pearl cracks:** gloom pours out of Nessie as purple smoke and her misty picture melts into her shining freed form.
- **The ride up:** Nessie carries both heroes up through the loch and bursts out at sunrise.
- **Dragon Roll Call:** every dragon flies past in its own colour, Big Ember leading.
- **ROAR:** the young hero taps ROAR and Ember's roar shakes the screen.
- The dragons carry the Pearl home to Clava; a gold wave sweeps the Living Map and all 12 freed bosses pop up, place by place; then every ordinary Mist creature turns back at once (villagers, Glimmers, cairns, ogre farmers, fishers).
- Rab visits Nessie every day; bonfire feast in Edinburgh; the heroes are named **Heroes of Alba**; Haggis says goodbye; the red egg; end card "Made for Nolan and Chris, with love. Christmas 2026."

### One boss per scenario (Dec 9 2026)
Each scenario has one boss (BOSS_OF in data.js). Win the scenario and the boss turns back into their true self on a short "is free!" screen with a thank-you line; the ordinary Mist creatures stay misty until the finale. 1 Sir Clank, 2 Grumbleguts, 3 Mudge, 4 The Grey Stag (White Stag), 5 Gorm, 6 Smudge the Soot Bogle (Stoker), 7 The Kelpie (Silver Kelpie), 8 The Blue Man of the Minch (Keeper of the Calm Sea, rides in at the twist), 9 Fudge, 10 Captain Rattlebones (Rab), 11 Bogroot, 12 Nessie. Bogroot still marches in S8 and S9 as the recurring villain.
- Sequel hook: one egg in the Dragon Mother's nest has a strange red shell, from across the sea in Wales.

---

## 9. Joy layer: stickers, medals, dances, Easter eggs

- **Stickers** (sticker book screen): one per scenario win, plus bonus stickers for choices (Riddle Master, Kind to Ogres, Treasure Keeper, Friend of Gorm...). ~40 in total.
- **Score (Record Book):** a team score for every win: 10 per foe popped, 50 per boss, 50 for a treasure opened, 5 per heart left, 20 per round faster than the scenario's par (rounds, never the clock), +100 Full Victory / +30 Misty. Best score per scenario is kept.
- **Medals:** any win is bronze; silver and gold need the score in `MEDAL_AT` (src/engine/record.js, set by `node sim/medals.mjs`: silver = the bot's median winning score, gold = its top 15%). Best medal is kept.
- **Badges (19, Record Book):** Mist Popper, Tough as Granite, Quick as the Wind (gives Bog Boots: +1 move), Triple Double!, Mighty Throw, Element Rainbow (gives Thistle Brooch: +1 die when your element beats the foe), Double Roar, Element Expert, High Five Friends, Dragon Friends, Just Us Two, Never Give Up, Mist Buster, Treasure Hunter (gives Silver Quaich: Rest heals 1 more), Every Chest, Better Than Ever, Act 1 Champion, Act 2 Champion, Gold Rush (gives Golden Acorn: power ready 1 turn sooner). The list and rules live in src/engine/record.js.
- **Older medal idea (not built):** Full Victory medals per scenario (bronze → silver → gold for winning with Courage left 3+/6+), plus campaign medals: _Dragon Rider_, _Map Master_ (all Map Quests first try), _Stronger Together_ (10 Team-Ups), _Pop Pop Pop_ (100 Mistwalkers freed), _Friend of the Loch_.
- **Victory dances:** each hero has a dance (Rory's dragon flap, Isla's compass spin, Hamish's Highland fling, Morag's moon twirl). Tap a hero 5 times on the victory screen for a secret dance-off with Ember.
- **Easter eggs:** a tiny Nessie peeks out of every loch on the Living Map if you tap it 3 times; the One O'Clock Gun can be fired from the map's Edinburgh icon; a sheep says "Baa-gpipes"; Captain Rattlebones' kazoo plays a wrong note if you tap him; Ember sneezes a smoke ring if you tap him on the camp screen.
- **Hero dance:** tap your own hero again on your turn and they show off a little dance and a line.
- **Mistwalker pop:** every beaten Mistwalker pops into a waving villager with a puff of colour and a pop sound. A counter tracks villagers freed.
