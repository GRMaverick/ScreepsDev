import { requestCreeps } from "./colony/demand";
import { refreshColonies } from "./colony/registry";
import { guard } from "./core/guard";
import { sweepCache } from "./core/heap";
import { logger } from "./core/log";
import { cleanDeadCreeps, loadMemory, migrateMemory } from "./core/memory";
import { runCreeps } from "./creeps/run";
import { placeContainers } from "./mining/sites";
import { resolveTraffic } from "./movement/traffic";
import { drawPlan, placeConstructionSites } from "./planning/build";

const log = logger("main");

// Runs once per global reset (code upload, server restart, or VM recycle).
log.info("Global reset");

export const loop = (): void => {
  // Must run first: everything after this reads Memory.
  loadMemory();
  migrateMemory();

  guard("housekeeping", () => {
    cleanDeadCreeps();
    if (Game.time % 100 === 0) sweepCache();
  });

  const colonies = guard("colonies", refreshColonies) ?? [];
  for (const colony of colonies) {
    guard(`colony ${colony.name}`, () => {
      colony.logistics.refresh(colony);
      requestCreeps(colony);
      colony.spawnQueue.run(colony);
      runCreeps(colony);
      if (Game.time % 50 === 0) placeContainers(colony);
      if (Game.time % 20 === 0) placeConstructionSites(colony);
      drawPlan(colony);
    });
  }

  // After every creep has registered its move: resolve swaps and issue move() calls.
  guard("traffic", resolveTraffic);
};
