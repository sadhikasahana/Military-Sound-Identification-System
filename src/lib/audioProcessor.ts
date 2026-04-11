// Audio processing utilities for Mel-Spectrogram generation
import * as tf from '@tensorflow/tfjs';

export interface AudioConfig {
  sampleRate: number;
  nMels: number;
  nFft: number;
  hopLength: number;
  fMin: number;
  fMax: number;
}

export const DEFAULT_AUDIO_CONFIG: AudioConfig = {
  sampleRate: 22050,
  nMels: 128,
  nFft: 2048,
  hopLength: 512,
  fMin: 20,
  fMax: 11025,
};

// Normalization stats from your training data
export const NORMALIZATION_STATS = {
  mean: -57.35743,
  std: 22.001173,
};

export const MODEL_CLASSES = ['drone', 'gunshot', 'jetplane', 'vehicle'];

/**
 * Convert linear frequency scale to mel scale
 */
function linspace(start: number, end: number, num: number): number[] {
  const result: number[] = [];
  const step = (end - start) / (num - 1);
  for (let i = 0; i < num; i++) {
    result.push(start + step * i);
  }
  return result;
}

/**
 * Convert Hz to Mel scale
 */
function hzToMel(hz: number): number {
  return 2595 * Math.log10(1 + hz / 700);
}

/**
 * Convert Mel to Hz
 */
function melToHz(mel: number): number {
  return 700 * (Math.pow(10, mel / 2595) - 1);
}

/**
 * Create mel-frequency filterbank
 */
function createMelFilterbank(
  nMels: number,
  nFft: number,
  sampleRate: number,
  fMin: number = 0,
  fMax?: number
): Float32Array {
  fMax = fMax || sampleRate / 2;

  // Compute mel frequencies
  const melPoints = linspace(
    hzToMel(fMin),
    hzToMel(fMax),
    nMels + 2
  );

  // Convert to Hz
  const hzPoints = melPoints.map(melToHz);

  // Convert to FFT bin indices
  const binPoints = hzPoints.map((hz) => {
    return Math.floor((nFft + 1) * hz / sampleRate);
  });

  // Create triangular filterbank
  const filterbank = new Float32Array(nMels * (nFft / 2 + 1));
  
  for (let i = 0; i < nMels; i++) {
    const leftBin = binPoints[i];
    const centerBin = binPoints[i + 1];
    const rightBin = binPoints[i + 2];

    for (let j = leftBin; j < centerBin; j++) {
      if (centerBin - leftBin !== 0) {
        filterbank[i * (nFft / 2 + 1) + j] =
          (j - leftBin) / (centerBin - leftBin);
      }
    }

    for (let j = centerBin; j < rightBin; j++) {
      if (rightBin - centerBin !== 0) {
        filterbank[i * (nFft / 2 + 1) + j] =
          (rightBin - j) / (rightBin - centerBin);
      }
    }
  }

  return filterbank;
}

/**
 * Perform FFT using simple DFT (or use a library for faster computation)
 * For production, consider using fft.js or similar
 */
function computeFFT(signal: Float32Array, windowSize: number): Complex64Array {
  const fft = tf.signal.fft(tf.complex(signal, tf.zeros(signal.length)));
  return fft.dataSync() as any;
}

/**
 * Compute spectrogram from audio samples
 */
