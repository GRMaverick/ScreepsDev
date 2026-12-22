// Mistral-5-Flash Screeps Bot - Upgrader Role
// Harvests energy and upgrades the room controller
var Utilities = require('utilities');
var Config = require('config');

module.exports = {
    /**
     * Run upgrader logic
     * @param {Creep} creep - The creep to run
     */
    run: function(creep) {
        // State machine: harvesting -> upgrading -> harvesting
        if (creep.memory.state === undefined) {
            creep.memory.state = 'harvesting';
        }

        // Switch to upgrading when we have enough energy
        if (creep.memory.state === 'harvesting' &&
            creep.store.getUsedCapacity(RESOURCE_ENERGY) >= creep.store.getCapacity(RESOURCE_ENERGY) * Config.UPGRADER.UPGRADE_THRESHOLD) {
            creep.memory.state = 'upgrading';
            Utilities.log('ROLES', `${creep.name} switching to upgrading`);
        }

        // Switch to harvesting when empty
        if (creep.memory.state === 'upgrading' && creep.store.getUsedCapacity(RESOURCE_ENERGY) === 0) {
            creep.memory.state = 'harvesting';
            Utilities.log('ROLES', `${creep.name} switching to harvesting`);
        }

        if (creep.memory.state === 'harvesting') {
            this.harvest(creep);
        } else {
            this.upgrade(creep);
        }
    },

    /**
     * Harvest energy from sources or containers
     * @param {Creep} creep - The creep
     */
    harvest: function(creep) {
        // Check for dropped energy or containers first
        const energySources = Utilities.findEnergySources(creep.room);
        if (energySources.length > 0) {
            const source = creep.pos.findClosestByPath(energySources);
            if (source) {
                if (source instanceof StructureContainer) {
                    if (creep.withdraw(source, RESOURCE_ENERGY) === ERR_NOT_IN_RANGE) {
                        Utilities.moveToTarget(creep, source);
                    }
                } else {
                    if (creep.pickup(source) === ERR_NOT_IN_RANGE) {
                        Utilities.moveToTarget(creep, source);
                    }
                }
                return;
            }
        }

        // Harvest from source directly
        const source = Utilities.findNearestSource(creep);
        if (source) {
            if (creep.harvest(source) === ERR_NOT_IN_RANGE) {
                Utilities.moveToTarget(creep, source);
            }
        } else {
            // Wait near spawn
            const spawn = Utilities.getSpawn();
            if (spawn && !creep.pos.isNearTo(spawn)) {
                Utilities.moveToTarget(creep, spawn, 3);
            }
        }
    },

    /**
     * Upgrade the room controller
     * @param {Creep} creep - The creep
     */
    upgrade: function(creep) {
        const controller = Utilities.getController();
        if (!controller) return;

        // Check if controller downgrade is critical
        if (controller.ticksToDowngrade && controller.ticksToDowngrade < Config.UPGRADER.CRITICAL_DOWNGRADE_TICKS) {
            Utilities.log('ROLES', `${creep.name} CRITICAL: Controller downgrade in ${controller.ticksToDowngrade} ticks!`);
        }

        if (creep.upgradeController(controller) === ERR_NOT_IN_RANGE) {
            Utilities.moveToTarget(creep, controller, 3);
        }
    },
};
