// =============================================================================
// MISTRAL_5F - Hauler Role
// Transports energy from containers/drops to storage/spawns
// =============================================================================

const Constants = require('core/constants');

/**
 * Run hauler behavior
 * @param {Creep} creep
 * @param {object} mem - Creep memory
 */
function run(creep, mem) {
    if (!mem.state) mem.state = {};
    if (mem.state.mode === undefined) {
        mem.state.mode = 'collect';
    }
    
    // State transitions
    if (mem.state.mode === 'collect' && creep.store.getFreeCapacity() === 0) {
        mem.state.mode = 'deliver';
    } else if (mem.state.mode === 'deliver' && creep.store[RESOURCE_ENERGY] === 0) {
        mem.state.mode = 'collect';
        mem.state.targetId = null;
    }
    
    switch (mem.state.mode) {
        case 'collect':
            runCollect(creep, mem);
            break;
        case 'deliver':
            runDeliver(creep, mem);
            break;
    }
}

/**
 * Collect energy from drops, containers, or tombstones
 */
function runCollect(creep, mem) {
    // Check current target
    let target = mem.state.targetId ? Game.getObjectById(mem.state.targetId) : null;
    
    if (!target || (target.store && target.store[RESOURCE_ENERGY] === 0) ||
        (target.amount && target.amount === 0)) {
        // Find new target
        target = findCollectionTarget(creep);
        mem.state.targetId = target ? target.id : null;
    }
    
    if (!target) {
        // Nothing to collect, move to storage area and wait
        moveToIdleSpot(creep);
        return;
    }
    
    // Collect from target
    let result;
    if (target instanceof Resource) {
        result = creep.pickup(target);
    } else if (target instanceof Structure) {
        result = creep.withdraw(target, RESOURCE_ENERGY);
    } else if (target instanceof Tombstone) {
        result = creep.withdraw(target, RESOURCE_ENERGY);
    }
    
    if (result === ERR_NOT_IN_RANGE) {
        creep.moveTo(target, { 
            visualizePathStyle: { stroke: '#ffff00' },
            reusePath: 10
        });
    }
}

/**
 * Deliver energy to spawns, extensions, towers, or storage
 */
function runDeliver(creep, mem) {
    // Priority order for delivery
    let target = null;
    
    // 1. Spawns and extensions (critical for spawning)
    target = creep.pos.findClosestByPath(FIND_MY_STRUCTURES, {
        filter: s => (s.structureType === STRUCTURE_SPAWN ||
                      s.structureType === STRUCTURE_EXTENSION) &&
                     s.store.getFreeCapacity(RESOURCE_ENERGY) > 0
    });
    
    // 2. Towers (defense)
    if (!target) {
        target = creep.pos.findClosestByPath(FIND_MY_STRUCTURES, {
            filter: s => s.structureType === STRUCTURE_TOWER &&
                         s.store.getFreeCapacity(RESOURCE_ENERGY) > 0
        });
    }
    
    // 3. Storage
    if (!target && creep.room.storage &&
        creep.room.storage.store.getFreeCapacity(RESOURCE_ENERGY) > 0) {
        target = creep.room.storage;
    }
    
    // 4. Terminal
    if (!target && creep.room.terminal &&
        creep.room.terminal.store.getFreeCapacity(RESOURCE_ENERGY) > 0) {
        target = creep.room.terminal;
    }
    
    if (target) {
        if (creep.transfer(target, RESOURCE_ENERGY) === ERR_NOT_IN_RANGE) {
            creep.moveTo(target, { 
                visualizePathStyle: { stroke: '#ffffff' },
                reusePath: 10
            });
        }
    } else {
        // Nowhere to deliver, hold position
        moveToIdleSpot(creep);
    }
}

/**
 * Find the best collection target
 */
function findCollectionTarget(creep) {
    // Priority 1: Dropped energy
    const drop = creep.pos.findClosestByPath(FIND_DROPPED_RESOURCES, {
        filter: r => r.resourceType === RESOURCE_ENERGY && r.amount > 30
    });
    if (drop) return drop;
    
    // Priority 2: Full containers
    const container = creep.pos.findClosestByPath(FIND_STRUCTURES, {
        filter: s => s.structureType === STRUCTURE_CONTAINER &&
                     s.store[RESOURCE_ENERGY] > 100
    });
    if (container) return container;
    
    // Priority 3: Tombstones with energy
    const tombstone = creep.pos.findClosestByPath(FIND_TOMBSTONES, {
        filter: t => t.store[RESOURCE_ENERGY] > 0
    });
    if (tombstone) return tombstone;
    
    // Priority 4: Storage (if it has energy and we need to redistribute)
    if (creep.room.storage && creep.room.storage.store[RESOURCE_ENERGY] > 0) {
        // Only withdraw from storage if spawns are low
        const spawnEnergy = creep.room.energyAvailable;
        const spawnCapacity = creep.room.energyCapacityAvailable;
        if (spawnEnergy < spawnCapacity * 0.3) {
            return creep.room.storage;
        }
    }
    
    return null;
}

/**
 * Move to an idle spot near storage
 */
function moveToIdleSpot(creep) {
    const idlePos = creep.room.storage ?
        creep.room.storage.pos :
        creep.room.find(FIND_MY_SPAWNS)[0]?.pos;
    
    if (idlePos && creep.pos.getRangeTo(idlePos) > 3) {
        creep.moveTo(idlePos, { range: 3 });
    }
}

module.exports = { run };
