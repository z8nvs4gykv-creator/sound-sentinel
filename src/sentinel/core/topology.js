/**
 * Sound Sentinel - Mesh Network Topology & Node Lifecycle Manager
 * Module 1: System Architecture & Core Topology
 */

import EventEmitter from 'node:events';
import {
  NODE_ROLES,
  CONNECTION_STATES,
  SENTINEL_DEFAULTS,
  PACKET_TYPES,
} from './constants.js';

export class SentinelNode {
  constructor({
    id,
    label = '',
    role = NODE_ROLES.SENSOR_PERIMETER,
    state = CONNECTION_STATES.DISCONNECTED,
  }) {
    this.id = id;
    this.label = label || `Node-${id.slice(0, 4)}`;
    this.role = role;
    this.state = state;
    this.joinedAt = Date.now();
    this.lastSeen = Date.now();
    this.batteryLevel = null;
    this.currentDb = -100;
    this.peakDb = -100;
    this.isBreached = false;
    this.breachCount = 0;
    this.dominantBand = 'sub';
    this.dominantFreq = 0;
    this.bands = { sub: -100, low: -100, mid: -100, high: -100 };
    this.latencyMs = 0;
  }

  updateHeartbeat({ batteryLevel, metrics = {}, latencyMs = 0 }) {
    this.lastSeen = Date.now();
    if (this.state === CONNECTION_STATES.DEGRADED) {
      this.state = CONNECTION_STATES.CONNECTED;
    }
    if (batteryLevel !== undefined) this.batteryLevel = batteryLevel;
    if (metrics.currentDb !== undefined) this.currentDb = metrics.currentDb;
    if (metrics.peakDb !== undefined) this.peakDb = metrics.peakDb;
    if (metrics.breachCount !== undefined) this.breachCount = metrics.breachCount;
    this.latencyMs = latencyMs;
  }

  updateTelemetry({ rmsDb, peakDb, bands, dominantFreq, isBreached }) {
    this.lastSeen = Date.now();
    this.currentDb = rmsDb;
    this.peakDb = Math.max(this.peakDb, peakDb);
    this.bands = bands || this.bands;
    this.dominantFreq = dominantFreq || 0;
    this.isBreached = Boolean(isBreached);
    if (isBreached) {
      this.breachCount += 1;
    }
  }

  toJSON() {
    return {
      id: this.id,
      label: this.label,
      role: this.role,
      state: this.state,
      joinedAt: this.joinedAt,
      lastSeen: this.lastSeen,
      batteryLevel: this.batteryLevel,
      currentDb: this.currentDb,
      peakDb: this.peakDb,
      isBreached: this.isBreached,
      breachCount: this.breachCount,
      dominantFreq: this.dominantFreq,
      bands: this.bands,
      latencyMs: this.latencyMs,
    };
  }
}

export class SentinelTopologyManager extends EventEmitter {
  constructor({
    localNodeId,
    localRole = NODE_ROLES.MASTER,
    heartbeatTimeoutMs = SENTINEL_DEFAULTS.HEARTBEAT_TIMEOUT_MS,
    dropTimeoutMs = SENTINEL_DEFAULTS.NODE_DROP_TIMEOUT_MS,
  } = {}) {
    super();
    this.localNodeId = localNodeId || 'master_node';
    this.localRole = localRole;
    this.heartbeatTimeoutMs = heartbeatTimeoutMs;
    this.dropTimeoutMs = dropTimeoutMs;

    this.nodes = new Map();
    this.watchdogInterval = null;
  }

  /**
   * Register or update a remote peer node
   */
  registerNode({ id, label, role, state = CONNECTION_STATES.CONNECTED }) {
    if (!id) throw new Error('Node ID is required for registration');

    let node = this.nodes.get(id);
    if (!node) {
      node = new SentinelNode({ id, label, role, state });
      this.nodes.set(id, node);
      this.emit('node:joined', node.toJSON());
    } else {
      if (label) node.label = label;
      if (role) node.role = role;
      node.state = state;
      node.lastSeen = Date.now();
      this.emit('node:updated', node.toJSON());
    }
    return node;
  }

  /**
   * Remove a node from topology
   */
  removeNode(nodeId) {
    const node = this.nodes.get(nodeId);
    if (node) {
      this.nodes.delete(nodeId);
      this.emit('node:removed', { id: nodeId, label: node.label });
      return true;
    }
    return false;
  }

  /**
   * Get single node
   */
  getNode(nodeId) {
    return this.nodes.get(nodeId);
  }

