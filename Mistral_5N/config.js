module.exports = {
    roles: {
        harvester: {
            count: 2,
            // WORK + CARRY + MOVE = 200 energy. Classic starter body:
            // WORK harvests, CARRY holds energy, MOVE gets it there.
            body: [WORK, CARRY, MOVE]
        }
        // upgrader and builder get added in later steps
    }
};
