import type { Colony } from "../colony/colony";
import { cached } from "../core/heap";

/** Where a miner stands for one source, and how far its energy travels to reach the spawn. */
export interface MiningSite {
  sourceId: Id<Source>;
  /** The tile the miner stands on; its container goes here too. */
  pos: RoomPosition;
  /** Path length from the spawn to `pos`, used to size haulers. */
  distance: number;
}

/**
 * One mining site per source. Computed once per global reset (sources and terrain never
 * change), so the pathfinding cost is paid rarely.
 */
export function miningSites(colony: Colony): MiningSite[] {
  const anchor = colony.spawns[0]?.pos ?? colony.controller.pos;
  return cached(`${colony.name}:miningSites`, Infinity, () =>
    colony.sources.map((source) => {
      const result = PathFinder.search(anchor, { pos: source.pos, range: 1 }, { swampCost: 2, maxRooms: 1 });
      const last = result.path[result.path.length - 1] ?? anchor;
      return { sourceId: source.id, pos: last, distance: result.path.length };
    }),
  ).map((site) => ({
    // Rebuild positions each tick: cached RoomPosition objects are fine, but copying keeps
    // callers from mutating the shared cache.
    ...site,
    pos: new RoomPosition(site.pos.x, site.pos.y, site.pos.roomName),
  }));
}

export function siteFor(colony: Colony, sourceId: Id<Source> | undefined): MiningSite | undefined {
  return miningSites(colony).find((s) => s.sourceId === sourceId);
}

/** The container at a mining site, if built. */
export function siteContainer(site: MiningSite): StructureContainer | undefined {
  return site.pos
    .lookFor(LOOK_STRUCTURES)
    .find((s): s is StructureContainer => s.structureType === STRUCTURE_CONTAINER);
}

/** Place a container construction site at each mining site that has a miner but no container. */
export function placeContainers(colony: Colony): void {
  for (const site of miningSites(colony)) {
    const hasMiner = (colony.creepsByRole.miner ?? []).some((c) => c.memory.source === site.sourceId);
    if (!hasMiner || siteContainer(site)) continue;
    const hasSite = site.pos.lookFor(LOOK_CONSTRUCTION_SITES).length > 0;
    if (!hasSite) colony.room.createConstructionSite(site.pos, STRUCTURE_CONTAINER);
  }
}

/** Is static mining up and running (at least one miner and one hauler)? */
export function staticMiningActive(colony: Colony): boolean {
  return colony.count("miner") > 0 && colony.count("hauler") > 0;
}
