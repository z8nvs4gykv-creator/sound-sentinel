export class MemoryStore {
  constructor() {
    this.projects = new Map();
    this.agentMemory = new Map();
  }

  saveProject(project) {
    this.projects.set(project.id, project);
    return project;
  }

  getProject(projectId) {
    return this.projects.get(projectId) || null;
  }

  listProjects() {
    return Array.from(this.projects.values());
  }

  deleteProject(projectId) {
    return this.projects.delete(projectId);
  }

  setContext(key, value) {
    this.agentMemory.set(key, value);
  }

  getContext(key) {
    return this.agentMemory.get(key);
  }

  clear() {
    this.projects.clear();
    this.agentMemory.clear();
  }
}

export const memoryStore = new MemoryStore();
