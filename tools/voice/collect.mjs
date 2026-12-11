// Gathers every line the narrator (and the wee haggis) can say, so tools/voice/generate.mjs can record it in the narrator's voice.
//   node tools/voice/collect.mjs            writes tools/voice/lines.json and prints a summary
//
// Two kinds of unit:
//   whole     story text spoken as one clip (reels, story cards, quests, choices, scenario lines)
//   sentence  lines main.js builds from pieces (goals, outcomes, hints, dice): recorded one sentence at a time,
//             and narrator.js stitches the sentences back together.
// Hero names come from tools/voice/cast.json (the names the family actually plays with).
import { readFileSync, writeFileSync } from 'node:fs';
import { createGame, apply, chooseAction, options, goalOf, SCENARIO_LIST, SCENARIOS, typicalCampaign,
  HEROES, POWERS, ELEMENT_INFO, DRAGON_CARDS, DIR_WORDS, coordName, COLS, ROWS,
  PLACES, PAIR_TOKENS, UPGRADES, GROUPS, newProgress, available } from '../../src/engine/index.js';
import { prologueReel, scenarioReel, ACT_REELS, epilogueReel } from '../../src/ui/reels.js';
import { VICTORY_LINES, ACT_REVEAL, RETREAT_TEXT, TEASE, HAGGIS_HELLO, HAGGIS_SAY, foeTurnLine, foeAttackLine, HIT_SHORT, MISS_SHORT,
  FOE_SHORT, foeRollSay, bannerSay, foeCardSay, heroCardSay, HELP_CARD_SAY, PRACTICE_SAY } from '../../src/ui/script.js';
import { ITEMS } from '../../src/engine/index.js';
import { spokenText, voiceKey, splitSentences } from '../../src/ui/voicekey.js';
import { awardInfo, awardSay, recordAward } from '../../src/ui/record.js';
import { BADGES, DRAGONS, FOES, ELEMENTS, SPARKS_FULL, ROAR_HEARTS } from '../../src/engine/index.js';
import { HOWTO_PAGES, castName, castIntroSay, castCardSay } from '../../src/ui/extras.js';
import { CAST } from '../../src/ui/cast.js';
import { PACK_SAY } from '../../src/ui/record.js';
import { RIDDLES } from '../../src/engine/scenarios/s02.js';

const here = new URL('.', import.meta.url);
const cast = JSON.parse(readFileSync(new URL('cast.json', here), 'utf8'));
const SEEDS = +(process.argv.find(a => a.startsWith('--seeds='))?.slice(8) || 60);

const units = new Map(); // key → { text, kind, from }, plus voice for a line somebody other than the narrator says
function add(text, kind, from, mode = 'whole', voice = '') {
  if (!text) return;
  const parts = mode === 'sentence' ? splitSentences(text).map(s => s.text) : [text];
  for (const p of parts) {
    const t = spokenText(p);
    if (!/[a-z]/i.test(t)) continue;
    const k = voiceKey(t);
    if (!units.has(voice + k)) units.set(voice + k, { key: k, text: t, kind, from, ...(voice && { voice }) });
  }
}
const S = (t, kind, from) => add(t, kind, from, 'sentence');

