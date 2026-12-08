// Board geometry. Pure: runs in browser and Node.
// x = column 0..6 (A..G, west→east), y = row 0..8 (1..9, south→north).

export const COLS = 7;
export const ROWS = 9;
export const LETTERS = 'ABCDEFGHIJ';

export const DIRS = {
  N: [0, 1], S: [0, -1], E: [1, 0], W: [-1, 0],
  NE: [1, 1], NW: [-1, 1], SE: [1, -1], SW: [-1, -1],
};
export const DIR_WORDS = { N: 'North', S: 'South', E: 'East', W: 'West', NE: 'North-East', NW: 'North-West', SE: 'South-East', SW: 'South-West' };
export const ORTHO = ['N', 'E', 'S', 'W'];

// Terrain codes used in scenario map strings.
export const TERRAIN = {
  '.': 'grass',
  ',': 'cobble',
  '#': 'wall',
  'h': 'heather',
  'b': 'bog',
  'w': 'water',
  'i': 'ice',
  's': 'stone',   // standing stone: blocks, recharges runes when adjacent
  'c': 'crag',
  '=': 'bridge',
  't': 'tree',
  'o': 'ford',    // stepping stones: walkable, sits in the water
  'f': 'falls',   // waterfall: blocks until opened
  'n': 'snow',    // deep snow on the mountain: walkable
  'r': 'roof',    // train roof: walkable
  'g': 'gap',     // the drop beside the train: nobody can stand there; a foe pushed in falls off
  'u': 'seabed',  // the bottom of Loch Ness (the finale): walk on it like grass
};

export const BLOCKING = new Set(['wall', 'stone', 'crag', 'tree', 'falls', 'gap']);

export function inBounds(x, y) { return x >= 0 && y >= 0 && x < COLS && y < ROWS; }
export function key(x, y) { return y * COLS + x; }
export function coordName(x, y) { return LETTERS[x] + (y + 1); }
export function dist(ax, ay, bx, by) { return Math.abs(ax - bx) + Math.abs(ay - by); }
export function cheb(ax, ay, bx, by) { return Math.max(Math.abs(ax - bx), Math.abs(ay - by)); }
export function adjacent(a, b) { return dist(a.x, a.y, b.x, b.y) === 1; }
// "Next to" means the same thing everywhere in the game: one of the 4 squares touching its sides (not a corner),
// just like bumping a Mist creature. Finding, picking up and using things all work from next to them.
export function nextTo(ax, ay, bx, by) { return dist(ax, ay, bx, by) === 1; }
export function sides(x, y) { return [[x, y - 1], [x - 1, y], [x + 1, y], [x, y + 1]].filter(([a, b]) => inBounds(a, b)); }

// rows given north (row 9) first, as they look on screen.
export function parseMap(rows) {
  if (rows.length !== ROWS) throw new Error('map needs ' + ROWS + ' rows');
  const tiles = new Array(COLS * ROWS);
  rows.forEach((r, i) => {
    if (r.length !== COLS) throw new Error('row ' + i + ' needs ' + COLS + ' cols: ' + r);
    const y = ROWS - 1 - i;
    for (let x = 0; x < COLS; x++) {
      const t = TERRAIN[r[x]];
      if (!t) throw new Error('bad terrain ' + r[x]);
      tiles[key(x, y)] = t;
    }
  });
  return tiles;
}

export function terrainAt(state, x, y) { return inBounds(x, y) ? state.tiles[key(x, y)] : null; }

export function heroAt(state, x, y) { return state.heroes.find(h => h.x === x && h.y === y) || null; }
export function foeAt(state, x, y) { return state.foes.find(f => f.hp > 0 && f.x === x && f.y === y) || null; }
export function objectsAt(state, x, y) { return state.objects.filter(o => !o.gone && o.x === x && o.y === y); }

