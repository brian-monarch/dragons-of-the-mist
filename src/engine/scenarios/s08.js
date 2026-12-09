// Scenario 8 · Siege of the Island Castle (Eilean Donan). Target 72%. Act 2 finale.
// The castle sits at the top of the board; a narrow stone bridge leads up to its gate from the shore.
// Keep foes off the Clan Banner: every round nobody is pulling at it, the banner flies one more round.
// The young hero's favourite job: pull the lever to drop the portcullis, and the bridge wave is stuck outside.
// Twist: Bog Mistwalkers wade in through the water gate at the back. Two fronts!
// Choice (at the twist): defend the bridge (no more waves from the shore; Bogroot is bruised for the
// Cairngorms) or defend the tower (the banner gets 2 rounds of flying for free).
import { addFoe, addObject, placeHero, say, setChoice } from '../game.js';
import { dist, cheb, ROWS } from '../grid.js';

export const TUNE = { need: 6, towerBonus: 1, gateRounds: 2, gateRest: 2, bogrootAt: 2, bogrootHp: 8, bluemanHp: 6, ogreEvery: 1, backFrom: 0, bridgeBonk: 2, ogreHp: 4 };

const BANNER = [3, 6];       // D7, in the middle of the courtyard
const LEVER = [4, 4];        // E5, just inside the gate
const GATE = [3, 3];         // D4, the gatehouse
const GRANITE = [2, 3];      // C4, carved into the wall beside the gate
const NEAR_BANNER = [[2, 6], [4, 6], [3, 7], [3, 5]];
const SHORE = [[3, 0], [1, 0], [5, 0], [2, 0], [4, 0]];
const BACK = [[1, 8], [5, 8]]; // the water gate: Bog Mistwalkers swim in here

