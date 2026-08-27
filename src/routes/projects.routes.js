import { Router } from 'express';
import { projectController } from '../controllers/projectController.js';

export const projectsRouter = Router();

// List all projects
projectsRouter.get('/', projectController.listProjects);

// Create new cinema project
projectsRouter.post('/', projectController.createProject);

// Get specific project
projectsRouter.get('/:projectId', projectController.getProject);

// Delete project
projectsRouter.delete('/:projectId', projectController.deleteProject);

// Export screenplay as Fountain (.fountain)
projectsRouter.get('/:projectId/export/fountain', projectController.exportFountain);

// Export full production package as JSON
projectsRouter.get('/:projectId/export/package', projectController.exportPackage);