// ---------------------------------------------------------------- 1. scenarios, played by the bot
const VEHICLES = { 1: 'Highland cow cart', 2: 'Dragon Express train', 3: 'little red biplane', 4: 'boat' }; // mirrors livingmap.js VEHICLE
const useLabels = new Set(['Use']);
const foeAttacks = new Set(); // "type|what" of every Mist creature bump seen in play (recorded below for every name)
for (const sc of SCENARIO_LIST) {
  add(sc.arrive, 'story', `s${sc.id} arrive`);
  for (const pair of cast.pairs) {
    for (let i = 0; i < SEEDS; i++) {
      const mistake = [0, 0.12, 0.35][i % 3];
      const state = createGame({ scenario: sc, heroes: pair, seed: 5000 + i * 31, campaign: typicalCampaign(sc.id) });
      const bot = { s: (i * 7919 + 1) & 0x7fffffff };
      const seen = ev => {
        for (const e of ev) {
          if (e.e === 'say') add(e.text, e.who === 'narrator' ? 'story' : 'foe', `s${sc.id} say`);
          if (e.e === 'questmiss') add(e.hint, 'hint', `s${sc.id} quest hint`);
          if (e.e === 'foeturn') { S(foeTurnLine(e.type), 'foe', 'foe turn'); seen.type = e.type; }
          if (e.e === 'foeattack') foeAttacks.add(`${e.what === 'tail' ? 'nessie' : seen.type}|${e.what || ''}`);
        }
      };
      seen(state.introEvents || []);
      let guard = 0;
      while (state.phase !== 'over' && guard++ < 2000) {
        if (state.quest) { for (const p of state.quest.prompts || []) add(p, 'prompt', `s${sc.id} quest`); add(state.quest.hint, 'hint', `s${sc.id} quest hint`); }
        if (state.phase === 'choice' && state.choice) add(state.choice.prompt, 'prompt', `s${sc.id} choice`);
        S('Your goal: ' + goalOf(state).filter(g => !g.done).map(g => g.text).join('. '), 'prompt', `s${sc.id} goal`);
        if (state.phase === 'hero') {
          const o = options(state);
          for (const p of o.powers || []) if (p.why) add(p.why, 'hint', 'power why');
        }
        for (const ob of state.objects || []) if (ob.useLabel) useLabels.add(ob.useLabel);
        const a = chooseAction(state, { bot, mistake });
        if (!a) break;
        const before = JSON.stringify([state.phase, state.active, state.round, state.heroes.map(h => [h.x, h.y, h.acted, h.moved, h.stage, h.hearts])]);
        const evs = apply(state, a); seen(evs);
        const after = JSON.stringify([state.phase, state.active, state.round, state.heroes.map(h => [h.x, h.y, h.acted, h.moved, h.stage, h.hearts])]);
        if (before === after && !evs.length && !['highfive', 'card', 'quest', 'choose'].includes(a.t)) seen(apply(state, { t: 'end' }));
      }
    }
  }
}

// every one of Grumbleguts' riddles (the bot only meets a few of them)
for (const r of RIDDLES) { add(r.q, 'prompt', 's2 choice'); add(r.yes, 'foe', 's2 say'); }

// the Mist creatures' bumps, for every hero name (main.js foeattack)
{
  const names = new Set(cast.pairs.flat().map(h => h.name));
  for (const k of foeAttacks) {
    const [type, what] = k.split('|');
    // a plain bump is one whole line ("Bonk! 2 hearts off Nolan."); a grab, swat or snowball is said sentence by sentence
    for (const n of names) for (let dmg = 0; dmg <= 4; dmg++) for (let k = 0; k < 3; k++) {
      if (what) S(foeAttackLine(type, what, n, dmg, 0, k), 'foe', 'foe bump');
      else add(foeAttackLine(type, what, n, dmg, 0, k), 'foe', 'foe bump');
    }
  }
  for (const n of names) for (const b of [1, 2]) S(`${n}'s shield blocks ${b}!`, 'foe', 'foe bump');
  for (let k = 0; k < 3; k++) { add(MISS_SHORT[k], 'foe', 'foe bump'); for (let dmg = 1; dmg <= 4; dmg++) add(HIT_SHORT[k](dmg), 'foe', 'foe bump'); }
}

// the Mist Die and Dash (main.js mistDieRoll, showDash, 'dash' event)
{
  const cast2 = cast.pairs;
  const kids = new Set(cast2.map(p => p[0].name)), all = new Set(cast2.flat().map(h => h.name));
  add('The Mist creatures go first!', 'prompt', 'mist die');
  add('The Mist creatures go last. Heroes first!', 'prompt', 'mist die');
  for (const k of kids) add(`The Mist creatures go in the middle, after ${k}!`, 'prompt', 'mist die');
  for (const n of all) { add(`Dash to the front, ${n}?`, 'prompt', 'dash'); add(`${n} dashes to the front!`, 'chatter', 'dash');
    add(`${n} bursts ahead! 2 more squares!`, 'chatter', 'burst');
    add(`${n}, you can only have each upgrade once now. Pick a new one!`, 'prompt', 'badge'); }
}

