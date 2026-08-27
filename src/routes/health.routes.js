import { Router } from 'express';
import { agentRegistry } from '../agents/agentRegistry.js';
import { config } from '../config/index.js';

export const healthRouter = Router();

healthRouter.get('/', (req, res) => {
  res.json({
    status: 'ok',
    service: 'cinema-agent-tool',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    environment: config.env,
    llmProvider: config.llm.provider,
    registeredAgents: agentRegistry.list().map((a) => a.id),
  });
});
