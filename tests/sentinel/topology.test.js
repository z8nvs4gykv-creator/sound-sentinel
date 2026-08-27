import test from 'node:test';
import assert from 'node:assert/strict';
import { SentinelTopologyManager } from '../../src/sentinel/core/topology.js';
import { NODE_ROLES, CONNECTION_STATES, PACKET_TYPES } from '../../src/sentinel/core/constants.js';
import { createHeartbeatPacket, createTelemetryPacket, createBreachAlertPacket } from '../../src/sentinel/core/schemas.js';

test('SentinelTopologyManager registers and removes nodes', () => {
  const manager = new SentinelTopologyManager({ localNodeId: 'master_1' });

  const node = manager.registerNode({
    id: 'sensor_door',
    label: 'Stage Door South',
    role: NODE_ROLES.SENSOR_ENTRYWAY,
  });

  assert.equal(node.id, 'sensor_door');
  assert.equal(node.label, 'Stage Door South');
  assert.equal(node.role, NODE_ROLES.SENSOR_ENTRYWAY);
  assert.equal(node.state, CONNECTION_STATES.CONNECTED);
  assert.equal(manager.listNodes().length, 1);

  const removed = manager.removeNode('sensor_door');
  assert.equal(removed, true);
  assert.equal(manager.listNodes().length, 0);
});

test('SentinelTopologyManager processes telemetry and breaches', () => {
  const manager = new SentinelTopologyManager({ localNodeId: 'master_1' });

  manager.registerNode({
    id: 'sensor_hvac',
    label: 'HVAC Vent 2',
    role: NODE_ROLES.SENSOR_HVAC,
  });

  const telPacket = createTelemetryPacket({
    sourceNodeId: 'sensor_hvac',
    rmsDb: -32.5,
    peakDb: -28.0,
    bands: { sub: -30, low: -32.5, mid: -45, high: -60 },
    dominantFreq: 60,
    isBreached: false,
  });

  manager.ingestPacket(telPacket);

  const node = manager.getNode('sensor_hvac');
  assert.equal(node.currentDb, -32.5);
  assert.equal(node.peakDb, -28.0);
  assert.equal(node.isBreached, false);

  // Ingest breach alert
  const alertPacket = createBreachAlertPacket({
    sourceNodeId: 'sensor_hvac',
    nodeLabel: 'HVAC Vent 2',
    peakDb: -14.0,
    thresholdDb: -30.0,
    dominantBand: 'sub',
    dominantFreq: 60,
  });

  manager.ingestPacket(alertPacket);
  assert.equal(node.isBreached, true);
  assert.equal(node.breachCount, 1);
  assert.equal(node.peakDb, -14.0);

  // Check mesh summary
  const summary = manager.getMeshSummary();
  assert.equal(summary.totalNodes, 1);
  assert.equal(summary.activeNodesCount, 1);
  assert.equal(summary.isMeshBreached, true);
  assert.equal(summary.maxPeakDb, -14.0);
  assert.equal(summary.totalBreachesCount, 1);
});

test('SentinelTopologyManager watchdog flags degraded and dropped nodes', async () => {
  const manager = new SentinelTopologyManager({
    localNodeId: 'master_1',
    heartbeatTimeoutMs: 50,
    dropTimeoutMs: 100,
  });

  const node = manager.registerNode({
    id: 'sensor_temp',
    label: 'Temp Perimeter',
    role: NODE_ROLES.SENSOR_PERIMETER,
  });

  let degradedEventFired = false;
  let droppedEventFired = false;

  manager.on('node:degraded', (n) => {
    if (n.id === 'sensor_temp') degradedEventFired = true;
  });

  manager.on('node:dropped', (n) => {
    if (n.id === 'sensor_temp') droppedEventFired = true;
  });

  manager.startWatchdog(20);

  await new Promise((resolve) => setTimeout(resolve, 70));
  assert.equal(degradedEventFired, true);
  assert.equal(node.state, CONNECTION_STATES.DEGRADED);

  await new Promise((resolve) => setTimeout(resolve, 60));
  assert.equal(droppedEventFired, true);
  assert.equal(node.state, CONNECTION_STATES.DROPPED);

  manager.stopWatchdog();
});
