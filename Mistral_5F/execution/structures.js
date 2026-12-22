// =============================================================================
// MISTRAL_5F - Structure Execution
// Runs tower, link, terminal, and other structure logic
// =============================================================================

const Constants = require('core.constants');
const MemoryManager = require('core.memory');

/**
 * Execute all structure behaviors across all rooms
 */
function executeStructures() {
    for (const roomName of Memory.empire.rooms) {
        const room = Game.rooms[roomName];
        if (!room) continue;
        
        executeTowers(room);
        executeLinks(room);
    }
}

/**
 * Execute tower logic for a room
 * Towers prioritize: defense > repair > build
 * @param {Room} room
 */
function executeTowers(room) {
    const towers = room.find(FIND_MY_STRUCTURES, {
        filter: s => s.structureType === STRUCTURE_TOWER
    });
    
    if (towers.length === 0) return;
    
    const mem = Memory.rooms[room.name];
    
    // Priority 1: Attack hostiles
    if (mem && mem.threats && mem.threats.length > 0) {
        const hostile = Game.getObjectById(mem.threats[0]);
        if (hostile) {
            for (const tower of towers) {
                tower.attack(hostile);
            }
            return; // Towers used for attack, skip other actions
        }
    }
    
    // Priority 2: Heal damaged creeps
    const damagedCreep = room.find(FIND_MY_CREEPS, {
        filter: c => c.hits < c.hitsMax
    })[0];
    
    if (damagedCreep) {
        for (const tower of towers) {
            tower.heal(damagedCreep);
        }
        return;
    }
    
    // Priority 3: Repair critical structures (only if energy > 50%)
    for (const tower of towers) {
        if (tower.store[RESOURCE_ENERGY] < tower.store.getCapacity() * 0.5) continue;
        
        const damagedStructure = room.find(FIND_STRUCTURES, {
            filter: s => s.hits < s.hitsMax * 0.3 &&
                         s.structureType !== STRUCTURE_WALL &&
                         s.structureType !== STRUCTURE_RAMPART
        })[0];
        
        if (damagedStructure) {
            tower.repair(damagedStructure);
        }
    }
}

/**
 * Execute link transfer logic
 * Transfers energy from source links to storage/sink links
 * @param {Room} room
 */
function executeLinks(room) {
    const links = room.find(FIND_MY_STRUCTURES, {
        filter: s => s.structureType === STRUCTURE_LINK
    });
    
    if (links.length < 2) return;
    
    // Categorize links
    const sourceLinks = links.filter(l => 
        l.pos.findInRange(FIND_SOURCES, 2).length > 0
    );
    const sinkLinks = links.filter(l => 
        l.pos.findInRange(FIND_SOURCES, 2).length === 0
    );
    
    // Transfer from full source links to empty sink links
    for (const sourceLink of sourceLinks) {
        if (sourceLink.store[RESOURCE_ENERGY] < 400) continue;
        
        for (const sinkLink of sinkLinks) {
            if (sinkLink.store.getFreeCapacity(RESOURCE_ENERGY) >= 400) {
                sourceLink.transferEnergy(sinkLink);
                break;
            }
        }
    }
}

/**
 * Execute terminal logic (future: resource balancing between rooms)
 * @param {Room} room
 */
function executeTerminal(room) {
    // TODO: Implement in economy phase
    // - Balance energy between rooms
    // - Sell excess resources
    // - Buy needed resources
}

module.exports = {
    executeStructures,
    executeTowers,
    executeLinks
};