// One thing per square (Brian, Dec 2026). Heroes, Mist creatures, friends and every object that stands up (a villager,
// an egg, a knot, a lamp, a sleeping dragon...) fill their square: nobody else can stop there or walk through it.
// Only these can share a square: a treasure chest (walk onto it to open it), marks on the ground (hoofprints), the way-out signpost and
// doorways you walk through (a portcullis, the water gate). Some markers sit on a character's own square (the
// Mother's Flame on Nessie, Gorm's pillow spot): they never block either.
export const STANDABLE = new Set(['treasure', 'hoof', 'exit', 'portcullis', 'watergate', 'flame', 'pillowspot']);
export function isSolid(state, o) {
  if (o.gone || o.hidden || STANDABLE.has(o.type)) return false;
  // a sleeping dragon that hasn't shown up yet (behind the waterfall, under the pool) takes no room
  if (o.hiddenUntil && !(o.hiddenUntil === 'woken' ? state.flags && state.flags.woken : state.twisted)) return false;
  // an egg a hero is carrying rides in their arms
  if (state.heroes.some(h => h.carrying === o.id)) return false;
  return true;
}
// Friendly characters (sleeping dragons, the unicorn, villagers, a befriended troll or giant, baby dragons, guards) step
// aside for a hero just like a partner: you can walk past them, but you never stop on their square.
export const FRIENDLY = new Set(['sleepdragon', 'sorcha', 'lost', 'trollfriend', 'gormfriend', 'fergus', 'baby', 'guard']);
export function friendlyAt(state, x, y) { return state.objects.find(o => o.x === x && o.y === y && FRIENDLY.has(o.type) && isSolid(state, o)) || null; }
export function blockingObjectAt(state, x, y) { return state.objects.find(o => o.x === x && o.y === y && isSolid(state, o)) || null; }
// Is anyone or anything (other than a chest or a mark on the ground) on this square?
export function occupied(state, x, y) { return !!(heroAt(state, x, y) || foeAt(state, x, y) || blockingObjectAt(state, x, y)); }
// The squares a hero can stand on next to a thing (for the gold finish squares around a map, a boat, a nest).
export function standSquares(state, x, y) { return sides(x, y).filter(([a, b]) => canEnterTerrain(state, a, b, { kind: 'hero' })); }

// Can a walker of kind ('hero' with hero ref, or 'foe' with foe ref) stand on this tile?
export function canEnterTerrain(state, x, y, who) {
  const t = terrainAt(state, x, y);
  if (!t || BLOCKING.has(t)) return false;
  if (blockingObjectAt(state, x, y)) return false;
  if (who && who.kind === 'foe' && state.objects.some(o => !o.gone && o.foeBlock && o.x === x && o.y === y)) return false;
  if (t === 'water') {
    if (who && who.kind === 'hero') return !!who.swims;
    if (who && who.kind === 'foe') return !!who.swims;
    return false;
  }
  return true;
}

