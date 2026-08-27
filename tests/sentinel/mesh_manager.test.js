import { test, describe } from 'node:test';
import assert from 'node:assert';
import { SentinelMeshManager } from '../../src/sentinel/network/SentinelMeshManager.js';
import { NODE_ROLES, PACKET_TYPES, ALERT_SEVERITY } from '../../src/sentinel/core/constants.js';

describe('Sound Sentinel - Module 3: SentinelMeshManager Unit Tests', () => {
  test('Initializes master and sensor nodes with proper default properties', () => {
    const master = new SentinelMeshManager({
      localNodeId: 'master_01',
      localLabel: 'AD Master Hub',
      role: NODE_ROLES.MASTER
    });

    assert.strictEqual(master.localNodeId, 'master_01');
    assert.strictEqual(master.role, NODE_ROLES.MASTER);
    assert.strictEqual(master.localLabel, 'AD Master Hub');
  });

  test('Creates and accepts compressed SDP pairing offers and answers', async () => {
    const master = new SentinelMeshManager({ localNodeId: 'master_01', role: NODE_ROLES.MASTER });
    const sensor = new SentinelMeshManager({ localNodeId: 'sensor_01', role: NODE_ROLES.SENSOR_PERIMETER });

    // Step 1: Master generates offer
    const offer = await master.createPairingOffer('sensor_01');
    assert.ok(offer.compressedStr);
    assert.strictEqual(typeof offer.compressedStr, 'string');

    // Step 2: Sensor accepts offer & generates answer
    const answer = await sensor.acceptPairingOffer(offer.compressedStr);
    assert.ok(answer.compressedAnswerStr);
    assert.strictEqual(answer.peerId, 'master_01');

    // Step 3: Master accepts answer
    const result = await master.acceptPairingAnswer(answer.compressedAnswerStr);
    assert.strictEqual(result.peerId, 'sensor_01');

    assert.strictEqual(master.peers.has('sensor_01'), true);
    assert.strictEqual(sensor.peers.has('master_01'), true);
  });

  test('Broadcasts acoustic breach alert to connected peers in sub-15ms', () => {
    const master = new SentinelMeshManager({ localNodeId: 'master_hub', role: NODE_ROLES.MASTER });
    const sensor = new SentinelMeshManager({ localNodeId: 'sensor_gate', role: NODE_ROLES.SENSOR_ENTRYWAY });

    // Pair nodes
    master.registerPeer('sensor_gate', { role: NODE_ROLES.SENSOR_ENTRYWAY });
    sensor.registerPeer('master_hub', { role: NODE_ROLES.MASTER });

    let breachReceived = null;
    const startTime = Date.now();

    master.on('wire:send', ({ message }) => {
      // Simulate wire transport to sensor
      const parsed = sensor.receiveFromPeer('master_hub', message);
      if (parsed && parsed.type === PACKET_TYPES.BREACH_ALERT) {
        breachReceived = parsed;
      }
    });

    // Sensor triggers breach
    const breachPacket = master.broadcastBreachAlert({
      peakDb: -12,
      currentDb: -14,
      frequencyBin: 15,
      severity: ALERT_SEVERITY.CRITICAL,
      breachReason: 'Generator Surge'
    });

    const elapsedMs = Date.now() - startTime;

    assert.ok(breachReceived);
    assert.strictEqual(breachReceived.type, PACKET_TYPES.BREACH_ALERT);
    assert.strictEqual(breachReceived.payload.peakDb, -12);
    assert.ok(elapsedMs < 15, `Broadcast time (${elapsedMs}ms) exceeded 15ms target`);
  });

  test('Streams telemetry frames and updates topology snapshot', () => {
    const manager = new SentinelMeshManager({ localNodeId: 'sensor_hvac', role: NODE_ROLES.SENSOR_HVAC });
    manager.start();

    const telemetryPacket = manager.sendTelemetry({
      rmsDb: -42,
      peakDb: -28,
      bands: { sub: -30, low: -40, mid: -50, high: -60 },
      dominantFreq: 60,
      isBreached: false
    });

    assert.strictEqual(telemetryPacket.type, PACKET_TYPES.TELEMETRY);
    assert.strictEqual(telemetryPacket.payload.rmsDb, -42);

    const summary = manager.topology.getMeshSummary();
    assert.strictEqual(summary.totalNodes, 1);
    manager.stop();
  });
});
