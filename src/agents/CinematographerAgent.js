import { BaseAgent } from './BaseAgent.js';
import { agentDefinitions } from '../config/agents.config.js';
import { AGENT_ROLES } from '../utils/constants.js';

export class CinematographerAgent extends BaseAgent {
  constructor(options = {}) {
    const config = agentDefinitions[AGENT_ROLES.CINEMATOGRAPHER];
    super({ ...config, ...options });
  }

  async planVisuals({ scene, directorVision }) {
    const scriptSnippet = (scene.script || scene.summary || '').slice(0, 500);
    const prompt = `Design the visual cinematography treatment for Scene #${scene.sceneNumber} (${scene.slugline}):
Script excerpt:
"${scriptSnippet}"

Director's Visual Style: "${directorVision?.visualStyle || 'Atmospheric'}"
Director's Color Palette: ${JSON.stringify(directorVision?.colorPalette || [])}

Return a JSON object:
{
  "shotType": "e.g. Low Angle Medium Close-Up (MCU), Wide Shot, etc.",
  "cameraMotion": "e.g. Slow push-in, Handheld kinetic, Crane tracking",
  "lens": "e.g. 35mm Anamorphic, 50mm Prime",
  "lighting": "Detailed lighting key setup (e.g. single tungsten source, neon rim backlight)",
  "colorPalette": ["#hex1", "#hex2", "#hex3", "#hex4"],
  "aspectRatio": "e.g. 2.39:1",
  "visualPrompt": "A highly detailed descriptive prompt formatted for text-to-image or text-to-video AI generators (Midjourney/Stable Diffusion/Sora style)"
}`;

    return this.executeTask({
      action: 'plan_cinematography',
      prompt,
      memoryContext: {
        sceneNumber: scene.sceneNumber,
        slugline: scene.slugline,
        directorVision,
      },
    });
  }
}
