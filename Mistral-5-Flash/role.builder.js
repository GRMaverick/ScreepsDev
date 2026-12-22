// Mistral-5-Flash Screeps Bot - Builder Role
// Constructs buildings, repairs structures, and helps upgrade when idle
var Utilities = require('utilities');
var Config = require('config');

module.exports = {
    /**
     * Run builder logic
     * @param {Creep} creep - The creep to run
     */
    run: function(creep) {
        // State machine: harvesting -> working -> harvesting
        if (creep.memory.state === undefined) {
            creep.memory.state = 'harvesting';
        }

        // Switch to working when we have enough energy
        if (creep.memory.state === 'harvesting' &&
            creep.store.getUsedCapacity(RESOURCE_ENERGY) >= creep.store.getCapacity(RESOURCE_ENERGY) * Config.BUILDER.BUILD_THRESHOLD) {
            creep.memory.state = 'working';
            Utilities.log('ROLES', `${creep.name} switching to working`);
        }

        // Switch to harvesting when empty
        if (creep.memory.state === 'working' && creep.store.getUsedCapacity(RESOURCE_ENERGY) === 0) {
            creep.memory.state = 'harvesting';
            Utilities.log('ROLES', `${creep.name} switching to harvesting`);
        }

        if (creep.memory.state === 'harvesting') {
            this.harvest(creep);
        } else {
            this.work(creep);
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
            const spawn = Utilities.getSpawn();
            if (spawn && !creep.pos.isNearTo(spawn)) {
                Utilities.moveToTarget(creep, spawn, 3);
            }
        }
    },

    /**
     * Perform work: build > repair > upgrade
     * @param {Creep} creep - The creep
     */
    work: function(creep) {
        // Priority 1: Construction sites
        const sites = Utilities.findConstructionSites(creep.room);
        if (sites.length > 0) {
            const site = creep.pos.findClosestByPath(sites);
            if (site) {
                if (creep.build(site) === ERR_NOT_IN_RANGE) {
                    Utilities.moveToTarget(creep, site, 3);
                }
                return;
            }
        }

        // Priority 2: Repairs
        const repairTargets = Utilities.findRepairTargets(creep.room, Config.BUILDER.REPAIR_THRESHOLD);
        if (repairTargets.length > 0) {
            const target = creep.pos.findClosestByPath(repairTargets);
            if (target) {
                if (creep.repair(target) === ERR_NOT_IN_RANGE) {
                    Utilities.moveToTarget(creep, target, 3);
                }
                return;
            }
        }

        // Priority 3: Fill energy targets (spawn/extensions)
        const energyTargets = Utilities.findEnergyTargets(creep.room);
        if (energyTargets.length > 0) {
            const target = creep.pos.findClosestByPath(energyTargets);
            if (target) {
                if (creep.transfer(target, RESOURCE_ENERGY) === ERR_NOT_IN_RANGE) {
                    Utilities.moveToTarget(creep, target);
                }
                return;
            }
        }

        // Priority 4: Upgrade controller
        const controller = Utilities.getController();
        if (controller) {
            if (creep.upgradeController(controller) === ERR_NOT_IN_RANGE) {
                Utilities.moveToTarget(creep, controller, 3);
            }
        }
    },
};
