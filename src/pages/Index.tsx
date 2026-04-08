import { motion } from 'framer-motion';
import { TacticalHeader } from '@/components/TacticalHeader';
import { RadarDisplay } from '@/components/RadarDisplay';
import { WaveformDisplay } from '@/components/WaveformDisplay';
import { ThreatPanel } from '@/components/ThreatPanel';
import { DetectionLog } from '@/components/DetectionLog';
import { StatsPanel } from '@/components/StatsPanel';
import { useAudioDetection } from '@/hooks/useAudioDetection';

const Index = () => {
  const {
    isListening,
    isLoading,
    currentAmplitude,
    detections,
    latestDetection,
    modelStatus,
    error,
    startListening,
    stopListening,
    clearDetections,
  } = useAudioDetection();

  return (
    <div className="min-h-screen bg-background tactical-grid">
      <TacticalHeader isListening={isListening} modelStatus={modelStatus} />

      <main className="container mx-auto p-6">
        <motion.div 
          className="grid grid-cols-1 lg:grid-cols-3 gap-6"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          {/* Left Column - Radar & Waveform */}
          <div className="lg:col-span-2 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <RadarDisplay 
                isListening={isListening}
                detections={detections}
                latestDetection={latestDetection}
              />
              <ThreatPanel latestDetection={latestDetection} />
            </div>
            
            <WaveformDisplay
              isListening={isListening}
              isLoading={isLoading}
              amplitude={currentAmplitude}
              onStart={startListening}
              onStop={stopListening}
              error={error}
            />

            <StatsPanel detections={detections} />
          </div>

          {/* Right Column - Detection Log */}
          <div className="lg:col-span-1">
            <div className="sticky top-6">
              <DetectionLog 
                detections={detections}
                onClear={clearDetections}
              />
            </div>
          </div>
        </motion.div>

        {/* Footer */}
        <footer className="mt-12 py-6 border-t border-primary/20">
          <div className="flex items-center justify-between">
            <p className="font-mono text-xs text-muted-foreground">
              ACOUSTIC DEFENSE SYSTEM • MILITARY GRADE • CLASSIFIED
            </p>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-primary animate-pulse" />
                <span className="font-mono text-xs text-muted-foreground">SYSTEM OPERATIONAL</span>
              </div>
            </div>
          </div>
        </footer>
      </main>
    </div>
  );
};

export default Index;
