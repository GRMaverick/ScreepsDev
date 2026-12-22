// Mistral-5-Flash Screeps Bot - Configuration
// Single-room colony designed to reach and sustain RCL 2

module.exports = {
    // Colony identity
    COLONY_NAME: 'MistralColony',

    // RCL requirements
    RCL_TARGET: 2,
    RCL2_EXTENSIONS: 5,
    RCL2_UPGRADE_ENERGY: 45000,

    // Role targets per RCL
    ROLE_TARGETS: {
        1: { harvester: 2, upgrader: 1, builder: 1 },
        2: { harvester: 2, upgrader: 2, builder: 1 },
    },

    // Body part costs
    BODY_COSTS: {
        [WORK]: 100,
        [CARRY]: 50,
        [MOVE]: 50,
        [ATTACK]: 80,
        [RANGED_ATTACK]: 150,
        [HEAL]: 250,
        [CLAIM]: 600,
        [TOUGH]: 10,
    },

    // Body templates ordered by priority (largest first)
    // Format: array of body part arrays, sorted by total cost descending
    BODY_TEMPLATES: {
        harvester: [
            [WORK, WORK, WORK, WORK, WORK, CARRY, CARRY, MOVE, MOVE, MOVE, MOVE, MOVE], // 850
            [WORK, WORK, WORK, WORK, CARRY, CARRY, MOVE, MOVE, MOVE, MOVE],             // 700
            [WORK, WORK, WORK, CARRY, CARRY, MOVE, MOVE, MOVE],                          // 550
            [WORK, WORK, CARRY, CARRY, MOVE, MOVE, MOVE],                                // 450
            [WORK, WORK, CARRY, MOVE, MOVE],                                             // 350
            [WORK, CARRY, MOVE],                                                         // 200
        ],
        upgrader: [
            [WORK, WORK, WORK, WORK, WORK, WORK, CARRY, CARRY, MOVE, MOVE, MOVE, MOVE, MOVE, MOVE], // 1000
            [WORK, WORK, WORK, WORK, WORK, CARRY, CARRY, MOVE, MOVE, MOVE, MOVE, MOVE],             // 850
            [WORK, WORK, WORK, WORK, CARRY, CARRY, MOVE, MOVE, MOVE, MOVE],                          // 700
            [WORK, WORK, WORK, CARRY, CARRY, MOVE, MOVE, MOVE],                                       // 550
            [WORK, WORK, CARRY, CARRY, MOVE, MOVE, MOVE],                                             // 450
            [WORK, WORK, CARRY, MOVE, MOVE],                                                          // 350
            [WORK, CARRY, MOVE],                                                                      // 200
        ],
        builder: [
            [WORK, WORK, WORK, CARRY, CARRY, CARRY, MOVE, MOVE, MOVE, MOVE, MOVE], // 700
            [WORK, WORK, CARRY, CARRY, CARRY, MOVE, MOVE, MOVE, MOVE],             // 550
            [WORK, WORK, CARRY, CARRY, MOVE, MOVE, MOVE],                          // 450
            [WORK, CARRY, CARRY, MOVE, MOVE, MOVE],                                // 350
            [WORK, CARRY, MOVE, MOVE],                                             // 250
            [WORK, CARRY, MOVE],                                                   // 200
        ],
    },

    // Minimum energy level to allow spawning (reserve for emergencies)
    SPAWN_ENERGY_RESERVE: 0,

    // Harvester settings
    HARVESTER: {
        // Energy threshold to switch from harvesting to delivering (percentage of capacity)
        DELIVER_THRESHOLD: 0.9,
        // Sources to avoid (reserved by other colonies)
        AVOID_SOURCES: [],
    },

    // Upgrader settings
    UPGRADER: {
        // Minimum controller downgrade timer before prioritizing upgrade
        CRITICAL_DOWNGRADE_TICKS: 4000,
        // Energy threshold to switch from harvesting to upgrading
        UPGRADE_THRESHOLD: 0.5,
    },

    // Builder settings
    BUILDER: {
        // Repair threshold (percentage of hitsMax)
        REPAIR_THRESHOLD: 0.7,
        // Energy threshold to switch from harvesting to building
        BUILD_THRESHOLD: 0.5,
    },

    // Construction settings
    CONSTRUCTION: {
        // Maximum construction sites at once
        MAX_SITES: 10,
        // Extension spacing from spawn (minimum range)
        EXTENSION_MIN_RANGE: 2,
        // Extension spacing from spawn (maximum range)
        EXTENSION_MAX_RANGE: 4,
    },

    // Logging
    LOG_LEVEL: {
        ERRORS: true,
        SPAWN: false,
        COLONY: false,
        ROLES: false,
        CONSTRUCTION: false,
    },
};
