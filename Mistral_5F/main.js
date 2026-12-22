const ColonyManager = require('colony-manager');

// Global colony manager instance
const colonyManager = new ColonyManager();

/**
 * Main game loop - called every tick by Screeps
 */
module.exports.loop = function() {
    // Initialize debug toggles from memory
    if (Memory.LogErrors === undefined) Memory.LogErrors = true;
    if (Memory.LogDebug === undefined) Memory.LogDebug = false;

    try {
        // Update the colony manager (handles everything)
        colonyManager.update();

        // Manage spawning
        colonyManager.manageSpawning();

        // Log status periodically
        if (Game.time % 100 === 0) {
            const status = colonyManager.getStatus();
            console.log(`[Colony] Rooms: ${status.rooms}, Creeps: ${status.creeps}, Health: ${JSON.stringify(status.health)}`);
        }
    } catch (e) {
        if (Memory.LogErrors) {
            console.log(`[ColonyManager] Error: ${e.stack || e}`);
        }
    }
};

/**
 * Console commands for debugging
 */
module.exports.commands = {
    /**
     * Get colony status
     */
    status: function() {
        return colonyManager.getStatus();
    },

    /**
     * Force initialization
     */
    init: function() {
        colonyManager.initialized = false;
        colonyManager.initialize();
        return 'Colony Manager reinitialized';
    },

    /**
     * Get specific room info
     */
    room: function(roomName) {
        const rm = colonyManager.roomManagers[roomName];
        if (!rm) return `No room manager for ${roomName}`;
        return {
            status: rm.status,
            needs: rm.getNeeds(),
            militaryNeeds: rm.getMilitaryNeeds()
        };
    }
};