export default {
  id: 8,
  key: 'donan',
  name: 'Siege of the Island Castle',
  place: 'Eilean Donan',
  act: 2,
  target: 0.72,
  weather: 'clear',
  dragon: 'granite',
  twistAt: 4,
  map: [
    'ww#,#ww',
    'w,,,,,w',
    'w,,,,,w',
    'w,,,,,w',
    'w#,,,#w',
    'ww#,#ww',
    'www=www',
    'www=www',
    'w.....w',
  ],
  arrive: "The castle sits on a tiny island at the end of a stone bridge. Ogre King Bogroot's army is marching across it!",
  goalIcon: 'shield',

  setup(state) {
    placeHero(state, 0, 2, 5);
    placeHero(state, 1, 4, 5);
    addObject(state, { type: 'banner', x: BANNER[0], y: BANNER[1], block: true });
    addObject(state, { type: 'lever', x: LEVER[0], y: LEVER[1], block: true, use: true, useLabel: 'Drop gate' });
    addObject(state, { type: 'portcullis', x: GATE[0], y: GATE[1], closed: false });
    addObject(state, { type: 'sleepdragon', dragon: 'granite', x: GRANITE[0], y: GRANITE[1], color: '#8e9a94' });
    addFoe(state, 'mistwalker', 3, 1, { goal: NEAR_BANNER });
    addFoe(state, 'ogre', 2, 0, { goal: NEAR_BANNER });
    state.flags.banner = 0;
    state.flags.need = TUNE.need;
    state.flags.gateUntil = 0;
    state.flags.gateReady = 0;
    state.quest = {
      prompts: [
        "Grid squares! The Clan Banner flies at D7. Find D along the bottom, then go up to 7. Tap D7!",
        'The lever that drops the big gate is at E5. Tap E5!',
        'And the gate itself is at D4. Tap D4!',
      ],
      answer: [BANNER, LEVER, GATE],
      hint: 'Find the letter along the bottom first, then count up the side to the number.',
      progress: 0,
    };
  },

  onQuestSolved(state, ev) {
    say(ev, "Defend the castle! Keep foes away from the Clan Banner. Every round it flies free, it counts. Pull the lever to drop the gate and keep the bridge army outside!");
    if (state.campaign.flags && state.campaign.flags['s6.keptTreasure']) say(ev, 'The treasure from the Dragon Express sparkles in your bag: Ember starts with 2 sparks!');
  },

  onChoice(state, id, opt, ev) {
    if (id !== 'defend') return;
    if (opt === 'bridge') {
      state.flags.bridge = true;
      // the clan charges down the bridge: everyone still out on it goes SPLASH into the loch
      for (const f of state.foes) if (f.hp > 0 && f.y <= 2 && !f.heavy) { f.hp = 0; ev.push({ e: 'floataway', uid: f.uid, splash: true }); }
      const b = state.foes.find(f => f.type === 'bogroot' && f.hp > 0);
      if (b) {
        const dmg = Math.min(TUNE.bridgeBonk, b.hp - 1);
        b.hp -= dmg;
        ev.push({ e: 'foehit', uid: b.uid, dmg, hp: b.hp, src: 'clan' });
        say(ev, '"Ow! My army! My lovely army!" The clan bonks Bogroot on the nose. He is getting bruised and grumpy.', 'bogroot');
      }
      say(ev, 'Hold the bridge! The clan charges out and everyone on the bridge goes SPLASH into the loch. No more ogres will cross from the shore today!');
    } else {
      state.flags.tower = true;
      state.flags.banner += TUNE.towerBonus;
      ev.push({ e: 'bannerfly', n: state.flags.banner, of: state.flags.need, bonus: TUNE.towerBonus });
      say(ev, `Up to the tower! The clan raises a second banner up high: ${TUNE.towerBonus} rounds of flying, just like that!`);
    }
  },

  onUse(state, hero, obj, ev) {
    if (obj.type !== 'lever') return;
    dropGate(state, ev);
    if (!state.flags.toldGate) { state.flags.toldGate = true; say(ev, `CLANG! Down comes the gate! Foes on the bridge are stuck outside for ${TUNE.gateRounds} rounds.`); }
    else say(ev, 'CLANG! The gate slams down again!');
  },

  // Bogroot doesn't wait at a closed gate: he smashes it open.
  foeTurn(state, f, ev) {
    if (f.type !== 'bogroot' || !state.flags.gateUntil) return false;
    if (dist(f.x, f.y, GATE[0], GATE[1]) === 1 && f.y < GATE[1]) {
      openGate(state, ev, true);
      say(ev, 'CRASH! Bogroot bashes the gate right open! "Nobody locks out the Ogre King!"', 'bogroot');
    }
    return false;
  },

  onRoundEnd(state, ev) {
    const pests = state.foes.filter(f => f.hp > 0 && (NEAR_BANNER.some(([x, y]) => f.x === x && f.y === y)));
    // one simple rule (playtest): the banner flies in a round that ends with no foe next to it
    if (!pests.length) {
      state.flags.banner++;
      ev.push({ e: 'bannerfly', n: state.flags.banner, of: state.flags.need });
      if (state.flags.banner < state.flags.need) say(ev, `The Clan Banner flies! ${state.flags.need - state.flags.banner} more round${state.flags.need - state.flags.banner === 1 ? '' : 's'} to go.`);
    } else {
      ev.push({ e: 'bannertug', uid: pests[0].uid });
      say(ev, `${pests[0].type === 'ogre' || pests[0].type === 'bogroot' ? 'An ogre' : pests[0].type === 'blueman' ? 'The Blue Man' : 'A Mistwalker'} is tugging at the banner! It can't fly this round. Bonk the foe away from the banner!`);
    }
    // the gate creaks back up after a while
    if (state.flags.gateUntil && state.round >= state.flags.gateUntil) openGate(state, ev, false);
    updateLever(state);
    if (state.flags.banner >= state.flags.need) return;
    march(state, ev);
  },

  onTwist(state, ev) {
    say(ev, 'Whoosh! A storm spirit with blue skin and seaweed hair rides a wave in through the water gate at the back. It is the Blue Man of the Minch! "Storm and spray!" Two fronts!', 'blueman');
    addFoe(state, 'blueman', BACK[0][0], BACK[0][1], { hp: TUNE.bluemanHp, goal: NEAR_BANNER }, ev); // this scenario's boss
    setChoice(state, {
      id: 'defend',
      prompt: 'Where should the clan help most?',
      options: [
        { id: 'bridge', label: 'Defend the bridge', help: 'The clan splashes everyone on the bridge into the loch, and no more ogres cross. Bogroot will still be sore at the Cairngorms!' },
        { id: 'tower', label: 'Defend the tower', help: `A second banner goes up: ${TUNE.towerBonus} more round${TUNE.towerBonus === 1 ? '' : 's'} of flying right now!` },
      ],
    });
  },

  onFoeDefeated(state, foe, ev) {
    if (foe.type === 'bogroot') {
      state.flags.bogrootBeaten = true;
      say(ev, 'Bogroot tumbles into the loch with a SPLOSH! "This isn\'t over! I still have my sack of eggs!" He swims away east.', 'bogroot');
    }
  },

  checkWin(state) { return state.flags.banner >= state.flags.need; },

  goal(state) {
    const f = state.flags;
    const out = [{ icon: 'shield', text: `Banner flying ${Math.min(f.banner, f.need)}/${f.need}`, done: f.banner >= f.need, meter: f.banner / f.need }];
    const pest = state.foes.some(x => x.hp > 0 && NEAR_BANNER.some(([a, b]) => x.x === a && x.y === b));
    out.push({ icon: 'bonk', text: pest ? 'A foe is at the banner! Bonk it away' : 'Each round with no foe next to the banner, it flies', done: false, rule: !pest });
    out.push({ icon: 'star', text: f.gateUntil ? 'The gate is down!' : f.gateReady > state.round ? 'The gate is going back up' : 'Pull the lever at E5 to drop the gate', done: !!f.gateUntil });
    return out;
  },

  aiTargets(state, hero) {
    const near = (x, y) => [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]];
    // 1. bonk anything pulling at the banner
    const pests = state.foes.filter(f => f.hp > 0 && cheb(f.x, f.y, BANNER[0], BANNER[1]) <= 1);
    if (pests.length) return [...NEAR_BANNER, ...pests.flatMap(f => near(f.x, f.y))];
    // 2. the young hero runs the lever when foes are on the bridge
    const lever = state.objects.find(o => o.type === 'lever');
    const onBridge = state.foes.some(f => f.hp > 0 && f.y <= 2);
    if (lever.use && onBridge && hero.slot === 0) return [[4, 5], [3, 4]];
    // 3. stop foes inside the courtyard before they reach the banner
    const inside = state.foes.filter(f => f.hp > 0 && f.y >= 3);
    if (inside.length) return inside.flatMap(f => near(f.x, f.y));
    return hero.slot === 0 ? [[4, 5], [3, 4]] : [[3, 4], [2, 5], [4, 5]];
  },

  // the grown-up usually wants the banner up; some families pick the brave bridge
  aiChoice(state, c, r) { return c.id === 'defend' ? (r < 0.5 ? 'bridge' : 'tower') : null; },
};

