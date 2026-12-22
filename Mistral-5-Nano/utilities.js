const Constants = require('constants');

module.exports.LogError = function(funcName, error) {
    if (!Memory.LogErrors) return;
    console.log(funcName + ': ERROR ' + error);
};

module.exports.GetActiveRoom = function() {
    for (let roomName in Game.rooms) {
        let room = Game.rooms[roomName];
        if (room.controller && room.controller.my) {
            return room;
        }
    }
    return null;
};

module.exports.GetSources = function(room) {
    return room.find(FIND_SOURCES);
};

module.exports.GetExtensions = function(room) {
    return room.find(FIND_STRUCTURES, {
        filter: s => s.structureType === STRUCTURE_EXTENSION
    });
};

module.exports.GetConstructionSites = function(room) {
    return room.find(FIND_CONSTRUCTION_SITES);
};

module.exports.GetSpawn = function(room) {
    return room.find(FIND_MY_SPAWNS)[0];
};

module.exports.CountCreeps = function(role) {
    let count = 0;
    for (let name in Game.creeps) {
        if (Game.creeps[name].memory.role === role) {
            count++;
        }
    }
    return count;
};

module.exports.GetAvailableEnergyTargets = function(room) {
    const targets = [];
    const spawn = module.exports.GetSpawn(room);
    if (spawn && spawn.store.getFreeCapacity(RESOURCE_ENERGY) > 0) {
        targets.push(spawn);
    }
    const extensions = module.exports.GetExtensions(room);
    for (let ext of extensions) {
        if (ext.store.getFreeCapacity(RESOURCE_ENERGY) > 0) {
            targets.push(ext);
        }
    }
    return targets;
};
