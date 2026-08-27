/**
 * Sound Sentinel - Core Constants & Configuration
 * Architecture: Distributed Onset Acoustic Monitoring Mesh
 */

export const SENTINEL_VERSION = '1.0.0';

/**
 * Node Operating Roles within the Acoustic Mesh
 */
export const NODE_ROLES = Object.freeze({
  MASTER: 'MASTER',                     // AD / Sound Mixer Central Monitoring Hub
  SENSOR_PERIMETER: 'SENSOR_PERIMETER', // General boundary / perimeter guard
  SENSOR_HVAC: 'SENSOR_HVAC',           // Air conditioning / vent monitor
  SENSOR_ENTRYWAY: 'SENSOR_ENTRYWAY',   // Soundstage door / access point
  SENSOR_STAGE_EXT: 'SENSOR_STAGE_EXT', // Exterior soundstage traffic / generator guard
  SENSOR_CUSTOM: 'SENSOR_CUSTOM',       // User-labeled custom location
});

/**
 * Node Connection States
 */
export const CONNECTION_STATES = Object.freeze({
  DISCONNECTED: 'DISCONNECTED',
  CONNECTING: 'CONNECTING',
  OFFER_PENDING: 'OFFER_PENDING',
  ANSWER_PENDING: 'ANSWER_PENDING',
  CONNECTED: 'CONNECTED',
  DEGRADED: 'DEGRADED',
  DROPPED: 'DROPPED',
});

/**
 * Protocol Packet Types
 */
export const PACKET_TYPES = Object.freeze({
  // Signaling & Handshake
  HANDSHAKE_OFFER: 'HANDSHAKE_OFFER',
  HANDSHAKE_ANSWER: 'HANDSHAKE_ANSWER',
  ICE_CANDIDATE: 'ICE_CANDIDATE',
  
  // Mesh Liveness & Telemetry
  HEARTBEAT: 'HEARTBEAT',
  HEARTBEAT_ACK: 'HEARTBEAT_ACK',
  TELEMETRY: 'TELEMETRY',
  
  // Acoustic Breach & Diagnostics
  BREACH_ALERT: 'BREACH_ALERT',
  BREACH_RESOLVED: 'BREACH_RESOLVED',
  
  // Calibration & Configuration Sync
  CALIBRATION_REQUEST: 'CALIBRATION_REQUEST',
  CALIBRATION_STATUS: 'CALIBRATION_STATUS',
  CALIBRATION_RESULT: 'CALIBRATION_RESULT',
  CONFIG_SYNC: 'CONFIG_SYNC',
  
  // Cinema Production State
  TAKE_STATE: 'TAKE_STATE',
});

/**
 * Frequency Band Boundaries (in Hertz)
 */
export const FREQUENCY_BANDS = Object.freeze({
  SUB: { name: 'sub', minHz: 20, maxHz: 80, label: 'Sub-Bass (HVAC / Gen)' },
  LOW: { name: 'low', minHz: 80, maxHz: 300, label: 'Low (Rumble / Footsteps)' },
  MID: { name: 'mid', minHz: 300, maxHz: 3500, label: 'Mid (Dialogue / Movement)' },
  HIGH: { name: 'high', minHz: 3500, maxHz: 20000, label: 'High (Hiss / Door Squeak)' },
});

/**
 * Breach Alert Severities
 */
export const ALERT_SEVERITY = Object.freeze({
  INFO: 'INFO',
  WARNING: 'WARNING',
  CRITICAL: 'CRITICAL',
});

/**
 * Default Acoustic & Network Thresholds
 */
export const SENTINEL_DEFAULTS = Object.freeze({
  // Audio DSP Defaults
  FFT_SIZE: 1024,
  SAMPLE_RATE: 44100,
  SMOOTHING_TIME_CONSTANT: 0.3,
  DEFAULT_THRESHOLD_DB: -30,
  MIN_THRESHOLD_DB: -70,
  MAX_THRESHOLD_DB: -5,
  HYSTERESIS_DB: 2.5,                  // Release threshold margin
  BREACH_HOLD_TIME_MS: 350,            // Minimum time breach visual stays active
  PEAK_HOLD_DECAY_MS: 1500,            // Time for peak hold meter decay
  
  // Room Tone Calibration Defaults
  CALIBRATION_DURATION_MS: 2000,       // 2.0 second room baseline sampling
  CALIBRATION_SAMPLE_INTERVAL_MS: 50,  // 20 samples per second = 40 samples total
  CALIBRATION_OFFSET_DB: 12,           // Auto-threshold headroom above baseline
  
  // Mesh Network Defaults
  HEARTBEAT_INTERVAL_MS: 1000,         // Heartbeat pulse frequency
  HEARTBEAT_TIMEOUT_MS: 3500,          // Time before node marked DEGRADED
  NODE_DROP_TIMEOUT_MS: 7000,          // Time before node marked DROPPED
  MAX_SENSOR_NODES: 8,                 // Max supported perimeter nodes in star mesh
  MAX_AUDIT_LOG_ENTRIES: 500,          // IndexedDB / Memory ring buffer limit
});