// ---------------------------------------------------------------- 2. story reels and story cards
// every order the built scenarios can be played in, so the "story so far" recap matches
const built = new Set(SCENARIO_LIST.map(s => s.id));
const orders = [];
(function walk(p) {
  orders.push(p.order.slice());
  for (const id of available(p)) if (built.has(id) && !p.done[id]) { p.done[id] = true; p.order.push(id); walk(p); p.order.pop(); delete p.done[id]; }
})(newProgress());

const nameOf = h => h.name || HEROES[h.id].names[0];
for (const pair of cast.pairs) {
  const ctx = { ids: pair.map(h => h.id), names: pair.map(nameOf), progress: newProgress() };
  for (const p of prologueReel(ctx)) add(p.text, 'story', 'prologue');
  for (const order of orders) {
    const progress = { ...newProgress(), order };
    for (const sc of SCENARIO_LIST) for (const p of scenarioReel(sc, { ...ctx, progress })) add(p.text, 'story', `s${sc.id} reel`);
    for (const act of Object.keys(ACT_REELS)) for (const p of ACT_REELS[act]({ ...ctx, progress })) add(p.text, 'story', `act ${act} reel`);
  }
  // the epilogue, with and without the friends who come to the bonfire; the Urquhart reel with and without Bogroot
  for (const friends of [{}]) for (const p of epilogueReel({ ...ctx, progress: { ...newProgress(), friends } })) if (!p.voice) add(p.text, 'story', 'epilogue');
  for (const flags of [{}, { 's9.chase': true }]) for (const sc of SCENARIO_LIST.filter(s => s.id === 11)) for (const p of scenarioReel(sc, { ...ctx, progress: { ...newProgress(), flags } })) add(p.text, 'story', 's11 reel');
}
for (const t of Object.values(PAIR_TOKENS)) add(`You brought the ${t.name}! ${t.help}`, 'story', 'token reel');
add('The dragons sent a helper: an extra Dragon Spark card is in your luck deck. You can do it!', 'story', 'helper reel');
for (const paras of Object.values(ACT_REVEAL)) for (const t of paras) add(t, 'story', 'act reveal');

// ---------------------------------------------------------------- 3. lines main.js builds (keep in step with main.js)
add(RETREAT_TEXT, 'story', 'retreat');
S('Full Victory!', 'story', 'outcome'); S('Misty Victory!', 'story', 'outcome');
for (const line of [...Object.values(VICTORY_LINES), 'Another dragon is awake!']) S(line, 'story', 'outcome');
S('But the Mist crept a little closer.', 'story', 'outcome');
for (const t of Object.values(PAIR_TOKENS)) { S(`You found the ${t.name}.`, 'story', 'outcome'); S(t.help, 'story', 'outcome'); }

for (const pair of cast.pairs) {
  const [a, b] = pair.map(nameOf);
  S(`${a} and ${b} did it together!`, 'story', 'outcome');
  S(`${a} and ${b} did it, just in time!`, 'story', 'outcome');
  for (const n of [a, b]) {
    S(`It's ${n}'s turn! Tap ${n} to start.`, 'hint', 'turn hint');
    S(`Tap ${n} (with the gold ring) to start the turn!`, 'hint', 'turn hint');
    S(`Hoo! Tap ${n} to start the turn.`, 'hint', 'owl');
    S(`Hoo. Nothing more to do, ${n}. Tap Done!`, 'hint', 'owl');
    S(`${n} is busy waking the guards!`, 'chatter', 'bubble');
    S(`${n} rests. +2 hearts`, 'chatter', 'bubble');
    S(`Clan Badge! ${n}, pick your upgrade.`, 'prompt', 'badge');
  }
}
for (const t of ['Tap the big Roll button!', 'Too far! Tap one of the glowing circles, or Stay here.', 'You already moved. Pick an action, or tap Done.',
  'Tap a foe next to you!', 'Tap where to glide!', 'Tap where Sorcha should gallop to!', 'Tap the foe with the red ring!',
  'Here it is, glowing gold. Tap it!', 'Which element? Look for super strong!', 'High Five! +1 heart each',
  'Hoo! Stay where you are this time.', 'Hoo... Rest to get 2 hearts back.', 'Hoo! High Five your friend!', 'Hoo! Roll the dice!', 'Hoo?']) S(t, 'hint', 'ui');
