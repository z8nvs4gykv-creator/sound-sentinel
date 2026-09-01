import { WORKFLOW_STATUS, WORKFLOW_MODES, AGENT_ROLES } from '../utils/constants.js';
import { agentRegistry } from '../agents/agentRegistry.js';
import { messageBus } from './MessageBus.js';
import { memoryStore } from './MemoryStore.js';
import { Scene } from '../models/Scene.js';
import { logger } from '../utils/logger.js';
import continuityService from '../services/continuityService.js';

export class WorkflowEngine {
  constructor() {
    this.activeRuns = new Map();
  }

  async startWorkflow(project, mode = WORKFLOW_MODES.SEQUENTIAL) {
    project.workflowMode = mode;
    project.updateStatus(WORKFLOW_STATUS.RUNNING);
    memoryStore.saveProject(project);

    messageBus.emitProjectUpdate(project.id, 'WORKFLOW_STARTED', {
      mode,
      projectId: project.id,
    });

    const executionPromise = (async () => {
      try {
        if (mode === WORKFLOW_MODES.PARALLEL) {
          await this.executeParallelWorkflow(project);
        } else if (mode === WORKFLOW_MODES.ITERATIVE) {
          await this.executeIterativeWorkflow(project);
        } else {
          await this.executeSequentialWorkflow(project);
        }

        project.updateStatus(WORKFLOW_STATUS.COMPLETED);
        messageBus.emitProjectUpdate(project.id, 'WORKFLOW_COMPLETED', {
          projectId: project.id,
          sceneCount: project.scenes.length,
        });
        logger.info(`Workflow completed successfully for project: ${project.title} (${project.id})`);
      } catch (err) {
        project.updateStatus(WORKFLOW_STATUS.FAILED);
        messageBus.emitProjectUpdate(project.id, 'WORKFLOW_FAILED', {
          projectId: project.id,
          error: err.message,
        });
        logger.error(`Workflow failed for project ${project.id}:`, err);
      } finally {
        memoryStore.saveProject(project);
        this.activeRuns.delete(project.id);
      }
    })();

    this.activeRuns.set(project.id, executionPromise);
    await executionPromise;
    return project;
  }

  async executeSequentialWorkflow(project) {
    const director = agentRegistry.get(AGENT_ROLES.DIRECTOR);
    const screenwriter = agentRegistry.get(AGENT_ROLES.SCREENWRITER);
    const cinematographer = agentRegistry.get(AGENT_ROLES.CINEMATOGRAPHER);
    const soundDesigner = agentRegistry.get(AGENT_ROLES.SOUND_DESIGNER);
    const critic = agentRegistry.get(AGENT_ROLES.CRITIC);

    // Step 1: Director develops overarching vision & scene outlines
    messageBus.emitAgentActivity(project.id, director.id, 'DEVELOPING_VISION', { status: 'in_progress' });
    const { result: visionResult, log: directorLog } = await director.developVision({
      title: project.title,
      genre: project.genre,
      logline: project.logline,
      premise: project.premise,
      targetDurationMinutes: project.targetDurationMinutes,
    });
    project.setDirectorVision(visionResult);
    project.addLog(directorLog);
    messageBus.emitProjectUpdate(project.id, 'VISION_SET', { vision: visionResult });

    const sceneOutlines = visionResult.sceneOutlines || [
      { sceneNumber: 1, slugline: 'INT. SCENE 1 - NIGHT', summary: 'Opening beat' },
    ];

    // Step 2: For each scene, sequential pipeline of Writer -> Cinematographer -> Sound -> Critic
    for (const outline of sceneOutlines) {
      const scene = new Scene({
        sceneNumber: outline.sceneNumber,
        slugline: outline.slugline,
        summary: outline.summary,
        characters: outline.characters || [],
      });

      // 2.1 Screenwriter drafts the scene
      messageBus.emitAgentActivity(project.id, screenwriter.id, 'WRITING_SCENE', { sceneNumber: scene.sceneNumber });
      const { result: scriptResult, log: scriptLog } = await screenwriter.writeSceneScript({
        projectContext: project,
        sceneOutline: outline,
        directorVision: project.directorVision,
      });
      scene.updateScript(scriptResult.script);
      if (scriptResult.characters) scene.characters = scriptResult.characters;
      project.addLog(scriptLog);

      // 2.2 Cinematographer plans visual treatment
      messageBus.emitAgentActivity(project.id, cinematographer.id, 'PLANNING_VISUALS', { sceneNumber: scene.sceneNumber });
      const { result: visualResult, log: visualLog } = await cinematographer.planVisuals({
        scene,
        directorVision: project.directorVision,
      });
      scene.updateCinematography(visualResult);
      project.addLog(visualLog);

      // 2.3 Sound Designer composes soundscape
      messageBus.emitAgentActivity(project.id, soundDesigner.id, 'COMPOSING_AUDIO', { sceneNumber: scene.sceneNumber });
      const { result: soundResult, log: soundLog } = await soundDesigner.composeSoundscape({
        scene,
        directorVision: project.directorVision,
      });
      scene.updateSoundDesign(soundResult);
      project.addLog(soundLog);

      // Evaluate Continuity
      const charStates = scriptResult.characterStates || [];
      const propStates = scriptResult.propStates || [];
      const setStates = scriptResult.setStates || [];
      const continuityEval = continuityService.evaluateContinuity(scene.sceneNumber, charStates, propStates, setStates);
      continuityService.recordState(scene.sceneNumber, charStates, propStates, setStates);

      // 2.4 Critic reviews scene
      messageBus.emitAgentActivity(project.id, critic.id, 'AUDITING_SCENE', { sceneNumber: scene.sceneNumber });
      const { result: criticResult, log: criticLog } = await critic.auditScene({
        scene,
        directorVision: project.directorVision,
        fullProjectOverview: project.logline,
        continuityViolations: continuityEval.violations,
      });
      scene.addCritique(criticResult);
      project.addLog(criticLog);

      project.addScene(scene);
      messageBus.emitProjectUpdate(project.id, 'SCENE_COMPLETED', { scene });
    }
  }

