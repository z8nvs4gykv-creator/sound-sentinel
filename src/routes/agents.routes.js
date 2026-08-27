import { Router } from 'express';
import { agentController } from '../controllers/agentController.js';

export const agentsRouter = Router();

// List all active agents
agentsRouter.get('/', agentController.listAgents);

// Get specific agent details
agentsRouter.get('/:agentId', agentController.getAgent);

// Directly invoke an agent with custom prompt
agentsRouter.post('/:agentId/invoke', agentController.invokeAgent);