S('Get within 3 squares of it, then tap Light!', 'hint', 'ui');
S('Get within 2 squares of it, then tap Light!', 'hint', 'ui');
for (const l of useLabels) { S(`Walk next to it first, then tap ${l}!`, 'hint', 'ui'); S(`Hoo! Tap ${l}!`, 'hint', 'owl'); }
// one thing per square: tapping something you can't stand on (mirrors FIND_HINT in main.js)
for (const t of ['Walk next to the villager to find them!', 'Walk next to the Living Map to catch it!', 'Walk next to the Star Pebble to pick it up!',
  'Walk next to the egg to pick it up!', 'Walk next to the baby dragon, and it will follow you!', 'Only one thing fits on a square. Pick another one!']) S(t, 'hint', 'ui');
// the finale's hunt for Nessie: every loch square can come back warm or cold
for (let x = 0; x < 6; x++) for (let y = 0; y < 6; y++) {
  add(`${coordName(x, y)} is warm! Nessie is close.`, 'story', 's12 ripple');
  add(`${coordName(x, y)} is cold. Nessie is far away.`, 'story', 's12 ripple');
}
for (const [id, def] of Object.entries(POWERS)) { S(`Hoo! Try ${def.name}!`, 'hint', 'owl'); if (def.needsDir) S(`${def.help} Tap an arrow!`, 'hint', 'ui'); }
for (const n of [1, 2, 3, 4]) add(`Recharging: ready in ${n} turn${n === 1 ? '' : 's'}.`, 'hint', 'power why');
for (const el of Object.values(ELEMENT_INFO)) S(`Hoo! Attack with ${el.name}!`, 'hint', 'owl');
for (const c of Object.values(DRAGON_CARDS)) S(`Hoo! Play a Dragon Card: ${c.name}!`, 'hint', 'owl');
for (let x = 0; x < COLS; x++) for (let y = 0; y < ROWS; y++) S(`Hoo hoo! Try walking to ${coordName(x, y)}.`, 'hint', 'owl');
for (const d of Object.values(DIR_WORDS)) S(`${d}!`, 'chatter', 'compass');
// dice results (only the big rolls are spoken)
for (let s = 1; s <= 8; s++) {
  const stars = `${s} star${s > 1 ? 's' : ''}!`;
  S(stars, 'chatter', 'dice'); S(`${s} heart${s > 1 ? 's' : ''} off!`, 'chatter', 'dice');
}
for (const t of ['Every foe in the line is hit.', 'Super strong!', 'Weak...', 'No stars.', 'Missed!']) S(t, 'chatter', 'dice');
// the Living Map
S('Edinburgh Castle. Your adventure starts at the castle. Tap it on the map!', 'prompt', 'map');
S('Where next?', 'prompt', 'map'); S('Coming soon!', 'prompt', 'map'); S('Scotland is saved!', 'prompt', 'map');
S('Every dragon is awake. What an adventure!', 'prompt', 'map'); S('Not yet! The glowing circle shows where to go.', 'prompt', 'map');
S('That road is still being built!', 'prompt', 'map'); S('Two places need you. You can go to either one first!', 'prompt', 'map');
S('A new path glows on the map.', 'prompt', 'map'); S('Come back soon, heroes!', 'prompt', 'map');
for (const [id, p] of Object.entries(PLACES)) {
  S(`${p.name}.`, 'prompt', 'map'); S(`Tap ${p.name}!`, 'prompt', 'map');
  S(`The road to ${p.name} is still being built.`, 'prompt', 'map');
  S(`You already woke the dragon at ${p.name}!`, 'prompt', 'map');
  S(`Next stop, ${p.name}!`, 'prompt', 'map');
}
for (const v of Object.values(VEHICLES)) S(`All aboard the ${v}!`, 'prompt', 'map');

// ---------------------------------------------------------------- foes, odds, dice drama, treasure, teasers, dances
S('Here are the Mist creatures. Tap one to see its card.', 'hint', 'foes');
for (const el of Object.values(ELEMENT_INFO)) for (const w of ['Great chance!', 'Good chance', 'Maybe!', 'Long shot', 'Chips away hearts'])
  S(`Which element? ${el.name} has the best chance: ${w}`, 'prompt', 'odds');
