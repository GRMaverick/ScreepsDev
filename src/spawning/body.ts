/**
 * Body templates: describe a body as a repeating pattern and scale it to the energy available.
 *
 *   { pattern: [WORK, CARRY, MOVE] }              -> W C M, W W C C M M, ...
 *   { prefix: [CARRY, MOVE], pattern: [WORK], maxRepeats: 5 }
 */
export interface BodyTemplate {
  /** Parts always included once, before the pattern. */
  prefix?: BodyPartConstant[];
  /** Parts repeated as many times as energy allows. */
  pattern: BodyPartConstant[];
  /** Upper bound on pattern repeats. */
  maxRepeats?: number;
  /** Fewest repeats worth spawning; below this, buildBody returns null. Default 1. */
  minRepeats?: number;
}

export const MAX_BODY_PARTS = 50;

// Mirrors the game's BODYPART_COST so this module can be unit-tested outside the game.
const PART_COST: Record<string, number> = {
  move: 50,
  work: 100,
  carry: 50,
  attack: 80,
  ranged_attack: 150,
  heal: 250,
  claim: 600,
  tough: 10,
};

// Order parts so TOUGH soaks damage first and MOVE parts die last.
const PART_ORDER = ["tough", "work", "attack", "ranged_attack", "claim", "carry", "heal", "move"];

export function bodyCost(body: BodyPartConstant[]): number {
  return body.reduce((sum, part) => sum + PART_COST[part], 0);
}

/** Largest body the template allows within `energy`, or null if not even minRepeats fit. */
export function buildBody(template: BodyTemplate, energy: number): BodyPartConstant[] | null {
  const prefix = template.prefix ?? [];
  const prefixCost = bodyCost(prefix);
  const patternCost = bodyCost(template.pattern);
  const byEnergy = Math.floor((energy - prefixCost) / patternCost);
  const bySize = Math.floor((MAX_BODY_PARTS - prefix.length) / template.pattern.length);
  const repeats = Math.min(byEnergy, bySize, template.maxRepeats ?? Infinity);
  if (repeats < (template.minRepeats ?? 1)) return null;

  const body = [...prefix];
  for (let i = 0; i < repeats; i++) body.push(...template.pattern);
  return body.sort((a, b) => PART_ORDER.indexOf(a) - PART_ORDER.indexOf(b));
}

/** Ticks a body takes to spawn. */
export function spawnTime(body: BodyPartConstant[]): number {
  return body.length * 3; // CREEP_SPAWN_TIME
}
