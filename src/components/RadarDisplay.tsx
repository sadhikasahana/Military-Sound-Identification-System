import { motion } from 'framer-motion';
import { Detection, SoundType } from '@/hooks/useAudioDetection';

interface RadarDisplayProps {
  isListening: boolean;
  detections: Detection[];
  latestDetection: Detection | null;
}

const getSoundIcon = (type: SoundType) => {
  switch (type) {
    case 'drone': return '🛸';
    case 'gunshot': return '🔫';
    case 'explosion': return '💥';
    case 'heavy_vehicle': return '🚛';
    default: return '❓';
  }
};

const getThreatColor = (threat: Detection['threatLevel']) => {
  switch (threat) {
    case 'critical': return 'bg-destructive';
    case 'high': return 'bg-tactical-amber';
    case 'medium': return 'bg-warning';
    case 'low': return 'bg-primary';
    default: return 'bg-muted';
  }
};

export const RadarDisplay = ({ isListening, detections, latestDetection }: RadarDisplayProps) => {
  // Show last 8 detections on radar
  const recentDetections = detections.slice(0, 8);

  return (
    <div className="tactical-border bg-card/50 p-6 rounded-lg">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-mono text-sm font-semibold text-primary tracking-wider">
          THREAT RADAR
        </h2>
        <span className="font-mono text-xs text-muted-foreground">
          {recentDetections.length} CONTACTS
        </span>
      </div>

      <div className="relative aspect-square max-w-md mx-auto">
        {/* Radar background */}
        <div className="absolute inset-0 rounded-full border border-primary/30 bg-gradient-to-br from-primary/5 to-transparent" />
        
        {/* Radar rings */}
        {[0.25, 0.5, 0.75, 1].map((scale, i) => (
          <div
            key={i}
            className="absolute inset-0 rounded-full border border-primary/20"
            style={{ 
              transform: `scale(${scale})`,
              transformOrigin: 'center'
            }}
          />
        ))}

        {/* Cross lines */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="h-full w-px bg-primary/20" />
        </div>
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="h-px w-full bg-primary/20" />
        </div>

        {/* Radar sweep */}
        {isListening && (
          <motion.div
            className="absolute inset-0"
            animate={{ rotate: 360 }}
            transition={{ duration: 4, repeat: Infinity, ease: 'linear' }}
          >
            <div 
              className="absolute top-1/2 left-1/2 w-1/2 h-0.5 origin-left"
              style={{
                background: 'linear-gradient(90deg, hsl(160 100% 40% / 0.8), transparent)'
              }}
            />
          </motion.div>
        )}

        {/* Detection blips */}
        {recentDetections.map((detection, index) => {
          // Position based on distance and random angle
          const angle = (index * 45 + detection.distance) % 360;
          const radius = Math.min(detection.distance / 2000, 0.9) * 45; // Max 45% from center
          const x = 50 + radius * Math.cos(angle * Math.PI / 180);
          const y = 50 + radius * Math.sin(angle * Math.PI / 180);

          return (
            <motion.div
              key={detection.id}
              className="absolute"
              style={{ 
                left: `${x}%`, 
                top: `${y}%`,
                transform: 'translate(-50%, -50%)'
              }}
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0, opacity: 0 }}
            >
              <motion.div
                className={`relative flex items-center justify-center w-8 h-8 rounded-full ${getThreatColor(detection.threatLevel)}`}
                animate={{ 
                  scale: detection.threatLevel === 'critical' ? [1, 1.2, 1] : 1,
                }}
                transition={{ duration: 0.5, repeat: detection.threatLevel === 'critical' ? Infinity : 0 }}
              >
                <span className="text-sm">{getSoundIcon(detection.type)}</span>
                
                {/* Pulse ring for high threats */}
                {(detection.threatLevel === 'critical' || detection.threatLevel === 'high') && (
                  <motion.div
                    className={`absolute inset-0 rounded-full border-2 ${
                      detection.threatLevel === 'critical' ? 'border-destructive' : 'border-warning'
                    }`}
                    animate={{ scale: [1, 1.5], opacity: [1, 0] }}
                    transition={{ duration: 1, repeat: Infinity }}
                  />
                )}
              </motion.div>
            </motion.div>
          );
        })}

        {/* Center point */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
          <motion.div 
            className="w-3 h-3 rounded-full bg-primary"
            animate={{ opacity: [0.5, 1, 0.5] }}
            transition={{ duration: 1.5, repeat: Infinity }}
          />
        </div>

        {/* Distance labels */}
        <div className="absolute bottom-2 right-2 font-mono text-xs text-primary/50">
          <div>500m</div>
          <div>1000m</div>
          <div>1500m</div>
          <div>2000m</div>
        </div>
      </div>

      {/* Latest detection info */}
      {latestDetection && (
        <motion.div 
          className="mt-4 p-3 rounded bg-muted/50 border border-primary/30"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          key={latestDetection.id}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-2xl">{getSoundIcon(latestDetection.type)}</span>
              <div>
                <p className="font-mono text-sm font-semibold text-primary uppercase">
                  {latestDetection.type} DETECTED
                </p>
                <p className="font-mono text-xs text-muted-foreground">
                  {latestDetection.timestamp.toLocaleTimeString()}
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="font-mono text-lg font-bold text-primary">
                {latestDetection.distance}m
              </p>
              <p className="font-mono text-xs text-muted-foreground">
                {(latestDetection.confidence * 100).toFixed(0)}% CONF
              </p>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
};
