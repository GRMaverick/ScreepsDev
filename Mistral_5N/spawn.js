const Config = require('./config');

function countRole(roleName) {
    // Creeps still spawning appear in Game.creeps too (spawning == true),
    // so they are counted here as well.
    return Object.values(Game.creeps).filter(c => c.memory.role == roleName).length;
}

module.exports = {
    run() {
        for (const roleName in Config.roles) {
            const role = Config.roles[roleName];

            if (countRole(roleName) >= role.count) continue;

            const spawn = Object.values(Game.spawns).find(s => !s.spawning);
            if (!spawn) return; // every spawn is busy this tick

            const name = roleName + Game.time;
            const result = spawn.spawnCreep(role.body, name, {
                memory: { role: roleName }
            });

            if (result == OK) {
                console.log(`[spawn] Spawning ${name}`);
            } else if (result != ERR_NOT_ENOUGH_ENERGY && result != ERR_BUSY) {
                // NOT_ENOUGH_ENERGY is normal early game; everything else
                // is worth seeing in the console.
                console.log(`[spawn] Could not spawn ${name}: ${result}`);
            }
        }
    }
};
