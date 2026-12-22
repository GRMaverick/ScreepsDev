// Mistral-5-Flash Screeps Bot - Utilities
var Config = require('config');

module.exports = {
    /**
     * Calculate the energy cost of a body array
     * @param {Array} body - Array of body part constants
     * @returns {number} Total energy cost
     */
    bodyCost: function(body) {
        let cost = 0;
        for (let part of body) {
            cost += Config.BODY_COSTS[part] || 0;
        }
        return cost;
    },

    /**
     * Get the best body template that fits within the energy budget
     * @param {string} role - Role name (harvester, upgrader, builder)
     * @param {number} energyBudget - Maximum energy to spend
     * @returns {Array} Body part array
     */
    getBestBody: function(role, energyBudget) {
        const templates = Config.BODY_TEMPLATES[role];
        if (!templates) {
            return [WORK, CARRY, MOVE];
        }

        for (let template of templates) {
            if (this.bodyCost(template) <= energyBudget) {
                return template;
            }
        }

        // Fallback to smallest template
        return templates[templates.length - 1];
    },

    /**
     * Count creeps by role in the colony
     * @param {string} role - Role to count
     * @returns {number} Number of creeps with this role
     */
    countRole: function(role) {
        let count = 0;
        for (let name in Game.creeps) {
            if (Game.creeps[name].memory.role === role) {
                count++;
            }
        }
        return count;
    },

    /**
     * Get all creeps of a specific role
     * @param {string} role - Role to filter by
     * @returns {Array} Array of creep objects
     */
    getCreepsByRole: function(role) {
        let creeps = [];
        for (let name in Game.creeps) {
            if (Game.creeps[name].memory.role === role) {
                creeps.push(Game.creeps[name]);
            }
        }
        return creeps;
    },

    /**
     * Find the spawn for this colony
     * @returns {StructureSpawn|null} The colony spawn
     */
    getSpawn: function() {
        for (let name in Game.spawns) {
            if (Game.spawns[name].my) {
                return Game.spawns[name];
            }
        }
        return null;
    },

    /**
     * Get the room controller for the colony
     * @returns {StructureController|null} The room controller
     */
    getController: function() {
        const spawn = this.getSpawn();
        return spawn ? spawn.room.controller : null;
    },

    /**
     * Find the nearest source with available energy
     * @param {Creep} creep - The creep looking for a source
     * @returns {Source|null} The nearest source
     */
    findNearestSource: function(creep) {
        const sources = creep.room.find(FIND_SOURCES, {
            filter: (s) => s.energy > 0
        });
        if (sources.length === 0) return null;
        return creep.pos.findClosestByPath(sources);
    },

    /**
     * Find energy targets that need filling (spawn, extensions, towers)
     * @param {Room} room - The room to search
     * @returns {Array} Array of structures needing energy
     */
    findEnergyTargets: function(room) {
        return room.find(FIND_STRUCTURES, {
            filter: (s) => {
                return (s.structureType === STRUCTURE_SPAWN ||
                        s.structureType === STRUCTURE_EXTENSION ||
                        s.structureType === STRUCTURE_TOWER) &&
                       s.store.getFreeCapacity(RESOURCE_ENERGY) > 0;
            }
        });
    },

    /**
     * Find dropped energy or containers with energy
     * @param {Room} room - The room to search
     * @returns {Array} Array of energy sources (dropped resources or containers)
     */
    findEnergySources: function(room) {
        const dropped = room.find(FIND_DROPPED_RESOURCES, {
            filter: (r) => r.resourceType === RESOURCE_ENERGY && r.amount > 50
        });
        const containers = room.find(FIND_STRUCTURES, {
            filter: (s) => s.structureType === STRUCTURE_CONTAINER &&
                          s.store.getUsedCapacity(RESOURCE_ENERGY) > 50
        });
        return dropped.concat(containers);
    },

    /**
     * Find construction sites in the room
     * @param {Room} room - The room to search
     * @returns {Array} Array of construction sites
     */
    findConstructionSites: function(room) {
        return room.find(FIND_CONSTRUCTION_SITES);
    },

    /**
     * Find structures that need repair
     * @param {Room} room - The room to search
     * @param {number} threshold - Repair threshold (0-1)
     * @returns {Array} Array of structures needing repair
     */
    findRepairTargets: function(room, threshold) {
        return room.find(FIND_STRUCTURES, {
            filter: (s) => s.hits < s.hitsMax * threshold &&
                          s.structureType !== STRUCTURE_WALL &&
                          s.structureType !== STRUCTURE_RAMPART
        });
    },

    /**
     * Move creep to target with visual feedback
     * @param {Creep} creep - The creep to move
     * @param {Object} target - Target object with pos
     * @param {number} range - Range to target (default 1)
     * @returns {number} Result of moveTo
     */
    moveToTarget: function(creep, target, range = 1) {
        return creep.moveTo(target, {
            range: range,
            visualizePathStyle: { stroke: '#ffffff', lineStyle: 'dashed' },
            reusePath: 10,
        });
    },

    /**
     * Log a message with optional level filtering
     * @param {string} level - Log level key from Config.LOG_LEVEL
     * @param {string} message - Message to log
     */
    log: function(level, message) {
        if (Config.LOG_LEVEL[level]) {
            console.log(`[M5F:${level}] ${Game.time}: ${message}`);
        }
    },

    /**
     * Clean up memory of dead creeps
     */
    cleanMemory: function() {
        for (let name in Memory.creeps) {
            if (!Game.creeps[name]) {
                delete Memory.creeps[name];
                this.log('COLONY', `Cleaned memory of dead creep: ${name}`);
            }
        }
    },
};
