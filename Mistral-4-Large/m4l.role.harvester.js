// Mines an assigned source and feeds spawn/extensions first, then containers,
// then drops energy on the ground as a last resort.
module.exports.run = function (creep) {
  if (creep.memory.sourceId === undefined || !Game.getObjectById(creep.memory.sourceId)) {
    const sources = creep.room.find(FIND_SOURCES);
    let best = null;
    let bestCount = Infinity;
    for (const source of sources) {
      let count = 0;
      for (const name in Game.creeps) {
        const other = Game.creeps[name];
        if (other.memory.role === 'harvester' && other.memory.sourceId === source.id) count++;
      }
      if (count < bestCount) {
        bestCount = count;
        best = source;
      }
    }
    if (best) creep.memory.sourceId = best.id;
  }
  const source = Game.getObjectById(creep.memory.sourceId);
  if (!source) return;

  if (creep.store.getUsedCapacity(RESOURCE_ENERGY) < creep.store.getCapacity()) {
    if (creep.harvest(source) === ERR_NOT_IN_RANGE) creep.moveTo(source);
    return;
  }

  const spawnTargets = creep.room.find(FIND_STRUCTURES, {
    filter: (s) =>
      (s.structureType === STRUCTURE_SPAWN || s.structureType === STRUCTURE_EXTENSION) &&
      s.store.getFreeCapacity(RESOURCE_ENERGY) > 0,
  });
  if (spawnTargets.length) {
    const target = creep.pos.findClosestByRange(spawnTargets);
    if (creep.transfer(target, RESOURCE_ENERGY) === ERR_NOT_IN_RANGE) creep.moveTo(target);
    return;
  }

  const containers = creep.room.find(FIND_STRUCTURES, {
    filter: (s) => s.structureType === STRUCTURE_CONTAINER && s.store.getFreeCapacity(RESOURCE_ENERGY) > 0,
  });
  if (containers.length) {
    const target = creep.pos.findClosestByRange(containers);
    if (creep.transfer(target, RESOURCE_ENERGY) === ERR_NOT_IN_RANGE) creep.moveTo(target);
    return;
  }

  creep.drop(RESOURCE_ENERGY);
};
