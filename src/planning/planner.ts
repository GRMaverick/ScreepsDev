/**
 * Room planner: works out where every structure goes, once, from terrain alone.
 *
 * Pure function of its inputs (no game API calls) so it can be unit-tested.
 *
 * Layout: a checkerboard around the first spawn. Tiles of one colour are structures, the
 * other colour are roads, so every structure touches a road on all four sides and nothing
 * gets walled in. Structures are handed out closest-first in priority order (storage and
 * towers nearest the spawn, extensions further out). Labs use a fixed 4x4 stamp so the two
 * input labs are within range 2 of the other eight. Roads are kept only next to planned
 * structures, plus a path to each mining site, the controller and the mineral.
 */

export type XY = [number, number];

export interface PlannerInput {
  /** Returns true for wall tiles. */
  isWall: (x: number, y: number) => boolean;
  /** First spawn; the layout grows outwards from here. */
  anchor: XY;
  controller: XY;
  sources: XY[];
  mineral?: XY;
  /** Tiles miners stand on (step 5); kept free and connected by road. */
  miningSpots: XY[];
}

export type PlannedType =
  | "spawn"
  | "extension"
  | "storage"
  | "link"
  | "terminal"
  | "tower"
  | "factory"
  | "powerSpawn"
  | "nuker"
  | "observer"
  | "lab"
  | "road";

export interface RoomPlan {
  /** Positions per structure type, in build order (closest to the anchor first). */
  structures: Partial<Record<PlannedType, XY[]>>;
}

/** What to place, in priority order. Counts are the RCL 8 maximums. */
const ORDER: Array<[PlannedType, number]> = [
  ["spawn", 2], // plus the anchor spawn
  ["storage", 1],
  ["link", 1], // core link next to storage
  ["tower", 6],
  ["terminal", 1],
  ["extension", 60],
  ["factory", 1],
  ["powerSpawn", 1],
  ["nuker", 1],
  ["observer", 1],
];

/** Lab stamp: road on the anti-diagonal, inputs at (1,1) and (2,2). */
const LAB_STAMP: XY[] = [[1, 1], [2, 2], [1, 0], [2, 0], [0, 1], [3, 1], [0, 2], [3, 2], [1, 3], [2, 3]];
const LAB_ROADS: XY[] = [[3, 0], [2, 1], [1, 2], [0, 3]];

const SIZE = 50;
const idx = (x: number, y: number) => y * SIZE + x;
const inBuildArea = (x: number, y: number) => x >= 2 && x <= 47 && y >= 2 && y <= 47;

const FREE = 0;
const BLOCKED = 1; // wall, edge, or kept clear
const USED = 2;

export function planRoom(input: PlannerInput): RoomPlan {
  const grid = new Uint8Array(SIZE * SIZE);
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      if (!inBuildArea(x, y) || input.isWall(x, y)) grid[idx(x, y)] = BLOCKED;
    }
  }
  // Keep room around the controller, sources and mineral for upgraders and miners.
  const keepClear = (p: XY, r: number) => {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const x = p[0] + dx;
        const y = p[1] + dy;
        if (x >= 0 && x < SIZE && y >= 0 && y < SIZE) grid[idx(x, y)] = BLOCKED;
      }
    }
  };
  keepClear(input.controller, 2);
  for (const s of input.sources) keepClear(s, 1);
  for (const m of input.miningSpots) keepClear(m, 0);
  if (input.mineral) keepClear(input.mineral, 1);

  const [ax, ay] = input.anchor;
  const roadParity = (ax + ay + 1) % 2;
  const isRoadTile = (x: number, y: number) => (x + y) % 2 === roadParity;
  grid[idx(ax, ay)] = USED;

  const structures: Partial<Record<PlannedType, XY[]>> = {};
  const add = (type: PlannedType, p: XY) => {
    (structures[type] ??= []).push(p);
    grid[idx(p[0], p[1])] = USED;
  };

  // Distance from the anchor over walkable road-colour tiles: the road network's reach.
  let roadDist = bfs([input.anchor], (x, y) => isRoadTile(x, y) && grid[idx(x, y)] !== BLOCKED);

  // Labs first claim a 4x4 block, so the checkerboard fill doesn't fragment the space.
  const labCorner = findLabSpot(grid, roadDist, input.anchor);
  if (labCorner) {
    for (const [dx, dy] of LAB_STAMP) add("lab", [labCorner[0] + dx, labCorner[1] + dy]);
    for (const [dx, dy] of LAB_ROADS) add("road", [labCorner[0] + dx, labCorner[1] + dy]);
    // Recompute reach now that the lab block occupies some road tiles.
    const labRoads = new Set(LAB_ROADS.map(([dx, dy]) => idx(labCorner[0] + dx, labCorner[1] + dy)));
    roadDist = bfs(
      [input.anchor],
      (x, y) => labRoads.has(idx(x, y)) || (isRoadTile(x, y) && grid[idx(x, y)] === FREE),
    );
  }

  // Structure tiles touching a reachable road tile, closest first.
  const candidates: Array<{ p: XY; d: number }> = [];
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      if (isRoadTile(x, y) || grid[idx(x, y)] !== FREE) continue;
      let d = Infinity;
      for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
        const nd = roadDist[idx(nx, ny)];
        if (nd < d) d = nd;
      }
      if (d < Infinity) candidates.push({ p: [x, y], d });
    }
  }
  candidates.sort((a, b) => a.d - b.d || chebyshev(a.p, input.anchor) - chebyshev(b.p, input.anchor));

  let next = 0;
  for (const [type, count] of ORDER) {
    for (let i = 0; i < count; i++) {
      while (next < candidates.length && grid[idx(...candidates[next].p)] !== FREE) next++;
      if (next >= candidates.length) break;
      add(type, candidates[next].p);
    }
  }

  // Roads: every road-colour tile next to a planned structure...
  const roads = new Set<number>();
  for (const [type, list] of Object.entries(structures)) {
    if (type === "road") continue;
    for (const [x, y] of list!) {
      for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
        if (inBuildArea(nx, ny) && isRoadTile(nx, ny) && grid[idx(nx, ny)] === FREE) roads.add(idx(nx, ny));
      }
    }
  }
  for (const [nx, ny] of neighbours(ax, ay)) {
    if (isRoadTile(nx, ny) && grid[idx(nx, ny)] === FREE) roads.add(idx(nx, ny));
  }
  // ...plus a path out to each mining spot, the controller and the mineral.
  const destinations = [...input.miningSpots, input.controller, ...(input.mineral ? [input.mineral] : [])];
  for (const dest of destinations) {
    for (const i of pathTo(grid, input.isWall, input.anchor, dest, roads)) roads.add(i);
  }
  for (const i of roads) {
    const p: XY = [i % SIZE, Math.floor(i / SIZE)];
    if (grid[i] !== USED) add("road", p);
  }
  return { structures };
}

