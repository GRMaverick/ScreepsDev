import type { Colony } from "../../colony/colony";
import { staticMiningActive } from "../../mining/sites";

/**
 * Generalist creep for a young colony: collects energy, then fills spawns, builds or upgrades.
 * Later steps replace most of this with dedicated miners, haulers and a task system.
 */
export function runWorker(creep: Creep, colony: Colony): void {
  if (creep.memory.working && creep.store[RESOURCE_ENERGY] === 0) creep.memory.working = false;
  if (!creep.memory.working && creep.store.getFreeCapacity() === 0) creep.memory.working = true;

  if (creep.memory.working) {
    spend(creep, colony);
  } else {
    collect(creep, colony);
  }
}

function collect(creep: Creep, colony: Colony): void {
  // Prefer energy already lying around or stored over harvesting it ourselves.
  const dropped = creep.pos.findClosestByRange(FIND_DROPPED_RESOURCES, {
    filter: (r) => r.resourceType === RESOURCE_ENERGY && r.amount >= 50,
  });
  if (dropped) {
    if (creep.pickup(dropped) === ERR_NOT_IN_RANGE) creep.moveTo(dropped);
    return;
  }

  const store = creep.pos.findClosestByRange(FIND_STRUCTURES, {
    filter: (s) =>
      (s.structureType === STRUCTURE_CONTAINER || s.structureType === STRUCTURE_STORAGE) &&
      s.store[RESOURCE_ENERGY] >= creep.store.getFreeCapacity(),
  }) as StructureContainer | StructureStorage | null;
  if (store) {
    if (creep.withdraw(store, RESOURCE_ENERGY) === ERR_NOT_IN_RANGE) creep.moveTo(store);
    return;
  }

  // Once miners own the sources, workers wait for haulers instead of crowding them.
  if (staticMiningActive(colony)) {
    if (!creep.pos.inRangeTo(colony.controller, 3)) creep.moveTo(colony.controller, { range: 3 });
    return;
  }

  const source = assignedSource(creep, colony);
  if (!source) return;
  if (creep.harvest(source) === ERR_NOT_IN_RANGE) creep.moveTo(source);
}

/** Spread workers evenly across sources. */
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

function spend(creep: Creep, colony: Colony): void {
  const controller = colony.controller;

  // Never let the controller get close to downgrading.
  if (controller.ticksToDowngrade < 4000) {
    upgrade(creep, controller);
    return;
  }

  const fill = creep.pos.findClosestByRange(colony.spawnEnergyTargets);
  if (fill) {
    if (creep.transfer(fill, RESOURCE_ENERGY) === ERR_NOT_IN_RANGE) creep.moveTo(fill);
    return;
  }

  const site = creep.pos.findClosestByRange(FIND_MY_CONSTRUCTION_SITES);
  if (site) {
    if (creep.build(site) === ERR_NOT_IN_RANGE) creep.moveTo(site);
    return;
  }

  upgrade(creep, controller);
}

function upgrade(creep: Creep, controller: StructureController): void {
  if (creep.upgradeController(controller) === ERR_NOT_IN_RANGE) creep.moveTo(controller, { range: 3 });
}
