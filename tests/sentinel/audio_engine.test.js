import test from 'node:test';
import assert from 'node:assert/strict';
import { AudioEngine } from '../../src/sentinel/dsp/AudioEngine.js';
import { AudioSimulator } from '../../src/sentinel/dsp/AudioSimulator.js';

test('AudioEngine starts and stops in simulated headless mode', async () => {
  const engine = new AudioEngine({ simulated: true });
  let startedEvent = false;
  let stoppedEvent = false;

  engine.on('engine:started', () => { startedEvent = true; });
  engine.on('engine:stopped', () => { stoppedEvent = true; });

  await engine.start();
  assert.equal(engine.isRunning, true);
  assert.equal(startedEvent, true);

  // Wait for a couple of frames
  await new Promise((resolve) => setTimeout(resolve, 50));

  assert.ok(engine.currentDb <= -40); // Baseline ambient noise

  engine.stop();
  assert.equal(engine.isRunning, false);
  assert.equal(stoppedEvent, true);
});

test('AudioEngine detects threshold breaches and hysteresis recovery', async () => {
  const engine = new AudioEngine({
    simulated: true,
    thresholdDb: -30,
    hysteresisDb: 2.0,
    breachHoldMs: 50,
  });

  await engine.start({ autoLoop: false });

  let breachStartCount = 0;
  let breachResolvedCount = 0;

  engine.on('breach:start', () => { breachStartCount++; });
  engine.on('breach:resolved', () => { breachResolvedCount++; });

  const simulator = new AudioSimulator();

  // 1. Inject quiet frame (-55 dB)
  const quietFrame = simulator.generateAmbientFloor(-55);
  engine.processAudioFrame(quietFrame);
  assert.equal(engine.isBreached, false);

  // 2. Inject loud breach frame (-15 dB)
  const loudFrame = simulator.generateTransientSpike({ targetDb: -15, backgroundFloorDb: -50 });
  engine.processAudioFrame(loudFrame);
  assert.equal(engine.isBreached, true);
  assert.equal(engine.breachCount, 1);
  assert.equal(breachStartCount, 1);

  // 3. Inject quiet frame immediately - should stay breached due to breachHoldMs
  engine.processAudioFrame(quietFrame);
  assert.equal(engine.isBreached, true);

  // 4. Wait for breachHoldMs to expire and process another quiet frame
  await new Promise((resolve) => setTimeout(resolve, 70));
  engine.processAudioFrame(quietFrame);
  assert.equal(engine.isBreached, false);
  assert.equal(breachResolvedCount, 1);

  engine.teardown();
});

test('AudioEngine baseline room tone calibration computes statistical floor', async () => {
  const engine = new AudioEngine({ simulated: true });
  await engine.start();

  let startFired = false;
  let progressUpdates = 0;

  engine.on('calibration:start', () => { startFired = true; });
  engine.on('calibration:progress', () => { progressUpdates++; });

  // Run fast 200ms calibration (4 samples at 50ms)
  const result = await engine.calibrateBaseline({
    durationMs: 200,
    sampleIntervalMs: 50,
    offsetDb: 12,
  });

  assert.equal(startFired, true);
  assert.ok(progressUpdates >= 3);
  assert.ok(typeof result.noiseFloorDb === 'number');
  assert.ok(typeof result.recommendedThresholdDb === 'number');
  assert.equal(engine.thresholdDb, result.recommendedThresholdDb);
  assert.equal(engine.isCalibrating, false);

  engine.teardown();
});

test('AudioEngine peak decay physics', async () => {
  const engine = new AudioEngine({
    simulated: true,
    peakDecayMs: 300,
  });

  await engine.start({ autoLoop: false });
  const simulator = new AudioSimulator();

  // Inject peak spike
  const loudFrame = simulator.generateTransientSpike({ targetDb: -10 });
  engine.processAudioFrame(loudFrame);
  const initialPeak = engine.peakDb;
  assert.ok(initialPeak >= -15);

  // Process quiet frame after 150ms delay
  await new Promise((resolve) => setTimeout(resolve, 150));
  const quietFrame = simulator.generateAmbientFloor(-60);
  engine.processAudioFrame(quietFrame);

  // Peak should have decayed downwards
  assert.ok(engine.peakDb <= initialPeak);

  engine.teardown();
});
