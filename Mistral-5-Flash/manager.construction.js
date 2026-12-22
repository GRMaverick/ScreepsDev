// Mistral-5-Flash Screeps Bot - Construction Manager
// Plans and places construction sites for RCL 2 (5 extensions)
var Utilities = require('utilities');
var Config = require('config');

module.exports = {
    /**
     * Main construction logic
     */
    run: function() {
        const spawn = Utilities.getSpawn();
        if (!spawn) return;

        const controller = Utilities.getController();
        if (!controller || !controller.my) return;

        const rcl = controller.level;
        const room = spawn.room;

        // Count existing construction sites
        const sites = room.find(FIND_CONSTRUCTION_SITES);
        if (sites.length >= Config.CONSTRUCTION.MAX_SITES) return;

        // Count existing extensions
        const extensions = room.find(FIND_STRUCTURES, {
            filter: (s) => s.structureType === STRUCTURE_EXTENSION
        });
        const extensionsUnderConstruction = sites.filter(
            (s) => s.structureType === STRUCTURE_EXTENSION
        ).length;

        const totalExtensions = extensions.length + extensionsUnderConstruction;

        // RCL 2: Build 5 extensions
        if (rcl >= 2 && totalExtensions < Config.RCL2_EXTENSIONS) {
            this.planExtensions(room, spawn, Config.RCL2_EXTENSIONS - totalExtensions);
        }

        // Build containers near sources (quality of life)
        if (rcl >= 2) {
            this.planSourceContainers(room);
        }

        // Build roads (basic pathing infrastructure)
        if (rcl >= 2) {
            this.planRoads(room, spawn);
        }
    },

    /**
     * Plan extension construction sites around spawn
     * @param {Room} room - The room
     * @param {StructureSpawn} spawn - The spawn
     * @param {number} count - Number of extensions to plan
     */
    planExtensions: function(room, spawn, count) {
        const minRange = Config.CONSTRUCTION.EXTENSION_MIN_RANGE;
        const maxRange = Config.CONSTRUCTION.EXTENSION_MAX_RANGE;
        let placed = 0;

        Utilities.log('CONSTRUCTION', `Planning ${count} extensions around spawn at ${spawn.pos}`);

        // Search in rings around spawn
        for (let range = minRange; range <= maxRange && placed < count; range++) {
            for (let dx = -range; dx <= range && placed < count; dx++) {
                for (let dy = -range; dy <= range && placed < count; dy++) {
                    // Only check positions at exactly this range (ring)
                    if (Math.abs(dx) !== range && Math.abs(dy) !== range) continue;

                    const x = spawn.pos.x + dx;
                    const y = spawn.pos.y + dy;

                    // Bounds check
                    if (x < 1 || x > 48 || y < 1 || y > 48) continue;

                    const pos = new RoomPosition(x, y, room.name);

                    // Check if position is valid
                    if (this.isValidConstructionPos(room, pos)) {
                        const result = room.createConstructionSite(pos, STRUCTURE_EXTENSION);
                        if (result === OK) {
                            placed++;
                            Utilities.log('CONSTRUCTION', `Placed extension site at ${x},${y}`);
                        }
                    }
                }
            }
        }

        if (placed < count) {
            Utilities.log('CONSTRUCTION', `WARNING: Only placed ${placed}/${count} extension sites`);
        }
    },

    /**
     * Plan containers near sources for easier energy collection
     * @param {Room} room - The room
     */
    planSourceContainers: function(room) {
        const sources = room.find(FIND_SOURCES);
        const sites = room.find(FIND_CONSTRUCTION_SITES);
        const structures = room.find(FIND_STRUCTURES);

        for (let source of sources) {
            // Check if container already exists or is planned near this source
            const existingContainer = source.pos.findInRange(FIND_STRUCTURES, 1, {
                filter: (s) => s.structureType === STRUCTURE_CONTAINER
            });
            const plannedContainer = source.pos.findInRange(FIND_CONSTRUCTION_SITES, 1, {
                filter: (s) => s.structureType === STRUCTURE_CONTAINER
            });

            if (existingContainer.length > 0 || plannedContainer.length > 0) continue;

            // Find a valid adjacent position for container
            const positions = this.getAdjacentPositions(source.pos);
            for (let pos of positions) {
                if (this.isValidConstructionPos(room, pos)) {
                    const result = room.createConstructionSite(pos, STRUCTURE_CONTAINER);
                    if (result === OK) {
                        Utilities.log('CONSTRUCTION', `Placed container site near source at ${pos.x},${pos.y}`);
                        break;
                    }
                }
            }
        }
    },

    /**
     * Plan basic roads between key locations
     * @param {Room} room - The room
     * @param {StructureSpawn} spawn - The spawn
     */
    planRoads: function(room, spawn) {
        const controller = room.controller;
        const sources = room.find(FIND_SOURCES);
        const sites = room.find(FIND_CONSTRUCTION_SITES);

        // Count existing roads to avoid spam
        const roads = room.find(FIND_STRUCTURES, {
            filter: (s) => s.structureType === STRUCTURE_ROAD
        });
        const roadSites = sites.filter((s) => s.structureType === STRUCTURE_ROAD);

        // Limit road construction to avoid site cap
        if (roads.length + roadSites.length > 30) return;

        // Plan road from spawn to controller
        this.planRoadPath(room, spawn.pos, controller.pos);

        // Plan roads from spawn to each source
        for (let source of sources) {
            this.planRoadPath(room, spawn.pos, source.pos);
        }
    },

    /**
     * Plan a road path between two positions
     * @param {Room} room - The room
     * @param {RoomPosition} from - Start position
     * @param {RoomPosition} to - End position
     */
    planRoadPath: function(room, from, to) {
        const path = from.findPathTo(to, {
            ignoreCreeps: true,
            range: 1,
            costCallback: function(roomName, costMatrix) {
                const r = Game.rooms[roomName];
                if (!r) return costMatrix;

                // Make existing roads cheaper
                r.find(FIND_STRUCTURES).forEach(function(struct) {
                    if (struct.structureType === STRUCTURE_ROAD) {
                        costMatrix.set(struct.pos.x, struct.pos.y, 1);
                    } else if (struct.structureType !== STRUCTURE_CONTAINER &&
                              (struct.structureType !== STRUCTURE_RAMPART || !struct.my)) {
                        costMatrix.set(struct.pos.x, struct.pos.y, 0xff);
                    }
                });

                return costMatrix;
            },
        });

        // Place road sites along path (skip first and last positions)
        let placed = 0;
        for (let i = 1; i < path.length - 1 && placed < 5; i++) {
            const pos = path[i];
            if (this.isValidConstructionPos(room, pos)) {
                const result = room.createConstructionSite(pos, STRUCTURE_ROAD);
                if (result === OK) {
                    placed++;
                }
            }
        }

        if (placed > 0) {
            Utilities.log('CONSTRUCTION', `Placed ${placed} road sites from ${from} to ${to}`);
        }
    },

    /**
     * Check if a position is valid for construction
     * @param {Room} room - The room
     * @param {RoomPosition} pos - Position to check
     * @returns {boolean} True if valid
     */
    isValidConstructionPos: function(room, pos) {
        // Check terrain
        const terrain = room.getTerrain();
        if (terrain.get(pos.x, pos.y) === TERRAIN_MASK_WALL) return false;

        // Check for existing structures
        const structures = pos.lookFor(LOOK_STRUCTURES);
        if (structures.length > 0) return false;

        // Check for existing construction sites
        const sites = pos.lookFor(LOOK_CONSTRUCTION_SITES);
        if (sites.length > 0) return false;

        return true;
    },

    /**
     * Get adjacent positions around a position
     * @param {RoomPosition} pos - Center position
     * @returns {Array} Array of adjacent RoomPositions
     */
    getAdjacentPositions: function(pos) {
        const positions = [];
        for (let dx = -1; dx <= 1; dx++) {
            for (let dy = -1; dy <= 1; dy++) {
                if (dx === 0 && dy === 0) continue;
                const x = pos.x + dx;
                const y = pos.y + dy;
                if (x >= 1 && x <= 48 && y >= 1 && y <= 48) {
                    positions.push(new RoomPosition(x, y, pos.roomName));
                }
            }
        }
        return positions;
    },
};
