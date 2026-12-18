// render.js — bright daylight garden you can read at a glance: one large
// thief, labelled cover, cones that redden with belief, a closing hedge gap.
import { COLS, ROWS, ESTATES, TOTAL_GARDENS, TOTAL_WARDENS, TOTAL_MEDALS } from "./levels.js";
import { beliefState } from "./wardens.js";
import { pricedChoices, TOOLS } from "./tools.js";

export const TILE = 56, SCENE_Y = 86;
const px = x => 8 + x * TILE, py = y => SCENE_Y + y * TILE;
function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
function text(c, s, x, y, size, color, align = "left", weight = 800) {
  c.font = weight + " " + size + "px 'Noto Sans', Arial, sans-serif";
  c.fillStyle = color; c.textAlign = align; c.textBaseline = "middle";
  c.fillText(s, x, y);
}
export function drawGame(c, s) {
  const g = s.garden, dusk = s.dusk;
  c.fillStyle = dusk ? "#2c3a5e" : "#f7efcf"; c.fillRect(0, 0, 1024, 640);
  drawTopBar(c, s); drawHeadline(c, s);
  // lawn
  for (let x = 0; x < COLS; x++) for (let y = 0; y < ROWS; y++) {
    c.fillStyle = dusk ? ((x + y) % 2 ? "#3d5a44" : "#456550") : ((x + y) % 2 ? "#8fce62" : "#9edb72");
    c.fillRect(px(x), py(y), TILE, TILE);
    if (g.gravel.has(x + "," + y)) {
      c.fillStyle = "#e8d9a8"; c.fillRect(px(x) + 3, py(y) + 3, TILE - 6, TILE - 6);
      c.fillStyle = "#c9b478";
      for (let i = 0; i < 7; i++) c.fillRect(px(x) + 8 + (i * 13) % 40, py(y) + 9 + (i * 17) % 38, 4, 4);
    }
    if (g.flowers.has(x + "," + y)) {
      for (let i = 0; i < 6; i++) {
        c.fillStyle = ["#ff5f8f", "#ffd23f", "#ffffff"][i % 3];
        c.beginPath(); c.arc(px(x) + 12 + (i * 15) % 36, py(y) + 13 + (i * 19) % 34, 5, 0, 7); c.fill();
      }
    }
  }
  drawRoute(c, s); drawFountain(c, s); drawExit(c, s);
  for (const coin of g.coins) if (!coin.taken) {
    c.fillStyle = "#ffcf2e"; c.strokeStyle = "#a86e00"; c.lineWidth = 3;
    c.beginPath(); c.arc(px(coin.x) + 28, py(coin.y) + 28, 15, 0, 7); c.fill(); c.stroke();
    text(c, "$", px(coin.x) + 28, py(coin.y) + 29, 19, "#7a4d00", "center");
  }
  for (const k of g.hedges) if (!s.cut.has(k)) { const [x, y] = k.split(",").map(Number); hedge(c, px(x), py(y), dusk); }
  for (const k of g.topiary) { const [x, y] = k.split(",").map(Number); topiary(c, px(x), py(y)); }
  for (const h of g.hinges) drawHinge(c, s, h);
  for (const w of s.wardens) drawCone(c, w);
  if (s.scarecrow && s.time < s.scarecrow.until) scarecrow(c, px(s.scarecrow.x) + 28, py(s.scarecrow.y) + 30);
  for (const w of s.wardens) drawWarden(c, w);
  drawThief(c, s);
  drawLabels(c, s); drawPriced(c, s); drawFooter(c, s);
  if (s.toast) {
    rr(c, 252, 492, 520, 34, 17); c.fillStyle = "rgba(20,40,24,.92)"; c.fill();
    text(c, s.toast, 512, 510, 19, "#ffe9a8", "center");
  }
}
function hedge(c, x, y, dusk) {
  rr(c, x + 2, y + 2, TILE - 4, TILE - 4, 14);
  c.fillStyle = dusk ? "#1e4630" : "#22703c"; c.fill();
  c.fillStyle = dusk ? "#2c5f42" : "#2f9e57";
  for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(x + 13 + (i * 17) % 34, y + 13 + (i * 23) % 32, 7, 0, 7); c.fill(); }
}
function topiary(c, x, y) {
  c.fillStyle = "#1d6b38"; c.beginPath(); c.ellipse(x + 28, y + 34, 24, 18, 0, 0, 7); c.fill();
  c.beginPath(); c.arc(x + 44, y + 20, 13, 0, 7); c.fill();
  c.fillStyle = "#2f9e57"; c.beginPath(); c.arc(x + 40, y + 16, 6, 0, 7); c.fill();
  c.fillStyle = "#123d22"; c.beginPath(); c.arc(x + 48, y + 19, 2.6, 0, 7); c.fill();
}
function drawHinge(c, s, h) {
  // The arm swings through the last 1.2s before the turn: gap visibly closing.
  const turned = (s.turned + h.phase) % 2 === 1;
  const swing = s.turnIn < 4 ? (4 - s.turnIn) / 4 : 0;
  const base = turned ? Math.PI / 2 : 0, next = turned ? 0 : Math.PI / 2;
  const ang = base + (next - base) * swing * swing;
  const cx = px(h.x) + 28, cy = py(h.y) + 28;
  c.strokeStyle = "rgba(255,90,40,.85)"; c.lineWidth = 5; c.setLineDash([9, 7]);
  c.beginPath(); c.arc(cx, cy, TILE * 2.1, Math.min(base, next), Math.max(base, next)); c.stroke(); c.setLineDash([]);
  for (let i = 1; i <= h.arm; i++) {
    const hx = cx + Math.cos(ang) * TILE * i - 28, hy = cy + Math.sin(ang) * TILE * i - 28;
    hedge(c, hx, hy, s.dusk);
  }
  c.strokeStyle = "#c9971c"; c.lineWidth = 7;
  c.beginPath(); c.moveTo(cx, cy);
  c.lineTo(cx + Math.cos(ang) * TILE * (h.arm + 0.6), cy + Math.sin(ang) * TILE * (h.arm + 0.6)); c.stroke();
  c.fillStyle = "#c9971c"; c.strokeStyle = "#6e4d00"; c.lineWidth = 3;
  c.beginPath(); c.arc(cx, cy, 13, 0, 7); c.fill(); c.stroke();
  text(c, "H", cx, cy + 1, 16, "#4a3200", "center");
  const gx = cx + Math.cos(ang) * TILE * (h.arm + 1), gy = cy + Math.sin(ang) * TILE * (h.arm + 1);
  pill(c, "GAP", gx, gy - 6, 15, "#c22e1c");
}
function drawCone(c, w) {
  const cx = px(w.x) + 28, cy = py(w.y) + 28, r = w.sight * TILE * 0.74;
  const hot = w.belief >= 60, warm = w.belief >= 30;
  c.fillStyle = hot ? "rgba(255,60,40,.30)" : warm ? "rgba(255,150,30,.28)" : "rgba(255,225,90,.26)";
  c.beginPath(); c.moveTo(cx, cy);
  c.arc(cx, cy, r, w.dir - 0.66, w.dir + 0.66); c.closePath(); c.fill();
  c.strokeStyle = hot ? "rgba(200,30,10,.7)" : "rgba(180,130,0,.55)"; c.lineWidth = 2; c.stroke();
}
function person(c, cx, cy, coat, hat, sack) {
  c.fillStyle = "rgba(0,0,0,.25)"; c.beginPath(); c.ellipse(cx, cy + 24, 17, 6, 0, 0, 7); c.fill();
  c.fillStyle = "#26324a"; c.fillRect(cx - 11, cy + 8, 9, 17); c.fillRect(cx + 3, cy + 8, 9, 17);
  rr(c, cx - 15, cy - 14, 30, 27, 9); c.fillStyle = coat; c.fill();
  c.fillStyle = "#f2c49b"; c.beginPath(); c.arc(cx, cy - 23, 11, 0, 7); c.fill();
  c.fillStyle = hat; c.fillRect(cx - 15, cy - 31, 30, 6);
  rr(c, cx - 10, cy - 42, 20, 13, 4); c.fill();
  if (sack) {
    c.fillStyle = "#8a5a2b"; c.beginPath(); c.ellipse(cx + 20, cy - 2, 13, 16, 0.4, 0, 7); c.fill();
    text(c, "$", cx + 20, cy - 1, 16, "#ffe9a8", "center");
  }
}
function drawWarden(c, w) {
  const cx = px(w.x) + 28, cy = py(w.y) + 30;
  person(c, cx, cy, "#2456a6", "#173d6e", false);
  const st = beliefState(w.belief);
  const label = w.name + " " + Math.round(w.belief) + "% " + st;
  c.font = "800 15px 'Noto Sans', Arial"; const tw = c.measureText(label).width + 16;
  rr(c, cx - tw / 2, cy - 72, tw, 24, 12);
  c.fillStyle = w.belief >= 60 ? "#c22e1c" : w.belief >= 30 ? "#e07b12" : "rgba(18,48,28,.92)"; c.fill();
  text(c, label, cx, cy - 59, 15, "#ffffff", "center");
  if (w.belief >= 30) pill(c, "believes " + w.believes + " · forgets " + w.forget.toFixed(1) + "s", cx, cy + 42, 13, "#173d22");
}
function drawThief(c, s) {
  const cx = px(s.thief.x) + 28, cy = py(s.thief.y) + 30;
  c.strokeStyle = "#ffffff"; c.lineWidth = 4; c.setLineDash([7, 6]);
  c.beginPath(); c.arc(cx, cy, 34, 0, 7); c.stroke(); c.setLineDash([]);
  person(c, cx, cy, "#d92b2b", "#7c1414", s.carried > 0);
  pill(c, "YOU · $" + s.carried, cx, cy - 58, 16, "#7c1414");
}
function scarecrow(c, cx, cy) {
  c.strokeStyle = "#6e4d00"; c.lineWidth = 6;
  c.beginPath(); c.moveTo(cx, cy - 26); c.lineTo(cx, cy + 24);
  c.moveTo(cx - 22, cy - 12); c.lineTo(cx + 22, cy - 12); c.stroke();
  c.fillStyle = "#e8c85a"; c.beginPath(); c.arc(cx, cy - 32, 11, 0, 7); c.fill();
  text(c, "DECOY", cx, cy + 36, 14, "#173d22", "center");
}
function drawRoute(c, s) {
  c.fillStyle = "rgba(255,255,255,.9)";
  for (let x = s.thief.x + 1; x < s.garden.exit.x; x += 1) {
    c.beginPath(); c.arc(px(x) + 28, py(s.garden.exit.y) + 28, 4, 0, 7); c.fill();
  }
}
function drawFountain(c, s) {
  const cx = px(s.garden.fountain.x) + 28, cy = py(s.garden.fountain.y) + 28;
  c.fillStyle = "#b9c4cc"; c.beginPath(); c.ellipse(cx, cy + 8, 26, 15, 0, 0, 7); c.fill();
  c.fillStyle = "#3fa7e0"; c.beginPath(); c.ellipse(cx, cy + 5, 21, 11, 0, 0, 7); c.fill();
  c.strokeStyle = "#bfe6ff"; c.lineWidth = 4;
  c.beginPath(); c.moveTo(cx, cy + 4); c.quadraticCurveTo(cx - 14, cy - 26, cx - 20, cy - 4);
  c.moveTo(cx, cy + 4); c.quadraticCurveTo(cx + 14, cy - 26, cx + 20, cy - 4); c.stroke();
  pill(c, "FOUNTAIN BANK", cx, cy - 34, 13, "#0d4a6e");
}
function drawExit(c, s) {
  const x = px(s.garden.exit.x), y = py(s.garden.exit.y);
  c.fillStyle = "#5a3a1a"; c.fillRect(x + 6, y - 6, 8, 68); c.fillRect(x + 42, y - 6, 8, 68);
  c.fillStyle = "#ffd23f"; c.fillRect(x + 2, y - 16, 52, 20);
  text(c, "EXIT", x + 28, y - 5, 16, "#4a3200", "center");
  pill(c, "EXIT OPEN →", x - 42, y + 66, 14, "#173d22");
}
function pill(c, label, x, y, size, fg) {
  c.font = "800 " + size + "px 'Noto Sans', Arial";
  const w = c.measureText(label).width + 18;
  rr(c, x - w / 2, y - size * 0.78, w, size * 1.56, size * 0.78);
  c.fillStyle = "rgba(255,250,230,.94)"; c.fill();
  text(c, label, x, y + 1, size, fg, "center");
}
function drawLabels(c, s) {
  pill(c, "gravel = 2 moves + LOUD", 150, SCENE_Y + 18, 15, "#6e5510");
  pill(c, "flowerbed = cover, belief halves", 372, SCENE_Y + 18, 15, "#8c1d4d");
  pill(c, "topiary = cover", 104, SCENE_Y + 428, 14, "#173d22");
}
function drawTopBar(c, s) {
  c.fillStyle = "#173d22"; c.fillRect(0, 0, 1024, 52);
  text(c, "HEDGEWICK", 16, 27, 30, "#ffd23f");
  text(c, "Garden " + s.garden.night + "/48 · " + ESTATES[s.garden.estate], 218, 27, 18, "#ffffff");
  rr(c, 566, 6, 218, 40, 10); c.fillStyle = s.turnIn < 3.5 ? "#c22e1c" : "#2456a6"; c.fill();
  text(c, "GAP CLOSES " + s.turnIn.toFixed(1) + "s", 675, 27, 23, "#ffffff", "center");
  text(c, "ALARM " + Math.round(s.alarm) + "%" + (s.alarmFalling ? " ↓" : " ↑"), 806, 27, 21,
    s.alarm >= 60 ? "#ff8a75" : "#a8e6a1");
  text(c, "$" + (s.banked + s.carried), 1008, 27, 24, "#ffd23f", "right");
}
function drawHeadline(c, s) {
  c.fillStyle = "#fff3cf"; c.fillRect(0, 52, 1024, 34);
  text(c, "Slip the closing hedge gap carrying $" + s.carried +
    " — caught by " + s.boss + ", lose all $" + s.carried, 512, 70, 21, "#7c1414", "center");
}
function drawPriced(c, s) {
  c.fillStyle = "#173d22"; c.fillRect(0, 534, 1024, 66);
  pricedChoices(s).forEach((ch, i) => {
    const x = 12 + i * 338;
    rr(c, x, 542, 326, 50, 10); c.fillStyle = i === 2 ? "#7c2d12" : "#245c36"; c.fill();
    text(c, ch.key + "  " + ch.label, x + 16, 560, 22, "#ffd23f");
    text(c, ch.note, x + 16, 582, 15, "#ffffff");
  });
}
function drawFooter(c, s) {
  c.fillStyle = "#0f2c18"; c.fillRect(0, 600, 1024, 40);
  text(c, TOTAL_GARDENS + " gardens · " + TOTAL_WARDENS.toLocaleString() + " wardens · 6 tools · " +
    TOTAL_MEDALS.toLocaleString() + " medals · bot-proven " + TOTAL_GARDENS + "/" + TOTAL_GARDENS +
    " · Q shears $25 · E oil · F scarecrow", 512, 621, 16, "#d8f3c8", "center");
}
export function drawAtlas(c, s) {
  c.fillStyle = "#173d22"; c.fillRect(0, 0, 1024, 640);
  text(c, "THE ESTATE ATLAS — every garden the hedges guard", 512, 42, 30, "#ffd23f", "center");
  text(c, TOTAL_GARDENS + " GARDENS · " + TOTAL_WARDENS.toLocaleString() + " WARDENS · " +
    TOTAL_MEDALS.toLocaleString() + " MEDALS", 512, 92, 34, "#ffffff", "center");
  ESTATES.forEach((name, i) => {
    const x = 32 + (i % 4) * 248, y = 128 + Math.floor(i / 4) * 128;
    rr(c, x, y, 232, 112, 14); c.fillStyle = i === s.garden.estate ? "#2f7a44" : "#245c36"; c.fill();
    text(c, (i + 1) + ". " + name, x + 116, y + 24, 17, "#ffd23f", "center");
    for (let n = 0; n < 48; n++) {
      c.fillStyle = n < (i === s.garden.estate ? s.garden.night : 20) ? "#ffd23f" : "rgba(255,255,255,.35)";
      c.beginPath(); c.arc(x + 24 + (n % 12) * 17, y + 44 + Math.floor(n / 12) * 13, 5, 0, 7); c.fill();
    }
    text(c, "48 gardens · 192 wardens", x + 116, y + 100, 14, "#d8f3c8", "center");
  });
  text(c, "medals: UNSEEN peak <60% · SILENT no loud gravel · UNDER PAR 90s", 512, 540, 18, "#ffffff", "center");
  text(c, "saves: 1) 61% $4,320 · 2) 38% $2,010 · 3) 12% $640", 512, 566, 17, "#d8f3c8", "center");
  text(c, "tools: " + TOOLS.map(t => t.key + " " + t.name + " $" + t.price).join(" · "), 512, 592, 16, "#a8e6a1", "center");
  text(c, "Tab back to the garden · Enter next garden · R replay unseen", 512, 616, 16, "#d8f3c8", "center");
}
export function drawTitle(c, s) {
  const grad = c.createLinearGradient(0, 0, 0, 640);
  grad.addColorStop(0, "#8fd0ff"); grad.addColorStop(0.55, "#cdeeb0"); grad.addColorStop(1, "#5da84e");
  c.fillStyle = grad; c.fillRect(0, 0, 1024, 640);
  for (let i = 0; i < 9; i++) hedge(c, 30 + i * 112, 470 + (i % 2) * 46, false);
  person(c, 512, 392, "#d92b2b", "#7c1414", true);
  text(c, "HEDGEWICK", 512, 108, 92, "#173d22", "center", 900);
  text(c, "the maze turns every 12 seconds", 512, 172, 32, "#245c36", "center");
  text(c, "slip the closing gap carrying $360 — caught, lose it all", 512, 216, 25, "#7c1414", "center");
  const rows = ["▶ CONTINUE — Garden " + s.garden.night + "/48, " + ESTATES[s.garden.estate] + ", $4,320, 61%",
    "NEW THIEF — 576 gardens, 2,304 wardens", "ESTATE ATLAS — 1,728 medals", "HOW TO PLAY — WASD move · Shift sneak · Q shears"];
  rows.forEach((r, i) => {
    rr(c, 262, 252 + i * 44, 500, 36, 10);
    c.fillStyle = i === 0 ? "#173d22" : "rgba(255,255,255,.82)"; c.fill();
    text(c, r, 512, 271 + i * 44, 18, i === 0 ? "#ffd23f" : "#173d22", "center");
  });
  text(c, "saves  1) 61% $4,320 · 2) 38% $2,010 · 3) 12% $640", 512, 618, 18, "#173d22", "center");
}
