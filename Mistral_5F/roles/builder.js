// =============================================================================
// MISTRAL_5F - Builder Role
// Constructs buildings and repairs structures
// =============================================================================

const Constants = require('core.constants');

/**
 * Run builder behavior
 * @param {Creep} creep
 * @param {object} mem - Creep memory
 */
function run(creep, mem) {
    if (!mem.state) mem.state = {};
    if (mem.state.mode === undefined) {
        mem.state.mode = 'gather';
    }
    
    // State transitions
    if (mem.state.mode === 'gather' && creep.store.getFreeCapacity() === 0) {
        mem.state.mode = 'work';
        mem.state.targetId = null;
    } else if (mem.state.mode === 'work' && creep.store[RESOURCE_ENERGY] === 0) {
        mem.state.mode = 'gather';
        mem.state.targetId = null;
    }
    
    switch (mem.state.mode) {
        case 'gather':
            runGather(creep, mem);
            break;
        case 'work':
            runWork(creep, mem);
            break;
    }
}

/**
 * Gather energy from sources or storage
 */
function runGather(creep, mem) {
    // Try storage first if available
    if (creep.room.storage && creep.room.storage.store[RESOURCE_ENERGY] > 0) {
        if (creep.withdraw(creep.room.storage, RESOURCE_ENERGY) === ERR_NOT_IN_RANGE) {
            creep.moveTo(creep.room.storage);
        }
        return;
    }
    
    // Try containers
    const container = creep.pos.findClosestByPath(FIND_STRUCTURES, {
        filter: s => s.structureType === STRUCTURE_CONTAINER &&
                     s.store[RESOURCE_ENERGY] > 0
    });
    if (container) {
        if (creep.withdraw(container, RESOURCE_ENERGY) === ERR_NOT_IN_RANGE) {
            creep.moveTo(container);
        }
        return;
    }
    
    // Fall back to harvesting
    const source = creep.pos.findClosestByPath(FIND_SOURCES);
    if (source) {
        if (creep.harvest(source) === ERR_NOT_IN_RANGE) {
            creep.moveTo(source);
        }
    }
}

/**
 * Build construction sites or repair structures
 */
function runWork(creep, mem) {
    // Check current target
    let target = mem.state.targetId ? Game.getObjectById(mem.state.targetId) : null;
    
    // Validate target
    if (target) {
        if (target instanceof ConstructionSite) {
            if (target.progress >= target.progressTotal) target = null;
        } else if (target instanceof Structure) {
            if (target.hits >= target.hitsMax) target = null;
        }
    }
    
    // Find new target if needed
    if (!target) {
        target = findWorkTarget(creep);
        mem.state.targetId = target ? target.id : null;
    }
    
    if (!target) {
        // No work available, help upgrade
        const controller = creep.room.controller;
        if (controller) {
            if (creep.upgradeController(controller) === ERR_NOT_IN_RANGE) {
                creep.moveTo(controller);
            }
        }
        return;
    }
    
    // Execute work
    let result;
    if (target instanceof ConstructionSite) {
        result = creep.build(target);
    } else {
        result = creep.repair(target);
    }
    
    if (result === ERR_NOT_IN_RANGE) {
        creep.moveTo(target, { 
            visualizePathStyle: { stroke: '#00ff00' },
            reusePath: 10
        });
    }
}

/**
 * Find the best work target (construction or repair)
 */
function findWorkTarget(creep) {
    // Priority 1: Critical construction (spawns, extensions)
    const criticalSite = creep.pos.findClosestByPath(FIND_CONSTRUCTION_SITES, {
        filter: s => s.structureType === STRUCTURE_SPAWN ||
                     s.structureType === STRUCTURE_EXTENSION ||
                     s.structureType === STRUCTURE_TOWER
    });
    if (criticalSite) return criticalSite;
    
    // Priority 2: Any construction
    const site = creep.pos.findClosestByPath(FIND_CONSTRUCTION_SITES);
    if (site) return site;
    
    // Priority 3: Critical repairs (non-wall structures below 50%)
    const criticalRepair = creep.pos.findClosestByPath(FIND_STRUCTURES, {
        filter: s => s.hits < s.hitsMax * 0.5 &&
                     s.structureType !== STRUCTURE_WALL &&
                     s.structureType !== STRUCTURE_RAMPART
    });
    if (criticalRepair) return criticalRepair;
    
    // Priority 4: Wall/rampart repairs (below 10%)
    const wallRepair = creep.pos.findClosestByPath(FIND_STRUCTURES, {
        filter: s => (s.structureType === STRUCTURE_WALL ||
                      s.structureType === STRUCTURE_RAMPART) &&
                     s.hits < s.hitsMax * 0.1
    });
    if (wallRepair) return wallRepair;
    
    return null;
}

module.exports = { run };
