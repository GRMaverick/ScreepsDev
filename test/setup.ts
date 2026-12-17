// Game constants that pure modules reference. Add more as tests need them.
const g = globalThis as Record<string, unknown>;
Object.assign(g, {
  WORK: "work",
  CARRY: "carry",
  MOVE: "move",
  ATTACK: "attack",
  RANGED_ATTACK: "ranged_attack",
  HEAL: "heal",
  CLAIM: "claim",
  TOUGH: "tough",
  TERRAIN_MASK_WALL: 1,
  TERRAIN_MASK_SWAMP: 2,
});
