/**
 * Traffic manager.
 *
 * During the tick, creeps only *register* where they want to move. At the end of the tick
 * `resolveTraffic()` issues the real moves. If a moving creep's next tile holds one of our
 * creeps that isn't moving, that creep is asked to step aside: into the mover's tile (a
 * swap) if that keeps it in range of what it's working on, otherwise into any free tile
 * that does. Creeps that are working in place (miners, upgraders) mark themselves with
 * `markWorking` so they're only moved where they can keep working.
 */

interface Intent {
  creep: Creep;
  dir: DirectionConstant;
}

interface WorkAnchor {
  pos: RoomPosition;
  range: number;
}

let intents = new Map<string, Intent>();
let working = new Map<string, WorkAnchor>();

export function registerMove(creep: Creep, dir: DirectionConstant): void {
  intents.set(creep.name, { creep, dir });
}

/** Say that `creep` is working on something at `pos` within `range` this tick. */
export function markWorking(creep: Creep, pos: RoomPosition, range: number): void {
  working.set(creep.name, { pos, range });
}

const DX = [0, 0, 1, 1, 1, 0, -1, -1, -1];
const DY = [0, -1, -1, 0, 1, 1, 1, 0, -1];

function offset(pos: RoomPosition, dir: DirectionConstant): RoomPosition | null {
  const x = pos.x + DX[dir];
  const y = pos.y + DY[dir];
  if (x < 0 || x > 49 || y < 0 || y > 49) return null;
  return new RoomPosition(x, y, pos.roomName);
}

function walkable(pos: RoomPosition): boolean {
  if (pos.x <= 0 || pos.x >= 49 || pos.y <= 0 || pos.y >= 49) return false;
  if (Game.map.getRoomTerrain(pos.roomName).get(pos.x, pos.y) === TERRAIN_MASK_WALL) return false;
  for (const s of pos.lookFor(LOOK_STRUCTURES)) {
    if (s.structureType === STRUCTURE_ROAD || s.structureType === STRUCTURE_CONTAINER) continue;
    if (s.structureType === STRUCTURE_RAMPART && (s as StructureRampart).my) continue;
    return false;
  }
  return pos.lookFor(LOOK_CREEPS).length === 0 && pos.lookFor(LOOK_POWER_CREEPS).length === 0;
}

export function resolveTraffic(): void {
  // Tiles being vacated or claimed this tick.
  const claimed = new Set<string>();
  const k = (p: RoomPosition) => `${p.x},${p.y},${p.roomName}`;

  for (const { creep, dir } of intents.values()) {
    const target = offset(creep.pos, dir);
    if (!target) continue;
    claimed.add(k(target));
    const blocker = target.lookFor(LOOK_CREEPS)[0];
    if (!blocker || !blocker.my || intents.has(blocker.name) || blocker.fatigue > 0 || blocker.spawning) continue;

    const anchor = working.get(blocker.name);
    const ok = (p: RoomPosition) => !anchor || p.inRangeTo(anchor.pos, anchor.range);

    if (ok(creep.pos)) {
      // Swap: both creeps move into each other's tile this tick.
      intents.set(blocker.name, { creep: blocker, dir: blocker.pos.getDirectionTo(creep.pos) });
      claimed.add(k(creep.pos));
      continue;
    }
    // Otherwise step to any free tile that still lets the blocker work.
    for (let d = 1 as DirectionConstant; d <= 8; d = (d + 1) as DirectionConstant) {
      const p = offset(blocker.pos, d);
      if (p && !claimed.has(k(p)) && ok(p) && walkable(p)) {
        intents.set(blocker.name, { creep: blocker, dir: d });
        claimed.add(k(p));
        break;
      }
    }
  }

  for (const { creep, dir } of intents.values()) {
    creep.move(dir);
  }
  intents = new Map();
  working = new Map();
}
