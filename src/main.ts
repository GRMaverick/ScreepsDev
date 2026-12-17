import { requestCreeps } from "./colony/demand";
import { refreshColonies } from "./colony/registry";
import { guard } from "./core/guard";
import { sweepCache } from "./core/heap";
import { logger } from "./core/log";
import { cleanDeadCreeps, loadMemory, migrateMemory } from "./core/memory";
import { endTick, measure, runEvery } from "./core/scheduler";
import { runCreeps } from "./creeps/run";
import { placeContainers } from "./mining/sites";
import { resolveTraffic } from "./movement/traffic";
import { drawPlan, placeConstructionSites } from "./planning/build";

const log = logger("main");

// Runs once per global reset (code upload, server restart, or VM recycle).
log.info("Global reset");

export const loop = (): void => {
  // Must run first: everything after this reads Memory.
  measure("memory", () => {
    loadMemory();
    migrateMemory();
  });

  guard("housekeeping", () => {
    cleanDeadCreeps();
    runEvery("sweepCache", 100, sweepCache);
  });

  const colonies = guard("colonies", () => measure("refreshColonies", refreshColonies)) ?? [];
  for (const colony of colonies) {
    const name = colony.name;
    guard(`colony ${name}`, () => {
      // Critical: every tick.
      measure("logistics", () => colony.logistics.refresh(colony));
      measure("spawning", () => {
        requestCreeps(colony);
        colony.spawnQueue.run(colony);
      });
      measure("creeps", () => runCreeps(colony));

      // Periodic: stretched or skipped when CPU is short.
      runEvery(`containers:${name}`, 50, () => placeContainers(colony));
      runEvery(`construction:${name}`, 20, () => placeConstructionSites(colony));
      if (Memory.showPlans) runEvery(`drawPlan:${name}`, 1, () => drawPlan(colony));
    });
  }

  // After every creep has registered its move: resolve swaps and issue move() calls.
  guard("traffic", () => measure("traffic", resolveTraffic));
  endTick();
};
