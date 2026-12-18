// main.js — Hedgewick engine: step-priced movement, turning hedges, belief
// that recovers, a bank-or-carry sack, and medals for unseen runs.
import { makeGarden, blocked, moveCost } from "./levels.js";
import { makeWardens, stepWarden, seesThief, updateBelief } from "./wardens.js";
import { COIN_VALUE, TURN_SECONDS, useShears, useOil, useScarecrow, useSeed, useSmoke, medalFor } from "./tools.js";
import { drawGame, drawAtlas, drawTitle } from "./render.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const params = new URLSearchParams(location.search);
let audio = null;
function footstep(pan, loud) { // footsteps pan by the nearest warden's side
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(), g = audio.createGain(), p = audio.createStereoPanner();
    o.frequency.value = loud ? 140 : 220; p.pan.value = Math.max(-1, Math.min(1, pan));
    g.gain.setValueAtTime(0.05, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.12);
    o.connect(g).connect(p).connect(audio.destination); o.start(); o.stop(audio.currentTime + 0.13);
  } catch (e) { /* silent where audio is blocked */ }
}
export function newRun(estate, night) {
  const garden = makeGarden(estate, night);
  return { garden, wardens: makeWardens(estate, night), cut: new Set(),
    thief: { x: garden.start.x, y: garden.start.y, sneaking: false, loud: 0 },
    carried: 0, banked: 180, alarm: 0, alarmFalling: true, turnIn: TURN_SECONDS,
    turned: 0, time: 0, toast: "", toastUntil: 0, screen: "game", dusk: false,
    scarecrow: null, smokeUntil: 0, peakBelief: 0, loudSteps: 0, caught: 0,
    boss: "BRAM", get gapIn() { return this.turnIn; } };
}
let s = newRun(5, 23);
function say(msg) { s.toast = msg; s.toastUntil = s.time + 3.2; }
function collect() {
  for (const coin of s.garden.coins) {
    if (!coin.taken && coin.x === s.thief.x && coin.y === s.thief.y) {
      coin.taken = true; s.carried += COIN_VALUE;
      say("coin banked in the sack: carrying $" + s.carried + " — caught loses it all");
    }
  }
  if (s.thief.x === s.garden.exit.x && s.thief.y === s.garden.exit.y) {
    const m = medalFor(s);
    say("out unseen with $" + s.carried + " · medals " +
      [m.unseen && "UNSEEN", m.silent && "SILENT", m.underPar && "UNDER PAR"].filter(Boolean).join(" + ") +
      " · Enter next garden");
    s.banked += s.carried; s.carried = 0; s.screen = "won";
  }
}
function move(dx, dy) {
  if (s.screen === "title" || s.screen === "atlas") return;
  const nx = s.thief.x + dx, ny = s.thief.y + dy;
  if (blocked(s.garden, nx, ny, s.turned, s.cut)) { say("hedge — Q shears cut a gap for $25"); return; }
  const cost = moveCost(s.garden, nx, ny);
  s.thief.x = nx; s.thief.y = ny;
  s.thief.loud = cost > 1 ? 1.6 : 0;
  if (cost > 1) { s.loudSteps++; say("gravel: 2 moves and LOUD — wardens turn"); }
  const near = s.wardens.reduce((a, w) => Math.hypot(w.x - nx, w.y - ny) < Math.hypot(a.x - nx, a.y - ny) ? w : a);
  footstep((near.x - nx) / 6, cost > 1);
  advance(cost * 0.55); collect();
}
function advance(dt) {
  s.time += dt; s.turnIn -= dt;
  if (s.turnIn <= 0) { s.turnIn = TURN_SECONDS; s.turned ^= 1; say("the hedges TURN — one gap opens, one closes"); }
  if (s.thief.loud > 0) s.thief.loud -= dt;
  let alarm = 0;
  for (const w of s.wardens) {
    stepWarden(w, dt, s.garden, s.turned, s.cut, blocked);
    const seen = seesThief(w, s.thief, s.garden, s.turned, s.cut, blocked);
    const before = w.belief;
    updateBelief(w, seen, dt * (s.time < s.smokeUntil && seen === 0 ? 2 : 1), s.thief, s.garden);
    if (before > 70 && w.belief < before - 8 && seen === 0) say("near miss — " + w.name + " lost you, alarm falling");
    alarm = Math.max(alarm, w.belief);
    s.peakBelief = Math.max(s.peakBelief, w.belief);
    if (w.belief >= 100 || Math.hypot(w.x - s.thief.x, w.y - s.thief.y) < 0.7) {
      say("caught by " + w.name + " — the $" + s.carried + " sack is gone, banked $" + s.banked + " is safe");
      s.carried = 0; s.caught++; s.thief.x = s.garden.start.x; s.thief.y = s.garden.start.y;
      for (const o of s.wardens) o.belief = Math.min(o.belief, 40);
    }
  }
  s.alarmFalling = alarm < s.alarm; s.alarm = alarm;
  if (s.toast && s.time > s.toastUntil) s.toast = "";
}
addEventListener("keydown", e => {
  const k = e.key.toLowerCase();
  s.thief.sneaking = e.shiftKey;
  if (k === "tab") { e.preventDefault(); s.screen = s.screen === "atlas" ? "game" : "atlas"; return; }
  if (s.screen === "title") { s.screen = "game"; return; }
  if (k === "arrowup" || k === "w") move(0, -1);
  else if (k === "arrowdown" || k === "s") move(0, 1);
  else if (k === "arrowleft" || k === "a") move(-1, 0);
  else if (k === "arrowright" || k === "d") move(1, 0);
  else if (k === " " || k === "2") { advance(1); say("waited — alarm cools, gap timer runs"); }
  else if (k === "1" || k === "b") {
    if (Math.abs(s.thief.x - s.garden.fountain.x) + Math.abs(s.thief.y - s.garden.fountain.y) <= 1) {
      const half = Math.floor(s.carried / 2); s.banked += half; s.carried -= half;
      say("banked $" + half + " at the fountain — safe whatever happens");
    } else say("bank at the fountain, centre-south");
  }
  else if (k === "3") say("carrying $" + s.carried + " — caught loses every cent of it");
  else if (k === "q") say(useShears(s, s.garden, s.cut));
  else if (k === "e") say(useOil(s));
  else if (k === "f") say(useScarecrow(s));
  else if (k === "g") say(useSeed(s));
  else if (k === "h") say(useSmoke(s));
  else if (k === "r") { const e2 = s.garden.estate, n = s.garden.night; s = newRun(e2, n); }
  else if (k === "enter") {
    let { estate, night } = s.garden; night++;
    if (night > 48) { night = 1; estate = (estate + 1) % 12; }
    const banked = s.banked; s = newRun(estate, night); s.banked = banked;
  }
});
canvas.addEventListener("click", e => {
  const r = canvas.getBoundingClientRect();
  const tx = Math.floor((e.clientX - r.left) * 1024 / r.width / 56);
  const ty = Math.floor(((e.clientY - r.top) * 640 / r.height - 86) / 56);
  const dx = Math.sign(tx - s.thief.x), dy = Math.sign(ty - s.thief.y);
  if (Math.abs(tx - s.thief.x) > Math.abs(ty - s.thief.y)) move(dx, 0); else move(0, dy);
});
// Screenshot presets: real states of this same engine, frozen mid-decision.
function preset(shot) {
  if (shot === "cover") {
    s = newRun(5, 23); s.carried = 360; s.banked = 180; s.turnIn = 2.4;
    s.thief.x = 8; s.thief.y = 3; s.garden.coins.forEach(c => c.taken = true);
    const [bram, vera, otto, mira] = s.wardens;
    Object.assign(bram, { name: "BRAM", forget: 3.6, x: 11, y: 1, dir: 2.5, belief: 76, believes: "EAST" });
    Object.assign(vera, { name: "HENK", forget: 5.4, x: 14, y: 6, dir: -2.2, belief: 34, believes: "WEST" });
    Object.assign(otto, { name: "MIRA", forget: 3.2, x: 4, y: 6, dir: -0.5, belief: 12 });
    Object.assign(mira, { name: "OTTO", forget: 5.0, x: 15, y: 1, dir: 2.9, belief: 48, believes: "SOUTH" });
    s.alarm = 76; s.alarmFalling = true; s.boss = bram.name;
    say("BRAM lost you at 76% · forgets in 3.6s · slip the gap NOW");
  } else if (shot === "search") {
    s = newRun(8, 31); s.dusk = true; s.carried = 240; s.banked = 420; s.turnIn = 8.4;
    s.thief.x = 10; s.thief.y = 5; s.garden.coins[0].taken = true; s.garden.coins[1].taken = true;
    s.cut.add("11,5"); s.scarecrow = { x: 7, y: 5, until: 99 };
    const [a, b, c2, d] = s.wardens;
    Object.assign(a, { x: 13, y: 4, dir: 3.0, belief: 68, believes: "SCARECROW" });
    Object.assign(b, { x: 5, y: 2, dir: 0.4, belief: 22 });
    Object.assign(c2, { x: 15, y: 6, dir: -2.6, belief: 55, believes: "WEST" });
    Object.assign(d, { x: 3, y: 6, dir: -0.9, belief: 8 });
    s.alarm = 68; s.alarmFalling = true; s.boss = a.name;
    say("shears cut this gap for $25 · scarecrow holds the search 8s");
  } else if (shot === "atlas") { s = newRun(5, 23); s.screen = "atlas"; }
  else if (shot === "title") { s = newRun(5, 23); s.screen = "title"; }
}
const shot = params.get("shot");
if (shot) preset(shot);
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!shot && s.screen === "game") advance(dt);
  if (s.screen === "atlas") drawAtlas(ctx, s);
  else if (s.screen === "title") drawTitle(ctx, s);
  else drawGame(ctx, s);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
