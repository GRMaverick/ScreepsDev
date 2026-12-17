import { travelTo } from "../movement/move";
import { markWorking } from "../movement/traffic";

/**
 * Tasks: one small, serialisable unit of work kept in creep memory.
 *
 * Deciders (the logistics network, role logic) choose a task; `runTask` carries it out
 * every tick until it's finished or no longer valid, then clears it so a new one can be
 * chosen. This is the same split as the legacy bot's Foreman/task stack, minus the stack:
 * a creep holds at most one task, which keeps reservations simple.
 */
export type TaskType = "pickup" | "withdraw" | "transfer" | "build" | "repair" | "upgrade" | "harvest";

export interface Task {
  type: TaskType;
  target: Id<_HasId>;
  /** Energy this task expects to move; used for logistics reservations. */
  amount?: number;
}

const RANGE: Record<TaskType, number> = {
  pickup: 1,
  withdraw: 1,
  transfer: 1,
  build: 3,
  repair: 3,
  upgrade: 3,
  harvest: 1,
};

/** Repair stops at this fraction of max hits so creeps don't spend forever topping up. */
const REPAIR_TO = 0.9;

/**
 * Advance the creep's task by one tick. Returns false if the creep had no task or it
 * just ended, so the caller can pick a new one (next tick).
 */
export function runTask(creep: Creep): boolean {
  const task = creep.memory.task;
  if (!task) return false;
  const target = Game.getObjectById(task.target) as RoomObject | null;
  if (!target || !stillValid(creep, task, target)) {
    delete creep.memory.task;
    return false;
  }

  if (!creep.pos.inRangeTo(target, RANGE[task.type])) {
    travelTo(creep, target, RANGE[task.type]);
    return true;
  }

  const result = act(creep, task, target);
  if (task.type === "build" || task.type === "repair" || task.type === "upgrade" || task.type === "harvest") {
    markWorking(creep, target.pos, RANGE[task.type]);
  }
  // One-shot actions finish as soon as they succeed; errors end any task.
  if (result !== OK || task.type === "pickup" || task.type === "withdraw" || task.type === "transfer") {
    delete creep.memory.task;
  }
  return true;
}

function stillValid(creep: Creep, task: Task, target: RoomObject): boolean {
  const energy = creep.store[RESOURCE_ENERGY];
  const free = creep.store.getFreeCapacity(RESOURCE_ENERGY);
  switch (task.type) {
    case "pickup":
    case "withdraw":
    case "harvest":
      return free > 0;
    case "transfer": {
      const store = (target as AnyStoreStructure | Creep).store;
      return energy > 0 && !!store && store.getFreeCapacity(RESOURCE_ENERGY) > 0;
    }
    case "build":
    case "upgrade":
      return energy > 0;
    case "repair": {
      const s = target as Structure;
      return energy > 0 && s.hits < s.hitsMax * REPAIR_TO;
    }
  }
}

function act(creep: Creep, task: Task, target: RoomObject): number {
  switch (task.type) {
    case "pickup":
      return creep.pickup(target as Resource);
    case "withdraw":
      return creep.withdraw(target as Structure | Tombstone | Ruin, RESOURCE_ENERGY);
    case "transfer":
      return creep.transfer(target as Structure | Creep, RESOURCE_ENERGY);
    case "build":
      return creep.build(target as ConstructionSite);
    case "repair":
      return creep.repair(target as Structure);
    case "upgrade":
      return creep.upgradeController(target as StructureController);
    case "harvest":
      return creep.harvest(target as Source);
  }
}
