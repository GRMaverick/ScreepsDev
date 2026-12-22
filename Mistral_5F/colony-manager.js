const Constants = require('constants');
const Utils = require('utilities');
const RoomManager = require('room-manager');
const CreepDirector = require('creep-director');
const CombatModule = require('combat-module');
const ExpansionPlanner = require('expansion-planner');
const ResourceNetwork = require('resource-network');

/**
 * ColonyManager - Central brain coordinating all colony operations
 */
class ColonyManager {
    constructor() {
        this.roomManagers = {};
        this.creepDirector = null;
        this.combatModule = null;
        this.expansionPlanner = null;
        this.resourceNetwork = null;
        this.initialized = false;
    }

    /**
     * Initialize the colony manager and all subsystems
     */
    initialize() {
        if (this.initialized) return;

        console.log('[ColonyManager] Initializing colony simulation...');

        // Initialize creep director
        this.creepDirector = new CreepDirector();

        // Initialize combat module
        this.combatModule = new CombatModule(this);
        this.combatModule.initialize();

        // Initialize expansion planner
        this.expansionPlanner = new ExpansionPlanner(this);
        this.expansionPlanner.initialize();

        // Initialize resource network
        this.resourceNetwork = new ResourceNetwork(this);
        this.resourceNetwork.initialize();

        // Discover and initialize room managers
        this.discoverRooms();

        this.initialized = true;
        console.log('[ColonyManager] Initialization complete');
    }

    /**
     * Discover all rooms we own and create room managers
     */
    discoverRooms() {
        for (const roomName in Game.rooms) {
            const room = Game.rooms[roomName];
            if (room.controller && room.controller.my) {
                if (!this.roomManagers[roomName]) {
                    this.roomManagers[roomName] = new RoomManager(roomName);
                    this.roomManagers[roomName].initialize();
                    console.log(`[ColonyManager] Discovered room: ${roomName}`);
                }
            }
        }
    }

    /**
     * Main update loop - called every tick
     */
    update() {
        if (!this.initialized) {
            this.initialize();
        }

        // Discover new rooms
        this.discoverRooms();

        // Update all room managers
        for (const roomName in this.roomManagers) {
            this.roomManagers[roomName].update();
        }

        // Update subsystems
        this.creepDirector.update(this);
        this.combatModule.update();
        this.expansionPlanner.update();
        this.resourceNetwork.update();

        // Coordinate high-level decisions
        this.coordinateColony();
    }

    /**
     * High-level colony coordination
     */
    coordinateColony() {
        // Assess overall colony health
        const health = this.assessColonyHealth();

        // Make strategic decisions based on health
        if (health.underAttack) {
            this.handleColonyAttack();
        }

        if (health.needsExpansion && health.stable) {
            this.considerExpansion();
        }

        if (health.economicStrain) {
            this.addressEconomicStrain();
        }
    }

    /**
     * Assess overall colony health
     */
    assessColonyHealth() {
        let totalRooms = 0;
        let roomsUnderAttack = 0;
        let totalEnergy = 0;
        let totalCreeps = 0;
        let militaryCreeps = 0;

        for (const roomName in this.roomManagers) {
            const rm = this.roomManagers[roomName];
            totalRooms++;

            if (rm.isUnderAttack()) {
                roomsUnderAttack++;
            }

            if (rm.room && rm.room.storage) {
                totalEnergy += rm.room.storage.store.getUsedCapacity(RESOURCE_ENERGY);
            }
        }

        for (const name in Game.creeps) {
            totalCreeps++;
            const creep = Game.creeps[name];
            if (creep.memory.role === Constants.ROLES.SOLDIER ||
                creep.memory.role === Constants.ROLES.SIEGE ||
                creep.memory.role === Constants.ROLES.HEALER) {
                militaryCreeps++;
            }
        }

        return {
            totalRooms,
            roomsUnderAttack,
            underAttack: roomsUnderAttack > 0,
            totalEnergy,
            totalCreeps,
            militaryCreeps,
            stable: totalEnergy > 5000 && roomsUnderAttack === 0,
            needsExpansion: totalRooms < 3 && totalEnergy > 10000,
            economicStrain: totalEnergy < 2000
        };
    }

    /**
     * Handle colony under attack
     */
    handleColonyAttack() {
        console.log('[ColonyManager] Colony under attack! Activating defense protocols.');

        // Combat module handles defense coordination
        // Could add additional emergency responses here
    }

    /**
     * Consider expansion
     */
    considerExpansion() {
        const status = this.expansionPlanner.getStatus();
        if (status.topCandidate && status.topCandidate.score > 50) {
            console.log(`[ColonyManager] Considering expansion to ${status.topCandidate.roomName} (score: ${status.topCandidate.score})`);
        }
    }

