import { CinemaService } from '../services/cinemaService.js';
import { messageBus } from '../orchestrator/MessageBus.js';
import { WORKFLOW_MODES } from '../utils/constants.js';

export const workflowController = {
  async runWorkflow(req, res, next) {
    try {
      const { projectId } = req.params;
      const { mode = WORKFLOW_MODES.SEQUENTIAL } = req.body;

      const project = CinemaService.getProject(projectId);
      if (!project) {
        return res.status(404).json({
          success: false,
          error: { message: `Project with ID '${projectId}' not found.` },
        });
      }

      // Fire asynchronous workflow execution in background
      CinemaService.runWorkflow(projectId, mode).catch((err) => {
        // Errors will be handled by MessageBus events
      });

      res.status(202).json({
        success: true,
        message: `Workflow started in '${mode}' mode. Listen on SSE /api/v1/workflows/${projectId}/stream for real-time progress.`,
        data: {
          projectId: project.id,
          status: 'running',
          workflowMode: mode,
        },
      });
    } catch (err) {
      next(err);
    }
  },

  streamEvents(req, res) {
    const { projectId } = req.params;

    // Setup SSE headers
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    // Initial handshake event
    res.write(`data: ${JSON.stringify({ type: 'CONNECTED', projectId, timestamp: new Date().toISOString() })}\n\n`);

    const listener = (eventData) => {
      res.write(`data: ${JSON.stringify(eventData)}\n\n`);
    };

    // Subscribe to project events
    messageBus.on(`project:${projectId}`, listener);

    // Keep connection alive with heartbeat
    const heartbeat = setInterval(() => {
      res.write(`: heartbeat\n\n`);
    }, 15000);

    // Clean up on disconnect
    req.on('close', () => {
      clearInterval(heartbeat);
      messageBus.off(`project:${projectId}`, listener);
      res.end();
    });
  },
};
