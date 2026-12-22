function Log(msg) {
    if (Memory.LogTasks) {
        console.log('[Tasks] ' + msg);
    }
}

module.exports.HarvestTask = function(targetId) {
    return { type: 'harvest', targetId: targetId };
};

module.exports.Harvest = function(creep, task) {
    if (creep.store.getFreeCapacity() === 0) {
        return true;
    }
    const target = Game.getObjectById(task.targetId);
    if (!target) return true;
    
    const result = creep.harvest(target);
    if (result === OK) {
        return false;
    } else if (result === ERR_NOT_IN_RANGE) {
        creep.moveTo(target);
        return false;
    }
    return true;
};

module.exports.UpgradeTask = function(targetId) {
    return { type: 'upgrade', targetId: targetId };
};

module.exports.Upgrade = function(creep, task) {
    if (creep.store.getUsedCapacity(RESOURCE_ENERGY) === 0) {
        return true;
    }
    const target = Game.getObjectById(task.targetId);
    if (!target) return true;
    
    const result = creep.upgradeController(target);
    if (result === OK) {
        return false;
    } else if (result === ERR_NOT_IN_RANGE) {
        creep.moveTo(target);
        return false;
    }
    return true;
};

module.exports.BuildTask = function(targetId) {
    return { type: 'build', targetId: targetId };
};

module.exports.Build = function(creep, task) {
    if (creep.store.getUsedCapacity(RESOURCE_ENERGY) === 0) {
        return true;
    }
    const target = Game.getObjectById(task.targetId);
    if (!target) return true;
    
    const result = creep.build(target);
    if (result === OK) {
        return false;
    } else if (result === ERR_NOT_IN_RANGE) {
        creep.moveTo(target);
        return false;
    }
    return true;
};

module.exports.TransferTask = function(targetId) {
    return { type: 'transfer', targetId: targetId };
};

module.exports.Transfer = function(creep, task) {
    if (creep.store.getUsedCapacity(RESOURCE_ENERGY) === 0) {
        return true;
    }
    const target = Game.getObjectById(task.targetId);
    if (!target) return true;
    
    const result = creep.transfer(target, RESOURCE_ENERGY);
    if (result === OK) {
        return true;
    } else if (result === ERR_NOT_IN_RANGE) {
        creep.moveTo(target);
        return false;
    }
    return true;
};
