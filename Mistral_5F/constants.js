// Creep Part Costs
module.exports.COSTS = {
    [WORK]: 100,
    [CARRY]: 50,
    [MOVE]: 50,
    [ATTACK]: 80,
    [RANGED_ATTACK]: 150,
    [HEAL]: 250,
    [CLAIM]: 600,
    [TOUGH]: 10
};

// Creep Roles
module.exports.ROLES = {
    HARVESTER: 'harvester',
    UPGADER: 'upgrader',
    BUILDER: 'builder',
    REPAIRER: 'repairer',
    HAULER: 'hauler',
    SCOUT: 'scout',
    SOLDIER: 'soldier',
    SIEGE: 'siege',
    HEALER: 'healer'
};

// Task Types
module.exports.TASKS = {
    HARVEST: 'harvest',
    DELIVER: 'deliver',
    UPGRADE: 'upgrade',
    BUILD: 'build',
    REPAIR: 'repair',
    ATTACK: 'attack',
    RANGED_ATTACK: 'ranged_attack',
    HEAL: 'heal',
    CLAIM: 'claim',
    SCOUT: 'scout',
    IDLE: 'idle'
};

// Room Status
module.exports.ROOM_STATUS = {
    UNCLAIMED: 'unclaimed',
    CLAIMING: 'claiming',
    COLONIZING: 'colonizing',
    ACTIVE: 'active',
    UNDER_ATTACK: 'under_attack'
};

// Expansion Thresholds
module.exports.EXPANSION = {
    MIN_SOURCE_COUNT: 2,
    MIN_ENERGY_CAPACITY: 300,
    MAX_DISTANCE_FROM_HOME: 10,
    CLAIM_COST: 30000
};

// Combat Constants
module.exports.COMBAT = {
    ATTACK_RANGE: 1,
    RANGED_ATTACK_RANGE: 3,
    HEAL_RANGE: 1,
    RANGED_HEAL_RANGE: 3
};
