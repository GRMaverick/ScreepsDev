// =============================================================================
// MISTRAL_5F - Resource Perception
// Tracks energy flow, storage levels, and resource distribution
// =============================================================================

const Constants = require('core/constants');
const MemoryManager = require('core/memory');

/**
 * Scan resource state for all owned rooms
 */
function scanResources() {
    for (const roomName of Memory.empire.rooms) {
        const room = Game.rooms[roomName];
        if (!room) continue;
        
        scanRoomResources(room);
    }
}

/**
 * Scan resources in a single room
 * @param {Room} room
 */
function scanRoomResources(room) {
    const mem = MemoryManager.getRoom(room.name);
    
    // Energy in spawns and extensions
    const energyStructures = room.find(FIND_MY_STRUCTURES, {
        filter: s => (s.structureType === STRUCTURE_SPAWN || 
                      s.structureType === STRUCTURE_EXTENSION) &&
                     s.store.getFreeCapacity(RESOURCE_ENERGY) > 0
    });
    
    mem.energyAvailable = room.energyAvailable;
    mem.energyCapacity = room.energyCapacityAvailable;
    
    // Storage levels
    if (room.storage) {
        mem.storage = {
            energy: room.storage.store[RESOURCE_ENERGY] || 0,
            capacity: room.storage.store.getCapacity()
        };
    }
    
    // Terminal levels
    if (room.terminal) {
        mem.terminal = {
            energy: room.terminal.store[RESOURCE_ENERGY] || 0
        };
    }
    
    // Dropped energy
    const droppedEnergy = room.find(FIND_DROPPED_RESOURCES, {
        filter: r => r.resourceType === RESOURCE_ENERGY
    });
    mem.droppedEnergy = droppedEnergy.map(r => ({
        id: r.id,
        amount: r.amount,
        pos: { x: r.pos.x, y: r.pos.y }
    }));
    
    // Containers
    const containers = room.find(FIND_STRUCTURES, {
        filter: s => s.structureType === STRUCTURE_CONTAINER
    });
    mem.containers = containers.map(c => ({
        id: c.id,
        energy: c.store[RESOURCE_ENERGY] || 0,
        capacity: c.store.getCapacity()
    }));
}

/**
 * Get total energy available in empire
 * @returns {number}
 */
function getTotalEnergy() {
    let total = 0;
    for (const roomName of Memory.empire.rooms) {
        const mem = Memory.rooms[roomName];
        if (mem) {
            total += mem.energyAvailable || 0;
            if (mem.storage) total += mem.storage.energy || 0;
            if (mem.terminal) total += mem.terminal.energy || 0;
        }
    }
    return total;
}

/**
 * Get energy income estimate per tick for a room
 * @param {string} roomName
 * @returns {number}
 */
function getEnergyIncome(roomName) {
    const mem = Memory.rooms[roomName];
    if (!mem || !mem.sources) return 0;
    
    const room = Game.rooms[roomName];
    if (!room) return 0;
    
    let income = 0;
    for (const sourceId of mem.sources) {
        const source = Game.getObjectById(sourceId);
        if (source) {
            // Base harvest rate: 10 energy per tick per source
            // Adjusted by number of harvesters assigned
            income += 10;
        }
    }
    return income;
}

/**
 * Find rooms with excess energy that could support spawning elsewhere
 * @returns {string[]} Room names with excess energy
 */
function getEnergySurplusRooms() {
    const surplus = [];
    for (const roomName of Memory.empire.rooms) {
        const mem = Memory.rooms[roomName];
        if (mem && mem.storage && mem.storage.energy > 50000) {
            surplus.push(roomName);
        }
    }
    return surplus;
}

module.exports = {
    scanResources,
    scanRoomResources,
    getTotalEnergy,
    getEnergyIncome,
    getEnergySurplusRooms
};
