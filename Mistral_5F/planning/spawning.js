// =============================================================================
// MISTRAL_5F - Spawn Planning
// Aggregates spawn requests from all planning modules into central queue
// =============================================================================

const Constants = require('core.constants');
const MemoryManager = require('core.memory');

/**
 * Process all spawn requests and add to central queue
 */
function planSpawning() {
    // Clear old queue entries that are stale (> 50 ticks old)
    Memory.empire.spawnQueue = Memory.empire.spawnQueue.filter(req => 
        Game.time - req.created < 50
    );
    
    // Collect spawn requests from all rooms
    for (const roomName of Memory.empire.rooms) {
        const mem = Memory.rooms[roomName];
        if (!mem || !mem.spawnRequests) continue;
        
        for (const request of mem.spawnRequests) {
            // Check if similar request already in queue
            const existing = Memory.empire.spawnQueue.find(q =>
                q.role === request.role && 
                q.room === roomName &&
                q.sourceId === request.sourceId
            );
            
            if (!existing) {
                for (let i = 0; i < (request.count || 1); i++) {
                    MemoryManager.requestSpawn({
                        role: request.role,
                        room: roomName,
                        priority: request.priority,
                        sourceId: request.sourceId,
                        memory: {
                            role: request.role,
                            room: roomName,
                            sourceId: request.sourceId
                        }
                    });
                }
            }
        }
        
        // Clear processed requests
        mem.spawnRequests = [];
    }
    
    if (Constants.DEBUG.SPAWNING && Memory.empire.spawnQueue.length > 0) {
        console.log(`[Spawning] Queue: ${Memory.empire.spawnQueue.length} requests`);
    }
}

/**
 * Get spawn requests for a specific role
 * @param {string} role
 * @returns {object[]}
 */
function getSpawnRequestsByRole(role) {
    return Memory.empire.spawnQueue.filter(req => req.role === role);
}

/**
 * Get count of pending spawn requests
 * @param {string} [role] - Optional filter by role
 * @returns {number}
 */
function getPendingSpawnCount(role = null) {
    if (role) {
        return Memory.empire.spawnQueue.filter(req => req.role === role).length;
    }
    return Memory.empire.spawnQueue.length;
}

module.exports = {
    planSpawning,
    getSpawnRequestsByRole,
    getPendingSpawnCount
};
