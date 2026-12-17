import type { Colony } from "../../colony/colony";
import { RequestPriority } from "../../logistics/network";
import { staticMiningActive } from "../../mining/sites";
import { travelTo } from "../../movement/move";
import { markWorking } from "../../movement/traffic";
import { runTask, Task } from "../../tasks/task";

/** Roads and containers below this fraction of hits get repaired by workers. */
const REPAIR_BELOW = 0.5;

/**
 * Generalist worker: gets energy from the logistics network (or harvests before static
 * mining is running), then builds, repairs or upgrades. While it works, the network lists
 * it as a request so haulers keep it topped up.
 */
export function runWorker(creep: Creep, colony: Colony): void {
  if (runTask(creep)) return;
  const task = creep.store[RESOURCE_ENERGY] > 0 ? chooseWork(creep, colony) : chooseEnergy(creep, colony);
  if (task) {
    creep.memory.task = task;
    runTask(creep);
  } else {
    // Nothing to do: wait at the controller, where haulers can feed us.
    travelTo(creep, colony.controller, 3);
    markWorking(creep, colony.controller.pos, 3);
  }
}

function chooseEnergy(creep: Creep, colony: Colony): Task | null {
  const offer = colony.logistics.claimOffer(creep);
  if (offer) return offer;
  if (staticMiningActive(colony)) return null; // haulers will bring it
  const source = assignedSource(creep, colony);
  return source ? { type: "harvest", target: source.id } : null;
}

function chooseWork(creep: Creep, colony: Colony): Task | null {
  const controller = colony.controller;
  if (controller.ticksToDowngrade < 4000) return { type: "upgrade", target: controller.id };

  // Keep at least one worker upgrading, so building and spawn-filling never stall
  // controller progress entirely.
  const upgrading = (colony.creepsByRole.worker ?? []).some(
    (c) => c !== creep && c.memory.task?.type === "upgrade",
  );
  if (!upgrading) return { type: "upgrade", target: controller.id };

  // Without haulers, workers keep the spawn fed themselves.
  if (colony.count("hauler") === 0) {
    const fill = colony.logistics.claimRequest(creep, RequestPriority.Tower);
    if (fill) return fill;
  }

  const site = creep.pos.findClosestByRange(FIND_MY_CONSTRUCTION_SITES);
  if (site) return { type: "build", target: site.id };

  const damaged = creep.pos.findClosestByRange(FIND_STRUCTURES, {
    filter: (s) =>
      (s.structureType === STRUCTURE_ROAD || s.structureType === STRUCTURE_CONTAINER) &&
      s.hits < s.hitsMax * REPAIR_BELOW,
  });
  if (damaged) return { type: "repair", target: damaged.id };

  return { type: "upgrade", target: controller.id };
}

/** Spread harvesting workers evenly across sources. */
function assignedSource(creep: Creep, colony: Colony): Source | null {
  let source = creep.memory.source ? Game.getObjectById(creep.memory.source) : null;
  if (source) return source;
  const load = new Map<string, number>();
  for (const other of colony.creeps) {
    if (other.memory.source) load.set(other.memory.source, (load.get(other.memory.source) ?? 0) + 1);
  }
  source = colony.sources.slice().sort((a, b) => (load.get(a.id) ?? 0) - (load.get(b.id) ?? 0))[0] ?? null;
  if (source) creep.memory.source = source.id;
  return source;
}
