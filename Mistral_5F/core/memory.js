// =============================================================================
// MISTRAL_5F - Memory Management
// Hybrid memory: room-local state + empire coordination layer
// =============================================================================

const Constants = require('core.constants');

// -----------------------------------------------------------------------------
// Memory Schema Definition
// -----------------------------------------------------------------------------
//
// Memory = {
//     version: number,
//     empire: {
//         spawnQueue: [],           // Central spawn queue
//         rooms: [],                // List of controlled room names
//         expansionTargets: [],     // Rooms targeted for claiming
//         strategy: 'expand' | 'defend' | 'economy',
//         stats: { ... }            // Empire-wide statistics
//     },
//     rooms: {
//         [roomName]: {
//             // Perception data (updated each tick)
//             sources: [],          // Source IDs
//             mineral: string,      // Mineral ID
//             controller: string,   // Controller ID
//             threats: [],          // Hostile creep IDs
//             // Planning data
//             tasks: [],            // Generated tasks for this room
//             spawnRequests: [],    // Local spawn needs
//             // State
//             rcl: number,
//             energyAvailable: number,
//             energyCapacity: number,
//             storage: { energy: number } | null,
//             // Infrastructure
//             layout: 'bundled' | 'spread' | null,
//             constructionSites: []
//         }
//     },
//     creeps: {
//         [creepId]: {
//             role: string,
//             room: string,         // Home room
//             task: object | null,  // Current assigned task
//             state: object,        // Role-specific state
//             tier: number          // Body tier
//         }
//     },
//     cache: {
//         // Disposable cache - cleared periodically
//         paths: {},
//         roomIntel: {}
//     }
// }
// -----------------------------------------------------------------------------

/**
 * Initialize memory structure on first run or after reset
 */
function initialize() {
    if (!Memory.version || Memory.version !== Constants.MEMORY_VERSION) {
        console.log('[Memory] Initializing memory structure v' + Constants.MEMORY_VERSION);
        
        Memory.version = Constants.MEMORY_VERSION;
        Memory.empire = {
            spawnQueue: [],
            rooms: [],
            expansionTargets: [],
            strategy: 'economy',
            stats: {
                totalCreeps: 0,
                totalEnergyHarvested: 0,
                roomsControlled: 0
            }
        };
        Memory.rooms = {};
        Memory.creeps = {};
        Memory.cache = {
            paths: {},
            roomIntel: {}
        };
    }
}

/**
 * Get or create room memory
 * @param {string} roomName
 * @returns {object} Room memory object
 */
function getRoom(roomName) {
    if (!Memory.rooms[roomName]) {
        Memory.rooms[roomName] = {
            sources: [],
            mineral: null,
            controller: null,
            threats: [],
            tasks: [],
            spawnRequests: [],
            rcl: 0,
            energyAvailable: 0,
            energyCapacity: 0,
            storage: null,
            layout: null,
            constructionSites: []
        };
    }
    return Memory.rooms[roomName];
}

/**
 * Get or create creep memory
 * @param {string} creepId
 * @param {string} role
 * @param {string} homeRoom
 * @returns {object} Creep memory object
 */
function getCreep(creepId, role, homeRoom) {
    if (!Memory.creeps[creepId]) {
        Memory.creeps[creepId] = {
            role: role,
            room: homeRoom,
            task: null,
            state: {},
            tier: 0
        };
    }
    return Memory.creeps[creepId];
}

/**
 * Clean up dead creep memory
 */
function cleanupCreeps() {
    for (const creepId in Memory.creeps) {
        if (!Game.getObjectById(creepId)) {
            delete Memory.creeps[creepId];
        }
    }
}

/**
 * Clean up rooms we no longer control
 */
function cleanupRooms() {
    for (const roomName in Memory.rooms) {
        const room = Game.rooms[roomName];
        if (!room || !room.controller || !room.controller.my) {
            // Keep intel on rooms we've scouted but don't control
            if (!Memory.cache.roomIntel[roomName]) {
                delete Memory.rooms[roomName];
            }
        }
    }
}

/**
 * Add a spawn request to the central queue
 * @param {object} request - { role, room, priority, body, memory }
 */
function requestSpawn(request) {
    Memory.empire.spawnQueue.push({
        role: request.role,
        room: request.room,
        priority: request.priority || Constants.PRIORITY.HARVEST,
        body: request.body || null,
        memory: request.memory || {},
        created: Game.time,
        attempts: 0
    });
    // Sort by priority (highest first)
    Memory.empire.spawnQueue.sort((a, b) => b.priority - a.priority);
}

/**
 * Get current CPU bucket status
 * @returns {string} 'critical' | 'low' | 'normal' | 'high'
 */
function getCpuStatus() {
    const bucket = Game.cpu.bucket;
    if (bucket < Constants.CPU_BUCKET.CRITICAL) return 'critical';
    if (bucket < Constants.CPU_BUCKET.LOW) return 'low';
    if (bucket < Constants.CPU_BUCKET.NORMAL) return 'normal';
    return 'high';
}

module.exports = {
    initialize,
    getRoom,
    getCreep,
    cleanupCreeps,
    cleanupRooms,
    requestSpawn,
    getCpuStatus
};
