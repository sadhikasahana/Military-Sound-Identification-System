import { motion } from 'framer-motion';
import { Mic, MicOff, Volume2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface WaveformDisplayProps {
  isListening: boolean;
  isLoading: boolean;
  amplitude: number;
  onStart: () => void;
  onStop: () => void;
  error: string | null;
}

export const WaveformDisplay = ({ 
  isListening, 
  isLoading, 
  amplitude, 
  onStart, 
  onStop,
  error 
}: WaveformDisplayProps) => {
  // Generate waveform bars based on amplitude
  const bars = Array.from({ length: 32 }, (_, i) => {
    const baseHeight = isListening ? 20 + amplitude * 80 : 10;
    const variation = Math.sin((Date.now() / 100 + i * 0.5)) * (amplitude * 30);
    return Math.max(5, Math.min(100, baseHeight + variation));
  });

  return (
    <div className="tactical-border bg-card/50 p-6 rounded-lg">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-mono text-sm font-semibold text-primary tracking-wider">
          AUDIO WAVEFORM
        </h2>
        <div className="flex items-center gap-2">
          <Volume2 className="h-4 w-4 text-primary" />
          <div className="w-24 h-2 bg-muted rounded-full overflow-hidden">
            <motion.div 
              className="h-full bg-primary"
              style={{ width: `${amplitude * 100}%` }}
              transition={{ duration: 0.1 }}
            />
          </div>
          <span className="font-mono text-xs text-muted-foreground">
            {(amplitude * 100).toFixed(0)}%
          </span>
        </div>
      </div>

      {/* Waveform visualization */}
      <div className="relative h-32 flex items-center justify-center gap-1 bg-muted/30 rounded overflow-hidden">
        {/* Grid overlay */}
        <div className="absolute inset-0 tactical-grid opacity-30" />
        
        {bars.map((height, i) => (
          <motion.div
            key={i}
            className="w-2 bg-primary rounded-sm"
            animate={{ 
              height: isListening ? height : 10,
              opacity: isListening ? 0.5 + (amplitude * 0.5) : 0.3
            }}
            transition={{ duration: 0.1 }}
          />
        ))}

        {/* Center line */}
        <div className="absolute inset-x-0 top-1/2 h-px bg-primary/20" />

        {/* Not listening overlay */}
        {!isListening && (
          <div className="absolute inset-0 flex items-center justify-center bg-background/50">
            <p className="font-mono text-sm text-muted-foreground">
              AUDIO CAPTURE INACTIVE
            </p>
          </div>
        )}
      </div>

      {/* Error message */}
      {error && (
        <motion.div 
          className="mt-4 p-3 rounded bg-destructive/20 border border-destructive/50"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <p className="font-mono text-xs text-destructive">{error}</p>
        </motion.div>
      )}

      {/* Control button */}
      <div className="mt-6 flex justify-center">
        <Button
          onClick={isListening ? onStop : onStart}
          disabled={isLoading}
          size="lg"
          variant={isListening ? "destructive" : "default"}
          className="font-mono tracking-wider gap-2 px-8"
        >
          {isLoading ? (
            <>
              <motion.div 
                className="h-4 w-4 border-2 border-current border-t-transparent rounded-full"
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
              />
              INITIALIZING...
            </>
          ) : isListening ? (
            <>
              <MicOff className="h-4 w-4" />
              STOP MONITORING
            </>
          ) : (
            <>
              <Mic className="h-4 w-4" />
              START MONITORING
            </>
          )}
        </Button>
      </div>
    </div>
  );
};