// BFS of reachable tiles for a hero given step budget. Bog stops movement (not for Flora). Nobody walks through a Mist
// creature or an obstacle (flying over them is Isla's Glide; Sorcha's ride jumps too). Your partner and friendly
// characters (FRIENDLY) step aside to let you by, but you never stop on their square. A wader (Callum) may cross up to `wade` water squares per move but
// never stops in water.
export function reachable(state, hero, steps) {
  const res = new Map();
  const start = key(hero.x, hero.y);
  res.set(start, { x: hero.x, y: hero.y, cost: 0, path: [] });
  const wade = hero.swims ? 0 : (hero.wade || 0);
  const seen = new Map([[start + ':0', 0]]);
  const q = [{ x: hero.x, y: hero.y, cost: 0, path: [], w: 0 }];
  const bogCost = hero.surefoot ? 1 : state.weather === 'drizzle' ? 2 : 1;
  while (q.length) {
    const cur = q.shift();
    const curT = terrainAt(state, cur.x, cur.y);
    if (cur.cost > 0 && curT === 'bog' && !hero.surefoot) continue; // bog stops you
    for (const d of ORTHO) {
      const nx = cur.x + DIRS[d][0], ny = cur.y + DIRS[d][1];
      if (!inBounds(nx, ny)) continue;
      let w = cur.w;
      let pass = false; // a friendly character is standing here: walk past, don't stop
      if (!canEnterTerrain(state, nx, ny, hero)) {
        const t0 = terrainAt(state, nx, ny), solids = state.objects.filter(o => o.x === nx && o.y === ny && isSolid(state, o));
        if (solids.length && solids.every(o => FRIENDLY.has(o.type)) && t0 && !BLOCKING.has(t0) && (t0 !== 'water' || hero.swims)) pass = true;
        else if (wade && terrainAt(state, nx, ny) === 'water' && !blockingObjectAt(state, nx, ny) && w < wade) w++;
        else continue;
      }
      if (foeAt(state, nx, ny)) continue;
      const t = terrainAt(state, nx, ny);
      const c = cur.cost + (t === 'bog' ? bogCost : 1);
      if (c > steps) continue;
      const k = key(nx, ny);
      const sk = k + ':' + w;
      if (seen.has(sk) && seen.get(sk) <= c) continue;
      seen.set(sk, c);
      const node = { x: nx, y: ny, cost: c, path: cur.path.concat([[nx, ny]]), w };
      if (w === cur.w && !pass) { // a square you can stand on (not mid-wade, not a friend's square)
        const prev = res.get(k);
        if (!prev || prev.cost > c) res.set(k, { x: nx, y: ny, cost: c, path: node.path });
      }
      q.push(node);
    }
  }
  // the partner can step aside to let you by, but you can't stop on their square
  for (const h of state.heroes) if (h !== hero) res.delete(key(h.x, h.y));
  return res;
}

// Shortest path distance map from a set of goal tiles, for foes/AI. passFn(x,y) -> bool.
export function distanceField(goals, passFn) {
  const d = new Array(COLS * ROWS).fill(Infinity);
  const q = [];
  for (const [x, y] of goals) { d[key(x, y)] = 0; q.push([x, y]); }
  while (q.length) {
    const [x, y] = q.shift();
    const base = d[key(x, y)];
    for (const dd of ORTHO) {
      const nx = x + DIRS[dd][0], ny = y + DIRS[dd][1];
      if (!inBounds(nx, ny)) continue;
      const k = key(nx, ny);
      if (d[k] <= base + 1) continue;
      if (!passFn(nx, ny)) continue;
      d[k] = base + 1;
      q.push([nx, ny]);
    }
  }
  return d;
}

// Tiles in a straight line from (x,y) in dir, up to len, stopping before blocking terrain.
export function lineTiles(state, x, y, dir, len, stopAtWalls = true) {
  const out = [];
  const [dx, dy] = DIRS[dir];
  for (let i = 1; i <= len; i++) {
    const nx = x + dx * i, ny = y + dy * i;
    if (!inBounds(nx, ny)) break;
    const t = terrainAt(state, nx, ny);
    if (stopAtWalls && BLOCKING.has(t)) break;
    out.push([nx, ny]);
  }
  return out;
}

// Compass direction word from a to b using real-world-ish bearings (for travel and quests).
export function compassBetween(ax, ay, bx, by, allowDiagonal = true) {
  const dx = bx - ax, dy = by - ay;
  const ang = Math.atan2(dy, dx) * 180 / Math.PI; // 0 = east, 90 = north
  const sectors = allowDiagonal
    ? [['E', 0], ['NE', 45], ['N', 90], ['NW', 135], ['W', 180], ['SW', -135], ['S', -90], ['SE', -45], ['W', -180]]
    : [['E', 0], ['N', 90], ['W', 180], ['S', -90], ['W', -180]];
  let best = null, bestD = 1e9;
  for (const [n, a] of sectors) { const dd = Math.abs(ang - a); if (dd < bestD) { bestD = dd; best = n; } }
  return best;
}