for (const t of ['DRAGON BURST!', 'POP!', 'No stars! Whoops!']) S(t, 'chatter', 'dice');
for (let n = 1; n <= 16; n++) for (let left = 0; left <= 14; left++) S(`${n} heart${n > 1 ? 's' : ''} off! ${left} left`, 'chatter', 'dice');
S('Something sparkly is hiding here! Step on it!', 'chatter', 'treasure');
for (const it of Object.values(ITEMS)) for (const pair of cast.pairs) for (const h of pair) {
  const name = h.name || HEROES[h.id].names[0];
  for (const lead of ['A secret treasure! ', 'Treasure! ']) S(`${lead}${name} found the ${it.name}! ${it.help}`, 'story', 'treasure');
}
for (const t of Object.values(TEASE)) S(`Next time... ${t.q}`, 'story', 'tease');
for (const l of ['Ember, wings out!', 'Dragon flap!', 'Rawr! That means hello.', 'Compass spin!', 'North, south, east, WHEE!', 'Follow me!',
  'Highland fling!', 'Hooch!', 'Mind the caber!', 'Moon twirl!', 'Snowflakes, dance with me!', 'A little frost magic!',
  'Splish splash!', 'Skip, skip, skip!', 'Race you!', 'Heather hop!', 'Grow, little bramble!', 'Hello, flowers!',
  'A wee tune!', 'Pipes up!', 'Dance along!', 'Clang clang!', 'Hammer time!', 'Hot coals, happy feet!']) S(l, 'chatter', 'dance');
// the new heroes' powers (main.js TARGET_SAY, tune and snare bubbles)
for (const t of ['Tap a foe in a straight line to skim a stone at!', 'Tap a foe for the brambles to grab!', "Brambles grab it! It can't move or bump next turn."]) S(t, 'hint', 'ui');
for (const pair of cast.pairs) {
  const [a, b] = pair.map(h => h.name);
  if (pair[1].id === 'angus') { S(`${b} plays a rousing tune! ${a} gets a move and 1 more die!`, 'chatter', 'bubble'); S(`Tap where ${a} should go!`, 'hint', 'ui'); }
}
for (const def of Object.values(POWERS)) S(def.help, 'hint', 'power');
for (const g of GROUPS) if (g.length === 2) for (const [x, y] of [g, [...g].reverse()]) S(`Tap ${PLACES[x].name} or ${PLACES[y].name}.`, 'prompt', 'map');
for (const u of UPGRADES) S(u.help, 'prompt', 'badge');
S('You have that one already. Pick another!', 'hint', 'badge');

// ---------------------------------------------------------------- easter eggs (src/ui/eggs.js haggisLine)
S('You found the wee haggis!', 'chatter', 'haggis');
for (let n = 1; n <= 12; n++) S(`That's ${n} of 12.`, 'chatter', 'haggis');
S('Every wee haggis is found! You earned the Haggis Hunter sticker.', 'story', 'haggis');
// the haggis speaks for himself ("haggis" in voices.json)
for (const l of Object.values(HAGGIS_HELLO)) add(l, 'hello', 'haggis hello', 'whole', 'haggis');
const HAGGIS_KIND = { shy: 'shy', again: 'hello', all: 'cheer', cheer: 'cheer', missed: 'cheer', nearly: 'nearly', bye: 'bye' };
for (const [k, ls] of Object.entries(HAGGIS_SAY)) for (const l of ls) add(l, HAGGIS_KIND[k], `haggis ${k}`, 'whole', 'haggis');

// ---------------------------------------------------------------- tapping an award on the victory card (record.js awardInfo)
{
  const say = (k, id, x) => { const a = awardInfo(k, id, x); if (a) S(awardSay(a), 'prompt', 'award'); };
  const sids = [...SCENARIO_LIST.map(sc => 's' + sc.id), ...SCENARIO_LIST.map(sc => `s${sc.id}.brave`),
    's2.riddle', 's2.toll', 's3.lunch', 's4.together', 's5.gorm', 's6.treasure', 's7.gift', 's9.eggs', 's10.villagers', 'haggis'];
  for (const sid of sids) say('sticker', sid);
  for (const b of BADGES) say('badge', b.id);
  for (const id of Object.keys(ITEMS)) say('item', id);
  for (const sc of SCENARIO_LIST) if (sc.dragon && DRAGON_CARDS[sc.dragon]) say('dragon', sc.dragon, { scenario: sc.name });
  for (const t of Object.values(PAIR_TOKENS)) say('token', t.id, t);
  say('ember', 'ember'); say('helper');
}

