// Audio detection hook with API-based model inference
import { useState, useRef, useCallback, useEffect } from 'react';

export type SoundType = 'drone' | 'gunshot' | 'jetplane' | 'vehicle' | 'unknown' | 'silence';

export interface Detection {
  id: string;
  type: SoundType;
  confidence: number;
  distance: number;
  timestamp: Date;
  threatLevel: 'low' | 'medium' | 'high' | 'critical';
}

interface AudioState {
  isListening: boolean;
  isLoading: boolean;
  currentAmplitude: number;
  detections: Detection[];
  latestDetection: Detection | null;
  modelStatus: 'loading' | 'ready' | 'error';
  error: string | null;
}

// Map model output indices to our sound types
const modelIndexToSoundType: Record<number, SoundType> = {
  0: 'drone',      // drone
  1: 'gunshot',    // gunshot
  2: 'jetplane',   // jetplane
  3: 'vehicle',    // vehicle
};

// API endpoint - adjust based on your deployment
const API_ENDPOINT = import.meta.env.VITE_API_ENDPOINT || 'http://localhost:8000';

const getThreatLevel = (type: SoundType, confidence: number): Detection['threatLevel'] => {
  if (type === 'gunshot') return confidence > 0.7 ? 'critical' : 'high';
  if (type === 'drone') return confidence > 0.8 ? 'high' : 'medium';
  if (type === 'jetplane') return confidence > 0.7 ? 'high' : 'medium';
  if (type === 'vehicle') return confidence > 0.8 ? 'medium' : 'low';
  return 'low';
};

const estimateDistance = (amplitude: number, type: SoundType): number => {
  // Simplified distance estimation based on amplitude
  // In reality, this would need calibration and more sophisticated algorithms
  const baseDistance = 100; // meters at reference amplitude
  const referenceAmplitude = 0.5;
  
  // Different sound types have different propagation characteristics
  const typeMultipliers: Record<SoundType, number> = {
    gunshot: 1.5,
    drone: 1.0,
    jetplane: 2.0,
    vehicle: 1.2,
    unknown: 1.0,
    silence: 0,
  };
  
  if (amplitude < 0.01) return 999;
  
  const multiplier = typeMultipliers[type] || 1.0;
  const distance = (baseDistance * referenceAmplitude / amplitude) * multiplier;
  
  return Math.min(Math.max(Math.round(distance), 10), 2000);
};

const mapModelIndexToSoundType = (classIndex: number, confidence: number): SoundType => {
  // If confidence is very low, return unknown
  if (confidence < 0.3) {
    return 'unknown';
  }
  
  const soundType = modelIndexToSoundType[classIndex];
  return soundType || 'unknown';
};

