import test from 'node:test';
import assert from 'node:assert/strict';
import {
  NODE_ROLES,
  CONNECTION_STATES,
  PACKET_TYPES,
  FREQUENCY_BANDS,
  ALERT_SEVERITY,
  SENTINEL_DEFAULTS,
} from '../../src/sentinel/core/constants.js';
import {
  createBasePacket,
  createHandshakeOfferPacket,
  createHandshakeAnswerPacket,
  createIceCandidatePacket,
  createHeartbeatPacket,
  createTelemetryPacket,
  createBreachAlertPacket,
  createConfigSyncPacket,
  createTakeStatePacket,
  validatePacket,
} from '../../src/sentinel/core/schemas.js';

test('Sound Sentinel Constants definitions', () => {
  assert.equal(NODE_ROLES.MASTER, 'MASTER');
  assert.equal(NODE_ROLES.SENSOR_PERIMETER, 'SENSOR_PERIMETER');
  assert.equal(CONNECTION_STATES.CONNECTED, 'CONNECTED');
  assert.equal(PACKET_TYPES.BREACH_ALERT, 'BREACH_ALERT');
  assert.equal(ALERT_SEVERITY.CRITICAL, 'CRITICAL');
  assert.ok(FREQUENCY_BANDS.SUB.maxHz <= FREQUENCY_BANDS.LOW.minHz);
  assert.ok(SENTINEL_DEFAULTS.DEFAULT_THRESHOLD_DB === -30);
});

test('Base Packet factory validation', () => {
  const packet = createBasePacket(PACKET_TYPES.HEARTBEAT, 'node_123');
  assert.ok(packet.id.startsWith('pkt_'));
  assert.equal(packet.type, PACKET_TYPES.HEARTBEAT);
  assert.equal(packet.sourceNodeId, 'node_123');
  assert.ok(typeof packet.timestamp === 'number');

  assert.throws(() => createBasePacket('INVALID_TYPE', 'node_123'), /Invalid packet type/);
  assert.throws(() => createBasePacket(PACKET_TYPES.HEARTBEAT, null), /sourceNodeId is required/);
});

test('Telemetry Packet creation and validation', () => {
  const packet = createTelemetryPacket({
    sourceNodeId: 'node_sensor_01',
    rmsDb: -28.4,
    peakDb: -22.1,
    bands: { sub: -35.2, low: -28.4, mid: -40.0, high: -55.0 },
    dominantFreq: 120,
    isBreached: true,
    thresholdDb: -30,
  });

  assert.equal(packet.type, PACKET_TYPES.TELEMETRY);
  assert.equal(packet.payload.rmsDb, -28.4);
  assert.equal(packet.payload.isBreached, true);
  assert.equal(packet.payload.bands.low, -28.4);

  const validation = validatePacket(packet);
  assert.equal(validation.valid, true);
  assert.equal(validation.error, null);
});

test('Breach Alert Packet creation and validation', () => {
  const alertPacket = createBreachAlertPacket({
    sourceNodeId: 'node_hvac_01',
    nodeLabel: 'HVAC Unit Soundstage 4',
    peakDb: -14.2,
    thresholdDb: -30.0,
    dominantBand: 'low',
    dominantFreq: 60,
    severity: ALERT_SEVERITY.CRITICAL,
    slate: { scene: '14A', take: '2', isRolling: true },
  });

  assert.equal(alertPacket.type, PACKET_TYPES.BREACH_ALERT);
  assert.equal(alertPacket.payload.peakDb, -14.2);
  assert.equal(alertPacket.payload.dominantBand, 'low');
  assert.equal(alertPacket.payload.slate.isRolling, true);

  const validation = validatePacket(alertPacket);
  assert.equal(validation.valid, true);
});

test('Handshake, Config, and Slate Packet schemas', () => {
  const offer = createHandshakeOfferPacket({
    sourceNodeId: 'node_master',
    nodeLabel: 'Master AD Console',
    role: NODE_ROLES.MASTER,
    sdp: { type: 'offer', sdp: 'v=0...' },
  });
  assert.equal(validatePacket(offer).valid, true);

  const answer = createHandshakeAnswerPacket({
    sourceNodeId: 'node_p1',
    targetNodeId: 'node_master',
    sdp: { type: 'answer', sdp: 'v=0...' },
  });
  assert.equal(validatePacket(answer).valid, true);

  const ice = createIceCandidatePacket({
    sourceNodeId: 'node_p1',
    targetNodeId: 'node_master',
    candidate: { candidate: 'candidate:1 1 UDP ...' },
  });
  assert.equal(validatePacket(ice).valid, true);

  const configSync = createConfigSyncPacket({
    sourceNodeId: 'node_master',
    thresholdDb: -25,
    autoCalibrate: true,
  });
  assert.equal(validatePacket(configSync).valid, true);

  const takeState = createTakeStatePacket({
    sourceNodeId: 'node_master',
    scene: '12',
    take: '4',
    isRolling: true,
  });
  assert.equal(validatePacket(takeState).valid, true);
});

test('validatePacket catches invalid or corrupted payloads', () => {
  assert.equal(validatePacket(null).valid, false);
  assert.equal(validatePacket({}).valid, false);
  assert.equal(validatePacket({ id: '1', type: 'INVALID', sourceNodeId: 'n1', timestamp: 123, payload: {} }).valid, false);
  assert.equal(validatePacket({ id: '1', type: PACKET_TYPES.BREACH_ALERT, sourceNodeId: 'n1', timestamp: 123, payload: { peakDb: 'not-a-number' } }).valid, false);
});
