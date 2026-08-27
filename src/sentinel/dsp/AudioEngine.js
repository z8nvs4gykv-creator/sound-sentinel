/**
 * Sound Sentinel - Real-Time Audio DSP & FFT Processing Engine
 * Module 2: Audio DSP & FFT Processing Engine
 */

import EventEmitter from 'node:events';
import { SENTINEL_DEFAULTS } from '../core/constants.js';
import { FrequencyAnalyzer } from './FrequencyAnalyzer.js';
import { AudioSimulator } from './AudioSimulator.js';

export class AudioEngine extends EventEmitter {
  constructor({
    fftSize = SENTINEL_DEFAULTS.FFT_SIZE,
    smoothingTimeConstant = SENTINEL_DEFAULTS.SMOOTHING_TIME_CONSTANT,
    thresholdDb = SENTINEL_DEFAULTS.DEFAULT_THRESHOLD_DB,
    hysteresisDb = SENTINEL_DEFAULTS.HYSTERESIS_DB,
    breachHoldMs = SENTINEL_DEFAULTS.BREACH_HOLD_TIME_MS,
    peakDecayMs = SENTINEL_DEFAULTS.PEAK_HOLD_DECAY_MS,
    simulated = false,
  } = {}) {
    super();

    // Configuration
    this.fftSize = fftSize;
    this.smoothingTimeConstant = smoothingTimeConstant;
    this.thresholdDb = thresholdDb;
    this.hysteresisDb = hysteresisDb;
    this.breachHoldMs = breachHoldMs;
    this.peakDecayMs = peakDecayMs;
    this.simulated = simulated;

    // Web Audio State
    this.audioContext = null;
    this.analyser = null;
    this.mediaStream = null;
    this.sourceNode = null;
    this.sampleRate = SENTINEL_DEFAULTS.SAMPLE_RATE;

    // Measurement State
    this.isRunning = false;
    this.currentDb = -100;
    this.peakDb = -100;
    this.peakHoldTimestamp = 0;
    this.isBreached = false;
    this.breachTimestamp = 0;
    this.breachCount = 0;
    this.bands = { sub: -100, low: -100, mid: -100, high: -100 };
    this.dominantBand = 'sub';
    this.dominantFreq = 0;
    this.spectralCentroidHz = 0;

    // Baseline Calibration State
    this.noiseFloorDb = -60;
    this.isCalibrating = false;
    this.calibrationSamples = [];
    this.calibrationTimer = null;

    // Simulator
    this.simulator = new AudioSimulator({ sampleRate: this.sampleRate, fftSize: this.fftSize });
    this.processInterval = null;
    this.rafId = null;
  }

