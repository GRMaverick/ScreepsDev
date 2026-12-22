// =============================================================================
// MISTRAL_5F - Task Assignment
// Matches idle creeps to tasks based on scores
// =============================================================================

const Constants = require('core/constants');
const MemoryManager = require('core/memory');
const Priorities = require('arbitration/priorities');

/**
 * Assign tasks to all idle creeps
 */
function assignTasks() {
    // Get all idle creeps
    const idleCreeps = getIdleCreeps();
    
    if (idleCreeps.length === 0) return;
    
    // Get unassigned tasks
    const tasks = Priorities.getUnassignedTasks();
    
    if (tasks.length === 0) return;
    
    if (Constants.DEBUG.ARBITRATION) {
        console.log(`[Assignment] ${idleCreeps.length} idle creeps, ${tasks.length} tasks`);
    }
    
    // For each idle creep, find the best task
    for (const creep of idleCreeps) {
        assignBestTask(creep, tasks);
    }
}

/**
 * Assign the best task to a specific creep
 * @param {Creep} creep
 * @param {object[]} availableTasks
 */
function assignBestTask(creep, availableTasks) {
    const mem = Memory.creeps[creep.id];
    if (!mem) return;
    
    let bestTask = null;
    let bestScore = -Infinity;
    
    for (const task of availableTasks) {
        // Skip tasks in different rooms (unless creep is a hauler/claimer)
        if (task.room && task.room !== creep.room.name &&
            mem.role !== Constants.ROLE.HAULER &&
            mem.role !== Constants.ROLE.CLAIMER) {
            continue;
        }
        
        // Check role compatibility
        if (!isRoleCompatible(mem.role, task.type)) {
            continue;
        }
        
        const score = Priorities.calculateTaskScore(creep, task);
        if (score > bestScore) {
            bestScore = score;
            bestTask = task;
        }
    }
    
    if (bestTask) {
        mem.task = { ...bestTask, assignedAt: Game.time };
        
        if (Constants.DEBUG.ARBITRATION) {
            console.log(`[Assignment] ${creep.name} (${mem.role}) → ${bestTask.type} (score: ${bestScore.toFixed(1)})`);
        }
    }
}

/**
 * Check if a role is compatible with a task type
 * @param {string} role
 * @param {string} taskType
 * @returns {boolean}
 */
function isRoleCompatible(role, taskType) {
    switch (role) {
        case Constants.ROLE.HARVESTER:
            return ['harvest', 'deliver', 'upgrade', 'build'].includes(taskType);
        case Constants.ROLE.HAULER:
            return ['pickup', 'empty', 'deliver', 'transfer'].includes(taskType);
        case Constants.ROLE.BUILDER:
            return ['build', 'repair', 'harvest'].includes(taskType);
        case Constants.ROLE.UPGRADER:
            return ['upgrade', 'harvest'].includes(taskType);
        case Constants.ROLE.DEFENDER:
            return ['attack', 'defend', 'heal'].includes(taskType);
        case Constants.ROLE.CLAIMER:
            return ['claim', 'reserve', 'move'].includes(taskType);
        default:
            return true;
    }
}

/**
 * Get all idle creeps
 * @returns {Creep[]}
 */
function getIdleCreeps() {
    const idle = [];
    for (const creepName in Game.creeps) {
        const creep = Game.creeps[creepName];
        const mem = Memory.creeps[creep.id];
        if (mem && !mem.task && !creep.spawning) {
            idle.push(creep);
        }
    }
    return idle;
}

/**
 * Reassign tasks when priorities change significantly
 * Called periodically to optimize assignments
 */
function rebalanceAssignments() {
    // Only rebalance every 20 ticks to save CPU
    if (Game.time % 20 !== 0) return;
    
    // Find creeps with low-priority tasks when high-priority tasks are unassigned
    const highPriorityTasks = Priorities.getUnassignedTasks().filter(
        t => t.priority >= Constants.PRIORITY.DEFENSE
    );
    
    if (highPriorityTasks.length === 0) return;
    
    for (const creepName in Game.creeps) {
        const creep = Game.creeps[creepName];
        const mem = Memory.creeps[creep.id];
        
        if (mem && mem.task && mem.task.priority < Constants.PRIORITY.DEFENSE) {
            // Check if this creep could handle a high-priority task
            for (const task of highPriorityTasks) {
                if (isRoleCompatible(mem.role, task.type)) {
                    if (Constants.DEBUG.ARBITRATION) {
                        console.log(`[Rebalance] ${creep.name}: ${mem.task.type} → ${task.type}`);
                    }
                    mem.task = { ...task, assignedAt: Game.time };
                    break;
                }
            }
        }
    }
}

module.exports = {
    assignTasks,
    assignBestTask,
    rebalanceAssignments,
    isRoleCompatible
};
