// Mistral-5-Flash Screeps Bot - Main Entry Point
// Single-room colony bot designed to reach and sustain RCL 2
//
// Architecture:
//   - manager.colony.js    : High-level colony coordination
//   - manager.spawn.js     : Dynamic creep spawning
//   - manager.construction.js : Construction site planning
//   - role.harvester.js    : Energy harvesting and delivery
//   - role.upgrader.js     : Controller upgrading
//   - role.builder.js      : Construction and repair
//   - utilities.js         : Helper functions
//   - config.js            : Configuration constants

var ColonyManager = require('manager.colony');

module.exports.loop = function() {
    try {
        ColonyManager.run();
    } catch (e) {
        console.log(`[M5F:FATAL] Colony manager crashed: ${e}`);
        console.log(`[M5F:FATAL] Stack: ${e.stack}`);
    }
};
