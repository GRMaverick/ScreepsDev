// Mistral-5-Flash Screeps Bot - Colony Manager
// High-level colony coordination and status monitoring
var Utilities = require('utilities');
var Config = require('config');
var SpawnManager = require('manager.spawn');
var ConstructionManager = require('manager.construction');

var RoleHarvester = require('role.harvester');
var RoleUpgrader = require('role.upgrader');
var RoleBuilder = require('role.builder');

module.exports = {
    /**
     * Initialize colony memory on first run
     */
    init: function() {
        if (Memory.colony && Memory.colony.initialized) return;

        Memory.colony = {
            initialized: true,
            name: Config.COLONY_NAME,
            startTime: Game.time,
            targetRCL: Config.RCL_TARGET,
        };

        Utilities.log('COLONY', `Colony initialized at tick ${Game.time}`);
    },

    /**
     * Main colony tick
     */
    run: function() {
        this.init();

        // Clean up dead creep memory
        Utilities.cleanMemory();

        // Log colony status periodically
        if (Game.time % 100 === 0) {
            this.logStatus();
        }

        // Run construction manager
        ConstructionManager.run();

        // Run spawn manager
        SpawnManager.run();

        // Run all creeps
        this.runCreeps();
    },

    /**
     * Run all creeps in the colony
     */
    runCreeps: function() {
        for (let name in Game.creeps) {
            const creep = Game.creeps[name];

            // Skip creeps not in this colony
            if (creep.memory.colony !== Config.COLONY_NAME) continue;

            // Skip spawning creeps
            if (creep.spawning) continue;

            try {
                switch (creep.memory.role) {
                    case 'harvester':
                        RoleHarvester.run(creep);
                        break;
                    case 'upgrader':
                        RoleUpgrader.run(creep);
                        break;
                    case 'builder':
                        RoleBuilder.run(creep);
                        break;
                    default:
                        Utilities.log('ERRORS', `Unknown role: ${creep.memory.role} for creep ${name}`);
                }
            } catch (e) {
                Utilities.log('ERRORS', `Error running ${name} (${creep.memory.role}): ${e}`);
            }
        }
    },

    /**
     * Log colony status
     */
    logStatus: function() {
        const spawn = Utilities.getSpawn();
        if (!spawn) return;

        const controller = Utilities.getController();
        const rcl = controller ? controller.level : 0;
        const progress = controller ? controller.progress : 0;
        const progressTotal = controller ? controller.progressTotal : 0;
        const downgrade = controller ? controller.ticksToDowngrade : 0;

        const harvesters = Utilities.countRole('harvester');
        const upgraders = Utilities.countRole('upgrader');
        const builders = Utilities.countRole('builder');

        const extensions = spawn.room.find(FIND_STRUCTURES, {
            filter: (s) => s.structureType === STRUCTURE_EXTENSION
        }).length;

        const energyAvailable = spawn.room.energyAvailable;
        const energyCapacity = spawn.room.energyCapacityAvailable;

        console.log(`[M5F:STATUS] === Colony Status (Tick ${Game.time}) ===`);
        console.log(`[M5F:STATUS] RCL: ${rcl} | Progress: ${progress}/${progressTotal} | Downgrade: ${downgrade}`);
        console.log(`[M5F:STATUS] Energy: ${energyAvailable}/${energyCapacity} | Extensions: ${extensions}/${Config.RCL2_EXTENSIONS}`);
        console.log(`[M5F:STATUS] Creeps: ${harvesters}H/${upgraders}U/${builders}B`);
        console.log(`[M5F:STATUS] Uptime: ${Game.time - Memory.colony.startTime} ticks`);
    },

    /**
     * Check if colony has reached target RCL
     * @returns {boolean} True if target reached
     */
    hasReachedTarget: function() {
        const controller = Utilities.getController();
        return controller && controller.level >= Config.RCL_TARGET;
    },
};
