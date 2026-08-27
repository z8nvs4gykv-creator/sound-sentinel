/**
 * Sound Sentinel - WebRTC DataChannel & Local P2P Mesh Manager
 * Module 3: Local Peer-to-Peer WebRTC Mesh Network
 */

import EventEmitter from 'node:events';
import {
  NODE_ROLES,
  CONNECTION_STATES,
  PACKET_TYPES,
  SENTINEL_DEFAULTS,
  ALERT_SEVERITY
} from '../core/constants.js';
import {
  createBasePacket,
  createTelemetryPacket,
  createBreachAlertPacket,
  createHeartbeatPacket
} from '../core/schemas.js';
import { MeshProtocol } from './MeshProtocol.js';
import { SDPSignaling } from './SDPSignaling.js';
import { SentinelTopologyManager } from '../core/topology.js';

export class SentinelMeshManager extends EventEmitter {
  constructor({
    localNodeId = `node_${Math.random().toString(36).substring(2, 9)}`,
    localLabel = 'Perimeter Sensor',
    role = NODE_ROLES.SENSOR_PERIMETER,
    maxPeers = SENTINEL_DEFAULTS.MAX_SENSOR_NODES,
    heartbeatIntervalMs = SENTINEL_DEFAULTS.HEARTBEAT_INTERVAL_MS
  } = {}) {
    super();
    this.localNodeId = localNodeId;
    this.localLabel = localLabel;
    this.role = role;
    this.maxPeers = maxPeers;
    this.heartbeatIntervalMs = heartbeatIntervalMs;

    this.peers = new Map(); // peerId -> { dataChannel, peerConnection, state }
    this.topology = new SentinelTopologyManager({
      localNodeId: this.localNodeId,
      localRole: this.role
    });

    this.protocol = new MeshProtocol({
      localNodeId: this.localNodeId,
      onSend: (targetNodeId, serializedPacket) => this._sendToPeer(targetNodeId, serializedPacket)
    });

    this.heartbeatTimer = null;

    // Attach protocol listeners
    this.protocol.on('packet:BREACH_ALERT', (packet, meta) => {
      this.topology.ingestPacket(packet);
      this.emit('breach:alert', { packet, meta });
    });

    this.protocol.on('packet:TELEMETRY', (packet, meta) => {
      this.topology.ingestPacket(packet);
      this.emit('telemetry:update', { packet, meta });
    });

    this.protocol.on('packet:HEARTBEAT', (packet, meta) => {
      this.topology.ingestPacket(packet);
      this.emit('heartbeat', { packet, meta });
    });

    this.protocol.on('packet:HEARTBEAT_ACK', (packet, meta) => {
      this.topology.ingestPacket(packet);
      this.emit('heartbeat:ack', { packet, meta });
    });

    // Forward topology events
    this.topology.on('node:joined', (node) => this.emit('node:joined', node));
    this.topology.on('node:degraded', (node) => this.emit('node:degraded', node));
    this.topology.on('node:dropped', (node) => this.emit('node:dropped', node));
  }

  /**
   * Initialize node as Master Monitoring Hub or Perimeter Sensor
   */
  start() {
    this.topology.startWatchdog();
    this.startHeartbeat();
    this.emit('mesh:ready', {
      localNodeId: this.localNodeId,
      role: this.role,
      label: this.localLabel
    });
  }

  /**
   * Stop mesh manager and clear connections
   */
  stop() {
    this.stopHeartbeat();
    this.topology.stopWatchdog();
    for (const [peerId] of this.peers.entries()) {
      this.disconnectPeer(peerId);
    }
    this.peers.clear();
    this.emit('mesh:stopped');
  }

  /**
   * Generate an SDP signaling offer for pairing a new peer
   */
  async createPairingOffer(targetNodeId = `sensor_${Math.random().toString(36).substring(2, 7)}`) {
    let sdp = { type: 'offer', sdp: `v=0\r\no=- ${Date.now()} 2 IN IP4 127.0.0.1\r\ns=SoundSentinel\r\nt=0 0\r\na=sendrecv` };
    
    if (this.protocol.peerConnectionFactory) {
      sdp = await this.protocol.pairPeer(targetNodeId, { autoCreateChannel: true });
    }

    const payload = {
      type: 'offer',
      sdp,
      nodeId: this.localNodeId,
      targetNodeId,
      role: this.role,
      nodeLabel: this.localLabel
    };

    const compressedStr = SDPSignaling.compressSignalPayload(payload);
    return {
      targetNodeId,
      compressedStr,
      payload
    };
  }

  /**
   * Process incoming pairing offer and create SDP answer
   */
  async acceptPairingOffer(compressedOfferStr) {
    const offerPayload = SDPSignaling.decompressSignalPayload(compressedOfferStr);
    if (!offerPayload || !offerPayload.nodeId) {
      throw new Error('Invalid or corrupted pairing offer');
    }

    const peerId = offerPayload.nodeId;
    this.registerPeer(peerId, {
      role: offerPayload.role,
      label: offerPayload.nodeLabel,
      state: CONNECTION_STATES.CONNECTED
    });

    let sdp = { type: 'answer', sdp: `v=0\r\no=- ${Date.now()} 2 IN IP4 127.0.0.1\r\ns=SoundSentinelAnswer\r\nt=0 0\r\na=sendrecv` };
    
    if (this.protocol.peerConnectionFactory && offerPayload.sdp) {
      sdp = await this.protocol.pairPeer(peerId, { signal: offerPayload.sdp });
    }

    const answerPayload = {
      type: 'answer',
      sdp,
      nodeId: this.localNodeId,
      targetNodeId: peerId,
      role: this.role,
      nodeLabel: this.localLabel
    };

    const compressedAnswerStr = SDPSignaling.compressSignalPayload(answerPayload);
    return {
      peerId,
      compressedAnswerStr,
      answerPayload
    };
  }

