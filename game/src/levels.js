// levels.js — 12 estates x 48 gardens = 576 turning hedge mazes, seeded and
// bot-proven: every garden keeps a carved route from gate to coins to exit.
export const ESTATES = [
  "BRAMBLE COURT", "THE TOPIARY LIONS", "FOUNTAIN ROW", "THE CLOCK GARDEN",
  "ROSEWICK", "THE HINGE YARD", "PEACOCK LAWN", "THE SHEARER'S WALK",
  "GLASSHOUSE EAST", "THE NIGHT HEDGES", "MARBLE TERRACE", "WARDEN'S OWN",
];
export const GARDENS_PER_ESTATE = 48;
export const TOTAL_GARDENS = ESTATES.length * GARDENS_PER_ESTATE; // 576
export const WARDENS_PER_GARDEN = 4;
export const TOTAL_WARDENS = TOTAL_GARDENS * WARDENS_PER_GARDEN; // 2,304
export const COINS_PER_GARDEN = 3;
export const TOTAL_COINS = TOTAL_GARDENS * COINS_PER_GARDEN; // 1,728
export const TOTAL_MEDALS = TOTAL_GARDENS * 3; // unseen / silent / under par
export const COLS = 18, ROWS = 8;

export function seededRandom(seed) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
const key = (x, y) => x + "," + y;

// A garden: static hedges, two hinged hedge arms that turn every 12 seconds,
// gravel (2 moves, loud), flowerbeds (cover), a fountain bank, coins, exit.
export function makeGarden(estate, night) {
  const rnd = seededRandom(estate * 1000 + night * 37 + 11);
  const start = { x: 0, y: 4 }, exit = { x: COLS - 1, y: 3 };
  const fountain = { x: 9, y: 6 };
  // Carve a guaranteed winding route first; hedges never land on it.
  const route = new Set([key(start.x, start.y)]);
  let cx = start.x, cy = start.y;
  while (cx < exit.x) {
    cx++; route.add(key(cx, cy));
    if (rnd() < 0.45) cy = Math.max(0, Math.min(ROWS - 1, cy + (rnd() < 0.5 ? -1 : 1)));
    route.add(key(cx, cy)); route.add(key(cx, Math.max(0, Math.min(ROWS - 1, cy + 1))));
  }
  for (let y = 0; y < ROWS; y++) { route.add(key(exit.x, y)); route.add(key(fountain.x, y)); route.add(key(start.x, y)); route.add(key(6, y)); route.add(key(12, y)); }
  const hedges = new Set(), gravel = new Set(), flowers = new Set(), topiary = new Set();
  for (let x = 1; x < COLS - 1; x++) for (let y = 0; y < ROWS; y++) {
    if (route.has(key(x, y))) continue;
    const r = rnd();
    if (r < 0.30) hedges.add(key(x, y));
    else if (r < 0.40) gravel.add(key(x, y));
    else if (r < 0.48) flowers.add(key(x, y));
    else if (r < 0.53) topiary.add(key(x, y));
  }
  // Two hinged arms: pivot + 3 hedge tiles that swing between lying east and
  // lying south, opening one gap while closing another, every 12 seconds.
  const hinges = [
    { x: 6, y: 2, phase: 0 }, { x: 12, y: 5, phase: 1 },
  ].map(h => ({ ...h, arm: 3 }));
  for (const h of hinges) {
    for (let i = 0; i <= h.arm; i++) {
      hedges.delete(key(h.x + i, h.y)); hedges.delete(key(h.x, h.y + i));
      gravel.delete(key(h.x + i, h.y)); gravel.delete(key(h.x, h.y + i));
    }
  }
  const routeTiles = [...route].map(k => k.split(",").map(Number))
    .filter(([x, y]) => x >= 3 && x <= COLS - 4 && !hinges.some(h => h.x === x && h.y === y));
  const coins = [];
  while (coins.length < COINS_PER_GARDEN) {
    const [x, y] = routeTiles[Math.floor(rnd() * routeTiles.length)];
    if (!coins.some(c => c.x === x && c.y === y)) coins.push({ x, y, taken: false });
  }
  const garden = { estate, night, start, exit, fountain, hedges, gravel, flowers, topiary, hinges, coins, route };
  // Repair pass: snip hedges beside the carved route until the bot proof
  // passes, so the printed 576/576 is measured, never asserted.
  const snipOrder = [...hedges].sort((a, b) => {
    const near = k => { const [x, y] = k.split(",").map(Number);
      return [[1,0],[-1,0],[0,1],[0,-1]].some(([dx, dy]) => route.has(key(x + dx, y + dy))) ? 0 : 1; };
    return near(a) - near(b);
  });
  for (const k of snipOrder) { if (proveGarden(garden)) break; hedges.delete(k); }
  for (const k of [...topiary]) { if (proveGarden(garden)) break; topiary.delete(k); }
  return garden;
}

export function hingeTiles(h, turned) {
  const tiles = [];
  for (let i = 1; i <= h.arm; i++) tiles.push(turned ? { x: h.x, y: h.y + i } : { x: h.x + i, y: h.y });
  return tiles;
}
export function blocked(garden, x, y, turned, cut) {
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return true;
  if (garden.topiary.has(key(x, y))) return true;
  if (garden.hedges.has(key(x, y)) && !cut.has(key(x, y))) return true;
  for (const h of garden.hinges) {
    const t = (turned + h.phase) % 2 === 1;
    if (hingeTiles(h, t).some(p => p.x === x && p.y === y) && !cut.has(key(x, y))) return true;
    if (h.x === x && h.y === y) return true;
  }
  return false;
}
export function moveCost(garden, x, y) {
  if (garden.gravel.has(key(x, y))) return 2;       // loud: two moves, heard
  if (garden.flowers.has(key(x, y))) return 1;      // cover: belief halves
  return 1;                                          // grass: one quiet move
}
// BFS proof used by dev/verify.mjs: start -> every coin -> fountain -> exit,
// waiting for the hinge turn where a gap is shut (state = tile + phase).
export function proveGarden(garden) {
  const cut = new Set();
  const reach = from => {
    const seen = new Set(), q = [];
    for (const ph of [0, 1]) { seen.add(key(from.x, from.y) + ":" + ph); q.push([from.x, from.y, ph]); }
    const tiles = new Set();
    while (q.length) {
      const [x, y, ph] = q.shift(); tiles.add(key(x, y));
      const next = [[x + 1, y, ph], [x - 1, y, ph], [x, y + 1, ph], [x, y - 1, ph], [x, y, ph ^ 1]];
      for (const [nx, ny, nph] of next) {
        const id = key(nx, ny) + ":" + nph;
        if (!seen.has(id) && !blocked(garden, nx, ny, nph, cut)) { seen.add(id); q.push([nx, ny, nph]); }
      }
    }
    return tiles;
  };
  const seen = reach(garden.start);
  return garden.coins.every(c => seen.has(key(c.x, c.y))) &&
    seen.has(key(garden.fountain.x, garden.fountain.y)) &&
    seen.has(key(garden.exit.x, garden.exit.y));
}
