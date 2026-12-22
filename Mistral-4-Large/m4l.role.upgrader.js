const utils = require('m4l.utils');

// Pulls energy from containers/dropped piles (falling back to harvesting)
// and keeps the Room Controller upgraded.
module.exports.run = function (creep) {
  if (creep.store.getUsedCapacity(RESOURCE_ENERGY) < creep.store.getCapacity()) {
    if (!utils.sourceEnergy(creep)) utils.harvestFallback(creep);
    return;
  }
  const controller = creep.room.controller;
  if (creep.upgradeController(controller) === ERR_NOT_IN_RANGE) creep.moveTo(controller);
};
