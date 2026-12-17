import type { Colony } from "../../colony/colony";
import { miningSites, siteContainer } from "../../mining/sites";

/**
 * Moves energy from mining sites to where it is spent.
 * Step 6 replaces the target selection here with the colony's logistics requests.
 */
export function runHauler(creep: Creep, colony: Colony): void {
  if (creep.memory.working && creep.store[RESOURCE_ENERGY] === 0) creep.memory.working = false;
  if (!creep.memory.working && creep.store.getFreeCapacity() === 0) creep.memory.working = true;

  if (creep.memory.working) deliver(creep, colony);
  else collect(creep, colony);
}

function collect(creep: Creep, colony: Colony): void {
  // Pick the mining site with the most energy waiting (container + dropped).
  let best: { target: Resource | StructureContainer; amount: number } | undefined;
  for (const site of miningSites(colony)) {
    const container = siteContainer(site);
    if (container && (!best || container.store[RESOURCE_ENERGY] > best.amount)) {
      best = { target: container, amount: container.store[RESOURCE_ENERGY] };
    }
    for (const drop of site.pos.findInRange(FIND_DROPPED_RESOURCES, 1)) {
      if (drop.resourceType === RESOURCE_ENERGY && (!best || drop.amount > best.amount)) {
        best = { target: drop, amount: drop.amount };
      }
    }
  }
  if (!best || best.amount < 50) return;

  const result =
    best.target instanceof Resource
      ? creep.pickup(best.target)
      : creep.withdraw(best.target, RESOURCE_ENERGY);
  if (result === ERR_NOT_IN_RANGE) creep.moveTo(best.target);
}

function deliver(creep: Creep, colony: Colony): void {
  const target =
    creep.pos.findClosestByRange(colony.spawnEnergyTargets) ??
    creep.pos.findClosestByRange(FIND_MY_STRUCTURES, {
      filter: (s) => s.structureType === STRUCTURE_TOWER && s.store.getFreeCapacity(RESOURCE_ENERGY) > 100,
    }) ??
    (colony.room.storage && colony.room.storage.store.getFreeCapacity() > 0 ? colony.room.storage : null);

  if (target) {
    if (creep.transfer(target, RESOURCE_ENERGY) === ERR_NOT_IN_RANGE) creep.moveTo(target);
    return;
  }

  // Nothing needs energy: drop it near the controller for workers to upgrade with.
  if (creep.pos.inRangeTo(colony.controller, 3)) creep.drop(RESOURCE_ENERGY);
  else creep.moveTo(colony.controller, { range: 2 });
}