  /**
   * Initialize and start the audio engine
   */
  async start({ stream = null, autoLoop = true } = {}) {
    if (this.isRunning) return;

    try {
      if (!this.simulated && typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext)) {
        // Browser Web Audio API initialization
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        this.audioContext = new AudioContextClass();
        this.sampleRate = this.audioContext.sampleRate;

        // Resume AudioContext if suspended by browser autoplay policy
        if (this.audioContext.state === 'suspended') {
          await this.audioContext.resume();
        }

        if (!stream && navigator.mediaDevices?.getUserMedia) {
          // Request pristine microphone stream without aggressive echo/noise cancellation
          this.mediaStream = await navigator.mediaDevices.getUserMedia({
            audio: {
              echoCancellation: false,
              noiseSuppression: false,
              autoGainControl: false,
            },
            video: false,
          });
        } else if (stream) {
          this.mediaStream = stream;
        }

        if (this.mediaStream) {
          this.sourceNode = this.audioContext.createMediaStreamSource(this.mediaStream);
        } else {
          // Fallback to oscillator if no media stream available
          const osc = this.audioContext.createOscillator();
          const gain = this.audioContext.createGain();
          gain.gain.value = 0.0001; // Silent baseline
          osc.connect(gain);
          this.sourceNode = gain;
          osc.start();
        }

        this.analyser = this.audioContext.createAnalyser();
        this.analyser.fftSize = this.fftSize;
        this.analyser.smoothingTimeConstant = this.smoothingTimeConstant;

        this.sourceNode.connect(this.analyser);
      } else {
        // Simulated / Server / Headless Node mode
        this.simulated = true;
      }

      this.isRunning = true;
      this.emit('engine:started', { simulated: this.simulated, sampleRate: this.sampleRate });

      if (autoLoop) {
        this.startProcessingLoop();
      }
    } catch (err) {
      this.emit('engine:error', { message: `AudioEngine failed to start: ${err.message}`, error: err });
      throw err;
    }
  }

  /**
   * Processing loop (Runs at 60Hz in browser or interval in simulation)
   */
  startProcessingLoop() {
    const processFrame = () => {
      if (!this.isRunning) return;

      const data = this.getFrequencyData();
      this.processAudioFrame(data);

      if (typeof requestAnimationFrame !== 'undefined' && !this.simulated) {
        this.rafId = requestAnimationFrame(processFrame);
      }
    };

    if (typeof requestAnimationFrame !== 'undefined' && !this.simulated) {
      this.rafId = requestAnimationFrame(processFrame);
    } else {
      // 60fps timer (~16ms)
      this.processInterval = setInterval(() => {
        if (!this.isRunning) return;
        const data = this.getFrequencyData();
        this.processAudioFrame(data);
      }, 16);
    }
  }

  /**
   * Retrieve current raw FFT frequency byte data (Uint8Array)
   */
  getFrequencyData() {
    const binCount = this.fftSize / 2;
    const dataArray = new Uint8Array(binCount);

    if (this.analyser) {
      this.analyser.getByteFrequencyData(dataArray);
    } else if (this.simulated) {
      // Default to ambient simulator
      const simData = this.simulator.generateAmbientFloor(this.noiseFloorDb);
      dataArray.set(simData);
    }

    return dataArray;
  }

  /**
   * Process a single audio frame: RMS, dB, bands, peak decay, threshold breach check
   */
  processAudioFrame(frequencyData) {
    const { rms, db } = FrequencyAnalyzer.calculateByteFrequencyRms(frequencyData);
    this.currentDb = db;

    // Multi-band frequency energy decomposition
    const bandAnalysis = FrequencyAnalyzer.extractBands(frequencyData, this.sampleRate, this.fftSize);
    this.bands = bandAnalysis.bands;
    this.dominantBand = bandAnalysis.dominantBand;
    this.dominantFreq = bandAnalysis.dominantFreq;
    this.spectralCentroidHz = bandAnalysis.spectralCentroidHz;

    // Determine max energy between wideband RMS and isolated band energies
    const maxBandDb = Math.max(this.bands.sub, this.bands.low, this.bands.mid, this.bands.high);
    const effectiveDb = Math.max(this.currentDb, maxBandDb);

    const now = Date.now();

    // Peak Hold & Smooth Decay
    if (effectiveDb >= this.peakDb) {
      this.peakDb = effectiveDb;
      this.peakHoldTimestamp = now;
    } else {
      const holdTimeMs = 60;
      const timeSincePeak = now - this.peakHoldTimestamp;
      if (timeSincePeak > holdTimeMs) {
        const decayFraction = Math.min(1.0, (timeSincePeak - holdTimeMs) / Math.max(100, this.peakDecayMs));
        const decayAmount = decayFraction * 20; // Up to 20dB drop over decay window
        this.peakDb = Math.max(effectiveDb, Math.round((this.peakDb - decayAmount) * 10) / 10);
      }
    }

    // Deterministic Breach Evaluation with Hysteresis & Hold Duration
    const isExceeding = effectiveDb > this.thresholdDb;
    const isBelowRelease = effectiveDb < (this.thresholdDb - this.hysteresisDb);

    if (isExceeding) {
      this.breachTimestamp = now;
      if (!this.isBreached) {
        this.isBreached = true;
        this.breachCount += 1;
        this.emit('breach:start', {
          currentDb: this.currentDb,
          peakDb: this.peakDb,
          thresholdDb: this.thresholdDb,
          dominantBand: this.dominantBand,
          dominantFreq: this.dominantFreq,
          bands: this.bands,
          timestamp: now,
        });
      } else {
        this.emit('breach:active', {
          currentDb: this.currentDb,
          peakDb: this.peakDb,
          thresholdDb: this.thresholdDb,
          timestamp: now,
        });
      }
    } else if (this.isBreached && isBelowRelease) {
      // Check if breach hold duration has passed
      if (now - this.breachTimestamp > this.breachHoldMs) {
        this.isBreached = false;
        this.emit('breach:resolved', {
          currentDb: this.currentDb,
          peakDb: this.peakDb,
          thresholdDb: this.thresholdDb,
          durationMs: now - this.breachTimestamp,
          timestamp: now,
        });
      }
    }

    // Emit live frame telemetry
    this.emit('frame', {
      currentDb: this.currentDb,
      peakDb: this.peakDb,
      thresholdDb: this.thresholdDb,
      bands: this.bands,
      dominantBand: this.dominantBand,
      dominantFreq: this.dominantFreq,
      spectralCentroidHz: this.spectralCentroidHz,
      isBreached: this.isBreached,
      rawFrequencyData: frequencyData,
    });
  }

  /**
   * Automated 2-Second Room Tone Baseline Calibration
   * Samples natural background noise and dynamically sets threshold with headroom offset.
   */
  async calibrateBaseline({
    durationMs = SENTINEL_DEFAULTS.CALIBRATION_DURATION_MS,
    sampleIntervalMs = SENTINEL_DEFAULTS.CALIBRATION_SAMPLE_INTERVAL_MS,
    offsetDb = SENTINEL_DEFAULTS.CALIBRATION_OFFSET_DB,
  } = {}) {
    if (!this.isRunning) {
      throw new Error('AudioEngine must be running to calibrate baseline');
    }

    this.isCalibrating = true;
    this.calibrationSamples = [];
    const totalSamples = Math.max(10, Math.floor(durationMs / sampleIntervalMs));
    let sampleIndex = 0;

    this.emit('calibration:start', { durationMs, totalSamples });

    return new Promise((resolve) => {
      this.calibrationTimer = setInterval(() => {
        const data = this.getFrequencyData();
        const { db } = FrequencyAnalyzer.calculateByteFrequencyRms(data);
        this.calibrationSamples.push(db);
        sampleIndex++;

        this.emit('calibration:progress', {
          progress: Math.min(1.0, sampleIndex / totalSamples),
          sample: db,
          samplesCollected: sampleIndex,
          totalSamples,
        });

        if (sampleIndex >= totalSamples) {
          clearInterval(this.calibrationTimer);
          this.calibrationTimer = null;
          this.isCalibrating = false;

          // Statistical calculation
          const validSamples = this.calibrationSamples.filter((s) => Number.isFinite(s) && s > -100);
          const sampleCount = validSamples.length;
          const meanFloor = sampleCount > 0 ? Math.round(validSamples.reduce((a, b) => a + b, 0) / sampleCount) : -70;

          // Standard deviation
          const variance = sampleCount > 0
            ? validSamples.reduce((a, b) => a + Math.pow(b - meanFloor, 2), 0) / sampleCount
            : 0;
          const stdDev = Math.sqrt(variance);

          // 90th percentile peak floor
          const sorted = [...(sampleCount > 0 ? validSamples : [-70])].sort((a, b) => a - b);
          const p90Index = Math.min(sorted.length - 1, Math.floor(sorted.length * 0.9));
          const p90Floor = sorted[p90Index] || meanFloor;

          this.noiseFloorDb = meanFloor;
          // Dynamic adaptive threshold: Floor + Offset + (2 * stdDev)
          const computedThreshold = Math.min(
            SENTINEL_DEFAULTS.MAX_THRESHOLD_DB,
            Math.max(SENTINEL_DEFAULTS.MIN_THRESHOLD_DB, Math.round(p90Floor + offsetDb))
          );
          this.thresholdDb = computedThreshold;

          const result = {
            noiseFloorDb: this.noiseFloorDb,
            stdDev: Math.round(stdDev * 10) / 10,
            p90Floor,
            recommendedThresholdDb: computedThreshold,
            samplesCount: sampleCount,
          };

          this.emit('calibration:complete', result);
          resolve(result);
        }
      }, sampleIntervalMs);
    });
  }

  /**
   * Set custom manual threshold
   */
  setThreshold(db) {
    this.thresholdDb = Math.min(
      SENTINEL_DEFAULTS.MAX_THRESHOLD_DB,
      Math.max(SENTINEL_DEFAULTS.MIN_THRESHOLD_DB, Number(db))
    );
    this.emit('threshold:changed', { thresholdDb: this.thresholdDb });
  }

  /**
   * Reset peak and breach counters
   */
  resetCounters() {
    this.peakDb = this.currentDb;
    this.breachCount = 0;
    this.isBreached = false;
    this.emit('counters:reset');
  }

  /**
   * Stop processing and cleanly release hardware resources
   */
  stop() {
    this.isRunning = false;
    this.isCalibrating = false;

    if (this.calibrationTimer) {
      clearInterval(this.calibrationTimer);
      this.calibrationTimer = null;
    }

    if (this.processInterval) {
      clearInterval(this.processInterval);
      this.processInterval = null;
    }

    if (this.rafId && typeof cancelAnimationFrame !== 'undefined') {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }

    // Release microphone hardware permissions & stop all tracks
    if (this.mediaStream) {
      try {
        const tracks = this.mediaStream.getTracks();
        tracks.forEach((track) => track.stop());
      } catch {
        // Ignore track stop errors
      }
      this.mediaStream = null;
    }

    // Disconnect audio graph nodes
    if (this.sourceNode) {
      try {
        this.sourceNode.disconnect();
      } catch {
        // Ignore disconnect errors
      }
      this.sourceNode = null;
    }

    if (this.analyser) {
      try {
        this.analyser.disconnect();
      } catch {
        // Ignore disconnect errors
      }
      this.analyser = null;
    }

    // Close AudioContext
    if (this.audioContext && this.audioContext.state !== 'closed') {
      try {
        this.audioContext.close();
      } catch {
        // Ignore close errors
      }
      this.audioContext = null;
    }

    this.emit('engine:stopped');
  }

  /**
   * Complete teardown and remove all event listeners
   */
  teardown() {
    this.stop();
    this.removeAllListeners();
  }
}
