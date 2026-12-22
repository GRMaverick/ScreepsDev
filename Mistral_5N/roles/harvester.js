const Harvester = {
    roleName: 'harvester',

    run(creep) {
        const memory = creep.memory;

        // State machine: a creep is either "harvesting" (filling up at a
        // source) or hauling (carrying energy to spawn/extensions).
        // The flag lives in memory because globals reset every tick.

        if (memory.harvesting && creep.store.getFreeCapacity() == 0) {
            memory.harvesting = false; // full -> go haul
        }
        if (!memory.harvesting && creep.store.getUsedCapacity() == 0) {
            memory.harvesting = true; // empty -> go fill up
        }

        if (memory.harvesting) {
            this.harvest(creep);
        } else {
            this.haul(creep);
        }
    },

    harvest(creep) {
        // Nearest source that still has energy; fall back to any source
        // if they are all momentarily drained.
        const source = creep.pos.findClosestByPath(FIND_SOURCES, {
            filter: s => s.energy > 0
        }) || creep.pos.findClosestByPath(FIND_SOURCES);

        if (!source) return;

        if (creep.harvest(source) == ERR_NOT_IN_RANGE) {
            creep.moveTo(source);
        }
    },

    haul(creep) {
        // Nearest spawn or extension that still has free capacity.
        const target = creep.pos.findClosestByPath(FIND_MY_STRUCTURES, {
            filter: s =>
                (s.structureType == STRUCTURE_SPAWN ||
                    s.structureType == STRUCTURE_EXTENSION) &&
                s.store.getFreeCapacity() > 0
        });

        if (!target) return; // nowhere to drop energy yet; wait a tick

        if (creep.transfer(target) == ERR_NOT_IN_RANGE) {
            creep.moveTo(target);
        }
    }
};

module.exports = Harvester;
