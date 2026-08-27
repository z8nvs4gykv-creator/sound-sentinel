/**
 * Sound Sentinel - End-to-End Node & DSP Verification Script
 * Demonstrates Module 1 & Module 2 in action:
 * - Topology Manager registration
 * - Web Audio / Simulator DSP Engine
 * - 2-Second Room Tone Calibration
 * - Transient Acoustic Breach Detection (HVAC Surge, Speech, Door Squeak)
 * - Protocol Packet serialization & Telemetry dispatch
 */

import {
  AudioEngine,
  AudioSimulator,
  SentinelTopologyManager,
  MeshProtocol,
  createTelemetryPacket,
  createBreachAlertPacket,
  NODE_ROLES,
} from '../src/sentinel/index.js';

async function runDemo() {
  console.log('='.repeat(70));
  console.log(' SOUND SENTINEL - DISTRIBUTED ONSET ACOUSTIC GUARD (MODULE 1 & 2)');
  console.log('='.repeat(70));

  // 1. Initialize Master Topology Manager
  const topology = new SentinelTopologyManager({ localNodeId: 'master_console' });
  
  // Register 3 perimeter nodes
  const hvacNode = topology.registerNode({
    id: 'node_hvac_01',
    label: 'HVAC Unit Soundstage 4',
    role: NODE_ROLES.SENSOR_HVAC,
  });

  const doorNode = topology.registerNode({
    id: 'node_door_02',
    label: 'Soundstage South Entrance',
    role: NODE_ROLES.SENSOR_ENTRYWAY,
  });

  console.log(`\n[TOPOLOGY] Master Console initialized with ${topology.listNodes().length} perimeter sensor nodes:`);
  for (const n of topology.listNodes()) {
    console.log(`  - [${n.role}] ${n.label} (ID: ${n.id}, State: ${n.state})`);
  }

  // 2. Initialize Audio DSP Engine for HVAC Sensor Node
  console.log('\n[DSP] Starting Audio Engine for Node 01 (HVAC Unit)...');
  const audioEngine = new AudioEngine({
    simulated: true,
    thresholdDb: -30,
    hysteresisDb: 2.5,
    breachHoldMs: 100,
  });

  await audioEngine.start({ autoLoop: false });

  // 3. Perform 2-Second Automated Baseline Calibration
  console.log('[CALIBRATION] Initiating automated room tone calibration (2000ms window)...');
  const calResult = await audioEngine.calibrateBaseline({
    durationMs: 400,
    sampleIntervalMs: 50,
    offsetDb: 12,
  });

  console.log(`[CALIBRATION] Baseline Room Floor: ${calResult.noiseFloorDb} dB (StdDev: ${calResult.stdDev} dB)`);
  console.log(`[CALIBRATION] Dynamically Configured Threshold: ${calResult.recommendedThresholdDb} dB`);

  // 4. Simulate Acoustic Intrusions and Dispatch Packets
  const simulator = new AudioSimulator();
  const scenarios = [
    { name: 'Normal Set Baseline', frame: simulator.generateAmbientFloor(-55) },
    { name: 'HVAC 60Hz Compressor Surge', frame: simulator.generateTransientSpike({ targetDb: -16, centerFreqHz: 60, bandwidthHz: 20 }) },
    { name: 'Doorway Metal Hinge Squeak', frame: simulator.generateTransientSpike({ targetDb: -14, centerFreqHz: 5200, bandwidthHz: 400 }) },
  ];

  console.log('\n[ACOUSTIC SIMULATION & BREACH DISPATCH]');
  
  for (const scenario of scenarios) {
    console.log(`\n--- Ingesting Scenario: "${scenario.name}" ---`);
    audioEngine.processAudioFrame(scenario.frame);

    // Create telemetry packet
    const telemetryPacket = createTelemetryPacket({
      sourceNodeId: hvacNode.id,
      rmsDb: audioEngine.currentDb,
      peakDb: audioEngine.peakDb,
      bands: audioEngine.bands,
      dominantFreq: audioEngine.dominantFreq,
      isBreached: audioEngine.isBreached,
      thresholdDb: audioEngine.thresholdDb,
    });

    topology.ingestPacket(telemetryPacket);

    console.log(`  Telemetry -> RMS: ${audioEngine.currentDb} dB | Peak: ${audioEngine.peakDb} dB | Dominant Band: ${audioEngine.dominantBand.toUpperCase()} (~${audioEngine.dominantFreq}Hz)`);
    console.log(`  Frequency Bands -> Sub: ${audioEngine.bands.sub} dB | Low: ${audioEngine.bands.low} dB | Mid: ${audioEngine.bands.mid} dB | High: ${audioEngine.bands.high} dB`);
    console.log(`  Breach Status -> ${audioEngine.isBreached ? '🚨 ACOUSTIC BREACH DETECTED' : '✅ SAFE (Within Threshold)'}`);
  }

  // 5. Mesh Summary Aggregation
  const summary = topology.getMeshSummary();
  console.log('\n' + '='.repeat(70));
  console.log(' MASTER MESH AGGREGATE SUMMARY:');
  console.log(`  - Total Connected Nodes: ${summary.activeNodesCount}`);
  console.log(`  - Peak Intrusion Decibel: ${summary.maxPeakDb} dB`);
  console.log(`  - Global Breach Detected: ${summary.isMeshBreached ? 'YES' : 'NO'}`);
  console.log(`  - Total Incidents Logged: ${summary.totalBreachesCount}`);
  console.log('='.repeat(70));

  audioEngine.teardown();
}

runDemo().catch((err) => {
  console.error('Demo encountered error:', err);
  process.exit(1);
});
