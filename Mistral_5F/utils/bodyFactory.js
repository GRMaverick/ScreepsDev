// =============================================================================
// MISTRAL_5F - Body Factory
// Generates optimal creep bodies based on available energy
// =============================================================================

const Constants = require('core.constants');

/**
 * Generate optimal body for a role given energy budget
 * @param {string} role
 * @param {number} energyAvailable
 * @returns {string[]} Body parts array
 */
function generateBody(role, energyAvailable) {
    const templates = Constants.BODY_TEMPLATES[role];
    if (!templates) {
        return getMinimumBody(role);
    }
    
    // Find the best tier we can afford
    const tiers = Object.keys(templates).map(Number).sort((a, b) => b - a);
    
    for (const tier of tiers) {
        if (energyAvailable >= tier) {
            return templates[tier];
        }
    }
    
    // Fall back to minimum body
    return getMinimumBody(role);
}

/**
 * Get minimum viable body for a role
 * @param {string} role
 * @returns {string[]}
 */
function getMinimumBody(role) {
    switch (role) {
        case Constants.ROLE.HARVESTER:
            return [WORK, CARRY, MOVE];
        case Constants.ROLE.HAULER:
            return [CARRY, CARRY, MOVE];
        case Constants.ROLE.BUILDER:
            return [WORK, CARRY, MOVE];
        case Constants.ROLE.UPGRADER:
            return [WORK, CARRY, MOVE];
        case Constants.ROLE.DEFENDER:
            return [ATTACK, MOVE];
        case Constants.ROLE.CLAIMER:
            return [CLAIM, MOVE];
        default:
            return [WORK, CARRY, MOVE];
    }
}

/**
 * Calculate energy cost of a body
 * @param {string[]} body
 * @returns {number}
 */
function calculateBodyCost(body) {
    let cost = 0;
    for (const part of body) {
        cost += Constants.BODYPART_COST[part] || 0;
    }
    return cost;
}

/**
 * Generate a custom worker body with specific part ratios
 * @param {number} energyAvailable
 * @param {object} ratios - { work: 0.4, carry: 0.2, move: 0.4 }
 * @returns {string[]}
 */
function generateCustomBody(energyAvailable, ratios) {
    const body = [];
    let remaining = energyAvailable;
    
    const workCost = Constants.BODYPART_COST[WORK];
    const carryCost = Constants.BODYPART_COST[CARRY];
    const moveCost = Constants.BODYPART_COST[MOVE];
    
    const workRatio = ratios.work || 0;
    const carryRatio = ratios.carry || 0;
    const moveRatio = ratios.move || 0;
    const totalRatio = workRatio + carryRatio + moveRatio;
    
    if (totalRatio === 0) return getMinimumBody(Constants.ROLE.HARVESTER);
    
    // Calculate how many of each part we can afford
    const workBudget = (energyAvailable * workRatio) / totalRatio;
    const carryBudget = (energyAvailable * carryRatio) / totalRatio;
    const moveBudget = (energyAvailable * moveRatio) / totalRatio;
    
    const workCount = Math.floor(workBudget / workCost);
    const carryCount = Math.floor(carryBudget / carryCost);
    const moveCount = Math.floor(moveBudget / moveCost);
    
    // Build body (TOUGH first, then WORK, ATTACK, CARRY, MOVE last)
    for (let i = 0; i < workCount; i++) body.push(WORK);
    for (let i = 0; i < carryCount; i++) body.push(CARRY);
    for (let i = 0; i < moveCount; i++) body.push(MOVE);
    
    // Ensure we have at least one MOVE
    if (!body.includes(MOVE) && body.length > 0) {
        body.push(MOVE);
    }
    
    // Sort body correctly (TOUGH > WORK > ATTACK > CARRY > MOVE > HEAL > CLAIM)
    return sortBody(body);
}

/**
 * Sort body parts in correct order for spawning
 * Order: TOUGH, WORK, ATTACK, RANGED_ATTACK, CARRY, MOVE, HEAL, CLAIM
 * @param {string[]} body
 * @returns {string[]}
 */
function sortBody(body) {
    const order = {
        [TOUGH]: 0,
        [WORK]: 1,
        [ATTACK]: 2,
        [RANGED_ATTACK]: 3,
        [CARRY]: 4,
        [MOVE]: 5,
        [HEAL]: 6,
        [CLAIM]: 7
    };
    
    return [...body].sort((a, b) => (order[a] || 0) - (order[b] || 0));
}

/**
 * Calculate how many of a body part a creep has
 * @param {Creep} creep
 * @param {string} partType
 * @returns {number}
 */
function countBodyPart(creep, partType) {
    return creep.body.filter(p => p.type === partType && p.hits > 0).length;
}

/**
 * Check if a creep can perform an action (has required body part)
 * @param {Creep} creep
 * @param {string} action - 'harvest', 'build', 'attack', etc.
 * @returns {boolean}
 */
function canPerform(creep, action) {
    switch (action) {
        case 'harvest':
        case 'build':
        case 'repair':
        case 'upgrade':
        case 'dismantle':
            return countBodyPart(creep, WORK) > 0;
        case 'carry':
            return countBodyPart(creep, CARRY) > 0;
        case 'attack':
            return countBodyPart(creep, ATTACK) > 0;
        case 'rangedAttack':
            return countBodyPart(creep, RANGED_ATTACK) > 0;
        case 'heal':
            return countBodyPart(creep, HEAL) > 0;
        case 'claim':
            return countBodyPart(creep, CLAIM) > 0;
        default:
            return false;
    }
}

module.exports = {
    generateBody,
    getMinimumBody,
    calculateBodyCost,
    generateCustomBody,
    sortBody,
    countBodyPart,
    canPerform
};
