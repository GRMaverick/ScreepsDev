// =============================================================================
// MISTRAL_5F - PPAE Kernel
// Perception → Planning → Arbitration → Execution pipeline runner
// with CPU bucket-aware processing
// =============================================================================

const Constants = require('core/constants');
const MemoryManager = require('core/memory');

// Perception modules
const PerceptionRooms = require('perception/rooms');
const PerceptionCreeps = require('perception/creeps');
const PerceptionResources = require('perception/resources');

// Planning modules
const PlanningColony = require('planning/colony');
const PlanningEconomy = require('planning/economy');
const PlanningMilitary = require('planning/military');
const PlanningSpawning = require('planning/spawning');

// Arbitration modules
const ArbitrationPriorities = require('arbitration/priorities');
const ArbitrationAssignments = require('arbitration/assignments');
const ArbitrationSpawnQueue = require('arbitration/spawnQueue');

// Execution modules
const ExecutionCreeps = require('execution/creeps');
const ExecutionSpawns = require('execution/spawns');
const ExecutionStructures = require('execution/structures');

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
    
    if (Constants.DEBUG.PERCEPTION) {
        console.log('[Perception] Scanning game state...');
    }
    
    // Scan all owned rooms and update room memory
    PerceptionRooms.scanAllRooms();
    
    // Scan all creeps and update creep memory
    PerceptionCreeps.scanCreeps();
    
    // Scan resources across all rooms
    PerceptionResources.scanResources();
    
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
    
    if (Constants.DEBUG.PLANNING) {
        console.log('[Planning] Generating tasks and goals...');
    }
    
    // Plan colony-level goals (RCL, expansion, strategy)
    PlanningColony.planColony();
    
    // Plan economy tasks (harvest, build, repair, haul)
    PlanningEconomy.planEconomy();
    
    // Plan military actions (defense)
    PlanningMilitary.planMilitary();
    
    // Aggregate spawn requests into central queue
    PlanningSpawning.planSpawning();
    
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
    
    if (Constants.DEBUG.ARBITRATION) {
        console.log('[Arbitration] Resolving priorities and assignments...');
    }
    
    // Assign tasks to idle creeps based on priorities
    ArbitrationAssignments.assignTasks();
    
    // Periodically rebalance assignments for optimization
    ArbitrationAssignments.rebalanceAssignments();
    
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
    
    if (Constants.DEBUG.EXECUTION) {
        console.log('[Execution] Running creep behaviors...');
    }
    
    // Execute spawn queue (spawn new creeps)
    ExecutionSpawns.executeSpawns();
    
    // Execute all creep behaviors
    ExecutionCreeps.executeCreeps();
    
    // Execute structure actions (towers, links)
    ExecutionStructures.executeStructures();
    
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
