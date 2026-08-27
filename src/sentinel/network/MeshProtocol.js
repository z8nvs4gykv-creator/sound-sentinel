/**
 * Sound Sentinel - Mesh Network Protocol Handler
 * Module 1: System Architecture & Core Topology
 * Module 3: Real WebRTC peer-to-peer mesh synchronization
 */

import EventEmitter from 'node:events';
import { PACKET_TYPES } from '../core/constants.js';
import { validatePacket } from '../core/schemas.js';

export class MeshProtocol extends EventEmitter {
  constructor({
    localNodeId,
    onSend = null,
    peerConnectionFactory = null,
    channelLabel = 'sound-sentinel',
  } = {}) {
    super();
    this.localNodeId = localNodeId || 'node_local';
    this.onSend = typeof onSend === 'function' ? onSend : null;
    this.channelLabel = channelLabel;
    this.peerConnectionFactory = peerConnectionFactory || (typeof globalThis !== 'undefined' ? globalThis.RTCPeerConnection : null);
    this.pingTimestamps = new Map();
    this.peers = new Map();
  }

  _ensurePeer(peerId, options = {}) {
    if (!peerId || typeof peerId !== 'string') {
      throw new Error('peerId is required and must be a string');
    }

    let peer = this.peers.get(peerId);
    if (!peer) {
      const connection = this.peerConnectionFactory ? new this.peerConnectionFactory(options.iceConfig || {}) : null;
      peer = { id: peerId, connection, channel: null, state: 'disconnected', createdAt: Date.now() };
      this.peers.set(peerId, peer);
    }

    if (peer.connection && typeof peer.connection.addEventListener === 'function') {
      peer.connection.addEventListener('connectionstatechange', () => {
        peer.state = peer.connection.connectionState || peer.state;
        this.emit('peer:state', { peerId, state: peer.state });
      });
      peer.connection.addEventListener('icecandidate', (event) => {
        if (event.candidate) {
          this.emit('peer:icecandidate', { peerId, candidate: event.candidate });
        }
      });
      peer.connection.addEventListener('datachannel', (event) => {
        this._bindDataChannel(peerId, event.channel);
      });
      peer.connection.addEventListener('error', (event) => {
        this.emit('peer:error', { peerId, error: event?.error || event || new Error('WebRTC connection error') });
      });
    }

    return peer;
  }

  _bindDataChannel(peerId, channel) {
    if (!channel || !peerId) return null;
    const peer = this.peers.get(peerId);
    if (!peer) return channel;
    peer.channel = channel;
    peer.state = channel.readyState || 'open';

    channel.onopen = () => {
      peer.state = 'connected';
      this.emit('peer:connected', { peerId, channel });
    };

    channel.onclose = () => {
      peer.state = 'closed';
      this.emit('peer:disconnected', { peerId, channel });
    };

    channel.onerror = (event) => {
      this.emit('peer:error', { peerId, error: event?.error || event || new Error('RTCDataChannel error') });
    };

    channel.onmessage = (event) => {
      const raw = typeof event.data === 'string' ? event.data : event.data?.toString?.() ?? '';
      this.handleIncoming(raw, peerId);
    };

    return channel;
  }

  async createPeerConnection(peerId, options = {}) {
    const peer = this._ensurePeer(peerId, options);
    if (!peer.connection) {
      if (!this.peerConnectionFactory) {
        throw new Error('WebRTC RTCPeerConnection is not available in this environment.');
      }
      const config = { iceServers: options.iceServers || [] };
      peer.connection = new this.peerConnectionFactory(config);
      this._ensurePeer(peerId, config);
    }
    return peer.connection;
  }

  async createDataChannel(peerId, options = {}) {
    const connection = await this.createPeerConnection(peerId, options);
    const config = { negotiated: Boolean(options.negotiated), id: options.id, maxRetransmits: options.maxRetransmits };
    const channel = connection.createDataChannel(options.label || this.channelLabel, config);
    this._bindDataChannel(peerId, channel);
    return channel;
  }

  async pairPeer(peerId, options = {}) {
    const { iceServers = [], offerOptions = {}, answerOptions = {}, signal = null, autoCreateChannel = true } = options;
    const connection = await this.createPeerConnection(peerId, { iceServers });

    if (signal && signal.type === 'offer') {
      await connection.setRemoteDescription(signal);
      const answer = await connection.createAnswer(answerOptions);
      await connection.setLocalDescription(answer);
      this.emit('peer:answer', { peerId, answer });
      return answer;
    }

    if (signal && signal.type === 'answer') {
      await connection.setRemoteDescription(signal);
      return signal;
    }

    if (autoCreateChannel) {
      this.createDataChannel(peerId, { label: this.channelLabel });
    }

    const offer = await connection.createOffer(offerOptions);
    await connection.setLocalDescription(offer);
    this.emit('peer:offer', { peerId, offer });
    return offer;
  }

