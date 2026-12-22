const utils = require('m4l.utils');
const planner = require('m4l.planner');
const spawner = require('m4l.spawn');

const roles = {
  harvester: require('m4l.role.harvester'),
  upgrader: require('m4l.role.upgrader'),
  builder: require('m4l.role.builder'),
  repairer: require('m4l.role.repairer'),
};

module.exports.loop = function () {
  utils.cleanupMemory();

  for (const roomName in Game.rooms) {
    const room = Game.rooms[roomName];
    if (!room.controller || !room.controller.my) continue;

    planner.run(room);
    spawner.run(room);

    for (const creepName in Game.creeps) {
      const creep = Game.creeps[creepName];
      if (creep.room.name !== room.name) continue;
      const role = roles[creep.memory.role];
      if (role) role.run(creep);
    }
  }
};
