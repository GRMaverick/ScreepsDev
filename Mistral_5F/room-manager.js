const Constants = require('constants');
const Utils = require('utilities');

/**
 * RoomManager - Handles economy and defense for a single room
 */
class RoomManager {
    constructor(roomName) {
        this.roomName = roomName;
        this.room = Game.rooms[roomName];
        this.status = Constants.ROOM_STATUS.UNCLAIMED;
        this.priority = 0;
    }

    /**
     * Initialize the room manager
     */
    initialize() {
        if (!this.room) return false;

        if (!this.room.controller || !this.room.controller.my) {
            this.status = Constants.ROOM_STATUS.UNCLAIMED;
            return false;
        }

        this.status = Constants.ROOM_STATUS.ACTIVE;
        this.analyzeRoom();
        return true;
    }

    /**
     * Analyze room for resources and needs
     */
    analyzeRoom() {
        if (!this.room) return;

        const sources = Utils.findSources(this.room);
        const constructionSites = Utils.findConstructionSites(this.room);
        const damagedStructures = Utils.findDamagedStructures(this.room);
        const energyTargets = Utils.findEnergyTargets(this.room);

        this.roomMemory = {
            sources: sources.map(s => s.id),
            constructionSites: constructionSites.map(s => s.id),
            damagedStructures: damagedStructures.map(s => s.id),
            energyTargets: energyTargets.map(s => s.id),
            energyAvailable: this.room.energyAvailable,
            energyCapacity: this.room.energyCapacityAvailable,
            controllerLevel: this.room.controller ? this.room.controller.level : 0,
            controllerProgress: this.room.controller ? this.room.controller.progress : 0,
            controllerProgressTotal: this.room.controller ? this.room.controller.progressTotal : 0
        };
    }

    /**
     * Update room state each tick
     */
    update() {
        if (!this.room || !this.room.controller || !this.room.controller.my) {
            return;
        }

        this.analyzeRoom();
        this.assessThreats();
    }

    /**
     * Assess threats in the room
     */
    assessThreats() {
        if (!this.room) return;

        const hostileCreeps = this.room.find(FIND_HOSTILE_CREEPS);
        const hostileStructures = this.room.find(FIND_HOSTILE_STRUCTURES);

        if (hostileCreeps.length > 0 || hostileStructures.length > 0) {
            this.status = Constants.ROOM_STATUS.UNDER_ATTACK;
            this.threats = {
                creeps: hostileCreeps.map(c => c.id),
                structures: hostileStructures.map(s => s.id)
            };
        } else if (this.status === Constants.ROOM_STATUS.UNDER_ATTACK) {
            this.status = Constants.ROOM_STATUS.ACTIVE;
            this.threats = null;
        }
    }

    /**
     * Get room's resource needs
     */
    getNeeds() {
        if (!this.roomMemory) return [];

        const needs = [];

        if (this.roomMemory.constructionSites.length > 0) {
            needs.push({ type: 'build', priority: 8 });
        }

        if (this.roomMemory.damagedStructures.length > 0) {
            needs.push({ type: 'repair', priority: 6 });
        }

        if (this.roomMemory.energyTargets.length > 0) {
            needs.push({ type: 'haul', priority: 7 });
        }

        if (this.room.controller && this.room.controller.level < 8) {
            const progressRate = this.roomMemory.controllerProgressTotal > 0
                ? this.roomMemory.controllerProgress / this.roomMemory.controllerProgressTotal
                : 0;
            if (progressRate < 0.9) {
                needs.push({ type: 'upgrade', priority: 5 });
            }
        }

        // Always need harvesting
        needs.push({ type: 'harvest', priority: 9 });

        return needs.sort((a, b) => b.priority - a.priority);
    }

    /**
     * Check if room is under attack
     */
    isUnderAttack() {
        return this.status === Constants.ROOM_STATUS.UNDER_ATTACK;
    }

    /**
     * Get room's military needs
     */
    getMilitaryNeeds() {
        if (!this.isUnderAttack()) return [];

        const needs = [];
        const threats = this.threats || { creeps: [], structures: [] };

        if (threats.creeps.length > 0) {
            needs.push({ type: 'defense', priority: 10, targets: threats.creeps });
        }

        return needs;
    }
}

module.exports = RoomManager;
