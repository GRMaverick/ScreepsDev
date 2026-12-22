const Constants = require('constants');
const Utils = require('utilities');

/**
 * CombatModule - Combined arms combat coordination
 * Handles raiders, defenders, and siege units
 */
class CombatModule {
    constructor(colonyManager) {
        this.colonyManager = colonyManager;
        this.activeOperations = {};
        this.threatLevel = 0;
    }

    /**
     * Initialize combat module
     */
    initialize() {
        if (!Memory.CombatOperations) {
            Memory.CombatOperations = {};
        }
        this.activeOperations = Memory.CombatOperations;
    }

    /**
     * Update combat operations
     */
    update() {
        this.initialize();
        this.assessThreats();
        this.coordinateDefense();
        this.planOperations();
        this.executeOperations();
    }

    /**
     * Assess threats across all rooms
     */
    assessThreats() {
        let totalThreats = 0;
        const roomThreats = {};

        for (const roomName in Game.rooms) {
            const room = Game.rooms[roomName];
            if (!room.controller || !room.controller.my) continue;

            const hostileCreeps = room.find(FIND_HOSTILE_CREEPS);
            const hostileStructures = room.find(FIND_HOSTILE_STRUCTURES);
            const towers = room.find(FIND_MY_STRUCTURES, {
                filter: s => s.structureType === STRUCTURE_TOWER
            });

            if (hostileCreeps.length > 0 || hostileStructures.length > 0) {
                const threatScore = hostileCreeps.length * 10 + hostileStructures.length * 5;
                roomThreats[roomName] = {
                    creeps: hostileCreeps.length,
                    structures: hostileStructures.length,
                    score: threatScore,
                    towers: towers.length
                };
                totalThreats += threatScore;
            }
        }

        this.threatLevel = totalThreats;
        this.roomThreats = roomThreats;
    }

    /**
     * Coordinate defense for rooms under attack
     */
    coordinateDefense() {
        if (!this.roomThreats) return;

        for (const roomName in this.roomThreats) {
            const threat = this.roomThreats[roomName];
            const room = Game.rooms[roomName];
            if (!room) continue;

            // Calculate defense needs
            const myCreeps = room.find(FIND_MY_CREEPS, {
                filter: c => c.memory.role === Constants.ROLES.SOLDIER ||
                           c.memory.role === Constants.ROLES.SIEGE ||
                           c.memory.role === Constants.ROLES.HEALER
            });

            const defenseNeeded = threat.creeps > myCreeps.length;

            if (defenseNeeded) {
                this.requestReinforcements(roomName, threat.creeps - myCreeps.length);
            }

            // Direct existing military creeps to defend
            for (const creep of myCreeps) {
                if (creep.room.name !== roomName) {
                    // Remote defender - set move target
                    creep.memory.combatTarget = roomName;
                }
            }
        }
    }

    /**
     * Request reinforcements for a room
     */
    requestReinforcements(roomName, count) {
        if (!Memory.CombatReinforcements) {
            Memory.CombatReinforcements = {};
        }
        Memory.CombatReinforcements[roomName] = count;
    }

    /**
     * Plan offensive operations
     */
    planOperations() {
        // Only plan operations if we have sufficient military strength
        const myArmy = this.countMilitaryCreeps();
        if (myArmy < 5) return; // Need minimum force

        // Find weak enemy rooms nearby
        const targets = this.findWeakTargets();
        if (targets.length === 0) return;

        // Plan raid operation
        const target = targets[0];
        this.planRaid(target);
    }

    /**
     * Count total military creeps
     */
    countMilitaryCreeps() {
        let count = 0;
        for (const name in Game.creeps) {
            const creep = Game.creeps[name];
            if (creep.memory.role === Constants.ROLES.SOLDIER ||
                creep.memory.role === Constants.ROLES.SIEGE ||
                creep.memory.role === Constants.ROLES.HEALER) {
                count++;
            }
        }
        return count;
    }

