const Constants = require('constants');
const Utils = require('utilities');

/**
 * ResourceNetwork - Multi-room logistics and resource distribution
 */
class ResourceNetwork {
    constructor(colonyManager) {
        this.colonyManager = colonyManager;
        this.network = {};
        this.logisticsTasks = [];
    }

    /**
     * Initialize resource network
     */
    initialize() {
        if (!Memory.ResourceNetwork) {
            Memory.ResourceNetwork = {
                storageLocations: {},
                transferTasks: []
            };
        }
        this.network = Memory.ResourceNetwork;
    }

    /**
     * Update resource network
     */
    update() {
        this.initialize();
        this.discoverStorage();
        this.analyzeResourceFlow();
        this.planLogistics();
        this.executeLogistics();
    }

    /**
     * Discover all storage structures across rooms
     */
    discoverStorage() {
        this.network.storageLocations = {};

        for (const roomName in Game.rooms) {
            const room = Game.rooms[roomName];
            if (!room.controller || !room.controller.my) continue;

            const storage = room.storage;
            const terminal = room.terminal;
            const containers = room.find(FIND_STRUCTURES, {
                filter: s => s.structureType === STRUCTURE_CONTAINER
            });

            this.network.storageLocations[roomName] = {
                storage: storage ? storage.id : null,
                terminal: terminal ? terminal.id : null,
                containers: containers.map(c => c.id),
                energyStored: storage ? storage.store.getUsedCapacity(RESOURCE_ENERGY) : 0,
                energyCapacity: storage ? storage.store.getCapacity(RESOURCE_ENERGY) : 0
            };
        }
    }

    /**
     * Analyze resource flow between rooms
     */
    analyzeResourceFlow() {
        const rooms = Object.keys(this.network.storageLocations);
        if (rooms.length < 2) return; // Need at least 2 rooms for logistics

        // Find rooms with surplus and deficit
        const surpluses = [];
        const deficits = [];

        for (const roomName of rooms) {
            const location = this.network.storageLocations[roomName];
            const fillRate = location.energyCapacity > 0
                ? location.energyStored / location.energyCapacity
                : 0;

            if (fillRate > 0.8) {
                surpluses.push({ roomName, fillRate, stored: location.energyStored });
            } else if (fillRate < 0.3) {
                deficits.push({ roomName, fillRate, stored: location.energyStored });
            }
        }

        this.network.surpluses = surpluses;
        this.network.deficits = deficits;
    }

    /**
     * Plan logistics tasks to balance resources
     */
    planLogistics() {
        if (!this.network.surpluses || !this.network.deficits) return;
        if (this.network.surpluses.length === 0 || this.network.deficits.length === 0) return;

        // Clear old completed tasks
        this.network.transferTasks = (this.network.transferTasks || []).filter(t => {
            return Game.time - t.created < 100; // Keep tasks for 100 ticks
        });

        // Create new transfer tasks
        for (const deficit of this.network.deficits) {
            // Check if we already have a task for this deficit
            const existingTask = this.network.transferTasks.find(t =>
                t.targetRoom === deficit.roomName && t.status === 'pending'
            );

            if (!existingTask && this.network.surpluses.length > 0) {
                const surplus = this.network.surpluses[0];
                this.network.transferTasks.push({
                    id: `transfer_${surplus.roomName}_${deficit.roomName}_${Game.time}`,
                    sourceRoom: surplus.roomName,
                    targetRoom: deficit.roomName,
                    amount: Math.min(surplus.stored * 0.3, 5000), // Transfer 30% of surplus
                    status: 'pending',
                    created: Game.time,
                    assignedHaulers: []
                });
            }
        }

        Memory.ResourceNetwork = this.network;
    }