export function computeSpectrogram(
  audioData: Float32Array,
  config: AudioConfig = DEFAULT_AUDIO_CONFIG
): tf.Tensor2D {
  return tf.tidy(() => {
    // Apply Hann window to each frame
    const nFrames = Math.floor(
      (audioData.length - config.nFft) / config.hopLength + 1
    );

    const spectrogramData: number[] = [];

    for (let i = 0; i < nFrames; i++) {
      const start = i * config.hopLength;
      const end = start + config.nFft;

      // Extract frame
      let frame = audioData.slice(start, end);

      // Pad if necessary
      if (frame.length < config.nFft) {
        const padded = new Float32Array(config.nFft);
        padded.set(frame);
        frame = padded;
      }

      // Apply Hann window
      const window = tf
        .linspace(0, 2 * Math.PI, config.nFft)
        .mul(0.5)
        .mul(-1)
        .cos()
        .add(0.5);

      const windowedFrame = tf
        .tensor1d(frame)
        .mul(window)
        .dataSync() as any;

      // Compute FFT
      const complexFrame = tf.complex(
        tf.tensor1d(Array.from(windowedFrame)),
        tf.zeros(config.nFft)
      );
      const fftResult = tf.signal.fft(complexFrame);
      const magnitude = tf.abs(fftResult);
      const power = magnitude.mul(magnitude);

      // Take only positive frequencies
      const posFreqs = power.slice([0], [Math.floor(config.nFft / 2) + 1]);
      const freqData = posFreqs.dataSync();

      for (let j = 0; j < freqData.length; j++) {
        spectrogramData.push(freqData[j]);
      }

      // Cleanup
      window.dispose();
      complexFrame.dispose();
      fftResult.dispose();
      magnitude.dispose();
      power.dispose();
      posFreqs.dispose();
    }

    // Reshape to [nFrames, nFrequencyBins]
    const nFreqBins = Math.floor(config.nFft / 2) + 1;
    const spectrogram = tf.tensor2d(spectrogramData, [nFrames, nFreqBins]);

    return spectrogram;
  });
}

/**
 * Convert spectrogram to Mel-spectrogram
 */
export function spectrogramToMel(
  spectrogram: tf.Tensor2D,
  config: AudioConfig = DEFAULT_AUDIO_CONFIG
): tf.Tensor2D {
  return tf.tidy(() => {
    const filterbank = createMelFilterbank(
      config.nMels,
      config.nFft,
      config.sampleRate,
      config.fMin,
      config.fMax
    );

    // Apply mel filterbank
    const melSpec = spectrogram.matMul(
      tf.tensor2d(filterbank, [config.nFft / 2 + 1, config.nMels])
    );

    // Power to dB scale
    const amin = 1e-10;
    const ref = tf.tensor1d([1.0]);
    const logMelSpec = melSpec
      .add(amin)
      .log()
      .mul(10)
      .sub(10 * Math.log10(Math.max(1.0, amin)));

    return logMelSpec;
  });
}

/**
 * Process raw audio data to model-ready mel-spectrogram
 */
export function processAudioToMelSpectrogram(
  audioData: Float32Array,
  config: AudioConfig = DEFAULT_AUDIO_CONFIG
): tf.Tensor2D {
  return tf.tidy(() => {
    // Resample if necessary
    let processedAudio = audioData;
    if (audioData.length < config.sampleRate * 6) {
      // Pad to 6 seconds
      const padded = new Float32Array(config.sampleRate * 6);
      padded.set(audioData);
      processedAudio = padded;
    }

    // Compute spectrogram
    const spec = computeSpectrogram(processedAudio, config);

    // Convert to mel scale
    const melSpec = spectrogramToMel(spec, config);

    spec.dispose();

    return melSpec;
  });
}

/**
 * Normalize mel-spectrogram using training statistics
 */
export function normalizeMelSpectrogram(
  melSpec: tf.Tensor2D,
  mean: number = NORMALIZATION_STATS.mean,
  std: number = NORMALIZATION_STATS.std
): tf.Tensor2D {
  return tf.tidy(() => {
    return melSpec.sub(mean).div(std);
  });
}

/**
 * Complete preprocessing pipeline: audio -> normalized mel-spectrogram
 */
export function preprocessAudio(
  audioData: Float32Array,
  config: AudioConfig = DEFAULT_AUDIO_CONFIG
): tf.Tensor2D {
  return tf.tidy(() => {
    const melSpec = processAudioToMelSpectrogram(audioData, config);
    const normalized = normalizeMelSpectrogram(melSpec);
    melSpec.dispose();
    return normalized;
  });
}

/**
 * Prepare input tensor for model (add batch dimension if needed)
 */
export function prepareModelInput(
  melSpec: tf.Tensor2D
): tf.Tensor<tf.Rank.R3> {
  return tf.tidy(() => {
    // If shape doesn't match expected [1, time, n_mels], reshape accordingly
    let input = melSpec;

    // Add batch dimension if needed
    if (input.rank === 2) {
      input = input.expandDims(0) as tf.Tensor3D;
    }

    // Add channel dimension if needed (for Conv2D models expecting [batch, height, width, channels])
    if (input.rank === 3) {
      input = input.expandDims(-1) as tf.Tensor<tf.Rank.R3>;
    }

    return input as tf.Tensor<tf.Rank.R3>;
  });
}
