// =============================================================================
// MISTRAL_5F - Defender Role
// Military unit for room defense
// =============================================================================

const Constants = require('core.constants');

/**
 * Run defender behavior
 * @param {Creep} creep
 * @param {object} mem - Creep memory
 */
function run(creep, mem) {
    if (!mem.state) mem.state = {};
    
    // Find hostile targets
    const hostiles = creep.room.find(FIND_HOSTILE_CREEPS);
    
    if (hostiles.length === 0) {
        // No threats - patrol or return to idle
        runPatrol(creep, mem);
        return;
    }
    
    // Prioritize targets
    const target = prioritizeTarget(creep, hostiles);
    if (!target) return;
    
    // Engage target
    runCombat(creep, target, mem);
}

/**
 * Prioritize which hostile to attack
 */
function prioritizeTarget(creep, hostiles) {
    // Priority 1: Healers (they sustain enemy army)
    const healer = hostiles.find(h => h.body.some(p => p.type === HEAL));
    if (healer) return healer;
    
    // Priority 2: Ranged attackers
    const ranged = hostiles.find(h => h.body.some(p => p.type === RANGED_ATTACK));
    if (ranged) return ranged;
    
    // Priority 3: Closest hostile
    return creep.pos.findClosestByPath(hostiles);
}

/**
 * Execute combat behavior
 */
function runCombat(creep, target, mem) {
    const range = creep.pos.getRangeTo(target);
    
    // Check body type
    const hasAttack = creep.body.some(p => p.type === ATTACK);
    const hasRanged = creep.body.some(p => p.type === RANGED_ATTACK);
    const hasHeal = creep.body.some(p => p.type === HEAL);
    
    // Heal self if damaged
    if (hasHeal && creep.hits < creep.hitsMax * 0.5) {
        creep.heal(creep);
    }
    
    // Attack logic
    if (hasAttack) {
        if (range <= 1) {
            creep.attack(target);
        } else {
            creep.moveTo(target, { 
                visualizePathStyle: { stroke: '#ff0000' },
                reusePath: 5
            });
        }
    } else if (hasRanged) {
        if (range <= 3) {
            creep.rangedAttack(target);
            // Kite: move away if too close
            if (range <= 1) {
                const fleePos = findFleePosition(creep, target);
                if (fleePos) creep.moveTo(fleePos);
            }
        } else {
            creep.moveTo(target, { range: 3 });
        }
    }
    
    // Heal nearby damaged allies
    if (hasHeal) {
        const damagedAlly = creep.pos.findClosestByPath(FIND_MY_CREEPS, {
            filter: c => c.hits < c.hitsMax && c.id !== creep.id
        });
        if (damagedAlly && creep.pos.getRangeTo(damagedAlly) <= 1) {
            creep.heal(damagedAlly);
        } else if (damagedAlly && creep.pos.getRangeTo(damagedAlly) <= 3) {
            creep.rangedHeal(damagedAlly);
        }
    }
}

/**
 * Patrol behavior when no enemies present
 */
function runPatrol(creep, mem) {
    // Move to a defensive position near spawn
    const spawn = creep.room.find(FIND_MY_SPAWNS)[0];
    if (!spawn) return;
    
    if (creep.pos.getRangeTo(spawn) > 5) {
        creep.moveTo(spawn, { range: 5 });
    }
    
    // Heal self if damaged
    if (creep.hits < creep.hitsMax) {
        if (creep.body.some(p => p.type === HEAL)) {
            creep.heal(creep);
        }
    }
}

/**
 * Find a position to flee to (away from target)
 */
function findFleePosition(creep, target) {
    const dx = creep.pos.x - target.pos.x;
    const dy = creep.pos.y - target.pos.y;
    
    // Normalize and extend
    const len = Math.sqrt(dx * dx + dy * dy) || 1;
    const fleeX = Math.max(0, Math.min(49, creep.pos.x + Math.round(dx / len * 3)));
    const fleeY = Math.max(0, Math.min(49, creep.pos.y + Math.round(dy / len * 3)));
    
    return new RoomPosition(fleeX, fleeY, creep.room.name);
}

module.exports = { run };
