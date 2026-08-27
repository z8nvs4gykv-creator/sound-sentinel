import { CinemaService } from '../services/cinemaService.js';
import { ExportService } from '../services/exportService.js';

export const projectController = {
  createProject(req, res, next) {
    try {
      const { title, logline } = req.body || {};
      if (!title || !logline) {
        return res.status(400).json({
          success: false,
          error: { message: 'Fields "title" and "logline" are required.' },
        });
      }
      const project = CinemaService.createProject(req.body);
      res.status(201).json({
        success: true,
        data: project,
      });
    } catch (err) {
      next(err);
    }
  },

  listProjects(req, res, next) {
    try {
      const projects = CinemaService.listProjects().map((p) => p.toJSON());
      res.json({
        success: true,
        count: projects.length,
        data: projects,
      });
    } catch (err) {
      next(err);
    }
  },

  getProject(req, res, next) {
    try {
      const { projectId } = req.params;
      const project = CinemaService.getProject(projectId);
      if (!project) {
        return res.status(404).json({
          success: false,
          error: { message: `Project with ID '${projectId}' not found.` },
        });
      }
      res.json({
        success: true,
        data: project,
      });
    } catch (err) {
      next(err);
    }
  },

  deleteProject(req, res, next) {
    try {
      const { projectId } = req.params;
      const deleted = CinemaService.deleteProject(projectId);
      if (!deleted) {
        return res.status(404).json({
          success: false,
          error: { message: `Project with ID '${projectId}' not found.` },
        });
      }
      res.json({
        success: true,
        message: 'Project deleted successfully.',
      });
    } catch (err) {
      next(err);
    }
  },

  exportFountain(req, res, next) {
    try {
      const { projectId } = req.params;
      const project = CinemaService.getProject(projectId);
      if (!project) {
        return res.status(404).json({
          success: false,
          error: { message: `Project with ID '${projectId}' not found.` },
        });
      }
      const fountainText = ExportService.toFountain(project);
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${project.title.replace(/\s+/g, '_')}.fountain"`);
      res.send(fountainText);
    } catch (err) {
      next(err);
    }
  },

  exportPackage(req, res, next) {
    try {
      const { projectId } = req.params;
      const project = CinemaService.getProject(projectId);
      if (!project) {
        return res.status(404).json({
          success: false,
          error: { message: `Project with ID '${projectId}' not found.` },
        });
      }
      const pkg = ExportService.toProductionPackage(project);
      res.json({
        success: true,
        data: pkg,
      });
    } catch (err) {
      next(err);
    }
  },
};
