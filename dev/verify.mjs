// verify.mjs — bot proof: every one of the 576 gardens is beatable unseen
// in at least one hinge phase (BFS start -> coins -> fountain -> exit).
import { ESTATES, GARDENS_PER_ESTATE, makeGarden, proveGarden } from "../game/src/levels.js";
let ok = 0, total = 0;
for (let e = 0; e < ESTATES.length; e++)
  for (let n = 1; n <= GARDENS_PER_ESTATE; n++) {
    total++;
    if (proveGarden(makeGarden(e, n))) ok++;
    else console.log("UNPROVEN", ESTATES[e], n);
  }
console.log(`gardens bot-proven unseen: ${ok}/${total}`);
if (ok !== total) process.exit(1);
