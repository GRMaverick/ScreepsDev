const Constants = require('constants');

/**
 * Calculate the total energy cost of a creep body
 */
module.exports.calculateBodyCost = function(body) {
    let cost = 0;
    for (const part of body) {
        cost += Constants.COSTS[part] || 0;
    }
    return cost;
};

/**
 * Get the best body parts for a given energy available
 */
module.exports.getBestBody = function(energyAvailable, role = 'harvester') {
    const maxSize = 45; // Max creep body size
    let body = [];
    let remainingEnergy = energyAvailable;

    // Always need MOVE parts
    const moveCost = Constants.COSTS[MOVE];
    const workCost = Constants.COSTS[WORK];
    const carryCost = Constants.COSTS[CARRY];

    // Basic worker body: WORK, CARRY, MOVE
    const partsPerSet = workCost + carryCost + moveCost; // 200 energy
    const numSets = Math.min(Math.floor(energyAvailable / partsPerSet), Math.floor(maxSize / 3));

    for (let i = 0; i < numSets; i++) {
        body.push(WORK);
        body.push(CARRY);
        body.push(MOVE);
    }

    return body.length > 0 ? body : [WORK, CARRY, MOVE];
};

/**
 * Get combat body based on role
 */
module.exports.getCombatBody = function(energyAvailable, role) {
    let body = [];
    let remainingEnergy = energyAvailable;

    switch(role) {
        case 'soldier':
            // Attack-focused: ATTACK, MOVE, TOUGH
            while (remainingEnergy >= Constants.COSTS[ATTACK] + Constants.COSTS[MOVE]) {
                body.push(ATTACK);
                body.push(MOVE);
                remainingEnergy -= Constants.COSTS[ATTACK] + Constants.COSTS[MOVE];
                if (remainingEnergy >= Constants.COSTS[TOUGH] && body.length < 45) {
                    body.push(TOUGH);
                    remainingEnergy -= Constants.COSTS[TOUGH];
                }
            }
            break;
        case 'siege':
            // Ranged attack: RANGED_ATTACK, MOVE, HEAL
            while (remainingEnergy >= Constants.COSTS[RANGED_ATTACK] + Constants.COSTS[MOVE]) {
                body.push(RANGED_ATTACK);
                body.push(MOVE);
                remainingEnergy -= Constants.COSTS[RANGED_ATTACK] + Constants.COSTS[MOVE];
            }
            break;
        case 'healer':
            // Support: HEAL, MOVE
            while (remainingEnergy >= Constants.COSTS[HEAL] + Constants.COSTS[MOVE]) {
                body.push(HEAL);
                body.push(MOVE);
                remainingEnergy -= Constants.COSTS[HEAL] + Constants.COSTS[MOVE];
            }
            break;
        case 'scout':
            // Fast: MOVE only
            const numMoves = Math.min(Math.floor(energyAvailable / Constants.COSTS[MOVE]), 45);
            for (let i = 0; i < numMoves; i++) {
                body.push(MOVE);
            }
            break;
        default:
            return module.exports.getBestBody(energyAvailable, role);
    }

    return body.length > 0 ? body : [MOVE];
};

/**
 * Log error with context
 */
module.exports.logError = function(context, error) {
    if (Memory.LogErrors) {
        console.log(`[${context}] Error: ${error}`);
    }
};

/**
 * Log debug info
 */
module.exports.log = function(context, message) {
    if (Memory.LogDebug) {
        console.log(`[${context}] ${message}`);
    }
};

/**
 * Find nearby structures that need energy
 */
module.exports.findEnergyTargets = function(room, creep) {
    const targets = [];
    const structures = room.find(FIND_STRUCTURES, {
        filter: (s) => {
            return (s.structureType === STRUCTURE_SPAWN ||
                    s.structureType === STRUCTURE_EXTENSION ||
                    s.structureType === STRUCTURE_TOWER) &&
                   s.store.getFreeCapacity(RESOURCE_ENERGY) > 0;
        }
    });
    return structures;
};

/**
 * Find sources that have energy
 */
module.exports.findSources = function(room) {
    return room.find(FIND_SOURCES);
};

/**
 * Find construction sites
 */
module.exports.findConstructionSites = function(room) {
    return room.find(FIND_CONSTRUCTION_SITES);
};

/**
 * Find structures that need repair
 */
module.exports.findDamagedStructures = function(room, threshold = 0.5) {
    return room.find(FIND_STRUCTURES, {
        filter: (s) => s.hits < s.hitsMax * threshold
    });
};

/**
 * Calculate distance between two room positions
 */
module.exports.getDistance = function(pos1, pos2) {
    return Math.abs(pos1.x - pos2.x) + Math.abs(pos1.y - pos2.y);
};

/**
 * Check if a position is in range for an action
 */
module.exports.isInRange = function(creep, target, range = 1) {
    return creep.pos.getRangeTo(target) <= range;
};
