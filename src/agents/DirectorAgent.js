import { BaseAgent } from './BaseAgent.js';
import { agentDefinitions } from '../config/agents.config.js';
import { AGENT_ROLES } from '../utils/constants.js';

export class DirectorAgent extends BaseAgent {
  constructor(options = {}) {
    const config = agentDefinitions[AGENT_ROLES.DIRECTOR];
    super({ ...config, ...options });
  }

  async developVision({ title, genre, logline, premise, targetDurationMinutes }) {
    const prompt = `Formulate a complete directorial vision statement and high-level 3-scene outline for this project:
- Title: "${title}"
- Genre: "${genre}"
- Logline: "${logline}"
- Premise: "${premise}"
- Target Duration: ${targetDurationMinutes} minutes

Return a JSON object matching this schema:
{
  "directorStatement": "string",
  "tone": "string",
  "visualStyle": "string",
  "pacing": "string",
  "colorPalette": ["#hex1", "#hex2", "#hex3", "#hex4", "#hex5"],
  "thematicMotifs": ["string"],
  "suggestedSceneCount": number,
  "sceneOutlines": [
    {
      "sceneNumber": 1,
      "slugline": "INT./EXT. LOCATION - DAY/NIGHT",
      "summary": "Short dramatic summary",
      "characters": ["Character A", "Character B"]
    }
  ]
}`;

    return this.executeTask({
      action: 'develop_vision',
      prompt,
      memoryContext: { title, genre, logline, premise },
    });
  }
}
