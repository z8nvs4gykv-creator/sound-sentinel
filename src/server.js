import http from 'node:http';
import { createApp } from './app.js';
import { config } from './config/index.js';
import { logger } from './utils/logger.js';

const app = createApp();
const server = http.createServer(app);

const PORT = config.port;

server.listen(PORT, () => {
  logger.info(`🎬 Cinema Agent Tool running at http://${config.host}:${PORT}`);
  logger.info(`📡 Health check: http://${config.host}:${PORT}/api/v1/health`);
  logger.info(`🤖 LLM Provider mode: [${config.llm.provider.toUpperCase()}]`);
});

// Graceful shutdown handling
function handleShutdown(signal) {
  logger.info(`Received ${signal}. Shutting down gracefully...`);
  server.close(() => {
    logger.info('HTTP server closed.');
    process.exit(0);
  });

  setTimeout(() => {
    logger.error('Forcing shutdown after timeout.');
    process.exit(1);
  }, 10000);
}

process.on('SIGINT', () => handleShutdown('SIGINT'));
process.on('SIGTERM', () => handleShutdown('SIGTERM'));
