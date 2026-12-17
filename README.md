# ScreepsDev

A Screeps World bot, rebuilt in TypeScript. The original 2020–21 JavaScript bot lives in
[`legacy/`](legacy/) for reference and is not built or deployed.

## Getting started

```sh
npm install
cp screeps.example.json screeps.json   # add your auth token; screeps.json is git-ignored
npm run check                          # typecheck + bundle to dist/main.js
npm run deploy                         # build and upload to the "main" target
npm run deploy -- local                # upload to another target in screeps.json
```

| Script | What it does |
| --- | --- |
| `npm run build` | Bundles `src/main.ts` into `dist/main.js` with esbuild |
| `npm run watch` | Rebuilds on every save |
| `npm run typecheck` | Runs `tsc` with strict settings |
| `npm test` | Runs unit tests with vitest |
| `npm run check` | Typecheck, test, then build (what CI runs) |
| `npm run deploy` | Build, then upload via the Screeps HTTP API |

Environment variables `SCREEPS_TOKEN`, `SCREEPS_HOST`, `SCREEPS_BRANCH`, `SCREEPS_USERNAME` and
`SCREEPS_PASSWORD` override `screeps.json`, which is handy for CI deploys.

## Layout

```
src/
  main.ts        entry point: exports loop()
  core/          framework: logging, error guards, heap cache, Memory versioning, CPU scheduler
  colony/        one Colony per owned room; every system hangs off it
  creeps/        creep behaviour, dispatched by memory.role
  spawning/      body templates and the priority spawn queue
  mining/        mining sites and container placement
  logistics/     per-tick energy offers and requests
  tasks/         one-task-per-creep executor
  planning/      room planner (pure) and construction-site placement
  movement/      cached-path movement, cost matrices, traffic manager
test/            vitest unit tests for pure modules
scripts/         build and deploy scripts
legacy/          the old JavaScript bot, kept for reference
```

## Conventions

- Every independent system runs inside `guard()` so one exception can't stop the whole tick.
- Log with `logger("tag")`. Set `Memory.logLevel = 0` in the console for debug output.
- The bundle is not minified, so in-game stack traces point at readable code.

## Memory and the heap

- **Memory** is for what must survive a global reset. It is versioned: `MEMORY_VERSION` in
  `src/core/memory.ts`, with one migration per bump. Version 1 wipes anything the legacy bot left.
- **The heap** (`src/core/heap.ts`) caches anything that can be rebuilt, with a TTL in ticks.
  Never cache live game objects across ticks; cache ids and positions.
- The parsed Memory object is reused between ticks to skip `JSON.parse`. Set
  `Memory.noHeapMemory = true` before editing Memory in the web client's Memory tab.

## Colonies

Each tick `refreshColonies()` builds one `Colony` per room whose controller is ours, and
groups creeps by `memory.colony`. Colonies live on the heap and are refreshed with that
tick's game objects. Each colony runs inside its own `guard()`, and so does each creep.
Nothing refers to a spawn or room by a hardcoded name.

## Spawning

`colony/demand.ts` decides each tick what the colony needs and posts requests to
`colony.spawnQueue`. The queue is rebuilt every tick (nothing in Memory), sorted by
`Priority`, and the highest request waits for energy rather than letting cheaper,
lower-priority creeps take it. Bodies come from `BodyTemplate`s that repeat a pattern up to
the energy budget and the 50-part cap. `countEffective()` ignores creeps about to die, so
replacements spawn before the old creep expires.

## Static mining

From 550 energy capacity (RCL2 with five extensions), each source gets one miner that
stands on a fixed tile (`mining/sites.ts`, the tile next to the source on the path from the
spawn) and harvests forever, building and repairing a container under itself. Haulers carry
the energy home. Hauler CARRY parts are sized from the miners' actual output and the path
length: `rate × round trip ÷ 50`. Workers stop harvesting once miners and haulers are up.

Extensions and everything else are placed by the room planner (below).

## Logistics and tasks

Each tick `colony.logistics` lists every **offer** of energy (dropped energy, tombstones,
ruins, containers, storage) and every **request** for it (spawns and extensions, towers,
workers that are busy building or upgrading, storage as the final sink), each with a
priority. Tasks already held in creep memory count as reservations.

Creeps hold one `Task` in `memory.task` (pickup, withdraw, transfer, build, repair, upgrade,
harvest). `runTask()` carries it out and clears it when it's done or no longer valid; the
role then claims a new one. Haulers just alternate `claimOffer` / `claimRequest`. Workers
pick build, then repair, then upgrade, and haulers top them up where they stand.

## Room planning

`planning/planner.ts` is a pure function from terrain to a full RCL 8 layout, unit-tested
outside the game. It lays a checkerboard around the first spawn (structures on one colour,
roads on the other, so nothing gets walled in), hands out tiles closest-first in priority
order (spawns, storage, core link, towers, terminal, then extensions), fits the ten labs into
a 4x4 stamp where both input labs reach every output lab, and keeps the controller, sources
and mining tiles clear. Roads are kept only beside structures, plus paths out to the mining
tiles, controller and mineral.

The plan is computed once and saved in `Memory.rooms[name].plan` (bump `PLAN_VERSION` to
re-plan). Every 20 ticks `placeConstructionSites()` places up to five sites for whatever the
RCL allows, roads last. `Memory.showPlans = true` draws the plan in the room.

Not planned yet: source and controller links, ramparts and walls, and placing the first
spawn in a newly claimed room.

## Movement

Creeps call `travelTo(creep, target, range)` instead of `moveTo`. The path is searched once
with cached cost matrices (`movement/costs.ts`, 20-tick TTL), stored in memory as a string of
directions, and followed step by step. After two ticks without progress it re-searches with
creeps as obstacles.

`travelTo` only registers an intent. At the end of the tick `resolveTraffic()` issues the real
`move()` calls, and if one of our idle creeps is in the way it swaps places with the mover, or
steps aside. Creeps working in place call `markWorking(creep, pos, range)` so they're only
moved where they can keep working; miners use range 0 and are never moved.

## CPU

`core/scheduler.ts` reads the CPU bucket each tick: **normal** above 3,000, **saving** below
that, **emergency** below 500. Spawning, creeps and traffic run every tick regardless.
Periodic work goes through `runEvery(name, interval, fn)`: each job gets a stable offset so
jobs with the same interval land on different ticks, intervals double in saving mode, and
jobs are skipped in emergency mode or when the tick is already near its limit.

Every system is wrapped in `measure()`. Type `cpu()` in the console for average and peak
CPU per system. Set `Memory.generatePixels = true` to turn a full bucket into a pixel.
