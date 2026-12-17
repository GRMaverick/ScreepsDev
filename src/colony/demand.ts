import type { BodyTemplate } from "../spawning/body";
import { Priority, countEffective } from "../spawning/queue";
import type { Colony } from "./colony";

const WORKER: BodyTemplate = { pattern: [WORK, CARRY, MOVE], maxRepeats: 16 };
const WORKERS_PER_SOURCE = 3;

/**
 * Decide what this colony needs spawned this tick and post requests to its queue.
 * Every role's demand lives here so the whole spawning picture is in one place.
 */
export function requestCreeps(colony: Colony): void {
  const q = colony.spawnQueue;

  // Recovery: no creeps at all means no energy income. Spawn with what we have.
  if (colony.creeps.length === 0) {
    q.request({ role: "worker", template: WORKER, priority: Priority.Recovery, urgent: true });
    return;
  }

  const wanted = colony.sources.length * WORKERS_PER_SOURCE;
  if (countEffective(colony, "worker", 50) < wanted) {
    q.request({ role: "worker", template: WORKER, priority: Priority.Economy });
  }
}
