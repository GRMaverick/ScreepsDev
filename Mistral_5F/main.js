// =============================================================================
// MISTRAL_5F - Main Entry Point
// PPAE Pipeline: Perception → Planning → Arbitration → Execution
// =============================================================================

const Kernel = require('core/kernel');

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
