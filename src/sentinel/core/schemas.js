/**
 * Sound Sentinel - Data Packet Schemas & Strict Validation
 * Module 1: System Architecture & Core Topology
 */

import { PACKET_TYPES, NODE_ROLES, ALERT_SEVERITY, SENTINEL_VERSION } from './constants.js';

/**
 * Generate a random UUID-compatible identifier (safe for both Node and Browser)
 */
export function generateId(prefix = 'pkt') {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  const randomHex = Math.random().toString(16).substring(2, 10);
  const timeHex = Date.now().toString(16);
  return `${prefix}_${timeHex}_${randomHex}`;
}

/**
 * Base Packet Factory
 */
export function createBasePacket(type, sourceNodeId) {
  if (!PACKET_TYPES[type]) {
    throw new Error(`Invalid packet type: ${type}`);
  }
  if (!sourceNodeId || typeof sourceNodeId !== 'string') {
    throw new Error('sourceNodeId is required and must be a string');
  }

  return {
    id: generateId('pkt'),
    version: SENTINEL_VERSION,
    type,
    sourceNodeId,
    timestamp: Date.now(),
  };
}

/**
 * Factory for WebRTC Handshake Offer
 */
export function createHandshakeOfferPacket({ sourceNodeId, nodeLabel, role = NODE_ROLES.SENSOR_PERIMETER, sdp, iceCandidates = [] }) {
  const base = createBasePacket(PACKET_TYPES.HANDSHAKE_OFFER, sourceNodeId);
  return {
    ...base,
    payload: {
      nodeLabel: nodeLabel || `Node-${sourceNodeId.slice(0, 4)}`,
      role,
      sdp,
      iceCandidates,
    },
  };
}

/**
 * Factory for WebRTC Handshake Answer
 */
export function createHandshakeAnswerPacket({ sourceNodeId, targetNodeId, sdp, iceCandidates = [] }) {
  const base = createBasePacket(PACKET_TYPES.HANDSHAKE_ANSWER, sourceNodeId);
  return {
    ...base,
    targetNodeId,
    payload: {
      sdp,
      iceCandidates,
    },
  };
}

/**
 * Factory for ICE Candidate Packet
 */
export function createIceCandidatePacket({ sourceNodeId, targetNodeId, candidate }) {
  const base = createBasePacket(PACKET_TYPES.ICE_CANDIDATE, sourceNodeId);
  return {
    ...base,
    targetNodeId,
    payload: { candidate },
  };
}

/**
 * Factory for Node Heartbeat Packet
 */
export function createHeartbeatPacket({ sourceNodeId, role, nodeLabel, batteryLevel = null, metrics = {} }) {
  const base = createBasePacket(PACKET_TYPES.HEARTBEAT, sourceNodeId);
  return {
    ...base,
    payload: {
      role,
      nodeLabel,
      batteryLevel, // 0.0 to 1.0 or null
      metrics: {
        currentDb: metrics.currentDb ?? -100,
        peakDb: metrics.peakDb ?? -100,
        breachCount: metrics.breachCount ?? 0,
        uptimeMs: metrics.uptimeMs ?? 0,
      },
    },
  };
}

/**
 * Factory for High-Rate Acoustic Telemetry
 */
export function createTelemetryPacket({
  sourceNodeId,
  rmsDb,
  peakDb,
  bands = { sub: -100, low: -100, mid: -100, high: -100 },
  dominantFreq = 0,
  isBreached = false,
  thresholdDb = -30,
}) {
  const base = createBasePacket(PACKET_TYPES.TELEMETRY, sourceNodeId);
  return {
    ...base,
    payload: {
      rmsDb: Math.round(rmsDb * 10) / 10,
      peakDb: Math.round(peakDb * 10) / 10,
      thresholdDb: Math.round(thresholdDb * 10) / 10,
      isBreached: Boolean(isBreached),
      dominantFreq: Math.round(dominantFreq),
      bands: {
        sub: Math.round(bands.sub * 10) / 10,
        low: Math.round(bands.low * 10) / 10,
        mid: Math.round(bands.mid * 10) / 10,
        high: Math.round(bands.high * 10) / 10,
      },
    },
  };
}

/**
 * Factory for Acoustic Breach Alert Packet
 */
