import type { Colony } from "../colony/colony";
import { logger } from "../core/log";
import { bodyCost, buildBody, BodyTemplate } from "./body";

const log = logger("spawn");

/** Lower numbers spawn first. */
export const Priority = {
  /** Colony has no economy at all: spawn anything that can restart it. */
  Recovery: 0,
  /** Miners and haulers: everything else depends on them. */
  Economy: 10,
  /** Builders, repairers. */
  Work: 50,
  /** Extra upgraders: spend whatever is left. */
  Upgrade: 80,
} as const;

export interface SpawnRequest {
  role: string;
  template: BodyTemplate;
  priority: number;
  /** Extra creep memory; role and colony are filled in automatically. */
  memory?: Partial<CreepMemory>;
  /**
   * Spawn with the energy in the room right now instead of waiting for full extensions.
   * Use for recovery so a colony with no haulers isn't stuck waiting forever.
   */
  urgent?: boolean;
}

/**
 * The spawn queue is rebuilt from scratch every tick.
 *
 * Each system says what it needs right now (`colony.spawnQueue.request(...)`), then the
 * queue spawns the highest-priority requests it can. Nothing is stored in Memory, so the
 * queue can never hold stale requests for creeps that are no longer needed.
 */
export class SpawnQueue {
  private requests: SpawnRequest[] = [];

  request(req: SpawnRequest): void {
    this.requests.push(req);
  }

  get pending(): readonly SpawnRequest[] {
    return this.requests;
  }

  run(colony: Colony): void {
    const queue = this.requests.sort((a, b) => a.priority - b.priority);
    this.requests = [];
    if (queue.length === 0) return;

    const idle = colony.spawns.filter((s) => !s.spawning);
    let energy = colony.room.energyAvailable;
    for (const spawn of idle) {
      const req = queue.shift();
      if (!req) return;
      const budget = req.urgent ? energy : colony.room.energyCapacityAvailable;
      const body = buildBody(req.template, budget);
      if (!body) {
        log.debug(`${colony.name}: ${req.role} cannot be built with ${budget} energy`);
        continue;
      }
      const cost = bodyCost(body);
      // Not enough yet: wait, and don't let lower priorities take the energy meanwhile.
      if (cost > energy) return;

      const name = `${req.role}-${Game.time.toString(36)}-${spawn.name.slice(-2)}`;
      const memory = { ...req.memory, role: req.role, colony: colony.name } as CreepMemory;
      const result = spawn.spawnCreep(body, name, { memory });
      if (result === OK) {
        energy -= cost;
        log.info(`${spawn.name} spawning ${name} (${body.length} parts, ${cost} energy)`);
      } else {
        log.warn(`${spawn.name} failed to spawn ${req.role}: ${result}`);
      }
    }
  }
}

/**
 * Creeps of `role` that will still be alive once a replacement could spawn.
 * Counting this way spawns the replacement before the old creep dies.
 */
export function countEffective(colony: Colony, role: string, prespawnTicks: number): number {
  return (colony.creepsByRole[role] ?? []).filter(
    (c) => c.spawning || (c.ticksToLive ?? CREEP_LIFE_TIME) > prespawnTicks,
  ).length;
}
