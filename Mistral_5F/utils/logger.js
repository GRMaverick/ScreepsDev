// =============================================================================
// MISTRAL_5F - Logger
// Centralized logging with debug toggles and log levels
// =============================================================================

const Constants = require('core.constants');

// Log levels
const LEVEL = {
    DEBUG: 0,
    INFO: 1,
    WARN: 2,
    ERROR: 3
};

let currentLevel = LEVEL.INFO;

/**
 * Set minimum log level
 * @param {number} level
 */
function setLevel(level) {
    currentLevel = level;
}

/**
 * Check if a debug category is enabled
 * @param {string} category
 * @returns {boolean}
 */
function isDebugEnabled(category) {
    return Constants.DEBUG[category.toUpperCase()] || false;
}

/**
 * Format a log message
 * @param {string} level
 * @param {string} category
 * @param {string} message
 * @returns {string}
 */
function format(level, category, message) {
    const tick = Game.time;
    return `[${tick}][${level}][${category}] ${message}`;
}

/**
 * Log debug message (only if category debug is enabled)
 * @param {string} category
 * @param {string} message
 */
function debug(category, message) {
    if (currentLevel <= LEVEL.DEBUG && isDebugEnabled(category)) {
        console.log(format('DEBUG', category, message));
    }
}

/**
 * Log info message
 * @param {string} category
 * @param {string} message
 */
function info(category, message) {
    if (currentLevel <= LEVEL.INFO) {
        console.log(format('INFO', category, message));
    }
}

/**
 * Log warning message
 * @param {string} category
 * @param {string} message
 */
function warn(category, message) {
    if (currentLevel <= LEVEL.WARN) {
        console.log(format('WARN', category, message));
    }
}

/**
 * Log error message
 * @param {string} category
 * @param {string} message
 */
function error(category, message) {
    if (currentLevel <= LEVEL.ERROR) {
        console.log(format('ERROR', category, message));
    }
}

/**
 * Log Screeps error code with readable message
 * @param {string} category
 * @param {string} action
 * @param {number} code
 */
function logErrorCode(category, action, code) {
    const errorMessages = {
        [OK]: 'OK',
        [ERR_NOT_OWNER]: 'Not owner',
        [ERR_NO_PATH]: 'No path found',
        [ERR_NAME_EXISTS]: 'Name already exists',
        [ERR_BUSY]: 'Busy',
        [ERR_NOT_FOUND]: 'Not found',
        [ERR_NOT_ENOUGH_RESOURCES]: 'Not enough resources',
        [ERR_INVALID_TARGET]: 'Invalid target',
        [ERR_FULL]: 'Full',
        [ERR_NOT_IN_RANGE]: 'Not in range',
        [ERR_INVALID_ARGS]: 'Invalid arguments',
        [ERR_TIRED]: 'Tired',
        [ERR_NO_BODYPART]: 'No bodypart',
        [ERR_RCL_NOT_ENOUGH]: 'RCL not enough',
        [ERR_GCL_NOT_ENOUGH]: 'GCL not enough'
    };
    
    const msg = errorMessages[code] || `Unknown error (${code})`;
    
    if (code !== OK && code !== ERR_NOT_IN_RANGE) {
        error(category, `${action} failed: ${msg}`);
    }
}

/**
 * Create a performance timer
 * @param {string} label
 * @returns {function} Call to end timer and log elapsed time
 */
function startTimer(label) {
    const start = Game.cpu.getUsed();
    return function end() {
        const elapsed = Game.cpu.getUsed() - start;
        debug('CPU', `${label}: ${elapsed.toFixed(3)}ms`);
        return elapsed;
    };
}

module.exports = {
    LEVEL,
    setLevel,
    debug,
    info,
    warn,
    error,
    logErrorCode,
    startTimer
};