  /**
   * Process incoming pairing answer
   */
  async acceptPairingAnswer(compressedAnswerStr) {
    const answerPayload = SDPSignaling.decompressSignalPayload(compressedAnswerStr);
    if (!answerPayload || !answerPayload.nodeId) {
      throw new Error('Invalid or corrupted pairing answer');
    }

    const peerId = answerPayload.nodeId;
    this.registerPeer(peerId, {
      role: answerPayload.role,
      label: answerPayload.nodeLabel,
      state: CONNECTION_STATES.CONNECTED
    });

    if (this.protocol.peerConnectionFactory && answerPayload.sdp) {
      await this.protocol.pairPeer(peerId, { signal: answerPayload.sdp });
    }

    return {
      peerId,
      peer: this.peers.get(peerId)
    };
  }

  /**
   * Register a simulated or WebRTC peer connection
   */
  registerPeer(peerId, { role = NODE_ROLES.SENSOR_PERIMETER, label = '', state = CONNECTION_STATES.CONNECTED, dataChannel = null } = {}) {
    if (this.peers.size >= this.maxPeers) {
      throw new Error(`Max sensor nodes capacity (${this.maxPeers}) reached.`);
    }

    const peerObj = {
      peerId,
      role,
      label: label || `Node-${peerId.slice(0, 4)}`,
      state,
      dataChannel,
      connectedAt: Date.now()
    };

    this.peers.set(peerId, peerObj);
    this.topology.registerNode({
      id: peerId,
      label: peerObj.label,
      role: peerObj.role,
      state: peerObj.state
    });

    this.emit('peer:connected', peerObj);
    return peerObj;
  }

  /**
   * Disconnect a peer connection
   */
  disconnectPeer(peerId) {
    const peer = this.peers.get(peerId);
    if (peer) {
      if (peer.dataChannel && typeof peer.dataChannel.close === 'function') {
        peer.dataChannel.close();
      }
      this.peers.delete(peerId);
      this.topology.removeNode(peerId);
      this.emit('peer:disconnected', { peerId });
    }
  }

  /**
   * Handle incoming raw wire message from peer
   */
  receiveFromPeer(peerId, rawMessage) {
    return this.protocol.handleIncoming(rawMessage, peerId);
  }

  /**
   * Internal send to peer or broadcast
   */
  _sendToPeer(targetNodeId, serializedPacket) {
    if (!targetNodeId) {
      // Broadcast to all peers
      for (const [peerId, peer] of this.peers.entries()) {
        if (peer.dataChannel && typeof peer.dataChannel.send === 'function') {
          peer.dataChannel.send(serializedPacket);
        } else {
          this.emit('wire:send', { targetNodeId: peerId, message: serializedPacket });
        }
      }
    } else {
      const peer = this.peers.get(targetNodeId);
      if (peer && peer.dataChannel && typeof peer.dataChannel.send === 'function') {
        peer.dataChannel.send(serializedPacket);
      } else {
        this.emit('wire:send', { targetNodeId, message: serializedPacket });
      }
    }
  }

  /**
   * Broadcast an acoustic breach alert to all peers in < 15ms
   */
  broadcastBreachAlert({ peakDb, thresholdDb = SENTINEL_DEFAULTS.DEFAULT_THRESHOLD_DB, frequencyBin = 0, dominantBand = 'sub', severity = ALERT_SEVERITY.CRITICAL, breachReason = 'Threshold Exceeded' }) {
    const packet = createBreachAlertPacket({
      sourceNodeId: this.localNodeId,
      nodeLabel: this.localLabel,
      role: this.role,
      peakDb,
      thresholdDb,
      dominantBand,
      dominantFreq: frequencyBin,
      severity,
      breachReason
    });

    this.protocol.sendPacket(null, packet);
    this.topology.ingestPacket(packet);
    return packet;
  }

  /**
   * Send live audio telemetry frame
   */
  sendTelemetry({ rmsDb, peakDb, bands, dominantFreq, isBreached }) {
    const packet = createTelemetryPacket({
      sourceNodeId: this.localNodeId,
      nodeLabel: this.localLabel,
      role: this.role,
      rmsDb,
      peakDb,
      bands,
      dominantFreq,
      isBreached
    });

    this.protocol.sendPacket(null, packet);
    this.topology.ingestPacket(packet);
    return packet;
  }

  /**
   * Start automated heartbeat pulse
   */
  startHeartbeat() {
    if (this.heartbeatTimer) clearInterval(this.heartbeatTimer);
    this.heartbeatTimer = setInterval(() => {
      for (const peerId of this.peers.keys()) {
        const hbPacket = createHeartbeatPacket({
          sourceNodeId: this.localNodeId,
          targetNodeId: peerId,
          batteryLevel: 95,
          metrics: {
            currentDb: -45,
            peakDb: -30,
            breachCount: 0
          }
        });
        this.protocol.sendPacket(peerId, hbPacket);
      }
    }, this.heartbeatIntervalMs);
  }

  /**
   * Stop heartbeat pulse
   */
  stopHeartbeat() {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }
}
