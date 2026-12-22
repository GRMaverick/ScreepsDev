// =============================================================================
// MISTRAL_5F - Creep Execution
// Runs creep behaviors based on assigned tasks and roles
// =============================================================================

const Constants = require('core/constants');
const MemoryManager = require('core/memory');

// Import role behaviors
// These will be implemented in the roles/ directory
const RoleBehaviors = {
    [Constants.ROLE.HARVESTER]: require('roles/harvester'),
    [Constants.ROLE.HAULER]: require('roles/hauler'),
    [Constants.ROLE.BUILDER]: require('roles/builder'),
    [Constants.ROLE.UPGRADER]: require('roles/upgrader'),
    [Constants.ROLE.DEFENDER]: require('roles/defender'),
    [Constants.ROLE.CLAIMER]: require('roles/claimer')
};

/**
 * Execute all creep behaviors
 */
function executeCreeps() {
    for (const creepName in Game.creeps) {
        const creep = Game.creeps[creepName];
        
        if (creep.spawning) continue;
        
        const mem = Memory.creeps[creep.id];
        if (!mem) continue;
        
        executeCreep(creep, mem);
    }
}

/**
 * Execute a single creep's behavior
 * @param {Creep} creep
 * @param {object} mem - Creep memory
 */
function executeCreep(creep, mem) {
    const behavior = RoleBehaviors[mem.role];
    
    if (!behavior) {
        // Unknown role - try to run generic task
        if (mem.task) {
            executeTask(creep, mem.task);
        }
        return;
    }
    
    try {
        behavior.run(creep, mem);
    } catch (e) {
        console.log(`[Execution] Error running ${mem.role} ${creep.name}: ${e}`);
    }
}

/**
 * Execute a generic task (fallback for unknown roles)
 * @param {Creep} creep
 * @param {object} task
 * @returns {boolean} True if task is complete
 */
function executeTask(creep, task) {
    const target = task.target ? Game.getObjectById(task.target) : null;
    
    switch (task.type) {
        case 'harvest':
            if (!target) return true;
            if (creep.store.getFreeCapacity() === 0) return true;
            if (creep.harvest(target) === ERR_NOT_IN_RANGE) {
                creep.moveTo(target, { visualizePathStyle: { stroke: '#ffaa00' } });
            }
            return false;
            
        case 'deliver':
        case 'transfer':
            if (!target) return true;
            if (creep.store[RESOURCE_ENERGY] === 0) return true;
            if (creep.transfer(target, RESOURCE_ENERGY) === ERR_NOT_IN_RANGE) {
                creep.moveTo(target, { visualizePathStyle: { stroke: '#ffffff' } });
            }
            return false;
            
        case 'build':
            if (!target) return true;
            if (creep.store[RESOURCE_ENERGY] === 0) return true;
            if (creep.build(target) === ERR_NOT_IN_RANGE) {
                creep.moveTo(target, { visualizePathStyle: { stroke: '#00ff00' } });
            }
            return false;
            
        case 'repair':
            if (!target) return true;
            if (creep.store[RESOURCE_ENERGY] === 0) return true;
            if (creep.repair(target) === ERR_NOT_IN_RANGE) {
                creep.moveTo(target, { visualizePathStyle: { stroke: '#00ffff' } });
            }
            return false;
            
        case 'upgrade':
            if (!target) return true;
            if (creep.store[RESOURCE_ENERGY] === 0) return true;
            if (creep.upgradeController(target) === ERR_NOT_IN_RANGE) {
                creep.moveTo(target, { visualizePathStyle: { stroke: '#ff00ff' } });
            }
            return false;
            
        case 'pickup':
            if (!target) return true;
            if (creep.store.getFreeCapacity() === 0) return true;
            if (creep.pickup(target) === ERR_NOT_IN_RANGE) {
                creep.moveTo(target, { visualizePathStyle: { stroke: '#ffff00' } });
            }
            return false;
            
        case 'attack':
            if (!target) return true;
            if (creep.attack(target) === ERR_NOT_IN_RANGE) {
                creep.moveTo(target, { visualizePathStyle: { stroke: '#ff0000' } });
            }
            return false;
            
        case 'claim':
            if (!target) return true;
            if (creep.claimController(target) === ERR_NOT_IN_RANGE) {
                creep.moveTo(target, { visualizePathStyle: { stroke: '#aa00ff' } });
            }
            return false;
            
        default:
            return true;
    }
}

/**
 * Clear completed tasks from creeps
 */
function cleanupCompletedTasks() {
    for (const creepName in Game.creeps) {
        const creep = Game.creeps[creepName];
        const mem = Memory.creeps[creep.id];
        
        if (mem && mem.task) {
            if (executeTask(creep, mem.task)) {
                mem.task = null;
            }
        }
    }
}

module.exports = {
    executeCreeps,
    executeCreep,
    executeTask
};
