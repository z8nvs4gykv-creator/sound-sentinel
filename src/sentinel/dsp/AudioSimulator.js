/**
 * Sound Sentinel - Synthetic Audio Generator & Acoustic Test Simulator
 * Module 2: Audio DSP & FFT Processing Engine
 */

export class AudioSimulator {
  constructor({ sampleRate = 44100, fftSize = 1024 } = {}) {
    this.sampleRate = sampleRate;
    this.fftSize = fftSize;
    this.binCount = fftSize / 2;
    this.time = 0;
  }

  /**
   * Generate synthetic room tone baseline (pink/ambient noise at target dB)
   */
  generateAmbientFloor(targetDb = -55) {
    const data = new Uint8Array(this.binCount);
    // Convert target dB to 0-255 scale with minimum dither
    const baseLinear = Math.max(1.2, 255 * Math.pow(10, targetDb / 20));

    for (let i = 0; i < this.binCount; i++) {
      // 1/f pink noise roll-off + random acoustic jitter
      const rollOff = 1.0 / Math.sqrt(Math.max(1, i * 0.15));
      const jitter = (Math.random() - 0.5) * 0.4;
      const val = Math.max(1, Math.min(255, Math.round(baseLinear * rollOff * (1 + jitter))));
      data[i] = val;
    }
    return data;
  }

  /**
   * Generate an acoustic transient burst (e.g. HVAC rumble, door slam, or feedback spike)
   */
  generateTransientSpike({
    targetDb = -18,
    centerFreqHz = 60,
    bandwidthHz = 40,
    backgroundFloorDb = -55,
  }) {
    const data = this.generateAmbientFloor(backgroundFloorDb);
    const nyquist = this.sampleRate / 2;
    const centerBin = Math.floor((centerFreqHz / nyquist) * this.binCount);
    const binBandwidth = Math.max(1, Math.floor((bandwidthHz / nyquist) * this.binCount));

    const peakLinear = 255 * Math.pow(10, targetDb / 20);

    for (let i = 0; i < this.binCount; i++) {
      const dist = Math.abs(i - centerBin);
      if (dist <= binBandwidth * 3) {
        // Gaussian distribution around center frequency
        const gauss = Math.exp(-(dist * dist) / (2 * binBandwidth * binBandwidth));
        const spikeVal = Math.round(peakLinear * gauss);
        data[i] = Math.max(data[i], Math.min(255, spikeVal));
      }
    }
    return data;
  }

  /**
   * Generate Float32Array time-domain PCM samples containing a sine wave + noise
   */
  generatePcmBuffer({
    durationSec = 0.05,
    freqHz = 440,
    amplitudeDb = -20,
    noiseFloorDb = -60,
  }) {
    const numSamples = Math.floor(this.sampleRate * durationSec);
    const buffer = new Float32Array(numSamples);
    const targetAmp = Math.pow(10, amplitudeDb / 20);
    const noiseAmp = Math.pow(10, noiseFloorDb / 20);

    for (let i = 0; i < numSamples; i++) {
      const t = this.time + (i / this.sampleRate);
      const sine = Math.sin(2 * Math.PI * freqHz * t) * targetAmp;
      const noise = (Math.random() * 2 - 1) * noiseAmp;
      buffer[i] = Math.max(-1.0, Math.min(1.0, sine + noise));
    }
    this.time += durationSec;
    return buffer;
  }

  /**
   * Simulates a sequence of acoustic profiles (e.g. Quiet Room -> HVAC On -> Door Slam -> Quiet Room)
   */
  createScenarioSequence() {
    return [
      { name: 'Room Baseline (Quiet)', durationFrames: 20, dataFn: () => this.generateAmbientFloor(-55) },
      { name: 'HVAC Compressor Surge (60Hz Low Rumble)', durationFrames: 30, dataFn: () => this.generateTransientSpike({ targetDb: -22, centerFreqHz: 60, bandwidthHz: 30, backgroundFloorDb: -50 }) },
      { name: 'Crew Footsteps / Tool Drop (Mid Band)', durationFrames: 15, dataFn: () => this.generateTransientSpike({ targetDb: -15, centerFreqHz: 800, bandwidthHz: 200, backgroundFloorDb: -52 }) },
      { name: 'Door Squeak / Metal Transient (High Band)', durationFrames: 25, dataFn: () => this.generateTransientSpike({ targetDb: -18, centerFreqHz: 4500, bandwidthHz: 600, backgroundFloorDb: -55 }) },
      { name: 'Return to Baseline', durationFrames: 20, dataFn: () => this.generateAmbientFloor(-58) },
    ];
  }
}
