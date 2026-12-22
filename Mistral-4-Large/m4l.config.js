module.exports = {
  population: {
    harvester: 4,
    upgrader: 2,
    builder: 2,
    repairer: 1,
  },

  // Body templates per role, ordered largest first. The largest template the
  // room can currently afford is used, so creeps scale up as the colony grows.
  bodies: {
    harvester: [
      [WORK, WORK, WORK, WORK, CARRY, CARRY, CARRY, CARRY, MOVE, MOVE, MOVE, MOVE],
      [WORK, WORK, WORK, CARRY, CARRY, CARRY, MOVE, MOVE, MOVE],
      [WORK, WORK, CARRY, CARRY, MOVE, MOVE],
      [WORK, WORK, CARRY, MOVE],
      [WORK, CARRY, MOVE],
    ],
    upgrader: [
      [WORK, WORK, WORK, CARRY, CARRY, CARRY, MOVE, MOVE, MOVE],
      [WORK, WORK, CARRY, CARRY, MOVE, MOVE],
      [WORK, WORK, CARRY, MOVE],
      [WORK, CARRY, MOVE],
    ],
    builder: [
      [WORK, WORK, WORK, CARRY, CARRY, CARRY, MOVE, MOVE, MOVE],
      [WORK, WORK, CARRY, CARRY, MOVE, MOVE],
      [WORK, WORK, CARRY, MOVE],
      [WORK, CARRY, MOVE],
    ],
    repairer: [
      [WORK, WORK, CARRY, CARRY, MOVE, MOVE],
      [WORK, WORK, CARRY, MOVE],
      [WORK, CARRY, MOVE],
    ],
  },

  // Repair structures below this fraction of their hits.
  repairThreshold: 0.75,

  // Ticks between planner passes per room.
  plannerInterval: 5,

  // Keep total construction sites under the per-player cap of 100.
  maxConstructionSites: 90,
};
