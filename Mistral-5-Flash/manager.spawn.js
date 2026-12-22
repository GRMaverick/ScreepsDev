// Mistral-5-Flash Screeps Bot - Spawn Manager
// Handles dynamic creep spawning based on colony needs
var Utilities = require('utilities');
var Config = require('config');

module.exports = {
    /**
     * Main spawn logic - determines what to spawn and spawns it
     */
    run: function() {
        const spawn = Utilities.getSpawn();
        if (!spawn) return;

        // Skip if already spawning
        if (spawn.spawning) return;

        const controller = Utilities.getController();
        if (!controller || !controller.my) return;

        const rcl = controller.level;
        const targets = Config.ROLE_TARGETS[rcl] || Config.ROLE_TARGETS[1];
        const energyAvailable = spawn.room.energyAvailable;
        const energyCapacity = spawn.room.energyCapacityAvailable;

        // Reserve energy if needed
        if (energyAvailable < Config.SPAWN_ENERGY_RESERVE) return;

        // Check each role in priority order
        const priorities = this.getSpawnPriorities(rcl);

        for (let role of priorities) {
            const currentCount = Utilities.countRole(role);
            const targetCount = targets[role] || 0;

            if (currentCount < targetCount) {
                // Need more of this role
                const body = Utilities.getBestBody(role, energyCapacity);
                const cost = Utilities.bodyCost(body);

                if (cost <= energyAvailable) {
                    const name = `${role}_${Game.time}`;
                    const result = spawn.spawnCreep(body, name, {
                        memory: {
                            role: role,
                            state: 'harvesting',
                            colony: Config.COLONY_NAME,
                        }
                    });

                    if (result === OK) {
                        Utilities.log('SPAWN', `Spawning ${name} (${role}) - Body cost: ${cost}, Energy: ${energyAvailable}/${energyCapacity}`);
                        return;
                    } else if (result !== ERR_NOT_ENOUGH_ENERGY) {
                        Utilities.log('ERRORS', `Failed to spawn ${role}: ${result}`);
                    }
                }
            }
        }

        // Emergency: if no harvesters at all, spawn one regardless of targets
        if (Utilities.countRole('harvester') === 0 && energyAvailable >= 200) {
            const body = [WORK, CARRY, MOVE];
            const name = `harvester_emergency_${Game.time}`;
            const result = spawn.spawnCreep(body, name, {
                memory: {
                    role: 'harvester',
                    state: 'harvesting',
                    colony: Config.COLONY_NAME,
                }
            });
            if (result === OK) {
                Utilities.log('SPAWN', `EMERGENCY: Spawning ${name}`);
            }
        }
    },

    /**
     * Get spawn priorities based on RCL and colony state
     * @param {number} rcl - Current RCL
     * @returns {Array} Ordered array of role names by priority
     */
    getSpawnPriorities: function(rcl) {
        const harvesterCount = Utilities.countRole('harvester');
        const upgraderCount = Utilities.countRole('upgrader');
        const builderCount = Utilities.countRole('builder');
        const controller = Utilities.getController();

        // Critical: No harvesters means no income
        if (harvesterCount === 0) {
            return ['harvester', 'upgrader', 'builder'];
        }

        // Critical: Controller about to downgrade
        if (controller && controller.ticksToDowngrade && controller.ticksToDowngrade < Config.UPGRADER.CRITICAL_DOWNGRADE_TICKS) {
            if (upgraderCount < 2) {
                return ['upgrader', 'harvester', 'builder'];
            }
        }

        // RCL 1: Focus on getting to RCL 2
        if (rcl === 1) {
            // Need harvesters first for income
            if (harvesterCount < 2) {
                return ['harvester', 'upgrader', 'builder'];
            }
            // Then upgraders to reach RCL 2
            if (upgraderCount < 1) {
                return ['upgrader', 'harvester', 'builder'];
            }
            // Then builders for extensions
            return ['builder', 'harvester', 'upgrader'];
        }

        // RCL 2+: Balanced sustainment
        if (rcl >= 2) {
            // Maintain harvester count
            if (harvesterCount < 2) {
                return ['harvester', 'upgrader', 'builder'];
            }
            // Maintain upgrader count for sustainment
            if (upgraderCount < 2) {
                return ['upgrader', 'harvester', 'builder'];
            }
            // Maintain builder for repairs
            if (builderCount < 1) {
                return ['builder', 'harvester', 'upgrader'];
            }
        }

        // Default priority
        return ['harvester', 'upgrader', 'builder'];
    },
};
