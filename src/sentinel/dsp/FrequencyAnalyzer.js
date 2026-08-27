/**
 * Sound Sentinel - Acoustic Spectrum & Frequency Band Analyzer
 * Module 2: Audio DSP & FFT Processing Engine
 */

import { FREQUENCY_BANDS } from '../core/constants.js';

export class FrequencyAnalyzer {
  /**
   * Convert linear amplitude / RMS to decibels full scale (dBFS)
   * Clamped between -100 dB and 0 dB.
   */
  static rmsToDb(rms, reference = 1.0) {
    if (rms <= 0 || Number.isNaN(rms)) return -100;
    const db = 20 * Math.log10(rms / reference);
    return Math.max(-100, Math.min(0, Math.round(db * 10) / 10));
  }

  /**
   * Calculate RMS from byte frequency data (0-255 Uint8Array)
   */
  static calculateByteFrequencyRms(dataArray) {
    if (!dataArray || dataArray.length === 0) return { rms: 0, db: -100 };

    let sumSquares = 0;
    const len = dataArray.length;
    for (let i = 0; i < len; i++) {
      const normalized = dataArray[i] / 255.0;
      sumSquares += normalized * normalized;
    }

    const rms = Math.sqrt(sumSquares / len);
    const db = FrequencyAnalyzer.rmsToDb(rms, 1.0);
    return { rms, db };
  }

  /**
   * Calculate RMS from Float32 time-domain PCM samples (-1.0 to 1.0)
   */
  static calculateTimeDomainRms(floatArray) {
    if (!floatArray || floatArray.length === 0) return { rms: 0, db: -100 };

    let sumSquares = 0;
    const len = floatArray.length;
    for (let i = 0; i < len; i++) {
      sumSquares += floatArray[i] * floatArray[i];
    }

    const rms = Math.sqrt(sumSquares / len);
    const db = FrequencyAnalyzer.rmsToDb(rms, 1.0);
    return { rms, db };
  }

  /**
   * Convert frequency in Hz to FFT bin index
   */
  static freqToBin(freqHz, sampleRate, fftSize) {
    const nyquist = sampleRate / 2;
    const binCount = fftSize / 2;
    const clampedFreq = Math.max(0, Math.min(freqHz, nyquist));
    return Math.min(binCount - 1, Math.floor((clampedFreq / nyquist) * binCount));
  }

  /**
   * Convert FFT bin index to center frequency in Hz
   */
  static binToFreq(binIndex, sampleRate, fftSize) {
    const binCount = fftSize / 2;
    const nyquist = sampleRate / 2;
    return Math.round((binIndex / binCount) * nyquist);
  }

  /**
   * Analyze multi-band frequency energies (Sub, Low, Mid, High)
   * from frequency byte data.
   */
  static extractBands(frequencyData, sampleRate = 44100, fftSize = 1024) {
    const binCount = frequencyData.length;
    const nyquist = sampleRate / 2;
    const results = {
      sub: -100,
      low: -100,
      mid: -100,
      high: -100,
    };

    let dominantBin = 0;
    let maxBinVal = 0;
    let weightedSum = 0;
    let totalMagnitude = 0;

    for (const [key, bandDef] of Object.entries(FREQUENCY_BANDS)) {
      const startBin = Math.max(0, Math.min(binCount - 1, Math.floor((bandDef.minHz / nyquist) * binCount)));
      const endBin = Math.max(startBin + 1, Math.min(binCount, Math.ceil((bandDef.maxHz / nyquist) * binCount)));

      let bandSumSquares = 0;
      const count = endBin - startBin;

      for (let i = startBin; i < endBin; i++) {
        const val = frequencyData[i];
        const norm = val / 255.0;
        bandSumSquares += norm * norm;

        if (val > maxBinVal) {
          maxBinVal = val;
          dominantBin = i;
        }

        weightedSum += i * val;
        totalMagnitude += val;
      }

      const bandRms = Math.sqrt(bandSumSquares / Math.max(1, count));
      results[bandDef.name] = FrequencyAnalyzer.rmsToDb(bandRms);
    }

    const dominantFreq = FrequencyAnalyzer.binToFreq(dominantBin, sampleRate, fftSize);
    
    // Spectral centroid (brightness / center of mass)
    const spectralCentroidBin = totalMagnitude > 0 ? weightedSum / totalMagnitude : 0;
    const spectralCentroidHz = FrequencyAnalyzer.binToFreq(spectralCentroidBin, sampleRate, fftSize);

    // Identify which band has the highest energy
    let dominantBand = 'sub';
    let maxBandDb = -100;
    for (const [name, db] of Object.entries(results)) {
      if (db > maxBandDb) {
        maxBandDb = db;
        dominantBand = name;
      }
    }

    return {
      bands: results,
      dominantBand,
      dominantFreq,
      spectralCentroidHz,
      maxBinVal,
    };
  }
}
