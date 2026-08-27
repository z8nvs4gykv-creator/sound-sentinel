import crypto from 'node:crypto';
import { WORKFLOW_STATUS, WORKFLOW_MODES } from '../utils/constants.js';

export class CinemaProject {
  constructor({
    id = null,
    title = 'Untitled Cinema Project',
    genre = 'Sci-Fi',
    logline = '',
    premise = '',
    targetDurationMinutes = 10,
    aspectRatio = '2.39:1 (Anamorphic Widescreen)',
    directorVision = null,
    scenes = [],
    characterBible = [],
    workflowMode = WORKFLOW_MODES.SEQUENTIAL,
    status = WORKFLOW_STATUS.IDLE,
    logs = [],
  } = {}) {
    this.id = id || crypto.randomUUID();
    this.title = title;
    this.genre = genre;
    this.logline = logline;
    this.premise = premise;
    this.targetDurationMinutes = targetDurationMinutes;
    this.aspectRatio = aspectRatio;
    this.directorVision = directorVision;
    this.scenes = scenes;
    this.characterBible = characterBible;
    this.workflowMode = workflowMode;
    this.status = status;
    this.logs = logs;
    this.createdAt = new Date().toISOString();
    this.updatedAt = new Date().toISOString();
  }

  addLog(log) {
    this.logs.push(log);
    this.updatedAt = new Date().toISOString();
  }

  setDirectorVision(vision) {
    this.directorVision = vision;
    this.updatedAt = new Date().toISOString();
  }

  addScene(scene) {
    this.scenes.push(scene);
    this.updatedAt = new Date().toISOString();
  }

  updateStatus(status) {
    this.status = status;
    this.updatedAt = new Date().toISOString();
  }

  toJSON() {
    return {
      id: this.id,
      title: this.title,
      genre: this.genre,
      logline: this.logline,
      premise: this.premise,
      targetDurationMinutes: this.targetDurationMinutes,
      aspectRatio: this.aspectRatio,
      directorVision: this.directorVision,
      scenes: this.scenes,
      characterBible: this.characterBible,
      workflowMode: this.workflowMode,
      status: this.status,
      logCount: this.logs.length,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }
}
