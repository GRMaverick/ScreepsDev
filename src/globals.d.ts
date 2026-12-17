// The Screeps runtime provides a minimal console; declare just what we use.
declare const console: { log(...args: unknown[]): void };

// The sandbox's global object. Survives between ticks until a global reset.
declare const global: Record<string, any>;

interface Memory {
  /** Schema version, see core/memory.ts. */
  version?: number;
  /** Minimum log level, see core/log.ts. */
  logLevel?: number;
  /** Disable parsed-Memory reuse, see core/memory.ts. */
  noHeapMemory?: boolean;
  /** Draw room plans with RoomVisual, see planning/build.ts. */
  showPlans?: boolean;
  /** Spend a full CPU bucket on a pixel, see core/scheduler.ts. */
  generatePixels?: boolean;
}

interface RoomMemory {
  /** Room layout from the planner, packed as x * 50 + y per tile. */
  plan?: { version: number; structures: Record<string, number[]> };
}

interface CreepMemory {
  /** Role key, see creeps/roles. */
  role: string;
  /** Name of the owned room this creep works for. */
  colony: string;
  /** Worker state: true while spending energy, false while collecting it. */
  working?: boolean;
  /** Source id a worker harvests from. */
  source?: Id<Source>;
  /** Current task, see tasks/task.ts. */
  task?: import("./tasks/task").Task;
  /** Movement cache, see movement/move.ts. */
  _move?: import("./movement/move").MoveMemory;
}
