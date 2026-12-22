// =============================================================================
// MISTRAL_5F - Upgrader Role
// Upgrades room controller to progress RCL
// =============================================================================

const Constants = require('core/constants');

/**
 * Run upgrader behavior
 * @param {Creep} creep
 * @param {object} mem - Creep memory
 */
function run(creep, mem) {
    if (!mem.state) mem.state = {};
    if (mem.state.mode === undefined) {
        mem.state.mode = 'gather';
    }
    
    // State transitions
    if (mem.state.mode === 'gather' && creep.store.getFreeCapacity() === 0) {
        mem.state.mode = 'upgrade';
    } else if (mem.state.mode === 'upgrade' && creep.store[RESOURCE_ENERGY] === 0) {
        mem.state.mode = 'gather';
    }
    
    switch (mem.state.mode) {
        case 'gather':
            runGather(creep, mem);
            break;
        case 'upgrade':
            runUpgrade(creep, mem);
            break;
    }
}

/**
 * Gather energy for upgrading
 */
function runGather(creep, mem) {
    const controller = creep.room.controller;
    if (!controller) return;
    
    // Try storage first
    if (creep.room.storage && creep.room.storage.store[RESOURCE_ENERGY] > 0) {
        if (creep.withdraw(creep.room.storage, RESOURCE_ENERGY) === ERR_NOT_IN_RANGE) {
            creep.moveTo(creep.room.storage);
        }
        return;
    }
    
    // Try containers near controller
    const container = creep.pos.findClosestByPath(FIND_STRUCTURES, {
        filter: s => s.structureType === STRUCTURE_CONTAINER &&
                     s.store[RESOURCE_ENERGY] > 0
    });
    if (container) {
        if (creep.withdraw(container, RESOURCE_ENERGY) === ERR_NOT_IN_RANGE) {
            creep.moveTo(container);
        }
        return;
    }
    
    // Fall back to harvesting
    const source = creep.pos.findClosestByPath(FIND_SOURCES);
    if (source) {
        if (creep.harvest(source) === ERR_NOT_IN_RANGE) {
            creep.moveTo(source);
        }
    }
}

/**
 * Upgrade the room controller
 */
function runUpgrade(creep, mem) {
    const controller = creep.room.controller;
    if (!controller) return;
    
    // Check if controller is downgradable soon - boost upgrade rate
    const ticksToDowngrade = controller.ticksToDowngrade;
    const shouldBoost = ticksToDowngrade && ticksToDowngrade < 1000;
    
    if (creep.upgradeController(controller) === ERR_NOT_IN_RANGE) {
        creep.moveTo(controller, { 
            visualizePathStyle: { stroke: '#ff00ff' },
            reusePath: 20,
            range: 3
        });
    }
    
    // Sign controller if we have a message
    if (creep.room.controller && !creep.room.controller.sign) {
        if (creep.pos.getRangeTo(controller) <= 1) {
            creep.signController(controller, 'Mistral_5F Bot - Learning in progress');
        }
    }
}

module.exports = { run };
