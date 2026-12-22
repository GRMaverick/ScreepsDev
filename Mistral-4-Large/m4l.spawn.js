const config = require('m4l.config');
const utils = require('m4l.utils');

// Keeps the creep population at target levels, spawning one creep per tick in
// priority order: harvesters, upgraders, then builders/repairers only while
// there is work for them.
module.exports.run = function (room) {
  const spawn = room.find(FIND_MY_SPAWNS)[0];
  if (!spawn || spawn.spawning) return;

  const hasSites = room.find(FIND_CONSTRUCTION_SITES).length > 0;
  const needsRepair =
    room.find(FIND_STRUCTURES, {
      filter: (s) =>
        s.hits < s.hitsMax * config.repairThreshold &&
        s.structureType !== STRUCTURE_WALL &&
        s.structureType !== STRUCTURE_RAMPART,
    }).length > 0;

  const plan = [
    ['harvester', config.population.harvester],
    ['upgrader', config.population.upgrader],
    ['builder', hasSites ? config.population.builder : 0],
    ['repairer', needsRepair ? config.population.repairer : 0],
  ];

  for (const entry of plan) {
    const role = entry[0];
    const target = entry[1];
    if (utils.countRole(role) >= target) continue;
    const body = utils.bestBody(role, room.energyAvailable);
    if (!body) continue;
    Memory.spawnCounter = (Memory.spawnCounter || 0) + 1;
    const name = role + '-' + Memory.spawnCounter;
    const result = spawn.spawnCreep(body, name, { memory: { role: role, room: room.name } });
    if (result === OK) {
      utils.log('Spawning ' + name + ' in ' + room.name);
      return;
    }
  }
};
