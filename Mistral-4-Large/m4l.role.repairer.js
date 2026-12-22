const config = require('m4l.config');
const utils = require('m4l.utils');

// Repairs damaged structures (roads first, walls/ramparts ignored). When
// nothing needs repair it helps upgrade the controller.
module.exports.run = function (creep) {
  if (creep.store.getUsedCapacity(RESOURCE_ENERGY) < creep.store.getCapacity()) {
    if (!utils.sourceEnergy(creep)) utils.harvestFallback(creep);
    return;
  }

  const damaged = creep.room.find(FIND_STRUCTURES, {
    filter: (s) =>
      s.hits < s.hitsMax * config.repairThreshold &&
      s.structureType !== STRUCTURE_WALL &&
      s.structureType !== STRUCTURE_RAMPART,
  });
  const roads = damaged.filter((s) => s.structureType === STRUCTURE_ROAD);
  const target = roads.length
    ? creep.pos.findClosestByRange(roads)
    : damaged.length
      ? creep.pos.findClosestByRange(damaged)
      : null;

  if (target) {
    if (creep.repair(target) === ERR_NOT_IN_RANGE) creep.moveTo(target);
    return;
  }
  const controller = creep.room.controller;
  if (creep.upgradeController(controller) === ERR_NOT_IN_RANGE) creep.moveTo(controller);
};
