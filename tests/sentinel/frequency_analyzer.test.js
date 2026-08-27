import test from 'node:test';
import assert from 'node:assert/strict';
import { FrequencyAnalyzer } from '../../src/sentinel/dsp/FrequencyAnalyzer.js';
import { AudioSimulator } from '../../src/sentinel/dsp/AudioSimulator.js';

test('FrequencyAnalyzer RMS to dB conversion and edge cases', () => {
  assert.equal(FrequencyAnalyzer.rmsToDb(0), -100);
  assert.equal(FrequencyAnalyzer.rmsToDb(-1), -100);
  assert.equal(FrequencyAnalyzer.rmsToDb(1.0), 0);
  assert.equal(FrequencyAnalyzer.rmsToDb(0.5), -6); // 20 * log10(0.5) ~ -6.02 dB
  assert.equal(FrequencyAnalyzer.rmsToDb(0.1), -20); // 20 * log10(0.1) = -20 dB
});

test('FrequencyAnalyzer bin conversion functions', () => {
  const sampleRate = 44100;
  const fftSize = 1024;

  const bin0 = FrequencyAnalyzer.freqToBin(0, sampleRate, fftSize);
  assert.equal(bin0, 0);

  const bin1k = FrequencyAnalyzer.freqToBin(1000, sampleRate, fftSize);
  const freq1k = FrequencyAnalyzer.binToFreq(bin1k, sampleRate, fftSize);
  assert.ok(Math.abs(freq1k - 1000) < 50); // Within FFT bin resolution (~43Hz)

  const binNyquist = FrequencyAnalyzer.freqToBin(22050, sampleRate, fftSize);
  assert.equal(binNyquist, 511);
});

test('FrequencyAnalyzer extracts multi-band energies and dominant frequencies', () => {
  const simulator = new AudioSimulator({ sampleRate: 44100, fftSize: 1024 });

  // Test 1: 60Hz HVAC Low Rumble Spike
  const hvacSpike = simulator.generateTransientSpike({
    targetDb: -15,
    centerFreqHz: 60,
    bandwidthHz: 20,
    backgroundFloorDb: -60,
  });

  const hvacAnalysis = FrequencyAnalyzer.extractBands(hvacSpike, 44100, 1024);
  assert.equal(hvacAnalysis.dominantBand, 'sub');
  assert.ok(hvacAnalysis.bands.sub > -25);
  assert.ok(hvacAnalysis.bands.sub > hvacAnalysis.bands.high);

  // Test 2: 5000Hz Door Squeak / High Pitch Transient
  const highSpike = simulator.generateTransientSpike({
    targetDb: -12,
    centerFreqHz: 5000,
    bandwidthHz: 500,
    backgroundFloorDb: -60,
  });

  const highAnalysis = FrequencyAnalyzer.extractBands(highSpike, 44100, 1024);
  assert.equal(highAnalysis.dominantBand, 'high');
  assert.ok(highAnalysis.bands.high > -35);
  assert.ok(highAnalysis.bands.high > hvacAnalysis.bands.high);
});

test('FrequencyAnalyzer handles empty and silence arrays safely', () => {
  const empty = new Uint8Array(0);
  const emptyRes = FrequencyAnalyzer.calculateByteFrequencyRms(empty);
  assert.equal(emptyRes.db, -100);

  const silence = new Uint8Array(512);
  const silenceRes = FrequencyAnalyzer.calculateByteFrequencyRms(silence);
  assert.equal(silenceRes.db, -100);

  const emptyFloat = new Float32Array(0);
  const emptyFloatRes = FrequencyAnalyzer.calculateTimeDomainRms(emptyFloat);
  assert.equal(emptyFloatRes.db, -100);
});
