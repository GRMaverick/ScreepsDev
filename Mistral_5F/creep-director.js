const Constants = require('constants');
const Utils = require('utilities');

/**
 * CreepDirector - Adaptive AI for creep behavior and task assignment
 */
class CreepDirector {
    constructor() {
        this.creeps = {};
    }

    /**
     * Initialize creep data
     */
    initialize() {
        for (const name in Game.creeps) {
            const creep = Game.creeps[name];
            if (!creep.memory.role) {
                creep.memory.role = this.assignRole(creep);
            }
            if (!creep.memory.currentTask) {
                creep.memory.currentTask = null;
            }
            if (!creep.memory.taskHistory) {
                creep.memory.taskHistory = [];
            }
        }
    }

    /**
     * Assign a role to a creep based on its body and colony needs
     */
    assignRole(creep) {
        const body = creep.body;
        const hasWork = body.some(p => p.type === WORK);
        const hasAttack = body.some(p => p.type === ATTACK);
        const hasRangedAttack = body.some(p => p.type === RANGED_ATTACK);
        const hasHeal = body.some(p => p.type === HEAL);
        const hasClaim = body.some(p => p.type === CLAIM);
        const bodyLength = body.length;

        // Combat roles
        if (hasClaim && bodyLength <= 10) return Constants.ROLES.SCOUT;
        if (hasAttack && !hasWork) return Constants.ROLES.SOLDIER;
        if (hasRangedAttack && !hasWork) return Constants.ROLES.SIEGE;
        if (hasHeal && !hasWork && !hasAttack && !hasRangedAttack) return Constants.ROLES.HEALER;

        // Economic roles
        if (hasWork) {
            // Check colony needs to determine specific role
            return this.assignWorkerRole(creep);
        }

        // Default to hauler
        return Constants.ROLES.HAULER;
    }

    /**
     * Assign worker role based on colony needs
     */
    assignWorkerRole(creep) {
        // This would be determined by the Colony Manager
        // For now, use a simple heuristic
        const room = creep.room;
        if (!room || !room.controller) return Constants.ROLES.HARVESTER;

        const constructionSites = room.find(FIND_CONSTRUCTION_SITES);
        const damagedStructures = room.find(FIND_STRUCTURES, {
            filter: s => s.hits < s.hitsMax * 0.5
        });

        if (constructionSites.length > 0 && Math.random() < 0.3) {
            return Constants.ROLES.BUILDER;
        }
        if (damagedStructures.length > 0 && Math.random() < 0.2) {
            return Constants.ROLES.REPAIRER;
        }
        if (room.controller.level < 8 && Math.random() < 0.4) {
            return Constants.ROLES.UPGADER;
        }

        return Constants.ROLES.HARVESTER;
    }

    /**
     * Update all creeps - assign tasks and execute behaviors
     */
    update(colonyManager) {
        this.initialize();

        for (const name in Game.creeps) {
            const creep = Game.creeps[name];
            if (creep.spawning) continue;

            // Re-evaluate role periodically or if idle
            if (!creep.memory.currentTask || creep.memory.currentTask.type === Constants.TASKS.IDLE) {
                creep.memory.role = this.assignRole(creep);
            }

            // Get appropriate behavior based on role
            this.executeRole(creep, colonyManager);
        }
    }

    /**
     * Execute behavior for a creep's role
     */
    executeRole(creep, colonyManager) {
        const role = creep.memory.role;

        switch(role) {
            case Constants.ROLES.HARVESTER:
                this.harvestBehavior(creep);
                break;
            case Constants.ROLES.UPGADER:
                this.upgradeBehavior(creep);
                break;
            case Constants.ROLES.BUILDER:
                this.buildBehavior(creep);
                break;
            case Constants.ROLES.REPAIRER:
                this.repairBehavior(creep);
                break;
            case Constants.ROLES.HAULER:
                this.haulBehavior(creep);
                break;
            case Constants.ROLES.SCOUT:
                this.scoutBehavior(creep);
                break;
            case Constants.ROLES.SOLDIER:
                this.soldierBehavior(creep, colonyManager);
                break;
            case Constants.ROLES.SIEGE:
                this.siegeBehavior(creep, colonyManager);
                break;
            case Constants.ROLES.HEALER:
                this.healerBehavior(creep);
                break;
            default:
                this.idleBehavior(creep);
        }
    }

