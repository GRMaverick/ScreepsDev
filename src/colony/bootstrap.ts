import type { Colony } from "./colony";

/**
 * Temporary spawning: keep a fixed number of workers alive.
 * Replaced by the priority spawn queue in step 4.
 */
const WORKERS_PER_SOURCE = 3;

export function bootstrapSpawning(colony: Colony): void {
  const spawn = colony.spawns.find((s) => !s.spawning);
  if (!spawn) return;
  if (colony.count("worker") >= colony.sources.length * WORKERS_PER_SOURCE) return;

  // With no creeps at all, spawn whatever we can afford right now to avoid a dead room.
  const energy = colony.creeps.length === 0 ? colony.room.energyAvailable : colony.room.energyCapacityAvailable;
  const sets = Math.min(Math.floor(energy / 200), 16); // WORK+CARRY+MOVE = 200
  if (sets < 1) return;
  const body: BodyPartConstant[] = [];
  for (let i = 0; i < sets; i++) body.push(WORK, CARRY, MOVE);

  spawn.spawnCreep(body, `worker-${Game.time.toString(36)}`, {
    memory: { role: "worker", colony: colony.name },
  });
}