function dropGate(state, ev) {
  const g = state.objects.find(o => o.type === 'portcullis');
  g.closed = true; g.foeBlock = true;
  state.flags.gateUntil = state.round + TUNE.gateRounds;
  ev.push({ e: 'gate', closed: true, x: g.x, y: g.y });
  updateLever(state);
}

function openGate(state, ev, smashed) {
  const g = state.objects.find(o => o.type === 'portcullis');
  g.closed = false; g.foeBlock = false;
  state.flags.gateUntil = 0;
  state.flags.gateReady = state.round + TUNE.gateRest;
  ev.push({ e: 'gate', closed: false, smashed, x: g.x, y: g.y });
  if (!smashed) say(ev, 'Creak... the gate rises up again. Pull the lever when it is ready!');
  updateLever(state);
}

// the lever works when the gate is up, nobody is standing in the gateway, and it has had a rest
function updateLever(state) {
  const lever = state.objects.find(o => o.type === 'lever');
  const busy = state.foes.some(f => f.hp > 0 && f.x === GATE[0] && f.y === GATE[1]) || state.heroes.some(h => h.x === GATE[0] && h.y === GATE[1]);
  lever.use = !state.flags.gateUntil && state.round + 1 >= (state.flags.gateReady || 0) && !busy;
}

// a new wave marches up from the shore every round, ogres every other round, Bogroot himself on round 3
function march(state, ev) {
  const r = state.round;
  if (!state.flags.bridge) {
    const s = SHORE[r % SHORE.length];
    addFoe(state, 'mistwalker', s[0], s[1], { goal: NEAR_BANNER }, ev);
    if (r % TUNE.ogreEvery === 0) { const o = SHORE[(r + 2) % SHORE.length]; addFoe(state, 'ogre', o[0], o[1], { goal: NEAR_BANNER, hp: TUNE.ogreHp }, ev); }
    say(ev, 'Stomp, stomp! More of Bogroot\'s army marches onto the bridge!', 'ogre');
  }
  if (r === TUNE.bogrootAt && !state.flags.bogroot) {
    state.flags.bogroot = true;
    const b = addFoe(state, 'bogroot', 3, 0, { hp: TUNE.bogrootHp, heavy: true, goal: NEAR_BANNER }, ev);
    if (b) say(ev, '"I want that castle, and I want those dragon eggs!" Ogre King Bogroot stomps onto the bridge!', 'bogroot');
  }
  if (state.twisted && r >= TUNE.backFrom) {
    const b = BACK[r % BACK.length];
    addFoe(state, 'bogwalker', b[0], b[1], { swims: true, goal: NEAR_BANNER }, ev);
  }
}

export { ROWS };
