import type { Colony } from "../colony/colony";
import { guard } from "../core/guard";
import { logger } from "../core/log";
import { runWorker } from "./roles/worker";

const log = logger("creeps");

type RoleRunner = (creep: Creep, colony: Colony) => void;

/** Role key -> behaviour. Add new roles here. */
export const roles: Record<string, RoleRunner> = {
  worker: runWorker,
};

/** Run every creep belonging to `colony`, each isolated from the others' errors. */
export function runCreeps(colony: Colony): void {
  for (const creep of colony.creeps) {
    if (creep.spawning) continue;
    const run = roles[creep.memory.role];
    if (!run) {
      log.warn(`${creep.name} has unknown role "${creep.memory.role}"`);
      continue;
    }
    guard(`creep ${creep.name}`, () => run(creep, colony));
  }
}