    /**
     * Execute logistics tasks
     */
    executeLogistics() {
        if (!this.network.transferTasks) return;

        for (const task of this.network.transferTasks) {
            if (task.status === 'pending') {
                this.assignHaulers(task);
            } else if (task.status === 'active') {
                this.trackTransfer(task);
            }
        }

        // Clean up completed tasks
        this.network.transferTasks = this.network.transferTasks.filter(t =>
            t.status !== 'completed' && t.status !== 'failed'
        );

        Memory.ResourceNetwork = this.network;
    }

    /**
     * Assign hauler creeps to a transfer task
     */
    assignHaulers(task) {
        const sourceRoom = Game.rooms[task.sourceRoom];
        const targetRoom = Game.rooms[task.targetRoom];

        if (!sourceRoom || !targetRoom) {
            task.status = 'failed';
            return;
        }

        // Find available haulers in source room
        const haulers = sourceRoom.find(FIND_MY_CREEPS, {
            filter: c => c.memory.role === Constants.ROLES.HAULER &&
                        (!c.memory.logisticsTask || c.memory.logisticsTask === task.id)
        });

        if (haulers.length === 0) return;

        // Assign haulers
        const needed = Math.ceil(task.amount / 1000); // Estimate haulers needed
        const toAssign = haulers.slice(0, needed);

        for (const hauler of toAssign) {
            hauler.memory.logisticsTask = task.id;
            hauler.memory.logisticsSource = task.sourceRoom;
            hauler.memory.logisticsTarget = task.targetRoom;
            task.assignedHaulers.push(hauler.name);
        }

        if (toAssign.length > 0) {
            task.status = 'active';
        }
    }

    /**
     * Track an active transfer task
     */
    trackTransfer(task) {
        const sourceRoom = Game.rooms[task.sourceRoom];
        const targetRoom = Game.rooms[task.targetRoom];

        if (!sourceRoom || !targetRoom) {
            task.status = 'failed';
            return;
        }

        const sourceStorage = sourceRoom.storage;
        const targetStorage = targetRoom.storage;

        if (!sourceStorage || !targetStorage) {
            task.status = 'failed';
            return;
        }

        // Check progress
        const sourceEnergy = sourceStorage.store.getUsedCapacity(RESOURCE_ENERGY);
        const targetEnergy = targetStorage.store.getUsedCapacity(RESOURCE_ENERGY);

        // If target has enough energy or source is empty, complete task
        if (targetEnergy > 4000 || sourceEnergy < 1000) {
            task.status = 'completed';
            // Clear hauler assignments
            for (const haulerName of task.assignedHaulers) {
                const hauler = Game.creeps[haulerName];
                if (hauler) {
                    delete hauler.memory.logisticsTask;
                    delete hauler.memory.logisticsSource;
                    delete hauler.memory.logisticsTarget;
                }
            }
        }
    }

    /**
     * Get energy available in a room
     */
    getRoomEnergy(roomName) {
        const location = this.network.storageLocations[roomName];
        if (!location) return 0;
        return location.energyStored;
    }

    /**
     * Request energy from the network
     */
    requestEnergy(roomName, amount) {
        if (!this.network.surpluses) return false;

        // Find a surplus room
        for (const surplus of this.network.surpluses) {
            if (surplus.roomName !== roomName && surplus.stored > amount) {
                // Create transfer task
                this.network.transferTasks.push({
                    id: `transfer_${surplus.roomName}_${roomName}_${Game.time}`,
                    sourceRoom: surplus.roomName,
                    targetRoom: roomName,
                    amount: amount,
                    status: 'pending',
                    created: Game.time,
                    assignedHaulers: []
                });
                Memory.ResourceNetwork = this.network;
                return true;
            }
        }

        return false;
    }

    /**
     * Get network status
     */
    getStatus() {
        return {
            rooms: Object.keys(this.network.storageLocations || {}).length,
            surpluses: (this.network.surpluses || []).length,
            deficits: (this.network.deficits || []).length,
            activeTasks: (this.network.transferTasks || []).filter(t => t.status === 'active').length
        };
    }
}

module.exports = ResourceNetwork;
