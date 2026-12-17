import { cached } from "../core/heap";

/** Base cost matrix for a room: roads cheap, impassable structures blocked. Cached 20 ticks. */
export function roomCosts(roomName: string): CostMatrix | undefined {
  const room = Game.rooms[roomName];
  if (!room) return undefined; // no vision: PathFinder uses terrain only
  return cached(`costs:${roomName}`, 20, () => {
    const m = new PathFinder.CostMatrix();
    for (const s of room.find(FIND_STRUCTURES)) {
      if (s.structureType === STRUCTURE_ROAD) {
        if (m.get(s.pos.x, s.pos.y) === 0) m.set(s.pos.x, s.pos.y, 1);
      } else if (
        s.structureType !== STRUCTURE_CONTAINER &&
        !(s.structureType === STRUCTURE_RAMPART && (s as StructureRampart).my)
      ) {
        m.set(s.pos.x, s.pos.y, 255);
      }
    }
    // Our own construction sites for solid structures can't be walked onto either.
    for (const site of room.find(FIND_MY_CONSTRUCTION_SITES)) {
      const t = site.structureType;
      if (t !== STRUCTURE_ROAD && t !== STRUCTURE_CONTAINER && t !== STRUCTURE_RAMPART) {
        m.set(site.pos.x, site.pos.y, 255);
      }
    }
    return m;
  });
}

/** The base matrix plus every creep as an obstacle; used to route around a blockage. */
export function roomCostsWithCreeps(roomName: string): CostMatrix | undefined {
  const base = roomCosts(roomName);
  const room = Game.rooms[roomName];
  if (!base || !room) return base;
  const m = base.clone();
  for (const c of room.find(FIND_CREEPS)) m.set(c.pos.x, c.pos.y, 255);
  for (const c of room.find(FIND_POWER_CREEPS)) m.set(c.pos.x, c.pos.y, 255);
  return m;
}
