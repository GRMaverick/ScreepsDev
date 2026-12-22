// =============================================================================
// MISTRAL_5F - Colony Planning
// High-level goals: RCL progression, expansion, strategy
// =============================================================================

const Constants = require('core/constants');
const MemoryManager = require('core/memory');

/**
 * Plan colony-level goals for all rooms
 */
function planColony() {
    for (const roomName of Memory.empire.rooms) {
        planRoom(roomName);
    }
    
    planExpansion();
    updateEmpireStrategy();
}

/**
 * Plan goals for a single room
 * @param {string} roomName
 */
function planRoom(roomName) {
    const mem = Memory.rooms[roomName];
    const room = Game.rooms[roomName];
    if (!mem || !room) return;
    
    // Clear old tasks
    mem.tasks = [];
    
    // RCL progression goal
    if (room.controller && room.controller.my) {
        const rcl = room.controller.level;
        const progress = room.controller.progress;
        const progressTotal = room.controller.progressTotal;
        
        // Always want upgraders unless we're at max RCL
        if (rcl < Constants.RCL.MAX) {
            const upgraderCount = countCreepsInRoom(Constants.ROLE.UPGRADER, roomName);
            const desiredUpgraders = calculateDesiredUpgraders(room, rcl);
            
            if (upgraderCount < desiredUpgraders) {
                mem.spawnRequests.push({
                    role: Constants.ROLE.UPGRADER,
                    priority: Constants.PRIORITY.UPGRADE_CONTROLLER,
                    count: desiredUpgraders - upgraderCount
                });
            }
        }
    }
}

/**
 * Plan expansion - identify and claim new rooms
 */
function planExpansion() {
    // Only consider expansion if we have rooms at RCL 4+
    const readyRooms = Memory.empire.rooms.filter(name => {
        const mem = Memory.rooms[name];
        return mem && mem.rcl >= Constants.RCL.CLAIM_READY;
    });
    
    if (readyRooms.length === 0) return;
    
    // Check if we already have expansion targets
    if (Memory.empire.expansionTargets.length > 0) {
        // Check if any claimer is already en route
        const claimers = countCreepsGlobally(Constants.ROLE.CLAIMER);
        if (claimers > 0) return;
    }
    
    // Find adjacent rooms to claim
    // TODO: Implement room finding logic
    // - Scan exits from owned rooms
    // - Evaluate room quality (sources, mineral, space)
    // - Add to expansionTargets
    
    if (Constants.DEBUG.PLANNING) {
        console.log('[Planning] Expansion evaluation - ready rooms:', readyRooms.length);
    }
}

/**
 * Update empire-wide strategy based on current state
 */
function updateEmpireStrategy() {
    // Check for threats across all rooms
    let totalThreats = 0;
    for (const roomName of Memory.empire.rooms) {
        const mem = Memory.rooms[roomName];
        if (mem && mem.threats) {
            totalThreats += mem.threats.length;
        }
    }
    
    if (totalThreats > 0) {
        Memory.empire.strategy = 'defend';
    } else if (Memory.empire.rooms.length < 3) {
        Memory.empire.strategy = 'expand';
    } else {
        Memory.empire.strategy = 'economy';
    }
}

// -----------------------------------------------------------------------------
// Helper Functions
// -----------------------------------------------------------------------------

function countCreepsInRoom(role, roomName) {
    let count = 0;
    for (const creepName in Game.creeps) {
        const creep = Game.creeps[creepName];
        const mem = Memory.creeps[creep.id];
        if (mem && mem.role === role && (mem.room === roomName || creep.room.name === roomName)) {
            count++;
        }
    }
    return count;
}

function countCreepsGlobally(role) {
    let count = 0;
    for (const creepName in Game.creeps) {
        const creep = Game.creeps[creepName];
        const mem = Memory.creeps[creep.id];
        if (mem && mem.role === role) {
            count++;
        }
    }
    return count;
}

function calculateDesiredUpgraders(room, rcl) {
    // More upgraders at higher RCL (more energy income)
    if (rcl >= 6) return 3;
    if (rcl >= 4) return 2;
    return 1;
}

module.exports = {
    planColony,
    planRoom,
    planExpansion
};