    /**
     * Harvest behavior - find source and harvest
     */
    harvestBehavior(creep) {
        if (creep.store.getFreeCapacity() === 0) {
            // Full, find a target to deliver to
            const target = this.findDeliveryTarget(creep);
            if (target) {
                if (creep.transfer(target, RESOURCE_ENERGY) === ERR_NOT_IN_RANGE) {
                    creep.moveTo(target);
                }
            }
            return;
        }

        // Find closest source
        const sources = creep.room.find(FIND_SOURCES);
        if (sources.length === 0) return;

        let closest = null;
        let closestDist = Infinity;
        for (const source of sources) {
            const dist = creep.pos.getRangeTo(source);
            if (dist < closestDist) {
                closestDist = dist;
                closest = source;
            }
        }

        if (closest) {
            if (creep.harvest(closest) === ERR_NOT_IN_RANGE) {
                creep.moveTo(closest);
            }
        }
    }

    /**
     * Upgrade behavior - harvest then upgrade controller
     */
    upgradeBehavior(creep) {
        if (creep.store.getFreeCapacity() > 0 && !creep.memory.harvesting) {
            creep.memory.harvesting = true;
        }

        if (creep.memory.harvesting) {
            if (creep.store.getFreeCapacity() === 0) {
                creep.memory.harvesting = false;
            } else {
                this.harvestBehavior(creep);
                return;
            }
        }

        // Upgrade controller
        const controller = creep.room.controller;
        if (controller && controller.my) {
            if (creep.upgradeController(controller) === ERR_NOT_IN_RANGE) {
                creep.moveTo(controller);
            }
        }
    }

    /**
     * Build behavior - find construction site and build
     */
    buildBehavior(creep) {
        if (creep.store.getFreeCapacity() > 0 && !creep.memory.harvesting) {
            creep.memory.harvesting = true;
        }

        if (creep.memory.harvesting) {
            if (creep.store.getFreeCapacity() === 0) {
                creep.memory.harvesting = false;
            } else {
                this.harvestBehavior(creep);
                return;
            }
        }

        // Find construction site
        const sites = creep.room.find(FIND_CONSTRUCTION_SITES);
        if (sites.length === 0) {
            this.idleBehavior(creep);
            return;
        }

        let closest = sites[0];
        let closestDist = creep.pos.getRangeTo(sites[0]);
        for (const site of sites) {
            const dist = creep.pos.getRangeTo(site);
            if (dist < closestDist) {
                closestDist = dist;
                closest = site;
            }
        }

        if (creep.build(closest) === ERR_NOT_IN_RANGE) {
            creep.moveTo(closest);
        }
    }

    /**
     * Repair behavior - find damaged structure and repair
     */
    repairBehavior(creep) {
        if (creep.store.getFreeCapacity() > 0 && !creep.memory.harvesting) {
            creep.memory.harvesting = true;
        }

        if (creep.memory.harvesting) {
            if (creep.store.getFreeCapacity() === 0) {
                creep.memory.harvesting = false;
            } else {
                this.harvestBehavior(creep);
                return;
            }
        }

        // Find damaged structure
        const damaged = creep.room.find(FIND_STRUCTURES, {
            filter: s => s.hits < s.hitsMax && s.structureType !== STRUCTURE_WALL && s.structureType !== STRUCTURE_RAMPART
        });

        if (damaged.length === 0) {
            this.idleBehavior(creep);
            return;
        }

        let closest = damaged[0];
        let closestDist = creep.pos.getRangeTo(damaged[0]);
        for (const struct of damaged) {
            const dist = creep.pos.getRangeTo(struct);
            if (dist < closestDist) {
                closestDist = dist;
                closest = struct;
            }
        }

        if (creep.repair(closest) === ERR_NOT_IN_RANGE) {
            creep.moveTo(closest);
        }
    }

    /**
     * Haul behavior - move energy between storage and spawns/extensions
     */
    haulBehavior(creep) {
        if (creep.store.getFreeCapacity() > 0 && !creep.memory.harvesting) {
            creep.memory.harvesting = true;
        }

        if (creep.memory.harvesting) {
            if (creep.store.getFreeCapacity() === 0) {
                creep.memory.harvesting = false;
            } else {
                // Try to pick up from storage first
                const storage = creep.room.storage;
                if (storage && storage.store.getUsedCapacity(RESOURCE_ENERGY) > 0) {
                    if (creep.withdraw(storage, RESOURCE_ENERGY) === ERR_NOT_IN_RANGE) {
                        creep.moveTo(storage);
                    }
                    return;
                }
                // Otherwise harvest
                this.harvestBehavior(creep);
                return;
            }
        }

        // Deliver to targets
        const target = this.findDeliveryTarget(creep);
        if (target) {
            if (creep.transfer(target, RESOURCE_ENERGY) === ERR_NOT_IN_RANGE) {
                creep.moveTo(target);
            }
        }
    }

