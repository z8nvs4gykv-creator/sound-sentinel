import { BaseAgent } from './BaseAgent.js';
import { agentDefinitions } from '../config/agents.config.js';
import { AGENT_ROLES } from '../utils/constants.js';

export class ScreenwriterAgent extends BaseAgent {
  constructor(options = {}) {
    const config = agentDefinitions[AGENT_ROLES.SCREENWRITER];
    super({ ...config, ...options });
  }

  async writeSceneScript({ projectContext, sceneOutline, directorVision }) {
    const prompt = `Write a cinematic screenplay scene for:
- Scene #${sceneOutline.sceneNumber}: ${sceneOutline.slugline}
- Summary: ${sceneOutline.summary}
- Characters involved: ${sceneOutline.characters?.join(', ') || 'Lead characters'}

Directorial Tone to honor: "${directorVision?.tone || 'Moody'}"
Visual Style: "${directorVision?.visualStyle || 'Cinematic'}"

Return a JSON object with this structure:
{
  "script": "Standard screenplay format with slugline, scene description, dialogue, parentheticals, and action lines",
  "characters": ["character list"],
  "estimatedDurationSeconds": number,
  "characterStates": [
    {
      "characterId": "string",
      "sceneNumber": number,
      "costume": "string",
      "wounds": ["string"],
      "physicalState": "string",
      "heldProps": ["string (propIds)"]
    }
  ],
  "propStates": [
    {
      "propId": "string",
      "name": "string",
      "sceneNumber": number,
      "condition": "string",
      "location": "string"
    }
  ],
  "setStates": [
    {
      "setId": "string",
      "sceneNumber": number,
      "damagedObjects": ["string"],
      "isLocked": boolean,
      "lightingCondition": "string"
    }
  ]
}`;

    return this.executeTask({
      action: 'write_scene',
      prompt,
      memoryContext: {
        genre: projectContext.genre,
        directorVision,
        sceneOutline,
      },
    });
  }
}
