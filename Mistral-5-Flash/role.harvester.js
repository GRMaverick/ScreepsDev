// Mistral-5-Flash Screeps Bot - Harvester Role
// Harvests energy from sources and delivers to spawn/extensions
var Utilities = require('utilities');
var Config = require('config');

module.exports = {
    /**
     * Run harvester logic
     * @param {Creep} creep - The creep to run
     */
    run: function(creep) {
        // State machine: harvesting -> delivering -> harvesting
        if (creep.memory.state === undefined) {
            creep.memory.state = 'harvesting';
        }

        // Switch to delivering when full enough
        if (creep.memory.state === 'harvesting' &&
            creep.store.getFreeCapacity(RESOURCE_ENERGY) <= creep.store.getCapacity(RESOURCE_ENERGY) * (1 - Config.HARVESTER.DELIVER_THRESHOLD)) {
            creep.memory.state = 'delivering';
            Utilities.log('ROLES', `${creep.name} switching to delivering`);
        }

        // Switch to harvesting when empty
        if (creep.memory.state === 'delivering' && creep.store.getUsedCapacity(RESOURCE_ENERGY) === 0) {
            creep.memory.state = 'harvesting';
            Utilities.log('ROLES', `${creep.name} switching to harvesting`);
        }

        if (creep.memory.state === 'harvesting') {
            this.harvest(creep);
        } else {
            this.deliver(creep);
        }
    },

    /**
     * Harvest energy from nearest source
     * @param {Creep} creep - The creep
     */
    harvest: function(creep) {
        // First check for dropped energy nearby
        const dropped = creep.pos.findClosestByPath(FIND_DROPPED_RESOURCES, {
            filter: (r) => r.resourceType === RESOURCE_ENERGY && r.amount > 20
        });
        if (dropped) {
            if (creep.pickup(dropped) === ERR_NOT_IN_RANGE) {
                Utilities.moveToTarget(creep, dropped);
            }
            return;
        }

        // Then harvest from source
        const source = Utilities.findNearestSource(creep);
        if (source) {
            if (creep.harvest(source) === ERR_NOT_IN_RANGE) {
                Utilities.moveToTarget(creep, source);
            }
        } else {
            // No energy available, move to spawn and wait
            const spawn = Utilities.getSpawn();
            if (spawn && !creep.pos.isNearTo(spawn)) {
                Utilities.moveToTarget(creep, spawn, 3);
            }
        }
    },

    /**
     * Deliver energy to spawn/extensions/towers
     * @param {Creep} creep - The creep
     */
    deliver: function(creep) {
        const targets = Utilities.findEnergyTargets(creep.room);
        if (targets.length > 0) {
            const target = creep.pos.findClosestByPath(targets);
            if (target) {
                if (creep.transfer(target, RESOURCE_ENERGY) === ERR_NOT_IN_RANGE) {
                    Utilities.moveToTarget(creep, target);
                }
            }
        } else {
            // No energy targets, help upgrade controller
            const controller = Utilities.getController();
            if (controller) {
                if (creep.upgradeController(controller) === ERR_NOT_IN_RANGE) {
                    Utilities.moveToTarget(creep, controller, 3);
                }
            }
        }
    },
};
