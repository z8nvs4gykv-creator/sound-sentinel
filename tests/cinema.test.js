import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { agentRegistry } from '../src/agents/agentRegistry.js';
import { CinemaProject } from '../src/models/CinemaProject.js';
import { workflowEngine } from '../src/orchestrator/WorkflowEngine.js';
import { WORKFLOW_STATUS, WORKFLOW_MODES } from '../src/utils/constants.js';
import { LLMProviderFactory } from '../src/services/llm/LLMProviderFactory.js';
import { GeminiProvider } from '../src/services/llm/GeminiProvider.js';

import { config } from '../src/config/index.js';

let server;
let baseUrl;

test.before(async () => {
  config.llm.provider = 'mock';
  agentRegistry.agents.clear();
  agentRegistry.registerDefaults();
  const app = createApp();
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const port = server.address().port;
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('LLMProviderFactory returns GeminiProvider or MockProvider', () => {
  const mockProvider = LLMProviderFactory.getProvider('mock');
  assert.equal(mockProvider.providerName, 'mock');

  const geminiProvider = new GeminiProvider({
    apiKey: 'test-key',
    model: 'gemini-1.5-flash',
  });
  assert.equal(geminiProvider.providerName, 'gemini');
  assert.ok(geminiProvider.getEndpoint().includes('generativelanguage.googleapis.com'));
});

test('Agent Registry initializes 5 cinema agents', () => {
  const list = agentRegistry.list();
  assert.equal(list.length, 5);
  const ids = list.map((a) => a.id);
  assert.ok(ids.includes('director'));
  assert.ok(ids.includes('screenwriter'));
  assert.ok(ids.includes('cinematographer'));
  assert.ok(ids.includes('sound_designer'));
  assert.ok(ids.includes('critic'));
});

test('WorkflowEngine executes multi-agent cinema pipeline', async () => {
  const project = new CinemaProject({
    title: 'Gemini Odyssey',
    genre: 'Sci-Fi',
    logline: 'An expedition into a gravitational rift.',
  });

  await workflowEngine.startWorkflow(project, WORKFLOW_MODES.SEQUENTIAL);

  assert.equal(project.status, WORKFLOW_STATUS.COMPLETED);
  assert.ok(project.directorVision);
  assert.ok(project.scenes.length >= 1);
});

test('REST API health and project endpoints', async () => {
  // Health
  const healthRes = await fetch(`${baseUrl}/api/v1/health`);
  assert.equal(healthRes.status, 200);
  const healthData = await healthRes.json();
  assert.equal(healthData.status, 'ok');

  // Create Project
  const projectRes = await fetch(`${baseUrl}/api/v1/projects`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: 'Neon Horizon',
      logline: 'A detective investigates cybernetic apparitions.',
    }),
  });
  assert.equal(projectRes.status, 201);
  const projectData = await projectRes.json();
  assert.ok(projectData.data.id);
});
