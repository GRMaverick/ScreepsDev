// =============================================================================
// MISTRAL_5F - Spawn Execution
// Executes spawn commands from the queue
// =============================================================================

const Constants = require('core/constants');
const SpawnQueue = require('arbitration/spawnQueue');

/**
 * Execute all spawn operations
 * Delegates to spawn queue manager
 */
function executeSpawns() {
    SpawnQueue.processSpawnQueue();
}

module.exports = {
    executeSpawns
};