export function createBreachAlertPacket({
  alertId = generateId('alt'),
  sourceNodeId,
  nodeLabel = 'Perimeter Sensor',
  peakDb,
  thresholdDb,
  dominantBand = 'mid',
  dominantFreq = 0,
  severity = ALERT_SEVERITY.CRITICAL,
  slate = null, // { scene: 1, take: 1, isRolling: true }
}) {
  const base = createBasePacket(PACKET_TYPES.BREACH_ALERT, sourceNodeId);
  return {
    ...base,
    alertId,
    payload: {
      nodeLabel,
      peakDb: Math.round(peakDb * 10) / 10,
      thresholdDb: Math.round(thresholdDb * 10) / 10,
      dominantBand,
      dominantFreq: Math.round(dominantFreq),
      severity,
      slate,
      description: `Acoustic breach: ${peakDb.toFixed(1)} dB exceeded ${thresholdDb.toFixed(1)} dB threshold (${dominantBand.toUpperCase()} band ~${Math.round(dominantFreq)}Hz)`,
    },
  };
}

/**
 * Factory for Configuration Synchronization Packet
 */
export function createConfigSyncPacket({
  sourceNodeId,
  targetNodeId = null,
  thresholdDb,
  bandFilters = null,
  autoCalibrate = false,
  smoothingTimeConstant = 0.3,
}) {
  const base = createBasePacket(PACKET_TYPES.CONFIG_SYNC, sourceNodeId);
  return {
    ...base,
    targetNodeId,
    payload: {
      thresholdDb,
      bandFilters,
      autoCalibrate,
      smoothingTimeConstant,
    },
  };
}

/**
 * Factory for Slate / Take State Packet
 */
export function createTakeStatePacket({
  sourceNodeId,
  scene = '1',
  take = '1',
  isRolling = false,
  description = '',
}) {
  const base = createBasePacket(PACKET_TYPES.TAKE_STATE, sourceNodeId);
  return {
    ...base,
    payload: {
      scene: String(scene),
      take: String(take),
      isRolling: Boolean(isRolling),
      description,
    },
  };
}

/**
 * Validate incoming packet payload against specification
 */
export function validatePacket(packet) {
  if (!packet || typeof packet !== 'object') {
    return { valid: false, error: 'Packet must be a non-null object' };
  }

  if (!packet.id || typeof packet.id !== 'string') {
    return { valid: false, error: 'Packet missing string "id"' };
  }

  if (!packet.type || !PACKET_TYPES[packet.type]) {
    return { valid: false, error: `Invalid or unrecognized packet "type": ${packet.type}` };
  }

  if (!packet.sourceNodeId || typeof packet.sourceNodeId !== 'string') {
    return { valid: false, error: 'Packet missing string "sourceNodeId"' };
  }

  if (typeof packet.timestamp !== 'number' || Number.isNaN(packet.timestamp)) {
    return { valid: false, error: 'Packet missing valid numeric "timestamp"' };
  }

  if (!packet.payload || typeof packet.payload !== 'object') {
    return { valid: false, error: 'Packet missing "payload" object' };
  }

  // Type-specific payload validations
  switch (packet.type) {
    case PACKET_TYPES.BREACH_ALERT: {
      const p = packet.payload;
      if (typeof p.peakDb !== 'number' || typeof p.thresholdDb !== 'number') {
        return { valid: false, error: 'BREACH_ALERT requires numeric "peakDb" and "thresholdDb"' };
      }
      break;
    }
    case PACKET_TYPES.TELEMETRY: {
      const p = packet.payload;
      if (typeof p.rmsDb !== 'number' || !p.bands || typeof p.bands !== 'object') {
        return { valid: false, error: 'TELEMETRY requires numeric "rmsDb" and "bands" map' };
      }
      break;
    }
    case PACKET_TYPES.TAKE_STATE: {
      const p = packet.payload;
      if (typeof p.isRolling !== 'boolean') {
        return { valid: false, error: 'TAKE_STATE requires boolean "isRolling"' };
      }
      break;
    }
    case PACKET_TYPES.CONFIG_SYNC: {
      const p = packet.payload;
      if (p.thresholdDb !== undefined && typeof p.thresholdDb !== 'number') {
        return { valid: false, error: 'CONFIG_SYNC thresholdDb must be a number if present' };
      }
      break;
    }
  }

  return { valid: true, error: null };
}
