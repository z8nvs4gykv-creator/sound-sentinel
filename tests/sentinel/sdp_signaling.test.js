import test from 'node:test';
import assert from 'node:assert/strict';
import { SDPSignaling, crc32, base64UrlEncode, base64UrlDecode } from '../../src/sentinel/network/SDPSignaling.js';
import { MeshProtocol } from '../../src/sentinel/network/MeshProtocol.js';
import { createHeartbeatPacket, createBreachAlertPacket } from '../../src/sentinel/core/schemas.js';
import { PACKET_TYPES, NODE_ROLES } from '../../src/sentinel/core/constants.js';

test('CRC32 and Base64URL encoding/decoding consistency', () => {
  const original = 'Sound Sentinel WebRTC Payload Test String 12345!@#$%^&*()';
  const encoded = base64UrlEncode(original);
  assert.ok(!encoded.includes('+'));
  assert.ok(!encoded.includes('/'));
  assert.ok(!encoded.includes('='));

  const decoded = base64UrlDecode(encoded);
  assert.equal(decoded, original);

  const checksum1 = crc32(original);
  const checksum2 = crc32(original);
  assert.equal(checksum1, checksum2);
  assert.ok(typeof checksum1 === 'number');
});

test('SDPSignaling compresses and decompresses payloads', () => {
  const sampleOffer = {
    nodeId: 'sensor_stage_01',
    nodeLabel: 'Stage 4 Doorway',
    role: NODE_ROLES.SENSOR_ENTRYWAY,
    type: 'offer',
    sdp: {
      type: 'offer',
      sdp: 'v=0\r\no=- 423984729384 2 IN IP4 127.0.0.1\r\ns=-\r\nt=0 0\r\na=group:BUNDLE 0\r\nm=application 9 UDP/DTLS/SCTP webrtc-datachannel\r\nc=IN IP4 0.0.0.0\r\na=mid:0\r\na=sctp-port:5000\r\n',
    },
    candidates: [
      { candidate: 'candidate:842163049 1 udp 1677729535 192.168.1.50 54321 typ host', sdpMid: '0', sdpMLineIndex: 0 },
    ],
  };

  const compressed = SDPSignaling.compressSignalPayload(sampleOffer);
  assert.ok(compressed.startsWith('SS1:'));

  const decompressed = SDPSignaling.decompressSignalPayload(compressed);
  assert.equal(decompressed.nodeId, sampleOffer.nodeId);
  assert.equal(decompressed.nodeLabel, sampleOffer.nodeLabel);
  assert.equal(decompressed.role, sampleOffer.role);
  assert.equal(decompressed.sdp.sdp, sampleOffer.sdp.sdp);
  assert.equal(decompressed.candidates.length, 1);
});

test('SDPSignaling detects corrupted or tampered payloads', () => {
  const sample = {
    nodeId: 'node_1',
    type: 'offer',
    sdp: { type: 'offer', sdp: 'v=0' },
  };

  const compressed = SDPSignaling.compressSignalPayload(sample);
  // Tamper with the encoded string
  const corrupted = compressed.slice(0, -3) + 'XYZ';

  assert.throws(() => {
    SDPSignaling.decompressSignalPayload(corrupted);
  }, /checksum mismatch|Invalid/);
});

test('MeshProtocol serializes, deserializes and handles packets', () => {
  let sentTarget = null;
  let sentPayload = null;

  const protocol = new MeshProtocol({
    localNodeId: 'master_node',
    onSend: (target, payload) => {
      sentTarget = target;
      sentPayload = payload;
    },
  });

  const heartbeat = createHeartbeatPacket({
    sourceNodeId: 'sensor_1',
    role: NODE_ROLES.SENSOR_PERIMETER,
    nodeLabel: 'Perimeter Alpha',
    batteryLevel: 0.85,
    metrics: { currentDb: -35.0, peakDb: -25.0 },
  });

  let receivedPacket = null;
  protocol.on(`packet:${PACKET_TYPES.HEARTBEAT}`, (pkt) => {
    receivedPacket = pkt;
  });

  const processed = protocol.handleIncoming(JSON.stringify(heartbeat));
  assert.equal(processed.id, heartbeat.id);
  assert.equal(receivedPacket.payload.nodeLabel, 'Perimeter Alpha');

  // Should have automatically sent HEARTBEAT_ACK back to sensor_1
  assert.equal(sentTarget, 'sensor_1');
  const ackObj = JSON.parse(sentPayload);
  assert.equal(ackObj.type, PACKET_TYPES.HEARTBEAT_ACK);
  assert.equal(ackObj.targetNodeId, 'sensor_1');
});
