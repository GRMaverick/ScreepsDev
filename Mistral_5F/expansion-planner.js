const Constants = require('constants');
const Utils = require('utilities');

/**
 * ExpansionPlanner - Evaluates and plans room expansion
 */
class ExpansionPlanner {
    constructor(colonyManager) {
        this.colonyManager = colonyManager;
        this.candidates = [];
        this.lastScanTime = 0;
    }

    /**
     * Initialize expansion planner
     */
    initialize() {
        if (!Memory.ExpansionCandidates) {
            Memory.ExpansionCandidates = [];
        }
        this.candidates = Memory.ExpansionCandidates;
    }

    /**
     * Update expansion planning
     */
    update() {
        this.initialize();

        // Scan for candidates periodically (every 1000 ticks)
        if (Game.time - this.lastScanTime > 1000) {
            this.scanForCandidates();
            this.lastScanTime = Game.time;
        }

        // Evaluate candidates
        this.evaluateCandidates();

        // Check if ready to claim
        this.checkClaimReadiness();
    }

    /**
     * Scan for potential expansion candidates
     */
    scanForCandidates() {
        const myRooms = this.getMyRooms();
        if (myRooms.length === 0) return;

        const newCandidates = [];
        const scanRange = 3; // Rooms away from our territory

        for (const myRoom of myRooms) {
            const coords = this.roomNameToCoords(myRoom.name);
            if (!coords) continue;

            for (let dx = -scanRange; dx <= scanRange; dx++) {
                for (let dy = -scanRange; dy <= scanRange; dy++) {
                    if (dx === 0 && dy === 0) continue;
                    if (Math.abs(dx) + Math.abs(dy) > scanRange) continue;

                    const targetCoords = { x: coords.x + dx, y: coords.y + dy };
                    const roomName = this.coordsToRoomName(targetCoords);

                    // Skip if we already own this room
                    const room = Game.rooms[roomName];
                    if (room && room.controller && room.controller.my) continue;

                    // Skip if already a candidate
                    if (this.candidates.some(c => c.roomName === roomName)) continue;

                    // Evaluate the room
                    const evaluation = this.evaluateRoom(roomName, myRoom);
                    if (evaluation.score > 0) {
                        newCandidates.push(evaluation);
                    }
                }
            }
        }

        // Add new candidates
        this.candidates = this.candidates.concat(newCandidates);
        Memory.ExpansionCandidates = this.candidates;
    }

    /**
     * Evaluate a potential room for expansion
     */
    evaluateRoom(roomName, fromRoom) {
        const room = Game.rooms[roomName];
        const evaluation = {
            roomName: roomName,
            score: 0,
            factors: {},
            distance: 0
        };

        // Calculate distance from home room
        const homeCoords = this.roomNameToCoords(fromRoom.name);
        const targetCoords = this.roomNameToCoords(roomName);
        if (homeCoords && targetCoords) {
            evaluation.distance = Math.abs(homeCoords.x - targetCoords.x) + Math.abs(homeCoords.y - targetCoords.y);
        }

        if (room) {
            // Room is visible - evaluate based on actual content
            const sources = room.find(FIND_SOURCES);
            const mineral = room.find(FIND_MINERALS)[0];
            const exits = room.find(FIND_EXIT);

            evaluation.factors.sources = sources.length;
            evaluation.factors.hasMineral = !!mineral;
            evaluation.factors.exits = exits.length;

            // Score based on sources (most important)
            evaluation.score += sources.length * 20;

            // Bonus for mineral
            if (mineral) {
                evaluation.score += 10;
            }

            // Bonus for good exits (more expansion potential)
            evaluation.score += exits.length * 2;

            // Check for reserved controllers (other players)
            if (room.controller && room.controller.reservation) {
                evaluation.score -= 30; // Penalty for reserved rooms
            }
        } else {
            // Room not visible - estimate based on position
            evaluation.factors.estimated = true;
            evaluation.score = 10; // Base score for unknown rooms
        }

        // Distance penalty
        evaluation.score -= evaluation.distance * 3;

        // Check if within max range
        if (evaluation.distance > Constants.EXPANSION.MAX_DISTANCE_FROM_HOME) {
            evaluation.score = 0;
        }

        return evaluation;
    }