    /**
     * Address economic strain
     */
    addressEconomicStrain() {
        // Request energy from resource network
        for (const roomName in this.roomManagers) {
            const rm = this.roomManagers[roomName];
            if (rm.room && rm.room.storage) {
                const energy = rm.room.storage.store.getUsedCapacity(RESOURCE_ENERGY);
                if (energy < 1000) {
                    this.resourceNetwork.requestEnergy(roomName, 3000);
                }
            }
        }
    }

    /**
     * Spawn creeps based on colony needs
     */
    manageSpawning() {
        for (const roomName in this.roomManagers) {
            const rm = this.roomManagers[roomName];
            if (!rm.room) continue;

            const spawns = rm.room.find(FIND_MY_SPAWNS);
            if (spawns.length === 0) continue;

            const spawn = spawns[0];
            if (spawn.spawning) continue;

            // Analyze what we need
            const needs = this.analyzeSpawnNeeds(rm);

            for (const need of needs) {
                if (this.trySpawn(spawn, need)) {
                    break; // One spawn per tick per spawn structure
                }
            }
        }
    }

    /**
     * Analyze what creeps are needed in a room
     */
    analyzeSpawnNeeds(roomManager) {
        const needs = [];
        const room = roomManager.room;
        if (!room) return needs;

        // Count existing creeps by role
        const roleCounts = {};
        for (const name in Game.creeps) {
            const creep = Game.creeps[name];
            if (creep.room.name === room.name) {
                const role = creep.memory.role || 'unknown';
                roleCounts[role] = (roleCounts[role] || 0) + 1;
            }
        }

        // Economic needs
        if ((roleCounts[Constants.ROLES.HARVESTER] || 0) < 2) {
            needs.push({ role: Constants.ROLES.HARVESTER, priority: 10 });
        }
        if ((roleCounts[Constants.ROLES.UPGADER] || 0) < 1 && room.controller.level < 8) {
            needs.push({ role: Constants.ROLES.UPGADER, priority: 7 });
        }
        if ((roleCounts[Constants.ROLES.HAULER] || 0) < 1) {
            needs.push({ role: Constants.ROLES.HAULER, priority: 6 });
        }
        if ((roleCounts[Constants.ROLES.BUILDER] || 0) < 1) {
            const sites = room.find(FIND_CONSTRUCTION_SITES);
            if (sites.length > 0) {
                needs.push({ role: Constants.ROLES.BUILDER, priority: 8 });
            }
        }

        // Military needs
        if (roomManager.isUnderAttack()) {
            if ((roleCounts[Constants.ROLES.SOLDIER] || 0) < 2) {
                needs.push({ role: Constants.ROLES.SOLDIER, priority: 10 });
            }
            if ((roleCounts[Constants.ROLES.HEALER] || 0) < 1) {
                needs.push({ role: Constants.ROLES.HEALER, priority: 8 });
            }
        } else if (room.controller.level >= 4) {
            // Peace time military buildup
            if ((roleCounts[Constants.ROLES.SOLDIER] || 0) < 1) {
                needs.push({ role: Constants.ROLES.SOLDIER, priority: 4 });
            }
        }

        // Expansion needs
        const expansionStatus = this.expansionPlanner.getStatus();
        if (expansionStatus.candidates > 0 && (roleCounts['claimer'] || 0) < 1) {
            needs.push({ role: 'claimer', priority: 5 });
        }

        return needs.sort((a, b) => b.priority - a.priority);
    }

    /**
     * Try to spawn a creep
     */
    trySpawn(spawn, need) {
        const room = spawn.room;
        const energyAvailable = room.energyAvailable;

        let body;
        if (need.role === 'claimer') {
            body = [CLAIM, MOVE];
            // Add more MOVE if energy allows
            while (Utils.calculateBodyCost(body) + Constants.COSTS[MOVE] <= energyAvailable && body.length < 45) {
                body.push(MOVE);
            }
        } else if (need.role === Constants.ROLES.SOLDIER ||
                   need.role === Constants.ROLES.SIEGE ||
                   need.role === Constants.ROLES.HEALER) {
            body = Utils.getCombatBody(energyAvailable, need.role);
        } else {
            body = Utils.getBestBody(energyAvailable, need.role);
        }

        const cost = Utils.calculateBodyCost(body);
        if (cost > energyAvailable) {
            return false;
        }

        const name = `${need.role}_${room.name}_${Game.time}`;
        const result = spawn.spawnCreep(body, name);

        if (result === OK) {
            Game.creeps[name].memory.role = need.role;
            console.log(`[ColonyManager] Spawning ${need.role} in ${room.name} (cost: ${cost})`);
            return true;
        }

        return false;
    }

    /**
     * Get colony status for debugging/monitoring
     */
    getStatus() {
        const health = this.assessColonyHealth();
        return {
            health,
            rooms: Object.keys(this.roomManagers).length,
            creeps: Object.keys(Game.creeps).length,
            combat: this.combatModule.getStatus(),
            expansion: this.expansionPlanner.getStatus(),
            resources: this.resourceNetwork.getStatus()
        };
    }
}

module.exports = ColonyManager;
