import { Router } from 'express';
import { healthRouter } from './health.routes.js';
import { projectsRouter } from './projects.routes.js';
import { agentsRouter } from './agents.routes.js';
import { workflowsRouter } from './workflows.routes.js';

export const apiRouter = Router();

apiRouter.use('/health', healthRouter);
apiRouter.use('/projects', projectsRouter);
apiRouter.use('/agents', agentsRouter);
apiRouter.use('/workflows', workflowsRouter);
