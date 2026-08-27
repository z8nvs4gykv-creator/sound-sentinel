import { agentRegistry } from '../agents/agentRegistry.js';

export const agentController = {
  listAgents(req, res) {
    const agents = agentRegistry.list();
    res.json({
      success: true,
      count: agents.length,
      data: agents,
    });
  },

  getAgent(req, res) {
    const { agentId } = req.params;
    const agent = agentRegistry.get(agentId);
    if (!agent) {
      return res.status(404).json({
        success: false,
        error: { message: `Agent with ID '${agentId}' not found.` },
      });
    }

    res.json({
      success: true,
      data: {
        id: agent.id,
        name: agent.name,
        role: agent.role,
        description: agent.description,
        systemPrompt: agent.systemPrompt,
        temperature: agent.temperature,
        provider: agent.llmProvider.providerName,
      },
    });
  },

  async invokeAgent(req, res, next) {
    try {
      const { agentId } = req.params;
      const { action = 'custom_query', prompt, memoryContext = {} } = req.body;

      const agent = agentRegistry.get(agentId);
      if (!agent) {
        return res.status(404).json({
          success: false,
          error: { message: `Agent with ID '${agentId}' not found.` },
        });
      }

      if (!prompt) {
        return res.status(400).json({
          success: false,
          error: { message: 'Field "prompt" is required to invoke agent.' },
        });
      }

      const { result, log } = await agent.executeTask({
        action,
        prompt,
        memoryContext,
      });

      res.json({
        success: true,
        data: {
          agentId,
          action,
          result,
          log,
        },
      });
    } catch (err) {
      next(err);
    }
  },
};
