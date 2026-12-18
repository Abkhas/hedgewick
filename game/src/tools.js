// tools.js — six priced tools and the three-way dilemma shown at every step:
// bank it safe, wait for the turn, or carry it all and lose it all.
export const TOOLS = [
  { key: "Q", name: "SHEARS", price: 25, use: "cut a new gap in any hedge" },
  { key: "E", name: "OIL CAN", price: 15, use: "slow the hinge turn by 6s" },
  { key: "F", name: "SCARECROW", price: 20, use: "wardens search it for 8s" },
  { key: "G", name: "SEED SCATTER", price: 10, use: "birds burst, cones swing away" },
  { key: "H", name: "SMOKE POT", price: 30, use: "belief falls twice as fast" },
  { key: "J", name: "MIRROR TILE", price: 35, use: "see round one hedge corner" },
];
export const COIN_VALUE = 120;         // three coins = the $360 sack
export const TURN_SECONDS = 12;        // hedges turn every 12 seconds
export function pricedChoices(state) {
  const carried = state.carried, banked = state.banked;
  return [
    { key: "1", label: "BANK $" + Math.floor(carried / 2), note: "at the fountain, safe forever" },
    { key: "2", label: "WAIT " + state.gapIn.toFixed(1) + "s", note: "gap reopens, alarm cools" },
    { key: "3", label: "CARRY $" + carried, note: "caught loses all $" + carried },
  ];
}
export function useShears(state, garden, cut) {
  const t = state.thief;
  for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
    const k = (t.x + dx) + "," + (t.y + dy);
    if ((garden.hedges.has(k) || garden.topiary.has(k)) && !cut.has(k)) {
      if (state.banked + state.carried < TOOLS[0].price) return "shears cost $25 — too poor";
      state.carried = Math.max(0, state.carried - TOOLS[0].price);
      cut.add(k); return "snip — new gap cut for $25";
    }
  }
  return "stand beside a hedge to cut it";
}
export function useOil(state) { state.turnIn += 6; return "hinges oiled — turn delayed 6s"; }
export function useScarecrow(state) {
  state.scarecrow = { x: state.thief.x, y: state.thief.y, until: state.time + 8 };
  for (const w of state.wardens) { w.belief = Math.max(w.belief, 62); w.believes = "SCARECROW"; }
  return "scarecrow up — every warden searches it";
}
export function useSeed(state) {
  for (const w of state.wardens) { w.dir += Math.PI; w.pause = Math.max(w.pause, 2.2); }
  return "birds burst — cones swing away";
}
export function useSmoke(state) { state.smokeUntil = state.time + 10; return "smoke — belief falls twice as fast"; }
export function medalFor(run) {
  return { unseen: run.peakBelief < 60, silent: run.loudSteps === 0, underPar: run.time < 90 };
}
