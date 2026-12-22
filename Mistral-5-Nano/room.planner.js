const Utilities = require('utilities');

module.exports.GetExtensionPositions = function(room, count) {
    const spawn = Utilities.GetSpawn(room);
    if (!spawn) return [];
    
    const positions = [];
    const spawnPos = spawn.pos;
    
    for (let dx = -2; dx <= 2; dx++) {
        for (let dy = -2; dy <= 2; dy++) {
            if (dx === 0 && dy === 0) continue;
            if (Math.abs(dx) + Math.abs(dy) > 2) continue;
            
            const x = spawnPos.x + dx;
            const y = spawnPos.y + dy;
            
            if (x < 1 || x > 48 || y < 1 || y > 48) continue;
            
            const terrain = room.getTerrain().get(x, y);
            if (terrain === TERRAIN_MASK_WALL) continue;
            
            const structures = room.lookForAt(LOOK_STRUCTURES, x, y);
            let blocked = false;
            for (let s of structures) {
                if (s.structureType !== STRUCTURE_ROAD && s.structureType !== STRUCTURE_CONTAINER) {
                    blocked = true;
                    break;
                }
            }
            if (blocked) continue;
            
            const sites = room.lookForAt(LOOK_CONSTRUCTION_SITES, x, y);
            if (sites.length > 0) continue;
            
            positions.push({ x: x, y: y });
            if (positions.length >= count) return positions;
        }
    }
    
    return positions;
};
