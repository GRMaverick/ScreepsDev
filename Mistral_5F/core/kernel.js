// =============================================================================
// MISTRAL_5F - PPAE Kernel
// Perception → Planning → Arbitration → Execution pipeline runner
// with CPU bucket-aware processing
// =============================================================================

const Constants = require('core.constants');
const MemoryManager = require('core.memory');

// Import phase modules (will be created)
// const Perception = require('perception.rooms');
// const Planning = require('planning.colony');
// const Arbitration = require('arbitration.priorities');
// const Execution = require('execution.creeps');

// -----------------------------------------------------------------------------
// Kernel State
// -----------------------------------------------------------------------------
const KernelState = {
    currentPhase: null,
    phaseStartCpu: 0,
    phaseTimings: {
        perception: 0,
        planning: 0,
        arbitration: 0,
        execution: 0
    },
    tickCount: 0
};

// -----------------------------------------------------------------------------
// CPU Management
// -----------------------------------------------------------------------------

/**
 * Check if we have enough CPU to proceed with a phase
 * @param {string} phase - Phase name
 * @returns {boolean}
 */
function hasCpuForPhase(phase) {
    const status = MemoryManager.getCpuStatus();
    
    // Critical: only run execution for survival
    if (status === 'critical') {
        return phase === 'execution';
    }
    
    // Low: skip planning and arbitration, run perception + execution
    if (status === 'low') {
        return phase === 'perception' || phase === 'execution';
    }
    
    // Normal/High: run everything
    return true;
}

/**
 * Get CPU used since phase start
 * @returns {number}
 */
function getPhaseCpu() {
    return Game.cpu.getUsed() - KernelState.phaseStartCpu;
}

/**
 * Log phase timing if debug enabled
 * @param {string} phase
 */
function logPhaseTiming(phase) {
    const elapsed = getPhaseCpu();
    KernelState.phaseTimings[phase] = elapsed;
    if (Constants.DEBUG.CPU) {
        console.log(`[CPU] ${phase}: ${elapsed.toFixed(2)}ms (total: ${Game.cpu.getUsed().toFixed(2)}ms)`);
    }
}

// -----------------------------------------------------------------------------
// PPAE Pipeline Phases
// -----------------------------------------------------------------------------

/**
 * PERCEPTION: Gather all game state data
 * - Scan rooms, creeps, resources, threats
 * - Update memory with current state
 */
function runPerception() {
    KernelState.currentPhase = 'perception';
    KernelState.phaseStartCpu = Game.cpu.getUsed();
    
    if (!hasCpuForPhase('perception')) {
        logPhaseTiming('perception');
        return;
    }
    
    // TODO: Implement perception logic
    // - Scan all owned rooms
    // - Update source, controller, structure data
    // - Detect threats
    // - Aggregate creep states
    
    if (Constants.DEBUG.PERCEPTION) {
        console.log('[Perception] Scanning game state...');
    }
    
    logPhaseTiming('perception');
}

/**
 * PLANNING: Generate goals and tasks based on perception data
 * - Colony-level goals (RCL progress, expansion)
 * - Economy tasks (harvest, build, upgrade)
 * - Military planning (defense, offense)
 * - Spawn request generation
 */
function runPlanning() {
    KernelState.currentPhase = 'planning';
    KernelState.phaseStartCpu = Game.cpu.getUsed();
    
    if (!hasCpuForPhase('planning')) {
        logPhaseTiming('planning');
        return;
    }
    
    // TODO: Implement planning logic
    // - Assess colony goals per room
    // - Generate economy tasks
    // - Generate spawn requests
    // - Plan expansion
    
    if (Constants.DEBUG.PLANNING) {
        console.log('[Planning] Generating tasks and goals...');
    }
    
    logPhaseTiming('planning');
}

/**
 * ARBITRATION: Resolve priorities and assign tasks to creeps
 * - Priority resolution
 * - Creep-to-task matching
 * - Spawn queue management
 */
function runArbitration() {
    KernelState.currentPhase = 'arbitration';
    KernelState.phaseStartCpu = Game.cpu.getUsed();
    
    if (!hasCpuForPhase('arbitration')) {
        logPhaseTiming('arbitration');
        return;
    }
    
    // TODO: Implement arbitration logic
    // - Sort tasks by priority
    // - Match idle creeps to tasks
    // - Process spawn queue
    // - Resolve resource conflicts
    
    if (Constants.DEBUG.ARBITRATION) {
        console.log('[Arbitration] Resolving priorities and assignments...');
    }
    
    logPhaseTiming('arbitration');
}

/**
 * EXECUTION: Execute creep actions and structure commands
 * - Run creep behaviors
 * - Execute spawn commands
 * - Structure actions (towers, links)
 */
function runExecution() {
    KernelState.currentPhase = 'execution';
    KernelState.phaseStartCpu = Game.cpu.getUsed();
    
    // Execution always runs (even in critical CPU)
    
    // TODO: Implement execution logic
    // - Run each creep's current task/role behavior
    // - Process spawn commands
    // - Run tower logic
    // - Run link transfers
    
    if (Constants.DEBUG.EXECUTION) {
        console.log('[Execution] Running creep behaviors...');
    }
    
    logPhaseTiming('execution');
}

// -----------------------------------------------------------------------------
// Main Kernel Loop
// -----------------------------------------------------------------------------

/**
 * Main kernel entry point - runs the full PPAE pipeline
 */
function run() {
    KernelState.tickCount++;
    
    // Initialize memory on first run
    if (KernelState.tickCount === 1) {
        MemoryManager.initialize();
    }
    
    // Cleanup dead references periodically
    if (Game.time % 10 === 0) {
        MemoryManager.cleanupCreeps();
        MemoryManager.cleanupRooms();
    }
    
    // Run PPAE pipeline
    runPerception();
    runPlanning();
    runArbitration();
    runExecution();
    
    // Log total CPU if debug enabled
    if (Constants.DEBUG.CPU) {
        console.log(`[CPU] Tick ${Game.time} total: ${Game.cpu.getUsed().toFixed(2)}ms | Bucket: ${Game.cpu.bucket}`);
    }
}

module.exports = {
    run,
    KernelState
};