    /**
     * Find weak enemy rooms near our territory
     */
    findWeakTargets() {
        // Get our room centers
        const myRooms = [];
        for (const roomName in Game.rooms) {
            const room = Game.rooms[roomName];
            if (room.controller && room.controller.my) {
                myRooms.push(room);
            }
        }

        if (myRooms.length === 0) return [];

        // Look for hostile rooms within range
        const targets = [];
        const scanRange = 2; // Rooms away

        for (const myRoom of myRooms) {
            const roomCoords = this.roomNameToCoords(myRoom.name);
            if (!roomCoords) continue;

            for (let dx = -scanRange; dx <= scanRange; dx++) {
                for (let dy = -scanRange; dy <= scanRange; dy++) {
                    if (dx === 0 && dy === 0) continue;

                    const targetCoords = { x: roomCoords.x + dx, y: roomCoords.y + dy };
                    const targetRoomName = this.coordsToRoomName(targetCoords);
                    const targetRoom = Game.rooms[targetRoomName];

                    if (targetRoom && targetRoom.controller && !targetRoom.controller.my) {
                        // Check if room is weakly defended
                        const towers = targetRoom.find(FIND_HOSTILE_STRUCTURES, {
                            filter: s => s.structureType === STRUCTURE_TOWER
                        });
                        const guards = targetRoom.find(FIND_HOSTILE_CREEPS);

                        if (towers.length === 0 && guards.length < 3) {
                            targets.push({
                                roomName: targetRoomName,
                                defenseStrength: towers.length * 10 + guards.length * 5,
                                distance: Math.abs(dx) + Math.abs(dy)
                            });
                        }
                    }
                }
            }
        }

        // Sort by defense strength (weakest first) then distance
        targets.sort((a, b) => {
            if (a.defenseStrength !== b.defenseStrength) {
                return a.defenseStrength - b.defenseStrength;
            }
            return a.distance - b.distance;
        });

        return targets;
    }

    /**
     * Plan a raid operation against a target room
     */
    planRaid(targetRoom) {
        const operationId = `raid_${targetRoom.roomName}_${Game.time}`;

        this.activeOperations[operationId] = {
            type: 'raid',
            targetRoom: targetRoom.roomName,
            startTime: Game.time,
            status: 'planning',
            assignedCreeps: []
        };

        Memory.CombatOperations = this.activeOperations;
    }

    /**
     * Execute active combat operations
     */
    executeOperations() {
        for (const opId in this.activeOperations) {
            const op = this.activeOperations[opId];

            switch(op.type) {
                case 'raid':
                    this.executeRaid(op);
                    break;
            }
        }
    }

    /**
     * Execute a raid operation
     */
    executeRaid(operation) {
        const targetRoom = Game.rooms[operation.targetRoom];
        if (!targetRoom) return;

        // Find available military creeps
        const raiders = [];
        for (const name in Game.creeps) {
            const creep = Game.creeps[name];
            if ((creep.memory.role === Constants.ROLES.SOLDIER ||
                 creep.memory.role === Constants.ROLES.SIEGE) &&
                !creep.memory.combatTarget) {
                raiders.push(creep);
            }
        }

        if (raiders.length === 0) return;

        // Assign raiders to operation
        for (const raid of raiders) {
            raid.memory.combatTarget = operation.targetRoom;
            raid.memory.operationId = operation.opId || operation.targetRoom;
            operation.assignedCreeps.push(raid.name);
        }

        // Update operation status
        operation.status = 'executing';
        Memory.CombatOperations = this.activeOperations;
    }

    /**
     * Convert room name to coordinates
     */
    roomNameToCoords(roomName) {
        const match = roomName.match(/^([WE])([0-9]+)([NS])([0-9]+)$/);
        if (!match) return null;

        const [, hDir, hNum, vDir, vNum] = match;
        let x = parseInt(hNum);
        let y = parseInt(vNum);

        if (hDir === 'W') x = -x - 1;
        if (vDir === 'S') y = -y - 1;

        return { x, y };
    }

    /**
     * Convert coordinates to room name
     */
    coordsToRoomName(coords) {
        const hDir = coords.x >= 0 ? 'E' : 'W';
        const vDir = coords.y >= 0 ? 'N' : 'S';
        const hNum = Math.abs(coords.x);
        const vNum = Math.abs(coords.y);

        return `${hDir}${hNum}${vDir}${vNum}`;
    }

    /**
     * Get combat status for UI/debugging
     */
    getStatus() {
        return {
            threatLevel: this.threatLevel,
            activeOperations: Object.keys(this.activeOperations).length,
            roomThreats: this.roomThreats || {}
        };
    }
}

module.exports = CombatModule;