    /**
     * Scout behavior - explore area
     */
    scoutBehavior(creep) {
        if (!creep.memory.scoutTarget || creep.pos.getRangeTo(creep.memory.scoutTarget) <= 1) {
            // Choose new target - explore nearby room exits
            const exits = creep.room.find(FIND_EXIT);
            if (exits.length > 0) {
                const exit = exits[Math.floor(Math.random() * exits.length)];
                creep.memory.scoutTarget = { x: exit.x, y: exit.y, roomName: creep.room.name };
            }
        }

        if (creep.memory.scoutTarget) {
            creep.moveTo(creep.memory.scoutTarget);
        }
    }

    /**
     * Soldier behavior - melee combat
     */
    soldierBehavior(creep, colonyManager) {
        const hostiles = creep.room.find(FIND_HOSTILE_CREEPS);
        if (hostiles.length === 0) {
            // No hostiles, patrol or return to home
            this.idleBehavior(creep);
            return;
        }

        // Attack closest hostile
        let closest = hostiles[0];
        let closestDist = creep.pos.getRangeTo(hostiles[0]);
        for (const hostile of hostiles) {
            const dist = creep.pos.getRangeTo(hostile);
            if (dist < closestDist) {
                closestDist = dist;
                closest = hostile;
            }
        }

        if (creep.attack(closest) === ERR_NOT_IN_RANGE) {
            creep.moveTo(closest);
        }
    }

    /**
     * Siege behavior - ranged combat
     */
    siegeBehavior(creep, colonyManager) {
        const hostiles = creep.room.find(FIND_HOSTILE_CREEPS);
        if (hostiles.length === 0) {
            this.idleBehavior(creep);
            return;
        }

        // Find closest hostile
        let closest = hostiles[0];
        let closestDist = creep.pos.getRangeTo(hostiles[0]);
        for (const hostile of hostiles) {
            const dist = creep.pos.getRangeTo(hostile);
            if (dist < closestDist) {
                closestDist = dist;
                closest = hostile;
            }
        }

        // Stay at range 3 and attack
        if (closestDist > 3) {
            creep.moveTo(closest);
        } else if (closestDist < 2) {
            // Too close, move away
            const retreatPos = creep.pos.getDirectionTo(closest);
            creep.move(creep.pos.getDirectionTo(closest) + 4 % 8);
        } else {
            creep.rangedAttack(closest);
        }
    }

    /**
     * Healer behavior - heal nearby creeps
     */
    healerBehavior(creep) {
        const injured = creep.room.find(FIND_MY_CREEPS, {
            filter: c => c.hits < c.hitsMax
        });

        if (injured.length === 0) {
            // Follow nearest soldier
            const soldiers = creep.room.find(FIND_MY_CREEPS, {
                filter: c => c.memory.role === Constants.ROLES.SOLDIER
            });
            if (soldiers.length > 0) {
                creep.moveTo(soldiers[0]);
            }
            return;
        }

        // Heal closest injured creep
        let closest = injured[0];
        let closestDist = creep.pos.getRangeTo(injured[0]);
        for (const c of injured) {
            const dist = creep.pos.getRangeTo(c);
            if (dist < closestDist) {
                closestDist = dist;
                closest = c;
            }
        }

        if (closestDist <= 1) {
            creep.heal(closest);
        } else if (closestDist <= 3) {
            creep.rangedHeal(closest);
        } else {
            creep.moveTo(closest);
        }
    }

    /**
     * Idle behavior - move to spawn or stay put
     */
    idleBehavior(creep) {
        const spawn = creep.room.find(FIND_MY_SPAWNS)[0];
        if (spawn && creep.pos.getRangeTo(spawn) > 1) {
            creep.moveTo(spawn);
        }
    }

    /**
     * Find a target that needs energy delivery
     */
    findDeliveryTarget(creep) {
        const targets = creep.room.find(FIND_STRUCTURES, {
            filter: s => {
                return (s.structureType === STRUCTURE_SPAWN ||
                        s.structureType === STRUCTURE_EXTENSION ||
                        s.structureType === STRUCTURE_TOWER) &&
                       s.store.getFreeCapacity(RESOURCE_ENERGY) > 0;
            }
        });

        if (targets.length === 0) return null;

        let closest = targets[0];
        let closestDist = creep.pos.getRangeTo(targets[0]);
        for (const target of targets) {
            const dist = creep.pos.getRangeTo(target);
            if (dist < closestDist) {
                closestDist = dist;
                closest = target;
            }
        }

        return closest;
    }
}

module.exports = CreepDirector;
