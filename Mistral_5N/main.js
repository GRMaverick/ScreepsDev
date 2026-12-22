const SpawnLogic = require('./spawn');
const Harvester = require('./roles/harvester');

module.exports.loop = function () {
    // Dispatch each creep to its role's logic.
    for (const name in Game.creeps) {
        const creep = Game.creeps[name];

        switch (creep.memory.role) {
            case Harvester.roleName:
                Harvester.run(creep);
                break;
            // other roles get added here as they are written
        }
    }

    // Then handle spawning new creeps.
    SpawnLogic.run();
};
