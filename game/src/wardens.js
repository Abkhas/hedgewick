// wardens.js — 8 warden classes on learnable rounds, each holding a readable
// belief: CALM -> WARY -> SEARCHING -> SEEN, and forgetting on a timer.
export const WARDEN_CLASSES = [
  { name: "BRAM", role: "head gardener", speed: 0.55, sight: 4.6, forget: 3.6 },
  { name: "VERA", role: "shearer", speed: 0.70, sight: 4.0, forget: 4.2 },
  { name: "OTTO", role: "lamplighter", speed: 0.45, sight: 5.2, forget: 5.0 },
  { name: "MIRA", role: "beehive keeper", speed: 0.62, sight: 4.3, forget: 3.2 },
  { name: "CAS", role: "fountain boy", speed: 0.80, sight: 3.6, forget: 2.8 },
  { name: "LOTTIE", role: "rose pruner", speed: 0.58, sight: 4.4, forget: 4.6 },
  { name: "HENK", role: "gate warden", speed: 0.40, sight: 5.6, forget: 5.4 },
  { name: "SABLE", role: "night watch", speed: 0.66, sight: 4.8, forget: 3.9 },
];
export const BELIEF_LADDER = ["CALM", "WARY", "SEARCHING", "SEEN"];
export function beliefState(belief) {
  return belief >= 90 ? "SEEN" : belief >= 60 ? "SEARCHING" : belief >= 30 ? "WARY" : "CALM";
}
// Patrol rounds are rectangles the player can learn: each warden walks the
// four corners of his beat, pausing to look down the long side.
export function makeWardens(estate, night) {
  const beats = [
    [{x:4,y:1},{x:8,y:1},{x:8,y:3},{x:4,y:3}],
    [{x:10,y:4},{x:14,y:4},{x:14,y:6},{x:10,y:6}],
    [{x:13,y:0},{x:16,y:0},{x:16,y:2},{x:13,y:2}],
    [{x:2,y:5},{x:6,y:5},{x:6,y:7},{x:2,y:7}],
  ];
  return beats.map((beat, i) => {
    const cls = WARDEN_CLASSES[(estate + night + i * 2) % WARDEN_CLASSES.length];
    const start = beat[(night + i) % beat.length];
    return { ...cls, beat, wp: (night + i + 1) % beat.length,
      x: start.x, y: start.y, dir: 0, belief: 0, lastSeen: null, pause: 0,
      believes: "—", peak: 0 };
  });
}
export function stepWarden(w, dt, garden, turned, cut, blockedFn) {
  if (w.pause > 0) { w.pause -= dt; return; }
  const target = w.beat[w.wp];
  const dx = target.x - w.x, dy = target.y - w.y, dist = Math.hypot(dx, dy);
  if (dist < 0.05) { w.wp = (w.wp + 1) % w.beat.length; w.pause = 1.1; return; }
  const step = Math.min(dist, w.speed * dt);
  const nx = w.x + dx / dist * step, ny = w.y + dy / dist * step;
  if (!blockedFn(garden, Math.round(nx), Math.round(ny), turned, cut) ||
      Math.round(nx) === Math.round(w.x) && Math.round(ny) === Math.round(w.y)) {
    w.x = nx; w.y = ny;
  } else { w.wp = (w.wp + 1) % w.beat.length; w.pause = 0.6; }
  w.dir = Math.atan2(dy, dx);
}
// Line of sight: cone half-angle 38 degrees, hedges and topiary block it.
export function seesThief(w, thief, garden, turned, cut, blockedFn) {
  const dx = thief.x - w.x, dy = thief.y - w.y, dist = Math.hypot(dx, dy);
  if (dist > w.sight) return 0;
  let ang = Math.abs(Math.atan2(dy, dx) - w.dir);
  while (ang > Math.PI) ang = Math.abs(ang - 2 * Math.PI);
  if (dist > 0.9 && ang > 0.66) return 0;
  const steps = Math.ceil(dist * 3);
  for (let i = 1; i < steps; i++) {
    const px = Math.round(w.x + dx * i / steps), py = Math.round(w.y + dy * i / steps);
    if (blockedFn(garden, px, py, turned, cut)) return 0;
  }
  return Math.max(0.25, 1 - dist / (w.sight + 1));
}
// Belief rises in the cone (halved in flowerbed cover, doubled on loud
// gravel), then falls on the warden's own forget timer — recovery is priced
// in seconds you can read off his name plate.
export function updateBelief(w, seen, dt, thief, garden) {
  if (seen > 0) {
    let rate = 46 * seen;
    if (garden.flowers.has(thief.x + "," + thief.y)) rate *= 0.5;
    if (thief.sneaking) rate *= 0.55;
    if (thief.loud > 0) rate *= 1.8;
    w.belief = Math.min(100, w.belief + rate * dt);
    w.lastSeen = { x: thief.x, y: thief.y };
    w.believes = thief.x < w.x ? "WEST" : thief.x > w.x ? "EAST" : thief.y < w.y ? "NORTH" : "SOUTH";
  } else {
    w.belief = Math.max(0, w.belief - (100 / w.forget) * 0.55 * dt);
  }
  w.peak = Math.max(w.peak, w.belief);
  return w.belief;
}
