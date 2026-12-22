// =============================================================================
// MISTRAL_5F - Priority Arbitration
// Resolves task priorities and manages task assignment
// =============================================================================

const Constants = require('core/constants');
const MemoryManager = require('core/memory');

/**
 * Sort all tasks by priority across all rooms
 * @returns {object[]} Sorted task list
 */
function prioritizeAllTasks() {
    const allTasks = [];
    
    for (const roomName of Memory.empire.rooms) {
        const mem = Memory.rooms[roomName];
        if (mem && mem.tasks) {
            for (const task of mem.tasks) {
                allTasks.push(task);
            }
        }
    }
    
    // Sort by priority (highest first), then by distance to nearest idle creep
    allTasks.sort((a, b) => {
        if (b.priority !== a.priority) {
            return b.priority - a.priority;
        }
        // Secondary sort: prefer tasks in rooms with more idle creeps
        return 0;
    });
    
    return allTasks;
}

/**
 * Get tasks for a specific room, sorted by priority
 * @param {string} roomName
 * @returns {object[]}
 */
function getRoomTasks(roomName) {
    const mem = Memory.rooms[roomName];
    if (!mem || !mem.tasks) return [];
    
    return [...mem.tasks].sort((a, b) => b.priority - a.priority);
}

/**
 * Check if a task is already assigned to a creep
 * @param {object} task
 * @returns {string|null} Creep ID if assigned, null otherwise
 */
function getTaskAssignee(task) {
    for (const creepId in Memory.creeps) {
        const mem = Memory.creeps[creepId];
        if (mem.task && 
            mem.task.type === task.type && 
            mem.task.target === task.target) {
            return creepId;
        }
    }
    return null;
}

/**
 * Get unassigned tasks (not currently assigned to any creep)
 * @param {string} [roomName] - Optional room filter
 * @returns {object[]}
 */
function getUnassignedTasks(roomName = null) {
    const tasks = roomName ? getRoomTasks(roomName) : prioritizeAllTasks();
    
    return tasks.filter(task => {
        // Some tasks can have multiple assignees (harvest, build)
        if (task.type === 'harvest' || task.type === 'build' || task.type === 'upgrade') {
            return true; // These are handled differently
        }
        return getTaskAssignee(task) === null;
    });
}

/**
 * Calculate task score for a specific creep
 * Higher score = better match
 * @param {Creep} creep
 * @param {object} task
 * @returns {number}
 */
function calculateTaskScore(creep, task) {
    let score = task.priority * 10;
    const mem = Memory.creeps[creep.id];
    
    // Role compatibility bonus
    if (mem) {
        switch (task.type) {
            case 'harvest':
                if (mem.role === Constants.ROLE.HARVESTER) score += 50;
                break;
            case 'build':
            case 'repair':
                if (mem.role === Constants.ROLE.BUILDER) score += 50;
                break;
            case 'upgrade':
                if (mem.role === Constants.ROLE.UPGRADER) score += 50;
                break;
            case 'pickup':
            case 'empty':
            case 'deliver':
                if (mem.role === Constants.ROLE.HAULER) score += 50;
                break;
            case 'attack':
                if (mem.role === Constants.ROLE.DEFENDER) score += 100;
                break;
            case 'claim':
                if (mem.role === Constants.ROLE.CLAIMER) score += 100;
                break;
        }
    }
    
    // Distance penalty
    if (task.pos) {
        const distance = creep.pos.getRangeTo(task.pos.x, task.pos.y);
        score -= distance * 2;
    }
    
    // Energy state bonus/penalty
    const energyRatio = creep.store.getUsedCapacity(RESOURCE_ENERGY) / creep.store.getCapacity();
    if (task.type === 'harvest' || task.type === 'pickup') {
        // Prefer empty creeps for gathering
        score += (1 - energyRatio) * 20;
    } else if (task.type === 'build' || task.type === 'repair' || 
               task.type === 'upgrade' || task.type === 'deliver') {
        // Prefer full creeps for delivery tasks
        score += energyRatio * 20;
    }
    
    return score;
}

module.exports = {
    prioritizeAllTasks,
    getRoomTasks,
    getTaskAssignee,
    getUnassignedTasks,
    calculateTaskScore
};
