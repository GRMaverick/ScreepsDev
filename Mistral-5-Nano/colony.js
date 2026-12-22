const Config = require('config');
const Constants = require('constants');
const Utilities = require('utilities');
const Planner = require('room.planner');

const HarvesterRole = require('role.harvester');
const UpgraderRole = require('role.upgrader');
const BuilderRole = require('role.builder');

function Log(msg) {
    if (Memory.LogColony) {
        console.log('[Colony] ' + msg);
    }
}

const RoleHandlers = {
    'Harvester': HarvesterRole,
    'Upgrader': UpgraderRole,
    'Builder': BuilderRole
};

function GetRoom() {
    return Utilities.GetActiveRoom();
}

function EnsureCreeps(room) {
    const spawn = Utilities.GetSpawn(room);
    if (!spawn || spawn.spawning) return;
    
    const energyAvailable = room.energyAvailable;
    const controller = room.controller;
    
    for (let roleName in Config.Roles) {
        const roleConfig = Config.Roles[roleName];
        const currentCount = Utilities.CountCreeps(roleName);
        
        let targetCount = roleConfig.min;
        
        if (roleName === 'Upgrader' && controller.level >= 2) {
            targetCount = Math.min(roleConfig.max, 1 + Math.floor(controller.level / 2));
        } else if (roleName === 'Harvester' && controller.level >= 3) {
            targetCount = Math.min(roleConfig.max, 2);
        } else if (roleName === 'Builder') {
            const sites = Utilities.GetConstructionSites(room);
            const extensions = Utilities.GetExtensions(room);
            const maxExt = controller.level >= 2 ? Constants.MaxExtensionsRCL2 : 0;
            if (sites.length > 0 || extensions.length < maxExt) {
                targetCount = roleConfig.max;
            }
        }
        
        if (currentCount < targetCount) {
            const body = Config.GenerateBody(energyAvailable, roleName);
            const bodyCost = Config.CalculateBodyCost(body);
            
            if (bodyCost <= energyAvailable) {
                const name = roleName + '_' + Game.time;
                const result = spawn.spawnCreep(body, name);
                if (result === OK) {
                    Game.creeps[name].memory.role = roleName;
                    Game.creeps[name].memory.task = null;
                    Log('Spawning ' + roleName + ' with ' + body.length + ' parts');
                }
            }
            return;
        }
    }
}

function ManageConstruction(room) {
    const controller = room.controller;
    const extensions = Utilities.GetExtensions(room);
    const sites = Utilities.GetConstructionSites(room);
    
    if (sites.length > 0) return;
    
    const maxExtensions = controller.level >= 2 ? Constants.MaxExtensionsRCL2 : 0;
    
    if (extensions.length < maxExtensions) {
        const positions = Planner.GetExtensionPositions(room, maxExtensions - extensions.length);
        for (let pos of positions) {
            const result = room.createConstructionSite(pos.x, pos.y, STRUCTURE_EXTENSION);
            if (result === OK) {
                Log('Placing extension construction site at ' + pos.x + ',' + pos.y);
                return;
            }
        }
    }
}

function RunCreeps() {
    for (let name in Game.creeps) {
        const creep = Game.creeps[name];
        if (creep.spawning) continue;
        
        const handler = RoleHandlers[creep.memory.role];
        if (handler) {
            handler.run(creep);
        }
    }
}

module.exports = {
    run: function() {
        Memory.LogErrors = true;
        Memory.LogColony = true;
        Memory.LogTasks = false;
        
        const room = GetRoom();
        if (!room) {
            Log('No owned room found');
            return;
        }
        
        ManageConstruction(room);
        EnsureCreeps(room);
        RunCreeps();
    }
};
