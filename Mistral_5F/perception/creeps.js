// =============================================================================
// MISTRAL_5F - Creep Perception
// Aggregates creep states and updates memory
// =============================================================================

const Constants = require('core/constants');
const MemoryManager = require('core/memory');

/**
 * Scan all creeps and update their memory
 */
function scanCreeps() {
    let totalCreeps = 0;
    
    for (const creepName in Game.creeps) {
        const creep = Game.creeps[creepName];
        totalCreeps++;
        
        // Ensure creep has memory entry - sync from creep.memory on first scan
        if (!Memory.creeps[creep.id]) {
            const role = creep.memory.role || inferRole(creep);
            MemoryManager.getCreep(creep.id, role, creep.room.name);
            
            // Copy spawn-time memory fields to custom memory
            const mem = Memory.creeps[creep.id];
            if (creep.memory.sourceId) mem.sourceId = creep.memory.sourceId;
            if (creep.memory.targetRoom) mem.targetRoom = creep.memory.targetRoom;
            if (creep.memory.tier !== undefined) mem.tier = creep.memory.tier;
        }
        
        const mem = Memory.creeps[creep.id];
        
        // Update dynamic state
        mem.state = mem.state || {};
        mem.state.hits = creep.hits;
        mem.state.hitsMax = creep.hitsMax;
        mem.state.carryUsed = creep.store.getUsedCapacity();
        mem.state.carryFree = creep.store.getFreeCapacity();
        mem.state.room = creep.room.name;
        mem.state.spawning = creep.spawning;
        
        // Clear task if creep is dead or task is invalid
        if (mem.task && !isTaskValid(creep, mem.task)) {
            mem.task = null;
        }
    }
    
    Memory.empire.stats.totalCreeps = totalCreeps;
}

/**
 * Infer role from creep body (fallback for recovery)
 * @param {Creep} creep
 * @returns {string}
 */
function inferRole(creep) {
    const body = creep.body;
    
    if (body.some(p => p.type === CLAIM)) return Constants.ROLE.CLAIMER;
    if (body.some(p => p.type === ATTACK) || body.some(p => p.type === RANGED_ATTACK)) {
        return Constants.ROLE.DEFENDER;
    }
    
    const workParts = body.filter(p => p.type === WORK).length;
    const carryParts = body.filter(p => p.type === CARRY).length;
    
    if (workParts > carryParts) {
        // Could be harvester, builder, or upgrader
        return Constants.ROLE.HARVESTER;
    }
    if (carryParts > workParts) {
        return Constants.ROLE.HAULER;
    }
    
    return Constants.ROLE.HARVESTER;
}

/**
 * Check if a creep's current task is still valid
 * @param {Creep} creep
 * @param {object} task
 * @returns {boolean}
 */
function isTaskValid(creep, task) {
    if (!task || !task.type) return false;
    
    switch (task.type) {
        case 'harvest':
            return task.target && Game.getObjectById(task.target);
        case 'deliver':
        case 'transfer':
            return task.target && Game.getObjectById(task.target);
        case 'build':
            return task.target && Game.getObjectById(task.target);
        case 'repair':
            return task.target && Game.getObjectById(task.target);
        case 'upgrade':
            return task.target && Game.getObjectById(task.target);
        case 'claim':
            return task.target && Game.getObjectById(task.target);
        case 'attack':
            return task.target && Game.getObjectById(task.target);
        default:
            return true;
    }
}

/**
 * Get creeps by role
 * @param {string} role
 * @param {string} [roomName] - Optional filter by room
 * @returns {Creep[]}
 */
function getCreepsByRole(role, roomName = null) {
    const result = [];
    for (const creepName in Game.creeps) {
        const creep = Game.creeps[creepName];
        const mem = Memory.creeps[creep.id];
        if (mem && mem.role === role) {
            if (!roomName || mem.room === roomName || creep.room.name === roomName) {
                result.push(creep);
            }
        }
    }
    return result;
}

/**
 * Get idle creeps (no current task)
 * @param {string} [roomName] - Optional filter by room
 * @returns {Creep[]}
 */
function getIdleCreeps(roomName = null) {
    const result = [];
    for (const creepName in Game.creeps) {
        const creep = Game.creeps[creepName];
        const mem = Memory.creeps[creep.id];
        if (mem && !mem.task && !creep.spawning) {
            if (!roomName || mem.room === roomName || creep.room.name === roomName) {
                result.push(creep);
            }
        }
    }
    return result;
}

module.exports = {
    scanCreeps,
    getCreepsByRole,
    getIdleCreeps,
    isTaskValid
};
