// =============================================================================
// MISTRAL_5F - Economy Planning
// Generates tasks for harvesting, building, upgrading, hauling
// =============================================================================

const Constants = require('core.constants');
const MemoryManager = require('core.memory');

/**
 * Generate economy tasks for all rooms
 */
function planEconomy() {
    for (const roomName of Memory.empire.rooms) {
        planRoomEconomy(roomName);
    }
}

/**
 * Generate economy tasks for a single room
 * @param {string} roomName
 */
function planRoomEconomy(roomName) {
    const mem = Memory.rooms[roomName];
    const room = Game.rooms[roomName];
    if (!mem || !room) return;
    
    // Ensure tasks array exists
    mem.tasks = mem.tasks || [];
    
    // --- HARVEST TASKS ---
    planHarvesting(room, mem);
    
    // --- BUILD TASKS ---
    planBuilding(room, mem);
    
    // --- REPAIR TASKS ---
    planRepairing(room, mem);
    
    // --- HAUL TASKS ---
    planHauling(room, mem);
    
    // --- SPAWN REQUESTS ---
    planEconomySpawning(room, mem);
}

/**
 * Plan harvesting tasks
 */
function planHarvesting(room, mem) {
    if (!mem.sources || mem.sources.length === 0) return;
    
    for (const sourceId of mem.sources) {
        const source = Game.getObjectById(sourceId);
        if (!source) continue;
        
        // Count harvesters already assigned to this source
        const assignedHarvesters = countHarvestersOnSource(sourceId, room.name);
        const maxHarvesters = calculateMaxHarvesters(source);
        
        if (assignedHarvesters < maxHarvesters) {
            // Need more harvesters - add spawn request
            const existingRequest = mem.spawnRequests.find(r => 
                r.role === Constants.ROLE.HARVESTER && r.sourceId === sourceId
            );
            
            if (!existingRequest) {
                mem.spawnRequests.push({
                    role: Constants.ROLE.HARVESTER,
                    priority: Constants.PRIORITY.HARVEST,
                    sourceId: sourceId,
                    count: maxHarvesters - assignedHarvesters
                });
            }
        }
    }
}

/**
 * Plan building tasks
 */
function planBuilding(room, mem) {
    const constructionSites = room.find(FIND_CONSTRUCTION_SITES);
    
    for (const site of constructionSites) {
        // Determine priority based on structure type
        let priority = Constants.PRIORITY.BUILD_STANDARD;
        if (site.structureType === STRUCTURE_SPAWN ||
            site.structureType === STRUCTURE_EXTENSION) {
            priority = Constants.PRIORITY.BUILD_CRITICAL;
        } else if (site.structureType === STRUCTURE_TOWER) {
            priority = Constants.PRIORITY.BUILD_CRITICAL;
        }
        
        mem.tasks.push({
            type: 'build',
            target: site.id,
            priority: priority,
            room: room.name,
            pos: { x: site.pos.x, y: site.pos.y }
        });
    }
    
    // Request builders if we have construction sites
    if (constructionSites.length > 0) {
        const builderCount = countCreepsInRoom(Constants.ROLE.BUILDER, room.name);
        const desiredBuilders = Math.min(constructionSites.length, 3);
        
        if (builderCount < desiredBuilders) {
            mem.spawnRequests.push({
                role: Constants.ROLE.BUILDER,
                priority: Constants.PRIORITY.BUILD_STANDARD,
                count: desiredBuilders - builderCount
            });
        }
    }
}

/**
 * Plan repair tasks
 */
function planRepairing(room, mem) {
    const damagedStructures = room.find(FIND_STRUCTURES, {
        filter: s => s.hits < s.hitsMax * 0.5 && 
                     s.structureType !== STRUCTURE_WALL &&
                     s.structureType !== STRUCTURE_RAMPART
    });
    
    for (const structure of damagedStructures) {
        mem.tasks.push({
            type: 'repair',
            target: structure.id,
            priority: Constants.PRIORITY.REPAIR,
            room: room.name,
            pos: { x: structure.pos.x, y: structure.pos.y }
        });
    }
}

/**
 * Plan hauling tasks
 */
function planHauling(room, mem) {
    // Check for dropped energy
    const droppedEnergy = room.find(FIND_DROPPED_RESOURCES, {
        filter: r => r.resourceType === RESOURCE_ENERGY && r.amount > 50
    });
    
    for (const drop of droppedEnergy) {
        mem.tasks.push({
            type: 'pickup',
            target: drop.id,
            priority: Constants.PRIORITY.HAUL,
            room: room.name,
            pos: { x: drop.pos.x, y: drop.pos.y },
            amount: drop.amount
        });
    }
    
    // Check if containers need emptying
    if (mem.containers) {
        for (const container of mem.containers) {
            const c = Game.getObjectById(container.id);
            if (c && c.store[RESOURCE_ENERGY] > c.store.getCapacity() * 0.7) {
                mem.tasks.push({
                    type: 'empty',
                    target: container.id,
                    priority: Constants.PRIORITY.HAUL,
                    room: room.name
                });
            }
        }
    }
    
    // Request haulers if needed
    const haulerCount = countCreepsInRoom(Constants.ROLE.HAULER, room.name);
    const sourceCount = mem.sources ? mem.sources.length : 0;
    const desiredHaulers = Math.ceil(sourceCount / 2);
    
    if (haulerCount < desiredHaulers && (droppedEnergy.length > 0 || sourceCount > 0)) {
        mem.spawnRequests.push({
            role: Constants.ROLE.HAULER,
            priority: Constants.PRIORITY.HAUL,
            count: desiredHaulers - haulerCount
        });
    }
}

/**
 * Plan economy-related spawning
 */
function planEconomySpawning(room, mem) {
    // Ensure minimum harvesters
    const harvesterCount = countCreepsInRoom(Constants.ROLE.HARVESTER, room.name);
    const sourceCount = mem.sources ? mem.sources.length : 0;
    const minHarvesters = sourceCount;
    
    if (harvesterCount < minHarvesters) {
        const existingRequest = mem.spawnRequests.find(r => r.role === Constants.ROLE.HARVESTER);
        if (!existingRequest) {
            mem.spawnRequests.push({
                role: Constants.ROLE.HARVESTER,
                priority: Constants.PRIORITY.CRITICAL_ENERGY,
                count: minHarvesters - harvesterCount
            });
        }
    }
}

// -----------------------------------------------------------------------------
// Helper Functions
// -----------------------------------------------------------------------------

function countHarvestersOnSource(sourceId, roomName) {
    let count = 0;
    for (const creepName in Game.creeps) {
        const creep = Game.creeps[creepName];
        const mem = Memory.creeps[creep.id];
        if (mem && mem.role === Constants.ROLE.HARVESTER && 
            mem.task && mem.task.target === sourceId) {
            count++;
        }
    }
    return count;
}

function calculateMaxHarvesters(source) {
    // Count walkable tiles around source
    let walkableTiles = 0;
    const pos = source.pos;
    for (let dx = -1; dx <= 1; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
            if (dx === 0 && dy === 0) continue;
            const terrain = Game.map.getTerrainAt(pos.x + dx, pos.y + dy, pos.roomName);
            if (terrain !== 'wall') walkableTiles++;
        }
    }
    return Math.min(walkableTiles, 3); // Cap at 3 harvesters per source
}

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

module.exports = {
    planEconomy,
    planRoomEconomy
};
