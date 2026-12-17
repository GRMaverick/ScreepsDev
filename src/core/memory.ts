import { logger } from "./log";

const log = logger("memory");

/**
 * Memory schema version. Bump it and add a migration whenever the shape of Memory
 * changes in a way old data would break.
 */
export const MEMORY_VERSION = 1;

/** Keys the game itself manages; never wiped. */
const GAME_KEYS = ["creeps", "powerCreeps", "flags", "rooms", "spawns"];

/** migrations[n] upgrades Memory from version n to n + 1. */
const migrations: Array<() => void> = [
  // 0 -> 1: start fresh. Removes everything the legacy bot stored (RecruitQueue,
  // ConstructionJobs, Log* flags, profiler data...) and resets per-creep and per-room data.
  () => {
    const mem = Memory as unknown as Record<string, unknown>;
    for (const key of Object.keys(mem)) {
      if (!GAME_KEYS.includes(key)) delete mem[key];
    }
    Memory.creeps = {};
    Memory.rooms = {};
    Memory.flags = {};
    Memory.spawns = {};
  },
];

/** Bring Memory up to MEMORY_VERSION. Cheap when already current; call every tick. */
export function migrateMemory(): void {
  let version = Memory.version ?? 0;
  if (version === MEMORY_VERSION) return;
  if (version > MEMORY_VERSION) {
    log.warn(`Memory is version ${version}, newer than code (${MEMORY_VERSION}). Leaving it alone.`);
    return;
  }
  while (version < MEMORY_VERSION) {
    log.info(`Migrating Memory ${version} -> ${version + 1}`);
    migrations[version]();
    version++;
    Memory.version = version;
  }
}

/** Remove memory of creeps that no longer exist. */
export function cleanDeadCreeps(): void {
  for (const name in Memory.creeps) {
    if (!(name in Game.creeps)) delete Memory.creeps[name];
  }
}

/*
 * Parsed-Memory reuse.
 *
 * Reading `Memory` for the first time in a tick makes the server JSON.parse the whole
 * RawMemory string, which gets expensive as Memory grows. If the previous tick's parsed
 * object is still on the heap, we hand it back instead: the engine serialises whatever
 * `Memory` points to at the end of the tick, so the two stay in sync.
 *
 * This is a widely used community technique. Console commands share the same object, so
 * they still work. The one caveat: edits made in the web client's Memory tab write the raw
 * string directly and are overwritten. Set `Memory.noHeapMemory = true` to turn reuse off
 * while making such edits.
 */
let lastMemory: Memory | undefined;
let lastTick = -1;

export function loadMemory(): void {
  const raw = RawMemory as unknown as { _parsed?: Memory };
  if (lastMemory && lastTick === Game.time - 1 && !lastMemory.noHeapMemory) {
    delete global.Memory;
    global.Memory = lastMemory;
    raw._parsed = lastMemory;
  } else {
    // Touch Memory so the engine parses it, then keep the parsed object.
    void Memory.creeps;
    lastMemory = raw._parsed;
  }
  lastTick = Game.time;
}
