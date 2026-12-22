// =============================================================================
// MISTRAL_5F - Military Planning
// Defense and offense task generation
// =============================================================================

const Constants = require('core.constants');
const MemoryManager = require('core.memory');

/**
 * Plan military actions for all rooms
 */
function planMilitary() {
    for (const roomName of Memory.empire.rooms) {
        planRoomDefense(roomName);
    }
    
    // TODO: Plan offensive operations in later phases
}

/**
 * Plan defense for a single room
 * @param {string} roomName
 */
function planRoomDefense(roomName) {
    const mem = Memory.rooms[roomName];
    const room = Game.rooms[roomName];
    if (!mem || !room) return;
    
    // Check for threats
    if (!mem.threats || mem.threats.length === 0) return;
    
    const hostiles = mem.threats
        .map(id => Game.getObjectById(id))
        .filter(c => c !== null);
    
    if (hostiles.length === 0) return;
    
    if (Constants.DEBUG.COMBAT) {
        console.log(`[Military] ${roomName}: ${hostiles.length} hostiles detected`);
    }
    
    // Generate defense tasks
    for (const hostile of hostiles) {
        mem.tasks.push({
            type: 'attack',
            target: hostile.id,
            priority: Constants.PRIORITY.DEFENSE,
            room: roomName,
            pos: { x: hostile.pos.x, y: hostile.pos.y }
        });
    }
    
    // Request defenders
    const defenderCount = countCreepsInRoom(Constants.ROLE.DEFENDER, roomName);
    const desiredDefenders = Math.min(hostiles.length * 2, 5);
    
    if (defenderCount < desiredDefenders) {
        mem.spawnRequests.push({
            role: Constants.ROLE.DEFENDER,
            priority: Constants.PRIORITY.DEFENSE,
            count: desiredDefenders - defenderCount,
            urgent: true
        });
    }
    
    // Check if spawns are under threat
    const spawn = room.find(FIND_MY_SPAWNS)[0];
    if (spawn) {
        const hostileNearSpawn = hostiles.some(h => 
            h.pos.getRangeTo(spawn) <= 10
        );
        if (hostileNearSpawn) {
            // Emergency! Boost defender priority
            mem.spawnRequests.forEach(r => {
                if (r.role === Constants.ROLE.DEFENDER) {
                    r.priority = Constants.PRIORITY.EMERGENCY_DEFENSE;
                }
            });
        }
    }
}

/**
 * Assess threat level in a room
 * @param {string} roomName
 * @returns {string} 'none' | 'low' | 'medium' | 'high' | 'critical'
 */
function assessThreatLevel(roomName) {
    const mem = Memory.rooms[roomName];
    if (!mem || !mem.threats || mem.threats.length === 0) return 'none';
    
    const hostiles = mem.threats
        .map(id => Game.getObjectById(id))
        .filter(c => c !== null);
    
    if (hostiles.length === 0) return 'none';
    
    // Calculate threat score based on body parts
    let threatScore = 0;
    for (const hostile of hostiles) {
        for (const part of hostile.body) {
            switch (part.type) {
                case ATTACK: threatScore += 2; break;
                case RANGED_ATTACK: threatScore += 3; break;
                case HEAL: threatScore += 2; break;
                case WORK: threatScore += 1; break;
                case CLAIM: threatScore += 5; break;
            }
        }
    }
    
    if (threatScore >= 20) return 'critical';
    if (threatScore >= 10) return 'high';
    if (threatScore >= 5) return 'medium';
    return 'low';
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
    planMilitary,
    planRoomDefense,
    assessThreatLevel
};
