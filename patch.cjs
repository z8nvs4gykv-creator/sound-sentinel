const fs = require('fs');

const path = 'src/sentinel/network/SentinelMeshManager.js';
let code = fs.readFileSync(path, 'utf8');

code = code.replace(
  /createPairingOffer\(targetNodeId = `sensor_\$\{Math\.random\(\)\.toString\(36\)\.substring\(2, 7\)\}`\) \{[\s\S]*?return \{\n\s*targetNodeId,\n\s*compressedStr,\n\s*payload\n\s*\};\n\s*\}/,
  `async createPairingOffer(targetNodeId = \`sensor_\${Math.random().toString(36).substring(2, 7)}\`) {
    let sdp = { type: 'offer', sdp: \`v=0\\r\\no=- \${Date.now()} 2 IN IP4 127.0.0.1\\r\\ns=SoundSentinel\\r\\nt=0 0\\r\\na=sendrecv\` };
    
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
  }`
);

code = code.replace(
  /acceptPairingOffer\(compressedOfferStr\) \{[\s\S]*?return \{\n\s*peerId,\n\s*compressedAnswerStr,\n\s*answerPayload\n\s*\};\n\s*\}/,
  `async acceptPairingOffer(compressedOfferStr) {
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

    let sdp = { type: 'answer', sdp: \`v=0\\r\\no=- \${Date.now()} 2 IN IP4 127.0.0.1\\r\\ns=SoundSentinelAnswer\\r\\nt=0 0\\r\\na=sendrecv\` };
    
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
  }`
);

code = code.replace(
  /acceptPairingAnswer\(compressedAnswerStr\) \{[\s\S]*?return \{\n\s*peerId,\n\s*peer: this\.peers\.get\(peerId\)\n\s*\};\n\s*\}/,
  `async acceptPairingAnswer(compressedAnswerStr) {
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
  }`
);

fs.writeFileSync(path, code);
