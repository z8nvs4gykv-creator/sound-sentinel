import crypto from 'node:crypto';

export class AgentLog {
  constructor({
    agentId,
    agentName,
    role,
    action,
    content,
    inputPrompt = null,
    metadata = {},
    timestamp = new Date().toISOString(),
  }) {
    this.id = crypto.randomUUID();
    this.agentId = agentId;
    this.agentName = agentName;
    this.role = role;
    this.action = action; // e.g. 'direct', 'write_scene', 'plan_shots', 'compose_audio', 'critique'
    this.content = content;
    this.inputPrompt = inputPrompt;
    this.metadata = metadata;
    this.timestamp = timestamp;
  }
}
