import { CinemaProject } from '../models/CinemaProject.js';
import { memoryStore } from '../orchestrator/MemoryStore.js';
import { workflowEngine } from '../orchestrator/WorkflowEngine.js';
import { WORKFLOW_MODES } from '../utils/constants.js';

export class CinemaService {
  static createProject(payload) {
    const project = new CinemaProject({
      title: payload.title || 'Untitled Cinema Project',
      genre: payload.genre || 'Sci-Fi',
      logline: payload.logline || '',
      premise: payload.premise || '',
      targetDurationMinutes: payload.targetDurationMinutes || 10,
      aspectRatio: payload.aspectRatio || '2.39:1 (Anamorphic Widescreen)',
      workflowMode: payload.workflowMode || WORKFLOW_MODES.SEQUENTIAL,
    });

    memoryStore.saveProject(project);
    return project;
  }

  static getProject(projectId) {
    return memoryStore.getProject(projectId);
  }

  static listProjects() {
    return memoryStore.listProjects();
  }

  static deleteProject(projectId) {
    return memoryStore.deleteProject(projectId);
  }

  static async runWorkflow(projectId, mode = WORKFLOW_MODES.SEQUENTIAL) {
    const project = memoryStore.getProject(projectId);
    if (!project) {
      throw new Error(`Project with ID '${projectId}' not found.`);
    }

    return workflowEngine.startWorkflow(project, mode);
  }
}
