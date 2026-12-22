// =============================================================================
// MISTRAL_5F - Claimer Role
// Claims or reserves room controllers for expansion
// =============================================================================

const Constants = require('core/constants');

/**
 * Run claimer behavior
 * @param {Creep} creep
 * @param {object} mem - Creep memory
 */
function run(creep, mem) {
    if (!mem.state) mem.state = {};
    
    // Get target room from memory
    const targetRoom = mem.state.targetRoom || mem.room;
    const targetRoomObj = Game.rooms[targetRoom];
    
    // If not in target room, move there
    if (creep.room.name !== targetRoom) {
        const exitDir = creep.room.findExitTo(targetRoom);
        if (exitDir !== ERR_NO_PATH && exitDir !== ERR_INVALID_ARGS) {
            const exit = creep.pos.findClosestByPath(exitDir);
            if (exit) {
                creep.moveTo(exit, { 
                    visualizePathStyle: { stroke: '#aa00ff' },
                    reusePath: 20
                });
            }
        } else {
            // Use room position to navigate
            creep.moveTo(new RoomPosition(25, 25, targetRoom), {
                visualizePathStyle: { stroke: '#aa00ff' }
            });
        }
        return;
    }
    
    // In target room - find controller
    if (!targetRoomObj || !targetRoomObj.controller) return;
    
    const controller = targetRoomObj.controller;
    
    // Claim or reserve based on situation
    if (mem.state.action === 'reserve' || 
        (controller.reservation && controller.reservation.username !== 'Invader')) {
        runReserve(creep, controller);
    } else {
        runClaim(creep, controller, mem);
    }
}

/**
 * Claim a room controller
 */
function runClaim(creep, controller, mem) {
    // Check if already claimed by us
    if (controller.my) {
        mem.state.action = 'done';
        // Clear task
        const creepMem = Memory.creeps[creep.id];
        if (creepMem) creepMem.task = null;
        return;
    }
    
    // Check if claimed by someone else
    if (controller.owner && !controller.my) {
        // Need to attack controller first
        if (creep.attackController(controller) === ERR_NOT_IN_RANGE) {
            creep.moveTo(controller);
        }
        return;
    }
    
    // Claim the controller
    const result = creep.claimController(controller);
    if (result === ERR_NOT_IN_RANGE) {
        creep.moveTo(controller, { 
            visualizePathStyle: { stroke: '#aa00ff' },
            reusePath: 10
        });
    } else if (result === OK) {
        console.log(`[Claimer] ${creep.name} claimed ${controller.room.name}!`);
        mem.state.action = 'done';
    } else if (result === ERR_GCL_NOT_ENOUGH) {
        console.log(`[Claimer] Cannot claim ${controller.room.name}: GCL too low`);
        mem.state.action = 'done';
    }
}

/**
 * Reserve a room controller
 */
function runReserve(creep, controller) {
    // Check current reservation
    if (controller.reservation) {
        if (controller.reservation.username === 'Invader') {
            // Attack controller to clear invader reservation
            if (creep.attackController(controller) === ERR_NOT_IN_RANGE) {
                creep.moveTo(controller);
            }
            return;
        }
        
        // Check if we have maximum reservation
        if (controller.reservation.username === creep.owner.username &&
            controller.reservation.ticksToEnd >= 4999) {
            // Fully reserved, move to next room or idle
            return;
        }
    }
    
    // Reserve the controller
    const result = creep.reserveController(controller);
    if (result === ERR_NOT_IN_RANGE) {
        creep.moveTo(controller, { 
            visualizePathStyle: { stroke: '#aa00ff' },
            reusePath: 10
        });
    }
}

module.exports = { run };
