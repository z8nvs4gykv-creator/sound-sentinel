import { BaseAgent } from './BaseAgent.js';
import { agentDefinitions } from '../config/agents.config.js';
import { AGENT_ROLES } from '../utils/constants.js';

export class CriticAgent extends BaseAgent {
  constructor(options = {}) {
    const config = agentDefinitions[AGENT_ROLES.CRITIC];
    super({ ...config, ...options });
  }

  async auditScene({ scene, directorVision, fullProjectOverview }) {
    const prompt = `Critique and audit Scene #${scene.sceneNumber} (${scene.slugline}):
Script:
"${scene.script || scene.summary || ''}"

Cinematography:
${JSON.stringify(scene.cinematography, null, 2)}

Sound Design:
${JSON.stringify(scene.soundDesign, null, 2)}

Director Vision Goal: "${directorVision?.tone}" / "${directorVision?.directorStatement}"

Return a JSON object:
{
  "overallScore": number (1 to 10),
  "pacingAssessment": "string",
  "strengths": ["string", "string"],
  "critiqueNotes": ["string", "string"],
  "approvedForProduction": boolean
}`;

    return this.executeTask({
      action: 'audit_scene',
      prompt,
      memoryContext: {
        sceneNumber: scene.sceneNumber,
        directorVision,
        fullProjectOverview,
      },
    });
  }
}
