// =============================================================================
// MISTRAL_5F - Harvester Role
// Harvests energy from sources and delivers to spawns/extensions
// =============================================================================

const Constants = require('core/constants');

/**
 * Run harvester behavior
 * State machine: harvest → deliver → harvest → ...
 * @param {Creep} creep
 * @param {object} mem - Creep memory
 */
function run(creep, mem) {
    // Initialize state
    if (!mem.state) mem.state = {};
    if (mem.state.mode === undefined) {
        mem.state.mode = 'harvest';
    }
    
    // State transitions
    if (mem.state.mode === 'harvest' && creep.store.getFreeCapacity() === 0) {
        mem.state.mode = 'deliver';
    } else if (mem.state.mode === 'deliver' && creep.store[RESOURCE_ENERGY] === 0) {
        mem.state.mode = 'harvest';
    }
    
    // Execute current mode
    switch (mem.state.mode) {
        case 'harvest':
            runHarvest(creep, mem);
            break;
        case 'deliver':
            runDeliver(creep, mem);
            break;
    }
}

/**
 * Harvest energy from assigned source
 */
function runHarvest(creep, mem) {
    // Find source to harvest
    let source = null;
    
    if (mem.sourceId) {
        source = Game.getObjectById(mem.sourceId);
    }
    
    if (!source) {
        // Find nearest source with space
        const sources = creep.room.find(FIND_SOURCES);
        source = creep.pos.findClosestByPath(sources, {
            filter: s => countHarvestersNear(s) < 3
        });
        
        if (source) {
            mem.sourceId = source.id;
        }
    }
    
    if (!source) {
        // No source available, help upgrade
        const controller = creep.room.controller;
        if (controller && creep.store[RESOURCE_ENERGY] > 0) {
            if (creep.upgradeController(controller) === ERR_NOT_IN_RANGE) {
                creep.moveTo(controller);
            }
        }
        return;
    }
    
    // Move to source and harvest
    if (creep.harvest(source) === ERR_NOT_IN_RANGE) {
        creep.moveTo(source, { 
            visualizePathStyle: { stroke: '#ffaa00' },
            reusePath: 15
        });
    }
}

/**
 * Deliver energy to spawns, extensions, or storage
 */
function runDeliver(creep, mem) {
    // Priority: spawns/extensions > storage > containers
    let target = creep.pos.findClosestByPath(FIND_MY_STRUCTURES, {
        filter: s => (s.structureType === STRUCTURE_SPAWN ||
                      s.structureType === STRUCTURE_EXTENSION) &&
                     s.store.getFreeCapacity(RESOURCE_ENERGY) > 0
    });
    
    if (!target && creep.room.storage) {
        target = creep.room.storage;
    }
    
    if (!target) {
        // Find container with space
        target = creep.pos.findClosestByPath(FIND_STRUCTURES, {
            filter: s => s.structureType === STRUCTURE_CONTAINER &&
                         s.store.getFreeCapacity(RESOURCE_ENERGY) > 0
        });
    }
    
    if (target) {
        if (creep.transfer(target, RESOURCE_ENERGY) === ERR_NOT_IN_RANGE) {
            creep.moveTo(target, { 
                visualizePathStyle: { stroke: '#ffffff' },
                reusePath: 15
            });
        }
    } else {
        // Nowhere to deliver, drop energy or upgrade
        const controller = creep.room.controller;
        if (controller) {
            if (creep.upgradeController(controller) === ERR_NOT_IN_RANGE) {
                creep.moveTo(controller);
            }
        }
    }
}

/**
 * Count harvesters near a source
 */
function countHarvestersNear(source) {
    return source.pos.findInRange(FIND_MY_CREEPS, 1, {
        filter: c => {
            const mem = Memory.creeps[c.id];
            return mem && mem.role === Constants.ROLE.HARVESTER;
        }
    }).length;
}

module.exports = { run };
