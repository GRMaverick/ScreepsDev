import { cached } from "../core/heap";
import { logger } from "../core/log";
import { LogisticsNetwork } from "../logistics/network";
import { SpawnQueue } from "../spawning/queue";

const log = logger("colony");

/**
 * A Colony is one owned room plus everything that works for it.
 *
 * Colony objects live on the heap and are refreshed every tick with that tick's game
 * objects. Each system (spawning, mining, logistics, planning...) hangs off the colony,
 * so nothing in the bot depends on a hardcoded spawn or room name.
 */
export class Colony {
  room!: Room;
  /** Creeps whose memory.colony is this room, refreshed every tick. */
  creeps: Creep[] = [];
  creepsByRole: Record<string, Creep[]> = {};
  spawns: StructureSpawn[] = [];
  sources: Source[] = [];
  readonly spawnQueue = new SpawnQueue();
  readonly logistics = new LogisticsNetwork();

  constructor(readonly name: string) {
    log.info(`New colony ${name}`);
  }

  get controller(): StructureController {
    return this.room.controller!;
  }

  get rcl(): number {
    return this.controller.level;
  }

  /** Called every tick before anything runs. Only cheap lookups belong here. */
  refresh(room: Room, creeps: Creep[]): void {
    this.room = room;
    this.creeps = creeps;
    this.creepsByRole = {};
    for (const creep of creeps) {
      (this.creepsByRole[creep.memory.role] ??= []).push(creep);
    }
    this.spawns = room.find(FIND_MY_SPAWNS);
    // Sources never move, so the ids are cached for the life of the heap.
    const sourceIds = cached(`${this.name}:sources`, Infinity, () =>
      room.find(FIND_SOURCES).map((s) => s.id),
    );
    this.sources = sourceIds.map((id) => Game.getObjectById(id)).filter((s): s is Source => !!s);
  }

  /** Structures that want energy for spawning: spawns and extensions with free space. */
  get spawnEnergyTargets(): Array<StructureSpawn | StructureExtension> {
    return this.room.find(FIND_MY_STRUCTURES, {
      filter: (s): s is StructureSpawn | StructureExtension =>
        (s.structureType === STRUCTURE_SPAWN || s.structureType === STRUCTURE_EXTENSION) &&
        s.store.getFreeCapacity(RESOURCE_ENERGY) > 0,
    }) as Array<StructureSpawn | StructureExtension>;
  }

  count(role: string): number {
    return this.creepsByRole[role]?.length ?? 0;
  }
}
