const Constants = require('constants');

function CalculateBodyCost(body) {
    let cost = 0;
    for (let part of body) {
        switch (part) {
            case MOVE: cost += Constants.CostPerMove; break;
            case WORK: cost += Constants.CostPerWork; break;
            case CARRY: cost += Constants.CostPerCarry; break;
        }
    }
    return cost;
}

function GenerateBody(energyAvailable, role) {
    const baseCost = CalculateBodyCost([WORK, CARRY, MOVE]);
    const numGroups = Math.max(1, Math.floor(energyAvailable / baseCost));
    const body = [];
    for (let i = 0; i < numGroups; i++) {
        body.push(WORK, CARRY, MOVE);
    }
    return body;
}

module.exports.Roles = {
    Harvester: {
        min: 1,
        max: 2,
        name: 'Harvester'
    },
    Upgrader: {
        min: 1,
        max: 3,
        name: 'Upgrader'
    },
    Builder: {
        min: 0,
        max: 1,
        name: 'Builder'
    }
};

module.exports.GenerateBody = GenerateBody;
module.exports.CalculateBodyCost = CalculateBodyCost;
