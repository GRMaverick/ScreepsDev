// =============================================================================
// MISTRAL_5F - Main Entry Point
// PPAE Pipeline: Perception → Planning → Arbitration → Execution
// =============================================================================

const Kernel = require('core.kernel');

// -----------------------------------------------------------------------------
// Module Loading
// Require all modules here to catch any load errors early
// -----------------------------------------------------------------------------

// Core
require('core.constants');
require('core.memory');

// Perception
require('perception.rooms');
require('perception.creeps');
require('perception.resources');

// Planning
require('planning.colony');
require('planning.economy');
require('planning.military');
require('planning.spawning');

// Arbitration
require('arbitration.priorities');
require('arbitration.assignments');
require('arbitration.spawnQueue');

// Execution
require('execution.creeps');
require('execution.spawns');
require('execution.structures');

// Roles
require('roles.harvester');
require('roles.hauler');
require('roles.builder');
require('roles.upgrader');
require('roles.defender');
require('roles.claimer');

// Utils
require('utils.pathing');
require('utils.bodyFactory');
require('utils.logger');

// -----------------------------------------------------------------------------
// Main Loop
// -----------------------------------------------------------------------------

module.exports.loop = function () {
    try {
        Kernel.run();
    } catch (e) {
        console.log(`[CRITICAL] Kernel error: ${e}`);
        console.log(e.stack);
    }
};