function chebyshev(a: XY, b: XY): number {
  return Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
}

function neighbours(x: number, y: number): XY[] {
  const out: XY[] = [];
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if ((dx || dy) && x + dx >= 0 && x + dx < SIZE && y + dy >= 0 && y + dy < SIZE) out.push([x + dx, y + dy]);
    }
  }
  return out;
}

/** 8-way breadth-first distances from `starts` over tiles where `passable` is true. */
function bfs(starts: XY[], passable: (x: number, y: number) => boolean): Float64Array {
  const dist = new Float64Array(SIZE * SIZE).fill(Infinity);
  const queue: number[] = [];
  for (const [x, y] of starts) {
    for (const [nx, ny] of neighbours(x, y)) {
      if (passable(nx, ny) && dist[idx(nx, ny)] === Infinity) {
        dist[idx(nx, ny)] = 1;
        queue.push(idx(nx, ny));
      }
    }
  }
  for (let head = 0; head < queue.length; head++) {
    const i = queue[head];
    const x = i % SIZE;
    const y = Math.floor(i / SIZE);
    for (const [nx, ny] of neighbours(x, y)) {
      const j = idx(nx, ny);
      if (dist[j] === Infinity && passable(nx, ny)) {
        dist[j] = dist[i] + 1;
        queue.push(j);
      }
    }
  }
  return dist;
}

/** Closest 4x4 block that is entirely free, measured from its centre to the anchor. */
function findLabSpot(grid: Uint8Array, roadDist: Float64Array, anchor: XY): XY | null {
  let best: XY | null = null;
  let bestScore = Infinity;
  for (let y = 2; y <= 44; y++) {
    for (let x = 2; x <= 44; x++) {
      let ok = true;
      for (let dy = 0; dy < 4 && ok; dy++) {
        for (let dx = 0; dx < 4 && ok; dx++) {
          if (grid[idx(x + dx, y + dy)] !== FREE) ok = false;
        }
      }
      if (!ok) continue;
      // Must connect to the road network, and sit outside the core (range >= 4).
      const reach = Math.min(...LAB_ROADS.map(([dx, dy]) => roadDist[idx(x + dx, y + dy)]));
      const d = chebyshev([x + 1.5, y + 1.5] as XY, anchor);
      if (reach === Infinity || d < 5) continue;
      if (d < bestScore) {
        bestScore = d;
        best = [x, y];
      }
    }
  }
  return best;
}

/**
 * Cheapest 8-way path from `from` to next to `to`, preferring existing planned roads,
 * avoiding walls and planned structures. Returns tile indices (excluding endpoints).
 */
function pathTo(grid: Uint8Array, isWall: PlannerInput["isWall"], from: XY, to: XY, roads: Set<number>): number[] {
  const cost = new Float64Array(SIZE * SIZE).fill(Infinity);
  const prev = new Int32Array(SIZE * SIZE).fill(-1);
  const start = idx(from[0], from[1]);
  cost[start] = 0;
  // Small grid: a simple bucketed Dijkstra is plenty fast.
  const buckets: number[][] = [[start]];
  for (let c = 0; c < buckets.length; c++) {
    const bucket = buckets[c];
    if (!bucket) continue;
    for (const i of bucket) {
      if (cost[i] !== c) continue;
      const x = i % SIZE;
      const y = Math.floor(i / SIZE);
      if (chebyshev([x, y], to) <= 1) return unwind(prev, i, start);
      for (const [nx, ny] of neighbours(x, y)) {
        const j = idx(nx, ny);
        if (isWall(nx, ny) || nx === 0 || ny === 0 || nx === 49 || ny === 49) continue;
        if (grid[j] === USED && !roads.has(j)) continue; // can't path through structures
        const step = roads.has(j) ? 1 : 2;
        if (c + step < cost[j]) {
          cost[j] = c + step;
          prev[j] = i;
          (buckets[c + step] ??= []).push(j);
        }
      }
    }
  }
  return [];
}

function unwind(prev: Int32Array, end: number, start: number): number[] {
  const out: number[] = [];
  for (let i = end; i !== start && i !== -1; i = prev[i]) out.push(i);
  return out;
}
