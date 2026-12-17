import type { Colony } from "../colony/colony";
import { logger } from "../core/log";
import { miningSites } from "../mining/sites";
import { planRoom, PlannedType, XY } from "./planner";

const log = logger("planner");

/** Bump to make every room re-plan (e.g. after changing the layout rules). */
const PLAN_VERSION = 1;
/** Don't queue more than this many construction sites in a room at once. */
const MAX_SITES = 5;

/** Order in which planned structures are built as RCL allows. */
const BUILD_ORDER: PlannedType[] = [
  "spawn",
  "extension",
  "tower",
  "storage",
  "link",
  "terminal",
  "lab",
  "factory",
  "powerSpawn",
  "nuker",
  "observer",
];

const STRUCTURE: Record<PlannedType, BuildableStructureConstant> = {
  spawn: STRUCTURE_SPAWN,
  extension: STRUCTURE_EXTENSION,
  storage: STRUCTURE_STORAGE,
  link: STRUCTURE_LINK,
  terminal: STRUCTURE_TERMINAL,
  tower: STRUCTURE_TOWER,
  factory: STRUCTURE_FACTORY,
  powerSpawn: STRUCTURE_POWER_SPAWN,
  nuker: STRUCTURE_NUKER,
  observer: STRUCTURE_OBSERVER,
  lab: STRUCTURE_LAB,
  road: STRUCTURE_ROAD,
};

/** The colony's plan, computing and saving it to Memory the first time. */
export function getPlan(colony: Colony): Partial<Record<PlannedType, XY[]>> | null {
  const mem = (Memory.rooms[colony.name] ??= {});
  if (!mem.plan || mem.plan.version !== PLAN_VERSION) {
    const anchor = colony.spawns[0];
    if (!anchor) return null; // place the first spawn by hand in a new room
    const cpu = Game.cpu.getUsed();
    const terrain = colony.room.getTerrain();
    const mineral = colony.room.find(FIND_MINERALS)[0];
    const plan = planRoom({
      isWall: (x, y) => terrain.get(x, y) === TERRAIN_MASK_WALL,
      anchor: [anchor.pos.x, anchor.pos.y],
      controller: [colony.controller.pos.x, colony.controller.pos.y],
      sources: colony.sources.map((s) => [s.pos.x, s.pos.y] as XY),
      mineral: mineral ? [mineral.pos.x, mineral.pos.y] : undefined,
      miningSpots: miningSites(colony).map((s) => [s.pos.x, s.pos.y] as XY),
    });
    const packed: Record<string, number[]> = {};
    for (const [type, list] of Object.entries(plan.structures)) {
      packed[type] = list!.map(([x, y]) => x * 50 + y);
    }
    mem.plan = { version: PLAN_VERSION, structures: packed };
    log.info(`Planned ${colony.name} in ${(Game.cpu.getUsed() - cpu).toFixed(1)} CPU`);
  }
  const out: Partial<Record<PlannedType, XY[]>> = {};
  for (const [type, list] of Object.entries(mem.plan.structures)) {
    out[type as PlannedType] = list.map((n) => [Math.floor(n / 50), n % 50] as XY);
  }
  return out;
}

/**
 * Place construction sites for whatever the plan has and the current RCL allows.
 * A few at a time, highest priority first; roads only once nothing else is pending.
 */
export function placeConstructionSites(colony: Colony): void {
  const plan = getPlan(colony);
  if (!plan) return;
  const room = colony.room;
  const sites = room.find(FIND_MY_CONSTRUCTION_SITES);
  let budget = MAX_SITES - sites.length;
  if (budget <= 0) return;

  const structures = room.find(FIND_STRUCTURES);
  const countOf = (type: StructureConstant) =>
    structures.filter((s) => s.structureType === type).length +
    sites.filter((s) => s.structureType === type).length;

  for (const type of BUILD_ORDER) {
    const structureType = STRUCTURE[type];
    const allowed = CONTROLLER_STRUCTURES[structureType][colony.rcl] ?? 0;
    let have = countOf(structureType);
    for (const [x, y] of plan[type] ?? []) {
      if (have >= allowed || budget <= 0) break;
      if (room.createConstructionSite(x, y, structureType) === OK) {
        have++;
        budget--;
      }
    }
    if (budget <= 0) return;
  }

  // Roads from RCL 3, once the important structures are done.
  if (colony.rcl >= 3 && sites.length === 0) {
    for (const [x, y] of plan.road ?? []) {
      if (budget <= 0) break;
      if (room.createConstructionSite(x, y, STRUCTURE_ROAD) === OK) budget--;
    }
  }
}

const GLYPH: Partial<Record<PlannedType, string>> = {
  spawn: "S", extension: "e", storage: "T", link: "k", terminal: "M", tower: "t",
  factory: "F", powerSpawn: "P", nuker: "N", observer: "O", lab: "L",
};

/** Draw the plan in the room. Toggle with `Memory.showPlans = true`. */
export function drawPlan(colony: Colony): void {
  if (!Memory.showPlans) return;
  const plan = getPlan(colony);
  if (!plan) return;
  const v = colony.room.visual;
  for (const [type, list] of Object.entries(plan)) {
    for (const [x, y] of list!) {
      if (type === "road") v.circle(x, y, { radius: 0.15, fill: "#888" });
      else v.text(GLYPH[type as PlannedType] ?? "?", x, y + 0.25, { color: "#ccc", font: 0.6 });
    }
  }
}
