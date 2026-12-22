// =============================================================================
// MISTRAL_5F - Room Perception
// Scans rooms and updates memory with current state
// =============================================================================

const Constants = require('core.constants');
const MemoryManager = require('core.memory');

/**
 * Scan a single room and update its memory
 * @param {Room} room
 */
function scanRoom(room) {
    const mem = MemoryManager.getRoom(room.name);
    
    // Controller info
    if (room.controller) {
        mem.controller = room.controller.id;
        mem.rcl = room.controller.level;
    }
    
    // Energy info
    mem.energyAvailable = room.energyAvailable;
    mem.energyCapacity = room.energyCapacityAvailable;
    
    // Sources
    if (mem.sources.length === 0) {
        const sources = room.find(FIND_SOURCES);
        mem.sources = sources.map(s => s.id);
    }
    
    // Mineral
    if (!mem.mineral) {
        const mineral = room.find(FIND_MINERALS)[0];
        if (mineral) mem.mineral = mineral.id;
    }
    
    // Storage
    if (room.storage) {
        mem.storage = { energy: room.storage.store[RESOURCE_ENERGY] || 0 };
    }
    
    // Construction sites
    mem.constructionSites = room.find(FIND_CONSTRUCTION_SITES).map(s => s.id);
    
    // Threat detection
    const hostiles = room.find(FIND_HOSTILE_CREEPS);
    mem.threats = hostiles.map(c => c.id);
    
    if (Constants.DEBUG.PERCEPTION && hostiles.length > 0) {
        console.log(`[Perception] ${room.name}: ${hostiles.length} hostiles detected!`);
    }
}

/**
 * Scan all rooms visible to us
 */
function scanAllRooms() {
    // Scan owned rooms
    for (const roomName in Game.rooms) {
        const room = Game.rooms[roomName];
        if (room.controller && room.controller.my) {
            scanRoom(room);
            
            // Track in empire memory
            if (!Memory.empire.rooms.includes(roomName)) {
                Memory.empire.rooms.push(roomName);
                console.log(`[Perception] New room claimed: ${roomName}`);
            }
        }
    }
    
    Memory.empire.stats.roomsControlled = Memory.empire.rooms.length;
}

/**
 * Get intelligence on a room (for expansion planning)
 * @param {string} roomName
 * @returns {object|null} Room intel or null if not visible
 */
function getRoomIntel(roomName) {
    // Check cache first
    if (Memory.cache.roomIntel[roomName]) {
        return Memory.cache.roomIntel[roomName];
    }
    
    const room = Game.rooms[roomName];
    if (!room) return null;
    
    const intel = {
        name: roomName,
        sources: room.find(FIND_SOURCES).length,
        mineral: room.find(FIND_MINERALS)[0]?.mineralType || null,
        controller: room.controller ? {
            level: room.controller.level,
            owner: room.controller.owner?.username || null,
            reservation: room.controller.reservation?.username || null
        } : null,
        hostile: room.find(FIND_HOSTILE_CREEPS).length > 0,
        scanned: Game.time
    };
    
    // Cache for 100 ticks
    Memory.cache.roomIntel[roomName] = intel;
    return intel;
}

module.exports = {
    scanRoom,
    scanAllRooms,
    getRoomIntel
};