    /**
     * Evaluate all candidates and rank them
     */
    evaluateCandidates() {
        // Re-evaluate visible rooms
        for (const candidate of this.candidates) {
            const room = Game.rooms[candidate.roomName];
            if (room) {
                const fromRoom = this.getMyRooms()[0];
                if (fromRoom) {
                    const updated = this.evaluateRoom(candidate.roomName, fromRoom);
                    candidate.score = updated.score;
                    candidate.factors = updated.factors;
                }
            }
        }

        // Sort by score
        this.candidates.sort((a, b) => b.score - a.score);
        Memory.ExpansionCandidates = this.candidates;
    }

    /**
     * Check if ready to claim a room
     */
    checkClaimReadiness() {
        if (this.candidates.length === 0) return;

        const bestCandidate = this.candidates[0];
        if (bestCandidate.score < 30) return; // Minimum score threshold

        // Check if we have a creeper with CLAIM capability
        const claimer = this.findClaimCrew();
        if (!claimer) {
            // Need to spawn a claimer
            this.requestclaimer(bestCandidate.roomName);
            return;
        }

        // Check if claimer is in position
        const targetRoom = Game.rooms[bestCandidate.roomName];
        if (targetRoom) {
            // Move claimer to the room and claim
            this.executeClaim(claimer, bestCandidate.roomName);
        } else {
            // Room not visible yet, move claimer closer
            this.moveTowardRoom(claimer, bestCandidate.roomName);
        }
    }

    /**
     * Find a creep with CLAIM capability
     */
    findClaimCrew() {
        for (const name in Game.creeps) {
            const creep = Game.creeps[name];
            if (creep.body.some(p => p.type === CLAIM)) {
                return creep;
            }
        }
        return null;
    }

    /**
     * Request a claimer creep to be spawned
     */
    requestclaimer(roomName) {
        if (!Memory.ExpansionRequests) {
            Memory.ExpansionRequests = {};
        }
        Memory.ExpansionRequests.claimer = {
            targetRoom: roomName,
            requested: Game.time
        };
    }

    /**
     * Execute the claim action
     */
    executeClaim(creep, roomName) {
        const room = Game.rooms[roomName];
        if (!room || !room.controller) return;

        // Move to controller
        if (creep.room.name !== roomName) {
            // Need to travel to the room
            this.moveTowardRoom(creep, roomName);
            return;
        }

        // In position, claim the controller
        const result = creep.claimController(room.controller);
        if (result === OK) {
            console.log(`[ExpansionPlanner] Claiming room ${roomName}`);
            // Remove from candidates
            this.candidates = this.candidates.filter(c => c.roomName !== roomName);
            Memory.ExpansionCandidates = this.candidates;
        } else if (result === ERR_NOT_IN_RANGE) {
            creep.moveTo(room.controller);
        }
    }

    /**
     * Move a creep toward a target room
     */
    moveTowardRoom(creep, roomName) {
        const targetCoords = this.roomNameToCoords(roomName);
        if (!targetCoords) return;

        // Find exit in current room that leads toward target
        const currentCoords = this.roomNameToCoords(creep.room.name);
        if (!currentCoords) return;

        const dx = targetCoords.x - currentCoords.x;
        const dy = targetCoords.y - currentCoords.y;

        // Determine which exit to use
        let exitDir;
        if (Math.abs(dx) > Math.abs(dy)) {
            exitDir = dx > 0 ? FIND_EXIT_RIGHT : FIND_EXIT_LEFT;
        } else {
            exitDir = dy > 0 ? FIND_EXIT_TOP : FIND_EXIT_BOTTOM;
        }

        const exits = creep.room.find(exitDir);
        if (exits.length > 0) {
            creep.moveTo(exits[0]);
        }
    }

    /**
     * Get all rooms we own
     */
    getMyRooms() {
        const rooms = [];
        for (const roomName in Game.rooms) {
            const room = Game.rooms[roomName];
            if (room.controller && room.controller.my) {
                rooms.push(room);
            }
        }
        return rooms;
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
     * Get expansion status
     */
    getStatus() {
        return {
            candidates: this.candidates.length,
            topCandidate: this.candidates[0] || null,
            activeClaims: Object.keys(Memory.ExpansionRequests || {}).length
        };
    }
}

module.exports = ExpansionPlanner;
