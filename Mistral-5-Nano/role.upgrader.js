const Tasks = require('tasks');
const Utilities = require('utilities');

module.exports = {
    run: function(creep) {
        const room = Utilities.GetActiveRoom();
        if (!room) return;
        
        if (!creep.memory.task || creep.memory.task === null) {
            this.assignTask(creep, room);
        }
        
        if (creep.memory.task) {
            const task = creep.memory.task;
            let finished = false;
            
            switch (task.type) {
                case 'harvest':
                    finished = Tasks.Harvest(creep, task);
                    break;
                case 'upgrade':
                    finished = Tasks.Upgrade(creep, task);
                    break;
                case 'transfer':
                    finished = Tasks.Transfer(creep, task);
                    break;
            }
            
            if (finished) {
                creep.memory.task = null;
            }
        }
    },
    
    assignTask: function(creep, room) {
        const sources = Utilities.GetSources(room);
        if (sources.length === 0) return;
        
        if (creep.store.getFreeCapacity() > 0 && creep.store.getUsedCapacity(RESOURCE_ENERGY) < creep.store.getCapacity() * 0.9) {
            creep.memory.task = Tasks.HarvestTask(sources[0].id);
        } else if (room.controller && room.controller.level < 8) {
            creep.memory.task = Tasks.UpgradeTask(room.controller.id);
        }
    }
};
