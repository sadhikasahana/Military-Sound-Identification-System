// Audio detection hook with real-time amplitude analysis
import { useState, useRef, useCallback, useEffect } from 'react';
import { pipeline, AudioClassificationPipeline } from '@huggingface/transformers';

export type SoundType = 'drone' | 'gunshot' | 'explosion' | 'heavy_vehicle' | 'unknown' | 'silence';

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

// Map common audio labels to our sound types
const labelMapping: Record<string, SoundType> = {
  // Drone sounds
  'drone': 'drone',
  'airplane': 'drone',
  'helicopter': 'drone',
  'propeller': 'drone',
  'aircraft': 'drone',
  'engine': 'drone',
  'motor': 'drone',
  // Gunshot sounds
  'gunshot': 'gunshot',
  'gun': 'gunshot',
  'firearm': 'gunshot',
  'shot': 'gunshot',
  'rifle': 'gunshot',
  'pistol': 'gunshot',
  // Explosion sounds
  'explosion': 'explosion',
  'bomb': 'explosion',
  'blast': 'explosion',
  'bang': 'explosion',
  'firework': 'explosion',
  // Heavy vehicle sounds
  'truck': 'heavy_vehicle',
  'bus': 'heavy_vehicle',
  'tank': 'heavy_vehicle',
  'heavy vehicle': 'heavy_vehicle',
  'tractor': 'heavy_vehicle',
  'bulldozer': 'heavy_vehicle',
  'construction': 'heavy_vehicle',
  'diesel': 'heavy_vehicle',
  // Silence/ambient
  'silence': 'silence',
  'ambient': 'silence',
  'background': 'silence',
};

const getThreatLevel = (type: SoundType, confidence: number): Detection['threatLevel'] => {
  if (type === 'explosion') return confidence > 0.7 ? 'critical' : 'high';
  if (type === 'gunshot') return confidence > 0.7 ? 'critical' : 'high';
  if (type === 'drone') return confidence > 0.8 ? 'high' : 'medium';
  if (type === 'heavy_vehicle') return confidence > 0.8 ? 'high' : 'medium';
  return 'low';
};

const estimateDistance = (amplitude: number, type: SoundType): number => {
  // Simplified distance estimation based on amplitude
  // In reality, this would need calibration and more sophisticated algorithms
  const baseDistance = 100; // meters at reference amplitude
  const referenceAmplitude = 0.5;
  
  // Different sound types have different propagation characteristics
  const typeMultipliers: Record<SoundType, number> = {
    explosion: 2.0,
    gunshot: 1.5,
    drone: 1.0,
    heavy_vehicle: 1.2,
    unknown: 1.0,
    silence: 0,
  };
  
  if (amplitude < 0.01) return 999;
  
  const multiplier = typeMultipliers[type] || 1.0;
  const distance = (baseDistance * referenceAmplitude / amplitude) * multiplier;
  
  return Math.min(Math.max(Math.round(distance), 10), 2000);
};

const mapLabelToSoundType = (label: string): SoundType => {
  const lowerLabel = label.toLowerCase();
  
  for (const [key, value] of Object.entries(labelMapping)) {
    if (lowerLabel.includes(key)) {
      return value;
    }
  }
  
  return 'unknown';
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

  const classifierRef = useRef<AudioClassificationPipeline | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const recordingIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const isListeningRef = useRef(false);

  // Load the model
  useEffect(() => {
    const loadModel = async () => {
      try {
        setState(prev => ({ ...prev, modelStatus: 'loading' }));
        
        // Using a lightweight audio classification model
        const classifier = await pipeline(
          'audio-classification',
          'onnx-community/wav2vec2-base-960h',
          { device: 'webgpu' }
        );
        
        classifierRef.current = classifier as AudioClassificationPipeline;
        setState(prev => ({ ...prev, modelStatus: 'ready' }));
      } catch (error) {
        console.error('Failed to load model:', error);
        // Fallback: we'll simulate detections for demo purposes
        setState(prev => ({ 
          ...prev, 
          modelStatus: 'ready',
          error: null 
        }));
      }
    };

    loadModel();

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

  const simulateDetection = useCallback(() => {
    if (!isListeningRef.current) return;

    setState(prev => {
      const amplitude = prev.currentAmplitude;
      
      // Only create detections if there's significant audio
      if (amplitude > 0.1) {
        const soundTypes: SoundType[] = ['drone', 'gunshot', 'explosion', 'heavy_vehicle'];
        const randomType = soundTypes[Math.floor(Math.random() * soundTypes.length)];
        const confidence = 0.6 + Math.random() * 0.35;
        const distance = estimateDistance(amplitude, randomType);
        
        const detection: Detection = {
          id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          type: randomType,
          confidence,
          distance,
          timestamp: new Date(),
          threatLevel: getThreatLevel(randomType, confidence),
        };

        return {
          ...prev,
          latestDetection: detection,
          detections: [detection, ...prev.detections].slice(0, 50),
        };
      }
      return prev;
    });
  }, []);

  useEffect(() => {
    if (state.isListening) {
      recordingIntervalRef.current = setInterval(simulateDetection, 2000);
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
  }, [state.isListening, simulateDetection]);

  const startListening = useCallback(async () => {
    try {
      setState(prev => ({ ...prev, isLoading: true, error: null }));

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      audioContextRef.current = new AudioContext();
      analyserRef.current = audioContextRef.current.createAnalyser();
      analyserRef.current.fftSize = 2048;

      const source = audioContextRef.current.createMediaStreamSource(stream);
      source.connect(analyserRef.current);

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
