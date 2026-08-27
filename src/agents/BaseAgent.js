import EventEmitter from 'node:events';
import { LLMProviderFactory } from '../services/llm/LLMProviderFactory.js';
import { AgentLog } from '../models/AgentLog.js';
import { logger } from '../utils/logger.js';

export class BaseAgent extends EventEmitter {
  constructor({ id, name, role, description, systemPrompt, temperature = 0.7, provider = null }) {
    super();
    this.id = id;
    this.name = name;
    this.role = role;
    this.description = description;
    this.systemPrompt = systemPrompt;
    this.temperature = temperature;
    this.llmProvider = provider || LLMProviderFactory.getProvider();
  }

  async executeTask({ action, prompt, memoryContext = {} }) {
    this.emit('task:start', { agentId: this.id, action, prompt });
    logger.agent(this.id, `Starting action '${action}'...`);

    const fullPrompt = this.buildPrompt({ action, prompt, memoryContext });

    try {
      const response = await this.llmProvider.generateJSON({
        systemPrompt: this.systemPrompt,
        prompt: fullPrompt,
        action,
        agentId: this.id,
        temperature: this.temperature,
      });

      const log = new AgentLog({
        agentId: this.id,
        agentName: this.name,
        role: this.role,
        action,
        inputPrompt: prompt,
        content: response,
        metadata: { temperature: this.temperature },
      });

      this.emit('task:complete', { agentId: this.id, action, result: response, log });
      logger.agent(this.id, `Completed action '${action}'.`);

      return { result: response, log };
    } catch (err) {
      logger.error(`Agent [${this.name}] error during '${action}':`, err.message);
      this.emit('task:error', { agentId: this.id, action, error: err.message });
      throw err;
    }
  }

  buildPrompt({ action, prompt, memoryContext = {} }) {
    let contextStr = '';
    if (Object.keys(memoryContext).length > 0) {
      contextStr = `\n### SHARED PRODUCTION CONTEXT:\n${JSON.stringify(memoryContext, null, 2)}\n`;
    }
    return `${contextStr}\n### ACTION: ${action}\n### TASK INSTRUCTIONS:\n${prompt}`;
  }
}
