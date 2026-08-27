import { Router } from 'express';
import { workflowController } from '../controllers/workflowController.js';

export const workflowsRouter = Router();

// Start workflow for a given project
workflowsRouter.post('/:projectId/start', workflowController.runWorkflow);

// SSE real-time event stream for a given project
workflowsRouter.get('/:projectId/stream', workflowController.streamEvents);