// ---------------------------------------------------------------- menus: How to Play, Characters, Pack your bag, Record Book
// (these used to fall back to the device voice, so one narrator voice is heard everywhere)
{
  for (const p of HOWTO_PAGES) add(p.say, 'prompt', 'how to play');
  add('Try it! Tap Throw.', 'prompt', 'how to play');
  for (let hearts = 0; hearts <= 12; hearts++) S(`${hearts} ${hearts === 1 ? 'heart' : 'hearts'} off the foe!`, 'chatter', 'how to play');
  for (let sparks = 1; sparks <= 6; sparks++) S(`And ${sparks} ${sparks === 1 ? 'spark' : 'sparks'} for Ember!`, 'chatter', 'how to play');
  for (const c of CAST) { S(castName(c) + '.', 'prompt', 'characters'); add(castIntroSay(c), 'prompt', 'characters'); }
  add(PACK_SAY, 'prompt', 'pack');
  add('Three dragons is the most. Tap a dragon with a tick to leave it home first.', 'prompt', 'pack');
  for (const d of Object.values(DRAGONS)) {
    const card = DRAGON_CARDS[d.id];
    if (d.id === 'ember') { S(`Ember's Warm Puff card is coming! ${card.help}`, 'prompt', 'pack'); continue; }
    add(`${d.name} stays home.`, 'prompt', 'pack'); S(`${d.name} is coming! ${card ? card.help : ''}`, 'prompt', 'pack');
  }
  const names = new Set(cast.pairs.flat().map(h => h.name));
  for (const pair of cast.pairs) add(`Ember's Warm Puff card stays home. Ember still flies with ${pair[0].name}!`, 'prompt', 'pack');
  for (const n of names) {
    S(`${n} can carry 2 things. Tap one with a tick to put it back first.`, 'prompt', 'pack');
    for (const it of Object.values(ITEMS)) { S(`${it.name} goes back in the bag.`, 'prompt', 'pack'); S(`${n} packs the ${it.name}. ${it.help}`, 'prompt', 'pack'); }
    // "Done" with an action still unused, and undo
    add(`${n} still has an action! End the turn anyway?`, 'prompt', 'done check');
  }
  add('Back you go! Move again.', 'chatter', 'undo');
  add('Your Record Book! Medals, best scores, badges and treasure. Tap anything to hear about it.', 'prompt', 'record');
  for (const b of BADGES) for (const got of [true, false]) S(`${b.name}! ${got ? 'You earned it!' : b.how}${b.reward ? ` It gives the ${ITEMS[b.reward].name}.` : ''}`, 'prompt', 'record');
  for (const it of Object.values(ITEMS)) S(`${it.name}. ${it.help}`, 'prompt', 'record');
  // picking an element to attack with
  for (const el of Object.values(ELEMENT_INFO)) {
    S(`Which element? ${el.name} is your best throw.`, 'prompt', 'element');
    S(`${el.why} 2 gold dice!`, 'chatter', 'element');
  }
  S('Ember is ready to roar!', 'chatter', 'dice');
  S('The treasure hops back in its chest. Win the adventure to keep it!', 'story', 'outcome');
}