export const useAudioDetection = () => {
  const [state, setState] = useState<AudioState>({
    isListening: false,
    isLoading: false,
    currentAmplitude: 0,
    detections: [],
    latestDetection: null,
    modelStatus: 'loading',
    error: null,
  });

  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const recordingIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const isListeningRef = useRef(false);
  const audioChunksRef = useRef<Float32Array[]>([]);

  // Check API status on startup
  useEffect(() => {
    const checkAPI = async () => {
      try {
        setState(prev => ({ ...prev, modelStatus: 'loading' }));
        
        const response = await fetch(`${API_ENDPOINT}/health`);
        if (!response.ok) throw new Error('API not available');
        
        const data = await response.json();
        console.log('API is healthy:', data);
        
        setState(prev => ({ ...prev, modelStatus: 'ready' }));
      } catch (error) {
        console.error('Failed to connect to API:', error);
        setState(prev => ({ 
          ...prev, 
          modelStatus: 'error',
          error: `Cannot connect to API at ${API_ENDPOINT}. Make sure the backend is running.`
        }));
      }
    };

    checkAPI();

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      if (recordingIntervalRef.current) {
        clearInterval(recordingIntervalRef.current);
      }
    };
  }, []);

  const analyzeAmplitude = useCallback(() => {
    if (!analyserRef.current || !isListeningRef.current) return;

    const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);
    analyserRef.current.getByteFrequencyData(dataArray);

    const average = dataArray.reduce((a, b) => a + b, 0) / dataArray.length;
    const normalizedAmplitude = average / 255;

    setState(prev => ({ ...prev, currentAmplitude: normalizedAmplitude }));

    if (isListeningRef.current) {
      animationFrameRef.current = requestAnimationFrame(analyzeAmplitude);
    }
  }, []);

  const runInference = useCallback(async () => {
    if (!isListeningRef.current || audioChunksRef.current.length === 0) return;

    try {
      const amplitude = state.currentAmplitude;
      
      // Only run inference if there's significant audio
      if (amplitude < 0.05) return;

      // Combine audio chunks into a single array
      const totalLength = audioChunksRef.current.reduce((sum, chunk) => sum + chunk.length, 0);
      const audioBuffer = new Float32Array(totalLength);
      let offset = 0;
      for (const chunk of audioChunksRef.current) {
        audioBuffer.set(chunk, offset);
        offset += chunk.length;
      }

      // Convert Float32Array to WAV format (simplified)
      const wavBlob = encodeWAV(audioBuffer, 22050);

      // Send to API for prediction
      const formData = new FormData();
      formData.append('file', wavBlob, 'audio.wav');

      const response = await fetch(`${API_ENDPOINT}/predict`, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`API error: ${response.statusText}`);
      }

      const result = await response.json();

      if (result.success && result.top_prediction) {
        const prediction = result.top_prediction;
        const soundType = (prediction.class.toLowerCase()) as SoundType;
        const distance = estimateDistance(amplitude, soundType);

        const detection: Detection = {
          id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          type: soundType,
          confidence: prediction.confidence,
          distance,
          timestamp: new Date(),
          threatLevel: getThreatLevel(soundType, prediction.confidence),
        };

        setState(prev => ({
          ...prev,
          latestDetection: detection,
          detections: [detection, ...prev.detections].slice(0, 50),
        }));
      }

      // Clear audio chunks after processing
      audioChunksRef.current = [];
    } catch (error) {
      console.error('Inference error:', error);
    }
  }, [state.currentAmplitude]);

  // Helper function to encode audio as WAV
  const encodeWAV = (audioBuffer: Float32Array, sampleRate: number): Blob => {
    const WAV_HEADER_SIZE = 44;
    const buffer = new ArrayBuffer(audioBuffer.length * 2 + WAV_HEADER_SIZE);
    const view = new DataView(buffer);
    const channelData = audioBuffer;

    // Helper to write string in little-endian
    const writeString = (offset: number, string: string) => {
      for (let i = 0; i < string.length; i++) {
        view.setUint8(offset + i, string.charCodeAt(i));
      }
    };

    // Write WAV header
    writeString(0, 'RIFF');
    view.setUint32(4, 36 + audioBuffer.length * 2, true);
    writeString(8, 'WAVE');
    writeString(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true); // PCM
    view.setUint16(22, 1, true); // Mono
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeString(36, 'data');
    view.setUint32(40, audioBuffer.length * 2, true);

    // Write audio data
    let offset = WAV_HEADER_SIZE;
    for (let i = 0; i < audioBuffer.length; i++, offset += 2) {
      const sample = Math.max(-1, Math.min(1, audioBuffer[i]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
    }

    return new Blob([buffer], { type: 'audio/wav' });
  };

  useEffect(() => {
    if (state.isListening) {
      recordingIntervalRef.current = setInterval(runInference, 1000);
    } else {
      if (recordingIntervalRef.current) {
        clearInterval(recordingIntervalRef.current);
      }
    }

    return () => {
      if (recordingIntervalRef.current) {
        clearInterval(recordingIntervalRef.current);
      }
    };
  }, [state.isListening, runInference]);

  const startListening = useCallback(async () => {
    try {
      setState(prev => ({ ...prev, isLoading: true, error: null }));

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      audioContextRef.current = new AudioContext();
      analyserRef.current = audioContextRef.current.createAnalyser();
      analyserRef.current.fftSize = 2048;

      const source = audioContextRef.current.createMediaStreamSource(stream);
      
      // Create script processor to capture audio data
      const scriptProcessor = audioContextRef.current.createScriptProcessor(4096, 1, 1);
      scriptProcessorRef.current = scriptProcessor;

      scriptProcessor.onaudioprocess = (event: AudioProcessingEvent) => {
        const audioData = event.inputBuffer.getChannelData(0);
        // Store a copy of the audio chunk
        audioChunksRef.current.push(new Float32Array(audioData));
        
        // Limit stored chunks to avoid excessive memory usage
        if (audioChunksRef.current.length > 100) {
          audioChunksRef.current.shift();
        }
      };

      source.connect(analyserRef.current);
      analyserRef.current.connect(scriptProcessor);
      scriptProcessor.connect(audioContextRef.current.destination);

      isListeningRef.current = true;
      setState(prev => ({ ...prev, isListening: true, isLoading: false }));
      
      animationFrameRef.current = requestAnimationFrame(analyzeAmplitude);
    } catch (error) {
      console.error('Failed to start listening:', error);
      setState(prev => ({
        ...prev,
        isLoading: false,
        error: 'Microphone access denied. Please allow microphone access to use this feature.',
      }));
    }
  }, [analyzeAmplitude]);

  const stopListening = useCallback(() => {
    isListeningRef.current = false;
    
    if (scriptProcessorRef.current) {
      scriptProcessorRef.current.disconnect();
      scriptProcessorRef.current = null;
    }

    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(track => track.stop());
      mediaStreamRef.current = null;
    }

    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }

    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }

    setState(prev => ({
      ...prev,
      isListening: false,
      currentAmplitude: 0,
    }));
  }, []);

  const clearDetections = useCallback(() => {
    setState(prev => ({
      ...prev,
      detections: [],
      latestDetection: null,
    }));
  }, []);

  return {
    ...state,
    startListening,
    stopListening,
    clearDetections,
  };
};
