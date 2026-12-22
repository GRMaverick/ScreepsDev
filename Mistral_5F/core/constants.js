// =============================================================================
// MISTRAL_5F - Core Constants
// Game constants, role definitions, priorities, and configuration
// =============================================================================

// -----------------------------------------------------------------------------
// CPU Bucket Thresholds
// -----------------------------------------------------------------------------
module.exports.CPU_BUCKET = {
    CRITICAL: 1000,   // Below this: survival mode only
    LOW: 5000,        // Below this: reduce non-essential processing
    NORMAL: 9000,     // Below this: standard operation
    HIGH: 9500,       // Above this: can run advanced processing
    MAX: 10000
};

// -----------------------------------------------------------------------------
// PPAE Phase CPU Allocations (percentage of available CPU per tick)
// -----------------------------------------------------------------------------
module.exports.CPU_ALLOCATION = {
    PERCEPTION: 0.20,   // 20% - scanning and data gathering
    PLANNING: 0.15,     // 15% - goal and task generation
    ARBITRATION: 0.10,  // 10% - priority resolution and assignment
    EXECUTION: 0.50,    // 50% - actual creep/structure actions
    RESERVE: 0.05       // 5% - buffer for unexpected costs
};

// -----------------------------------------------------------------------------
// Task Priorities (higher number = higher priority)
// -----------------------------------------------------------------------------
module.exports.PRIORITY = {
    EMERGENCY_DEFENSE: 100,   // Under attack, spawns dying
    DEFENSE: 80,              // Hostile creeps detected
    CRITICAL_ENERGY: 70,      // Spawns/extensions empty, economy stalled
    CLAIM_ROOM: 60,           // Room claiming operations
    BUILD_CRITICAL: 50,       // Critical infrastructure (spawns, extensions)
    UPGRADE_CONTROLLER: 40,   // RCL progression
    HARVEST: 30,              // Energy gathering
    BUILD_STANDARD: 20,       // Roads, containers, etc.
    REPAIR: 15,               // Structure repair
    HAUL: 10,                 // Resource transportation
    IDLE: 0                   // No task
};

// -----------------------------------------------------------------------------
// Creep Roles
// -----------------------------------------------------------------------------
module.exports.ROLE = {
    HARVESTER: 'harvester',
    HAULER: 'hauler',
    BUILDER: 'builder',
    UPGRADER: 'upgrader',
    DEFENDER: 'defender',
    CLAIMER: 'claimer',
    SCOUT: 'scout'
};

// -----------------------------------------------------------------------------
// Body Part Costs (energy)
// -----------------------------------------------------------------------------
module.exports.BODYPART_COST = {
    [MOVE]: 50,
    [WORK]: 100,
    [CARRY]: 50,
    [ATTACK]: 80,
    [RANGED_ATTACK]: 150,
    [HEAL]: 250,
    [CLAIM]: 600,
    [TOUGH]: 10
};

// -----------------------------------------------------------------------------
// Role Body Templates
// Format: { tier: [body parts array] }
// Tiers unlock as room energy capacity increases
// -----------------------------------------------------------------------------
module.exports.BODY_TEMPLATES = {
    [module.exports.ROLE.HARVESTER]: {
        300: [WORK, CARRY, MOVE],
        550: [WORK, WORK, CARRY, MOVE, MOVE],
        800: [WORK, WORK, WORK, CARRY, MOVE, MOVE, MOVE],
        1300: [WORK, WORK, WORK, WORK, WORK, CARRY, CARRY, MOVE, MOVE, MOVE, MOVE, MOVE, MOVE]
    },
    [module.exports.ROLE.HAULER]: {
        300: [CARRY, CARRY, MOVE],
        550: [CARRY, CARRY, CARRY, CARRY, MOVE, MOVE],
        800: [CARRY, CARRY, CARRY, CARRY, CARRY, CARRY, MOVE, MOVE, MOVE]
    },
    [module.exports.ROLE.BUILDER]: {
        300: [WORK, CARRY, MOVE],
        550: [WORK, WORK, CARRY, CARRY, MOVE, MOVE],
        800: [WORK, WORK, WORK, CARRY, CARRY, CARRY, MOVE, MOVE, MOVE]
    },
    [module.exports.ROLE.UPGRADER]: {
        300: [WORK, CARRY, MOVE],
        550: [WORK, WORK, CARRY, MOVE, MOVE],
        800: [WORK, WORK, WORK, WORK, CARRY, CARRY, MOVE, MOVE, MOVE, MOVE]
    },
    [module.exports.ROLE.DEFENDER]: {
        300: [ATTACK, MOVE],
        380: [TOUGH, ATTACK, MOVE, MOVE],
        730: [TOUGH, TOUGH, ATTACK, ATTACK, MOVE, MOVE, MOVE, MOVE]
    },
    [module.exports.ROLE.CLAIMER]: {
        650: [CLAIM, MOVE]
    }
};

// -----------------------------------------------------------------------------
// RCL (Room Control Level) Thresholds
// -----------------------------------------------------------------------------
module.exports.RCL = {
    MAX: 8,
    CLAIM_READY: 4,           // Minimum RCL to consider claiming new rooms
    STORAGE_UNLOCK: 4,        // Storage becomes available
    TERMINAL_UNLOCK: 6,       // Terminal becomes available
    OBSERVER_UNLOCK: 8,       // Observer becomes available
    // Extensions per RCL
    EXTENSIONS: {
        1: 0, 2: 5, 3: 10, 4: 20, 5: 30, 6: 40, 7: 50, 8: 60
    },
    // Towers per RCL
    TOWERS: {
        1: 0, 2: 0, 3: 1, 4: 1, 5: 2, 6: 2, 7: 3, 8: 6
    }
};

// -----------------------------------------------------------------------------
// Memory Structure Version (for migration handling)
// -----------------------------------------------------------------------------
module.exports.MEMORY_VERSION = 1;

// -----------------------------------------------------------------------------
// Debug Flags
// -----------------------------------------------------------------------------
module.exports.DEBUG = {
    PERCEPTION: false,
    PLANNING: false,
    ARBITRATION: false,
    EXECUTION: false,
    SPAWNING: false,
    COMBAT: false,
    CPU: false
};
