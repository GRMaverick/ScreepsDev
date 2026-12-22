// =============================================================================
// MISTRAL_5F - Spawn Queue Management
// Processes the central spawn queue and assigns spawns
// =============================================================================

const Constants = require('core.constants');
const MemoryManager = require('core.memory');
const BodyFactory = require('utils.bodyFactory');

/**
 * Process the central spawn queue
 * Finds the best spawn for each request and executes
 */
function processSpawnQueue() {
    if (Memory.empire.spawnQueue.length === 0) return;
    
    // Get all available spawns
    const availableSpawns = getAvailableSpawns();
    if (availableSpawns.length === 0) return;
    
    // Process queue in priority order
    const queue = [...Memory.empire.spawnQueue];
    
    for (let i = 0; i < queue.length; i++) {
        const request = queue[i];
        
        // Find best spawn for this request
        const spawn = findBestSpawn(request, availableSpawns);
        if (!spawn) continue;
        
        // Generate body
        const body = request.body || BodyFactory.generateBody(
            request.role, 
            spawn.room.energyCapacityAvailable
        );
        
        if (!body || body.length === 0) continue;
        
        // Generate unique name
        const name = `${request.role}_${Game.time}_${i}`;
        
        // Attempt spawn
        const result = spawn.spawnCreep(body, name, {
            memory: {
                role: request.role,
                room: request.room,
                sourceId: request.sourceId,
                ...request.memory
            }
        });
        
        if (result === OK) {
            if (Constants.DEBUG.SPAWNING) {
                console.log(`[SpawnQueue] ${spawn.name} spawning ${name} (${request.role}) for ${request.room}`);
            }
            
            // Remove from queue
            Memory.empire.spawnQueue.splice(i, 1);
            i--;
            
            // Remove spawn from available list
            const spawnIdx = availableSpawns.indexOf(spawn);
            if (spawnIdx > -1) availableSpawns.splice(spawnIdx, 1);
            
            // If no more spawns available, stop processing
            if (availableSpawns.length === 0) break;
        } else if (result === ERR_NOT_ENOUGH_ENERGY) {
            // Increment attempt counter
            request.attempts = (request.attempts || 0) + 1;
            
            // Remove after too many failures
            if (request.attempts > 100) {
                Memory.empire.spawnQueue.splice(i, 1);
                i--;
            }
        }
    }
}

/**
 * Get all spawns that are not currently spawning
 * @returns {StructureSpawn[]}
 */
function getAvailableSpawns() {
    const spawns = [];
    for (const spawnName in Game.spawns) {
        const spawn = Game.spawns[spawnName];
        if (!spawn.spawning) {
            spawns.push(spawn);
        }
    }
    return spawns;
}

/**
 * Find the best spawn for a request
 * Considers distance, energy availability, and current load
 * @param {object} request
 * @param {StructureSpawn[]} availableSpawns
 * @returns {StructureSpawn|null}
 */
function findBestSpawn(request, availableSpawns) {
    let bestSpawn = null;
    let bestScore = -Infinity;
    
    const targetRoom = Game.rooms[request.room];
    
    for (const spawn of availableSpawns) {
        let score = 0;
        
        // Prefer spawns in the target room
        if (spawn.room.name === request.room) {
            score += 100;
        } else if (targetRoom) {
            // Distance penalty for cross-room spawning
            const distance = Game.map.getRoomLinearDistance(spawn.room.name, request.room);
            score -= distance * 20;
            
            // Only allow cross-room if within range
            if (distance > 3) continue;
        } else {
            continue;
        }
        
        // Prefer spawns with more energy
        score += spawn.store[RESOURCE_ENERGY] / 10;
        
        // Check if spawn has enough energy for minimum body
        const minBody = BodyFactory.getMinimumBody(request.role);
        const minCost = BodyFactory.calculateBodyCost(minBody);
        if (spawn.store[RESOURCE_ENERGY] < minCost) {
            score -= 50;
        }
        
        if (score > bestScore) {
            bestScore = score;
            bestSpawn = spawn;
        }
    }
    
    return bestSpawn;
}

/**
 * Get spawn queue status for debugging
 * @returns {object}
 */
function getQueueStatus() {
    const byRole = {};
    for (const req of Memory.empire.spawnQueue) {
        byRole[req.role] = (byRole[req.role] || 0) + 1;
    }
    return {
        total: Memory.empire.spawnQueue.length,
        byRole: byRole,
        oldestRequest: Memory.empire.spawnQueue.length > 0 
            ? Game.time - Memory.empire.spawnQueue[Memory.empire.spawnQueue.length - 1].created
            : 0
    };
}

module.exports = {
    processSpawnQueue,
    getAvailableSpawns,
    findBestSpawn,
    getQueueStatus
};
