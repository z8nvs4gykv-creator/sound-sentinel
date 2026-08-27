const LOG_LEVELS = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
};

const currentLogLevel = process.env.LOG_LEVEL || 'info';

const colors = {
  reset: '\x1b[0m',
  dim: '\x1b[2m',
  cyan: '\x1b[36m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  magenta: '\x1b[35m',
  blue: '\x1b[34m',
};

function formatTimestamp() {
  return new Date().toISOString().replace('T', ' ').slice(0, 19);
}

export const logger = {
  debug(...args) {
    if (LOG_LEVELS[currentLogLevel] <= LOG_LEVELS.debug) {
      console.log(`${colors.dim}[${formatTimestamp()}] [DEBUG]${colors.reset}`, ...args);
    }
  },
  info(...args) {
    if (LOG_LEVELS[currentLogLevel] <= LOG_LEVELS.info) {
      console.log(`${colors.cyan}[${formatTimestamp()}] [INFO]${colors.reset}`, ...args);
    }
  },
  agent(agentName, ...args) {
    console.log(`${colors.magenta}[${formatTimestamp()}] [AGENT:${agentName.toUpperCase()}]${colors.reset}`, ...args);
  },
  warn(...args) {
    if (LOG_LEVELS[currentLogLevel] <= LOG_LEVELS.warn) {
      console.warn(`${colors.yellow}[${formatTimestamp()}] [WARN]${colors.reset}`, ...args);
    }
  },
  error(...args) {
    console.error(`${colors.red}[${formatTimestamp()}] [ERROR]${colors.reset}`, ...args);
  },
};