  async setRemoteDescription(peerId, description) {
    const connection = await this.createPeerConnection(peerId);
    await connection.setRemoteDescription(description);
    return connection;
  }

  async addIceCandidate(peerId, candidate) {
    if (!candidate) return false;
    const connection = await this.createPeerConnection(peerId);
    if (!connection || !connection.addIceCandidate) return false;
    try {
      await connection.addIceCandidate(candidate);
      return true;
    } catch (err) {
      this.emit('protocol:error', { error: `Failed to add ICE candidate for ${peerId}: ${err.message}`, peerId, candidate });
      return false;
    }
  }

  closePeer(peerId) {
    const peer = this.peers.get(peerId);
    if (!peer) return false;
    if (peer.channel && typeof peer.channel.close === 'function') {
      peer.channel.close();
    }
    if (peer.connection && typeof peer.connection.close === 'function') {
      peer.connection.close();
    }
    this.peers.delete(peerId);
    this.emit('peer:closed', { peerId });
    return true;
  }

  disconnectAll() {
    for (const peerId of Array.from(this.peers.keys())) {
      this.closePeer(peerId);
    }
    return true;
  }

  connectPeer(peerId, options = {}) {
    return this.pairPeer(peerId, options);
  }

  registerPeer(peerId, options = {}) {
    return this.createPeerConnection(peerId, options);
  }

  startPairing(peerId, options = {}) {
    return this.pairPeer(peerId, options);
  }

  /**
   * Serialize packet to JSON string
   */
  serialize(packet) {
    const validation = validatePacket(packet);
    if (!validation.valid) {
      throw new Error(`Packet validation failed: ${validation.error}`);
    }
    return JSON.stringify(packet);
  }

  /**
   * Parse and validate incoming wire string or object
   */
  deserialize(raw) {
    try {
      const packet = typeof raw === 'string' ? JSON.parse(raw) : raw;
      const validation = validatePacket(packet);
      if (!validation.valid) {
        this.emit('protocol:error', { error: validation.error, raw });
        return null;
      }
      return packet;
    } catch (err) {
      this.emit('protocol:error', { error: `JSON parse error: ${err.message}`, raw });
      return null;
    }
  }

  /**
   * Process incoming packet from wire
   */
  handleIncoming(rawMessage, peerId = null) {
    const packet = this.deserialize(rawMessage);
    if (!packet) return null;

    if (packet.targetNodeId && packet.targetNodeId !== this.localNodeId) {
      this.emit('packet:forward', { packet, peerId });
      return packet;
    }

    let measuredLatencyMs = 0;
    if (packet.type === PACKET_TYPES.HEARTBEAT_ACK) {
      const pingTime = this.pingTimestamps.get(packet.sourceNodeId);
      if (pingTime) {
        measuredLatencyMs = Date.now() - pingTime;
        this.pingTimestamps.delete(packet.sourceNodeId);
      }
    }

    this.emit('packet', packet);
    this.emit(`packet:${packet.type}`, packet, { peerId, latencyMs: measuredLatencyMs });

    if (packet.type === PACKET_TYPES.HEARTBEAT && this.onSend) {
      const ackPacket = {
        id: `ack_${packet.id}`,
        version: packet.version,
        type: PACKET_TYPES.HEARTBEAT_ACK,
        sourceNodeId: this.localNodeId,
        targetNodeId: packet.sourceNodeId,
        timestamp: Date.now(),
        payload: {
          originalTimestamp: packet.timestamp,
        },
      };
      this.sendPacket(packet.sourceNodeId, ackPacket);
    }

    return packet;
  }

  /**
   * Send a packet to a target peer or broadcast
   */
  sendPacket(targetNodeId, packet) {
    if (!packet || !packet.type) {
      throw new Error('Packet must include a valid "type"');
    }

    if (packet.type === PACKET_TYPES.HEARTBEAT && targetNodeId) {
      this.pingTimestamps.set(targetNodeId, Date.now());
    }

    const payloadStr = this.serialize(packet);
    const peer = this.peers.get(targetNodeId);
    const channel = peer?.channel;

    if (channel && channel.readyState === 'open') {
      try {
        channel.send(payloadStr);
      } catch (err) {
        this.emit('protocol:error', { error: `RTCDataChannel send failed for ${targetNodeId}: ${err.message}`, targetNodeId, packet });
      }
    } else if (typeof this.onSend === 'function') {
      this.onSend(targetNodeId, payloadStr);
    }

    this.emit('packet:sent', { targetNodeId, packet });
    return payloadStr;
  }
}
