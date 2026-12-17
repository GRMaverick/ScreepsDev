import { guard } from "./core/guard";
import { sweepCache } from "./core/heap";
import { logger } from "./core/log";
import { cleanDeadCreeps, loadMemory, migrateMemory } from "./core/memory";

const log = logger("main");

// Runs once per global reset (code upload, server restart, or VM recycle).
log.info("Global reset");

export const loop = (): void => {
  // Must run first: everything after this reads Memory.
  loadMemory();
  migrateMemory();

  guard("tick", () => {
    cleanDeadCreeps();
    if (Game.time % 100 === 0) sweepCache();
  });
};
