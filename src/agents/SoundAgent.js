import { BaseAgent } from './BaseAgent.js';
import { agentDefinitions } from '../config/agents.config.js';
import { AGENT_ROLES } from '../utils/constants.js';

export class SoundAgent extends BaseAgent {
  constructor(options = {}) {
    const config = agentDefinitions[AGENT_ROLES.SOUND_DESIGNER];
    super({ ...config, ...options });
  }

  async composeSoundscape({ scene, directorVision }) {
    const scriptSnippet = (scene.script || scene.summary || '').slice(0, 500);
    const prompt = `Compose the soundscape and acoustic direction for Scene #${scene.sceneNumber} (${scene.slugline}):
Script excerpt:
"${scriptSnippet}"

Director's Tone: "${directorVision?.tone || 'Tense'}"
Director's Pacing: "${directorVision?.pacing || 'Steady'}"

Return a JSON object:
{
  "scoreMood": "Emotional description and primary instruments/synths",
  "tempo": "BPM and meter description",
  "foleyEffects": ["Specific sound effect 1", "Specific sound effect 2", "Specific sound effect 3"],
  "audioTransitions": "e.g. J-cut from preceding scene, fade out reverb tail",
  "dynamicRange": "Description of loudness and sonic contrast"
}`;

    return this.executeTask({
      action: 'compose_soundscape',
      prompt,
      memoryContext: {
        sceneNumber: scene.sceneNumber,
        slugline: scene.slugline,
        directorVision,
      },
    });
  }
}
