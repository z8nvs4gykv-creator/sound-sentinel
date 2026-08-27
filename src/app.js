import express from 'express';
import cors from 'cors';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { apiRouter } from './routes/api.js';
import { errorHandler } from './middleware/errorHandler.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function createApp() {
  const app = express();

  // Core Middlewares
  app.use(cors());
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true }));

  // Serve static UI assets
  app.use(express.static(path.join(__dirname, '../public')));

  // Mount API routes
  app.use('/api/v1', apiRouter);

  // Direct health check alias
  app.get('/health', (req, res) => res.redirect('/api/v1/health'));

  // 404 handler for API routes
  app.use('/api', (req, res) => {
    res.status(404).json({
      success: false,
      error: { message: `Route not found: ${req.method} ${req.originalUrl}` },
    });
  });

  // Global Error Handler
  app.use(errorHandler);

  return app;
}
