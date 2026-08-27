import EventEmitter from 'node:events';

export class MessageBus extends EventEmitter {
  constructor() {
    super();
    // Increase max listeners for multiple connected SSE clients
    this.setMaxListeners(100);
  }

  broadcast(eventName, data) {
    this.emit(eventName, {
      event: eventName,
      timestamp: new Date().toISOString(),
      ...data,
    });
    this.emit('*', {
      event: eventName,
      timestamp: new Date().toISOString(),
      ...data,
    });
  }

  emitProjectUpdate(projectId, type, payload) {
    this.broadcast(`project:${projectId}`, { type, projectId, payload });
  }

  emitAgentActivity(projectId, agentId, action, data) {
    this.broadcast(`agent:${agentId}`, { projectId, agentId, action, data });
    this.emitProjectUpdate(projectId, 'AGENT_ACTIVITY', { agentId, action, data });
  }
}

export const messageBus = new MessageBus();
