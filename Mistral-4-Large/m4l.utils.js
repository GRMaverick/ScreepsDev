const config = require('m4l.config');

function log(message) {
  console.log('[Mistral-4-Large] ' + message);
}

function cleanupMemory() {
  for (const name in Memory.creeps) {
    if (!Game.creeps[name]) delete Memory.creeps[name];
  }
}

function bodyCost(body) {
  let cost = 0;
  for (const part of body) cost += BODYPART_COST[part];
  return cost;
}

function bestBody(role, energyAvailable) {
  const templates = config.bodies[role] || [];
  for (const body of templates) {
    if (bodyCost(body) <= energyAvailable) return body;
  }
  return null;
}

function countRole(role) {
  let count = 0;
  for (const name in Game.creeps) {
    if (Game.creeps[name].memory.role === role) count++;
  }
  return count;
}

// Move energy from the best available source into the creep: containers or
// storage first, then dropped energy. Returns false when nothing is available,
// letting the caller fall back to harvesting a source directly.
function sourceEnergy(creep) {
  const containers = creep.room.find(FIND_STRUCTURES, {
    filter: (s) =>
      (s.structureType === STRUCTURE_CONTAINER || s.structureType === STRUCTURE_STORAGE) &&
      s.store.getUsedCapacity(RESOURCE_ENERGY) > 0,
  });
  if (containers.length) {
    const target = creep.pos.findClosestByRange(containers);
    if (creep.withdraw(target, RESOURCE_ENERGY) === ERR_NOT_IN_RANGE) creep.moveTo(target);
    return true;
  }

  const dropped = creep.pos.findClosestByRange(FIND_DROPPED_RESOURCES, {
    filter: (r) => r.resourceType === RESOURCE_ENERGY && r.amount > 0,
  });
  if (dropped) {
    if (creep.pickup(dropped) === ERR_NOT_IN_RANGE) creep.moveTo(dropped);
    return true;
  }

  return false;
}

// Emergency fallback used by non-harvester roles: harvest a source directly.
function harvestFallback(creep) {
  const source = creep.pos.findClosestByRange(FIND_SOURCES);
  if (source && creep.harvest(source) === ERR_NOT_IN_RANGE) creep.moveTo(source);
}

module.exports = { log, cleanupMemory, bodyCost, bestBody, countRole, sourceEnergy, harvestFallback };
