import { miningSites, staticMiningActive } from "../mining/sites";
import type { BodyTemplate } from "../spawning/body";
import { bodyCost, buildBody, spawnTime } from "../spawning/body";
import { Priority, countEffective } from "../spawning/queue";
import type { Colony } from "./colony";

const WORKER: BodyTemplate = { pattern: [WORK, CARRY, MOVE], maxRepeats: 16 };
/** 2 WORK per repeat; 3 repeats = 6 WORK, enough to drain a 3000-energy source (needs 5). */
const MINER: BodyTemplate = { prefix: [CARRY], pattern: [WORK, WORK, MOVE], maxRepeats: 3 };
/** Haulers mostly travel on roads: 2 CARRY per MOVE. */
const HAULER: BodyTemplate = { pattern: [CARRY, CARRY, MOVE], maxRepeats: 16 };

/** Energy a source yields per tick (3000 per 300-tick regeneration). */
const SOURCE_RATE = SOURCE_ENERGY_CAPACITY / ENERGY_REGEN_TIME;

/** Energy capacity at which static mining starts (spawn + 5 extensions at RCL2). */
const STATIC_MINING_ENERGY = 550;

/**
 * Decide what this colony needs spawned this tick and post requests to its queue.
 * Every role's demand lives here so the whole spawning picture is in one place.
 */
export function requestCreeps(colony: Colony): void {
  const q = colony.spawnQueue;
  const sites = miningSites(colony);

  // Recovery: nothing bringing energy in. Spawn a worker with whatever energy we have.
  if (colony.count("worker") === 0 && colony.count("miner") === 0) {
    q.request({ role: "worker", template: WORKER, priority: Priority.Recovery, urgent: true });
    return;
  }
  // Miners but no haulers: energy piles up at sources while the spawn starves.
  if (colony.count("miner") > 0 && colony.count("hauler") === 0) {
    q.request({ role: "hauler", template: HAULER, priority: Priority.Recovery, urgent: true });
  }

  // Static mining needs a miner body worth having: wait for RCL2 extensions (550 energy).
  if (colony.room.energyCapacityAvailable >= STATIC_MINING_ENERGY) {
    requestMining(colony);
  }

  // Workers build and upgrade. Before static mining runs they also harvest, so more are needed.
  const wantedWorkers = staticMiningActive(colony) ? workersForEconomy(colony) : sites.length * 3;
  if (countEffective(colony, "worker", 50) < wantedWorkers) {
    q.request({ role: "worker", template: WORKER, priority: Priority.Work });
  }
}

function requestMining(colony: Colony): void {
  const q = colony.spawnQueue;
  const sites = miningSites(colony);
  const miners = colony.creepsByRole.miner ?? [];

  // One miner per source, replaced before it dies (spawn time + walk to the site).
  for (const site of sites) {
    const mine = miners.filter((c) => c.memory.source === site.sourceId);
    const lead = spawnTime(buildBody(MINER, colony.room.energyCapacityAvailable) ?? []) + site.distance;
    if (!mine.some((c) => c.spawning || (c.ticksToLive ?? CREEP_LIFE_TIME) > lead)) {
      q.request({ role: "miner", template: MINER, priority: Priority.Economy, memory: { source: site.sourceId } });
    }
  }

  // Enough CARRY parts to move what the miners actually produce:
  // rate * round trip / 50 per part. Sized from live miners so small early miners don't
  // trigger a swarm of haulers.
  let carryNeeded = 0;
  for (const site of sites) {
    const work = miners
      .filter((c) => c.memory.source === site.sourceId && !c.spawning)
      .reduce((sum, c) => sum + c.getActiveBodyparts(WORK), 0);
    const rate = Math.min(SOURCE_RATE, work * HARVEST_POWER);
    carryNeeded += Math.ceil((rate * site.distance * 2) / CARRY_CAPACITY);
  }
  const haulers = (colony.creepsByRole.hauler ?? []).filter(
    (c) => c.spawning || (c.ticksToLive ?? CREEP_LIFE_TIME) > 50,
  );
  const carryHave = haulers.reduce((sum, c) => sum + c.getActiveBodyparts(CARRY), 0);
  if (carryHave < carryNeeded) {
    const repeats = Math.min(16, Math.ceil((carryNeeded - carryHave) / 2));
    q.request({ role: "hauler", template: { ...HAULER, maxRepeats: repeats }, priority: Priority.Economy });
  }
}

/** Once mining is static, scale workers to what the colony can afford to feed. */
function workersForEconomy(colony: Colony): number {
  const body = buildBody(WORKER, colony.room.energyCapacityAvailable);
  const big = body ? bodyCost(body) >= 1000 : false;
  // Fewer, larger workers at higher RCL; a couple more while there's building to do.
  const building = colony.room.find(FIND_MY_CONSTRUCTION_SITES).length > 0;
  return (big ? 2 : 4) + (building ? 1 : 0);
}
