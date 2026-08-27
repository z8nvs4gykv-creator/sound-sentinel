import { AGENT_ROLES } from '../utils/constants.js';
import { DirectorAgent } from './DirectorAgent.js';
import { ScreenwriterAgent } from './ScreenwriterAgent.js';
import { CinematographerAgent } from './CinematographerAgent.js';
import { SoundAgent } from './SoundAgent.js';
import { CriticAgent } from './CriticAgent.js';
import { logger } from '../utils/logger.js';

export class AgentRegistry {
  constructor() {
    this.agents = new Map();
    this.registerDefaults();
  }

  registerDefaults() {
    this.register(new DirectorAgent());
    this.register(new ScreenwriterAgent());
    this.register(new CinematographerAgent());
    this.register(new SoundAgent());
    this.register(new CriticAgent());
  }

  register(agentInstance) {
    this.agents.set(agentInstance.id, agentInstance);
    logger.debug(`Registered agent: ${agentInstance.name} (id: ${agentInstance.id})`);
  }

  get(agentId) {
    return this.agents.get(agentId);
  }

  has(agentId) {
    return this.agents.has(agentId);
  }

  list() {
    return Array.from(this.agents.values()).map((a) => ({
      id: a.id,
      name: a.name,
      role: a.role,
      description: a.description,
      temperature: a.temperature,
      provider: a.llmProvider.providerName,
    }));
  }
}

export const agentRegistry = new AgentRegistry();
