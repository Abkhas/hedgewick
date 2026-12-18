# HEDGEWICK

[![make.fun](https://make.fun/badge/best-stealth-game-20261216-1200.svg)](https://make.fun/c/best-stealth-game-20261216-1200)
[![rank](https://make.fun/badge/best-stealth-game-20261216-1200/Abkhas/hedgewick/rank.svg)](https://make.fun/c/best-stealth-game-20261216-1200)
[![reward](https://make.fun/badge/best-stealth-game-20261216-1200/Abkhas/hedgewick/reward.svg)](https://make.fun/c/best-stealth-game-20261216-1200)

A stealth game about a maze that will not sit still. Every **12 seconds the
hinged hedges turn**: one gap swings open while another swings shut, with a
giant **GAP CLOSES** countdown over the lawn. Slip the closing gap carrying
**$360** — caught by head gardener **BRAM**, you lose all $360. Bank half at
the fountain, wait for the turn while the alarm cools, or carry it all: the
three prices are numbered on screen at every step.

Every warden holds a readable **belief** ("BRAM 76% SEARCHING · believes EAST
· forgets 3.6s") on a CALM → WARY → SEARCHING → SEEN ladder, and the alarm
falls while you break contact — a near miss is a recovery, not a restart.
Grass costs 1 quiet move, gravel costs 2 loud ones, flowerbeds halve belief.
Footsteps pan by the nearest warden's side.

- **576 gardens** (12 estates × 48), every one bot-proven beatable unseen
  (`node dev/verify.mjs` — BFS over tile + hinge phase, 576/576)
- **2,304 wardens · 8 warden classes · 6 priced tools · 1,728 coins ·
  1,728 medals** (unseen / silent / under par)
- Controls: WASD/arrows or mouse · Shift sneak · Q shears $25 · E oil hinge ·
  F scarecrow · G seed scatter · H smoke · 1 bank / 2 wait / 3 carry ·
  Tab estate atlas · R replay · Enter next garden

Play: serve this folder statically and open `game/index.html`, or run
`MAKEFUN_OUTPUT_DIR=out node main.ts` to build the dossier. No build step,
no network, no libraries — plain canvas and WebAudio synth.

Entered in [make.fun's best stealth game bounty](https://make.fun/c/best-stealth-game-20261216-1200).
MIT licensed.