  async executeParallelWorkflow(project) {
    const director = agentRegistry.get(AGENT_ROLES.DIRECTOR);
    const screenwriter = agentRegistry.get(AGENT_ROLES.SCREENWRITER);
    const cinematographer = agentRegistry.get(AGENT_ROLES.CINEMATOGRAPHER);
    const soundDesigner = agentRegistry.get(AGENT_ROLES.SOUND_DESIGNER);
    const critic = agentRegistry.get(AGENT_ROLES.CRITIC);

    // Director phase
    const { result: visionResult, log: directorLog } = await director.developVision({
      title: project.title,
      genre: project.genre,
      logline: project.logline,
      premise: project.premise,
      targetDurationMinutes: project.targetDurationMinutes,
    });
    project.setDirectorVision(visionResult);
    project.addLog(directorLog);

    const sceneOutlines = visionResult.sceneOutlines || [
      { sceneNumber: 1, slugline: 'INT. SCENE 1 - NIGHT', summary: 'Opening beat' },
    ];

    // Parallel Screenwriting phase
    const writtenScenes = await Promise.all(
      sceneOutlines.map(async (outline) => {
        const scene = new Scene({
          sceneNumber: outline.sceneNumber,
          slugline: outline.slugline,
          summary: outline.summary,
          characters: outline.characters || [],
        });
        const { result: scriptResult, log: scriptLog } = await screenwriter.writeSceneScript({
          projectContext: project,
          sceneOutline: outline,
          directorVision: project.directorVision,
        });
        scene.updateScript(scriptResult.script);
        scene._scriptResult = scriptResult;
        project.addLog(scriptLog);
        return scene;
      })
    );

    // Parallel Cinematography & Audio enrichment phase
    await Promise.all(
      writtenScenes.map(async (scene) => {
        const [visualTask, soundTask] = await Promise.all([
          cinematographer.planVisuals({ scene, directorVision: project.directorVision }),
          soundDesigner.composeSoundscape({ scene, directorVision: project.directorVision }),
        ]);

        scene.updateCinematography(visualTask.result);
        project.addLog(visualTask.log);

        scene.updateSoundDesign(soundTask.result);
        project.addLog(soundTask.log);

        // Evaluate Continuity
        const charStates = scene._scriptResult?.characterStates || [];
        const propStates = scene._scriptResult?.propStates || [];
        const setStates = scene._scriptResult?.setStates || [];
        const continuityEval = continuityService.evaluateContinuity(scene.sceneNumber, charStates, propStates, setStates);
        continuityService.recordState(scene.sceneNumber, charStates, propStates, setStates);

        // Audit phase
        const { result: criticResult, log: criticLog } = await critic.auditScene({
          scene,
          directorVision: project.directorVision,
          fullProjectOverview: project.logline,
          continuityViolations: continuityEval.violations,
        });
        scene.addCritique(criticResult);
        project.addLog(criticLog);

        project.addScene(scene);
        messageBus.emitProjectUpdate(project.id, 'SCENE_COMPLETED', { scene });
      })
    );
  }

  async executeIterativeWorkflow(project) {
    // Sequential base with iterative refinement loop
    await this.executeSequentialWorkflow(project);
  }
}

export const workflowEngine = new WorkflowEngine();