  /**
   * List all registered nodes
   */
  listNodes() {
    return Array.from(this.nodes.values()).map((n) => n.toJSON());
  }

  /**
   * Ingest received packet to update topology state
   */
  ingestPacket(packet) {
    if (!packet || !packet.sourceNodeId) return;

    const nodeId = packet.sourceNodeId;
    let node = this.nodes.get(nodeId);

    if (!node && packet.type !== PACKET_TYPES.HANDSHAKE_OFFER) {
      // Auto-register discovered node if not already registered
      node = this.registerNode({
        id: nodeId,
        label: packet.payload?.nodeLabel || `Node-${nodeId.slice(0, 4)}`,
        role: packet.payload?.role || NODE_ROLES.SENSOR_PERIMETER,
        state: CONNECTION_STATES.CONNECTED,
      });
    }

    if (!node) return;

    switch (packet.type) {
      case PACKET_TYPES.HEARTBEAT: {
        node.updateHeartbeat({
          batteryLevel: packet.payload.batteryLevel,
          metrics: packet.payload.metrics,
          latencyMs: packet.timestamp ? Date.now() - packet.timestamp : 0,
        });
        this.emit('node:heartbeat', node.toJSON());
        break;
      }
      case PACKET_TYPES.TELEMETRY: {
        node.updateTelemetry({
          rmsDb: packet.payload.rmsDb,
          peakDb: packet.payload.peakDb,
          bands: packet.payload.bands,
          dominantFreq: packet.payload.dominantFreq,
          isBreached: packet.payload.isBreached,
        });
        this.emit('node:telemetry', node.toJSON());
        break;
      }
      case PACKET_TYPES.BREACH_ALERT: {
        node.isBreached = true;
        node.breachCount += 1;
        node.peakDb = Math.max(node.peakDb, packet.payload.peakDb || -100);
        node.lastSeen = Date.now();
        this.emit('node:breach', { node: node.toJSON(), alert: packet.payload });
        break;
      }
      default:
        break;
    }
  }

  /**
   * Compute whole-mesh aggregated telemetry
   */
  getMeshSummary() {
    const nodesList = Array.from(this.nodes.values());
    const connectedNodes = nodesList.filter((n) => n.state === CONNECTION_STATES.CONNECTED);
    const activeBreaches = connectedNodes.filter((n) => n.isBreached);

    let maxDb = -100;
    let maxPeakDb = -100;
    let totalBreaches = 0;

    for (const node of connectedNodes) {
      if (node.currentDb > maxDb) maxDb = node.currentDb;
      if (node.peakDb > maxPeakDb) maxPeakDb = node.peakDb;
      totalBreaches += node.breachCount;
    }

    return {
      totalNodes: nodesList.length,
      activeNodesCount: connectedNodes.length,
      degradedCount: nodesList.filter((n) => n.state === CONNECTION_STATES.DEGRADED).length,
      isMeshBreached: activeBreaches.length > 0,
      breachedNodeIds: activeBreaches.map((n) => n.id),
      maxLiveDb: maxDb,
      maxPeakDb: maxPeakDb,
      totalBreachesCount: totalBreaches,
      timestamp: Date.now(),
    };
  }

  /**
   * Start watchdog timer to detect stale / degraded / dropped nodes
   */
  startWatchdog(intervalMs = 1000) {
    if (this.watchdogInterval) clearInterval(this.watchdogInterval);

    this.watchdogInterval = setInterval(() => {
      const now = Date.now();
      for (const node of this.nodes.values()) {
        const timeSinceLastSeen = now - node.lastSeen;

        if (timeSinceLastSeen > this.dropTimeoutMs) {
          if (node.state !== CONNECTION_STATES.DROPPED) {
            node.state = CONNECTION_STATES.DROPPED;
            this.emit('node:dropped', node.toJSON());
          }
        } else if (timeSinceLastSeen > this.heartbeatTimeoutMs) {
          if (node.state === CONNECTION_STATES.CONNECTED) {
            node.state = CONNECTION_STATES.DEGRADED;
            this.emit('node:degraded', node.toJSON());
          }
        }
      }
    }, intervalMs);
  }

  /**
   * Stop watchdog timer
   */
  stopWatchdog() {
    if (this.watchdogInterval) {
      clearInterval(this.watchdogInterval);
      this.watchdogInterval = null;
    }
  }

  /**
   * Clear all nodes
   */
  reset() {
    this.stopWatchdog();
    this.nodes.clear();
  }
}
