import { roomCosts, roomCostsWithCreeps } from "./costs";
import { registerMove } from "./traffic";

/**
 * Cached-path movement.
 *
 * `creep.moveTo` searches for a new path often and has no idea about other creeps' plans.
 * `travelTo` searches once, keeps the path in memory as a string of directions, and walks
 * it. If the creep fails to make progress for a few ticks it searches again treating
 * creeps as obstacles. The actual `move()` call is made by the traffic manager at the end
 * of the tick, so blocking creeps can be asked to swap places.
 */
export interface MoveMemory {
  /** Destination key: "x,y,room,range". */
  dest: string;
  /** Remaining path as direction digits. */
  path: string;
  /** Where the creep was last tick, as "x,y,room". */
  last: string;
  /** Ticks without progress. */
  stuck: number;
}

const STUCK_LIMIT = 2;

const key = (pos: RoomPosition) => `${pos.x},${pos.y},${pos.roomName}`;

export function travelTo(creep: Creep, target: RoomPosition | { pos: RoomPosition }, range = 1): void {
  const dest = "pos" in target ? target.pos : target;
  if (creep.pos.inRangeTo(dest, range)) {
    delete creep.memory._move;
    return;
  }
  if (creep.fatigue > 0) return;

  const destKey = `${key(dest)},${range}`;
  let mem = creep.memory._move;
  const here = key(creep.pos);

  if (mem && mem.dest === destKey) {
    if (mem.last === here) {
      mem.stuck++;
    } else {
      // Moved: check we're where the path said we'd be, then drop that step.
      const expected = step(mem.last, Number(mem.path[0]) as DirectionConstant);
      if (expected === here) {
        mem.path = mem.path.slice(1);
        mem.stuck = 0;
      } else {
        mem.path = ""; // shoved or swapped off the path: re-search
      }
    }
  } else {
    mem = undefined;
  }

  if (!mem || mem.path.length === 0 || mem.stuck >= STUCK_LIMIT) {
    const avoidCreeps = !!mem && mem.stuck >= STUCK_LIMIT;
    const path = search(creep.pos, dest, range, avoidCreeps);
    mem = { dest: destKey, path, last: here, stuck: 0 };
    creep.memory._move = mem;
    if (path.length === 0) return;
  }

  mem.last = here;
  registerMove(creep, Number(mem.path[0]) as DirectionConstant);
}

function search(from: RoomPosition, to: RoomPosition, range: number, avoidCreeps: boolean): string {
  const result = PathFinder.search(
    from,
    { pos: to, range },
    {
      plainCost: 2,
      swampCost: 10,
      maxOps: 4000,
      roomCallback: (roomName) => (avoidCreeps ? roomCostsWithCreeps(roomName) : roomCosts(roomName)) ?? false,
    },
  );
  let prev = from;
  let out = "";
  for (const pos of result.path) {
    out += prev.getDirectionTo(pos);
    prev = pos;
  }
  return out;
}

const DX = [0, 0, 1, 1, 1, 0, -1, -1, -1];
const DY = [0, -1, -1, 0, 1, 1, 1, 0, -1];

/** Position key one step from `from` in `dir`, handling room-edge crossings. */
function step(from: string, dir: DirectionConstant): string {
  const [xs, ys, room] = from.split(",");
  const x = Number(xs) + DX[dir];
  const y = Number(ys) + DY[dir];
  if (x < 0 || x > 49 || y < 0 || y > 49) return ""; // crossed a room edge: just re-search
  return `${x},${y},${room}`;
}