// ---------------------------------------------------------------- the voice audit (Dec 7): every line the game shows is read
// Found by playing all 12 adventures in the real game with ?dev and checking window.__dotmSaid (see test/voice.test.mjs).
{
  const pairs = cast.pairs, names = new Set(pairs.flat().map(h => h.name)), kids = new Set(pairs.map(p => p[0].name));
  const B = (t, sub) => S(bannerSay(t, sub), 'story', 'banner');
  // banners (main.js banner(): the narrator reads the title and the small line)
  for (const n of names) {
    for (const sub of ["Grown-up, it's you!", "Young hero, it's you!"]) B(`${n}'s turn!`, sub);
    S(`${n}'s turn!`, 'story', 'banner'); // after the first 2 turns, and after a Dash
    B(`${n} is too tired!`, 'The Mist creeps closer...');
    for (let r = 1; r <= 20; r++) B(`Round ${r}`, `${n} is fastest, so ${n} goes first!`);
  }
  for (let k = 0; k <= 14; k++) S(`Back up with ${k} hearts.`, 'story', 'banner');
  B("Mist creatures' turn", 'Watch closely: one at a time!');
  for (const sub of ['Here they come!', 'Watch out, heroes!', 'Uh oh, here comes the Mist!']) B("Mist creatures' turn", sub); // main.js FOE_PHASE_SUB
  B("Mist creatures' turn", 'They move, then bump');
  B('Twist!', 'The Mist Clock hit 4...'); B('Ember hatched!', 'A baby dragon joins your team!'); // shown, no longer read (the test still wants it)
  for (const c of Object.values(DRAGON_CARDS)) B(c.name, c.help);
  B('Ember ROARS!', `${ROAR_HEARTS} hearts off!`);
  for (let n = 1; n <= 8; n++) { S(`Chug ${n}!`, 'story', 'banner'); S(`${n} more to go.`, 'story', 'banner'); }
  S('Full steam to Glenfinnan!', 'story', 'banner');
  B('A vision in the pool...', 'Nessie needs help!'); B('Dragon Roll Call!', 'Every dragon has come to help!');
  B("Nessie's tail!", 'It sweeps a row of the shore every round'); B('Nessie rises!', 'Queen of the Loch');
  B('The crown opens!', 'Strike the Pearl together!'); B('WHOOSH!', 'The Pearl glows warmer. Once more, together!'); B('WHOOSH!', 'The Pearl glows gold!');
  B('Nessie is free!', 'The Pearl is warm and gold again'); B('Old Fergus is free!', 'The lost mapmaker wakes up');
  // quick bubbles (main.js bubbleQuick now speaks)
  for (const t of ['ACHOO! Puffer sneezes it away!', 'The lamp is lit! Puffer can see the track!', 'Thank you!', 'Bye bye! Off the train!', 'Shhh! The ogres are stirring...', 'Hooray!']) S(t, 'chatter', 'bubble');
  // the dice verdicts, exactly as attackRoll and rollTray build them
  for (let k = 0; k <= 14; k++) S(`${k} left.`, 'chatter', 'dice');
  for (let k = 1; k <= 9; k++) S(`+${k} spark${k > 1 ? 's' : ''} for Ember!`, 'chatter', 'dice');
  for (const t of ['No stars this time...', 'No stars this time.', 'Ice foes melt: double!']) S(t, 'chatter', 'dice');
  for (let k = 1; k <= 14; k++) for (const w of ['in the line', 'around her']) S(`${k} heart${k > 1 ? 's' : ''} for every foe ${w}!`, 'chatter', 'dice');
  // the gold finish square
  S('The gold square is the finish! Get there to win.', 'hint', 'gold');
  for (const sc of SCENARIO_LIST) if (sc.finishSay) S(sc.finishSay, 'hint', 'gold');
  // retreat (spoken with the treasure line after it, so sentence by sentence too)
  S(RETREAT_TEXT, 'story', 'retreat');
  // the victory card's score, medal and badges
  for (let t = 5; t <= 600; t += 5) S(`Your score is ${t}!`, 'story', 'score');
  for (const t of ['A new best!', 'A gold medal!', 'A silver medal!']) S(t, 'story', 'score');
  for (const b of BADGES) S(`New badge: ${b.name}!`, 'story', 'score');
  for (const it of Object.values(ITEMS)) { S(`It gives you the ${it.name}.`, 'story', 'score'); S(`It gives the ${it.name}.`, 'story', 'score'); }
  // the prompt under the hero (main.js renderActions + sayStep)
  for (let n = 1; n <= 11; n++) {
    S(`Move up to ${n} squares (tap a glowing circle), or tap the red foe to attack from here.`, 'hint', 'step');
    S(`Move up to ${n} squares: tap a glowing circle, or Stay here.`, 'hint', 'step');
  }
  for (const t of ['Tap a glowing square!', 'Pick one action. Tap a red foe to attack it!', 'Pick one action, or tap Done.',
    'Throw the dragon dice! Stars hit, sparks wake Ember.', 'Tap an arrow to pick a direction!', 'Tap the foe to toss your caber at!',
    'Tap any foe for Ember to ROAR at!', 'Tap the big Throw button!', 'Hoo! Throw the dice!', 'Hoo! Ember is ready. ROAR!',
    'A Mist creature is right next to it. Bonk it away first!', 'Next turn, walk onto the chest to open it!',
    'The board fell asleep! Tap to wake it up.', 'Welcome back, heroes!', "Ember is ready! On the young hero's turn, tap ROAR!",
    'Puzzle time! The young hero taps the glowing square. Tap Puzzle to hear it again.']) S(t, 'hint', 'ui');
  for (let d = 1; d <= 16; d++) S(`Walk onto the chest to open it! It is ${d} steps away.`, 'hint', 'ui');
  for (let k = 0; k <= SPARKS_FULL; k++) S(`Ember's meter: ${k} of ${SPARKS_FULL} sparks. Every spark on the dice fills it!`, 'hint', 'ui');
  for (const n of names) { S(`Welcome back! It's ${n}'s turn.`, 'hint', 'ui'); S(`Hero upgrade! ${n}, pick one.`, 'prompt', 'badge'); }
  // pick sheets
  for (const t of ['Start a brand new adventure? Your saved game will be gone.', 'Start this adventure again from the very beginning?',
    'Play a Dragon Card? Each one works once per adventure.']) S(t, 'prompt', 'sheet');
  for (const sc of SCENARIO_LIST) S(`Play ${sc.name} again?`, 'prompt', 'sheet');
  S('Or tap a place you saved to play it again.', 'prompt', 'map');
  // the hero picker and the hero / foe cards
  S('Pick your hero! Tap a hero to hear about them.', 'prompt', 'create'); S('Pick your hero, grown-up! Tap a hero to hear about them.', 'prompt', 'create');
  for (const h of Object.values(HEROES)) for (const n of h.names) { S(heroCardSay(h.id, n), 'prompt', 'hero card'); S(`${n}.`, 'prompt', 'create'); }
  for (const type of Object.keys(FOES)) for (const el of ELEMENTS) S(foeCardSay(type, el), 'prompt', 'foe card');
for (const type of Object.keys(FOES)) S(foeCardSay(type, FOES[type].el, true), 'prompt', 'foe card'); // Elite foes
  add(HELP_CARD_SAY, 'prompt', 'help card');
  // the practice game's coach (src/ui/coach.js): whole lines, one per name
  for (const [k, v] of Object.entries(PRACTICE_SAY)) {
    if (typeof v === 'string') { add(v, 'prompt', 'practice'); continue; }
    const names = new Set(cast.pairs.map(p => (['move', 'ouch'].includes(k) ? p[0] : p[1]).name));
    for (const n of names) add(v(n), 'prompt', 'practice');
  }
  // the attack picker, tapping an element
  for (const el of Object.values(ELEMENT_INFO)) { S(`${el.why} 2 black dice.`, 'chatter', 'element'); for (let n = 1; n <= 6; n++) S(`${el.name}: ${n} ${n === 1 ? 'die' : 'dice'}.`, 'chatter', 'element'); }
  // the Record Book, an item not found yet
  const where = [...SCENARIO_LIST.map(sc => `Chest in Scenario ${sc.id}`), ...BADGES.filter(b => b.reward).map(b => `Badge: ${b.name}`)];
  for (const w of where) for (const it of Object.keys(ITEMS)) S(awardSay(recordAward({ dataset: { item: it, where: w } })), 'prompt', 'record');
  // the Characters page reads each card
  for (const c of CAST) for (const fr of [false, true]) S(castCardSay(c, fr), 'prompt', 'characters');
}

// ---------------------------------------------------------------- write
const list = [...units.values()].sort((a, b) => a.from.localeCompare(b.from) || a.text.localeCompare(b.text));
writeFileSync(new URL('lines.json', here), JSON.stringify(list, null, 1) + '\n');
const chars = list.reduce((s, u) => s + u.text.length, 0);
const byKind = {};
for (const u of list) { byKind[u.kind] = byKind[u.kind] || [0, 0]; byKind[u.kind][0]++; byKind[u.kind][1] += u.text.length; }
console.log(`${list.length} lines, ${chars.toLocaleString()} characters`);
for (const [k, [n, c]] of Object.entries(byKind)) console.log(`  ${k.padEnd(8)} ${String(n).padStart(5)} lines  ${c.toLocaleString().padStart(7)} chars`);
