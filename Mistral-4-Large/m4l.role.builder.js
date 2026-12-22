const utils = require('m4l.utils');

// Builds construction sites. When there is nothing to build it helps upgrade
// the controller so the colony never idles.
module.exports.run = function (creep) {
  if (creep.store.getUsedCapacity(RESOURCE_ENERGY) < creep.store.getCapacity()) {
    if (!utils.sourceEnergy(creep)) utils.harvestFallback(creep);
    return;
  }
  const site = creep.pos.findClosestByRange(FIND_CONSTRUCTION_SITES);
  if (site) {
    if (creep.build(site) === ERR_NOT_IN_RANGE) creep.moveTo(site);
    return;
  }
  const controller = creep.room.controller;
  if (creep.upgradeController(controller) === ERR_NOT_IN_RANGE) creep.moveTo(controller);
};
