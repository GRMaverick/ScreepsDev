// =============================================================================
// MISTRAL_5F - Pathing Utilities
// Pathfinding helpers and cost matrix management
// =============================================================================

/**
 * Move creep to target with caching and visualization
 * @param {Creep} creep
 * @param {RoomPosition|object} target
 * @param {object} [opts] - Additional options
 * @returns {number} Result code
 */
function moveTo(creep, target, opts = {}) {
    const options = {
        reusePath: opts.reusePath || 20,
        serialize: true,
        visualizePathStyle: opts.visualizePathStyle || { stroke: '#ffffff' },
        ...opts
    };
    
    return creep.moveTo(target, options);
}

/**
 * Find path between two positions
 * @param {RoomPosition} from
 * @param {RoomPosition} to
 * @param {object} [opts]
 * @returns {object} PathFinder result
 */
function findPath(from, to, opts = {}) {
    return PathFinder.search(from, to, {
        plainCost: opts.plainCost || 2,
        swampCost: opts.swampCost || 10,
        maxRooms: opts.maxRooms || 8,
        roomCallback: opts.roomCallback || defaultRoomCallback
    });
}

/**
 * Default room callback for pathfinding
 * @param {string} roomName
 * @returns {CostMatrix|boolean}
 */
function defaultRoomCallback(roomName) {
    const room = Game.rooms[roomName];
    if (!room) return true; // Unknown room, allow passage
    
    const costs = new PathFinder.CostMatrix();
    
    // Mark structures as unwalkable (except roads and containers)
    room.find(FIND_STRUCTURES).forEach(struct => {
        if (struct.structureType === STRUCTURE_ROAD) {
            costs.set(struct.pos.x, struct.pos.y, 1);
        } else if (struct.structureType !== STRUCTURE_CONTAINER &&
                   (struct.structureType !== STRUCTURE_RAMPART || !struct.my)) {
            costs.set(struct.pos.x, struct.pos.y, 0xff);
        }
    });
    
    // Avoid hostile creeps
    room.find(FIND_HOSTILE_CREEPS).forEach(creep => {
        costs.set(creep.pos.x, creep.pos.y, 0xff);
    });
    
    return costs;
}

/**
 * Check if a position is walkable
 * @param {number} x
 * @param {number} y
 * @param {string} roomName
 * @returns {boolean}
 */
function isWalkable(x, y, roomName) {
    const terrain = Game.map.getTerrainAt(x, y, roomName);
    if (terrain === 'wall') return false;
    
    const room = Game.rooms[roomName];
    if (!room) return true;
    
    const structures = room.lookForAt(LOOK_STRUCTURES, x, y);
    for (const s of structures) {
        if (s.structureType !== STRUCTURE_ROAD &&
            s.structureType !== STRUCTURE_CONTAINER &&
            s.structureType !== STRUCTURE_RAMPART) {
            return false;
        }
    }
    
    return true;
}

/**
 * Find positions in range of a target
 * @param {RoomPosition} target
 * @param {number} range
 * @param {boolean} walkableOnly
 * @returns {RoomPosition[]}
 */
function getPositionsInRange(target, range, walkableOnly = true) {
    const positions = [];
    
    for (let dx = -range; dx <= range; dx++) {
        for (let dy = -range; dy <= range; dy++) {
            if (Math.abs(dx) + Math.abs(dy) > range) continue;
            if (dx === 0 && dy === 0) continue;
            
            const x = target.x + dx;
            const y = target.y + dy;
            
            if (x < 0 || x > 49 || y < 0 || y > 49) continue;
            
            if (walkableOnly && !isWalkable(x, y, target.roomName)) continue;
            
            positions.push(new RoomPosition(x, y, target.roomName));
        }
    }
    
    return positions;
}

/**
 * Clear path cache for a creep
 * @param {Creep} creep
 */
function clearPathCache(creep) {
    delete creep.memory._move;
}

module.exports = {
    moveTo,
    findPath,
    isWalkable,
    getPositionsInRange,
    clearPathCache
};
