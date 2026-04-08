import { motion, AnimatePresence } from 'framer-motion';
import { Trash2, AlertTriangle, Target, Crosshair, Truck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Detection, SoundType } from '@/hooks/useAudioDetection';
import { ScrollArea } from '@/components/ui/scroll-area';

interface DetectionLogProps {
  detections: Detection[];
  onClear: () => void;
}

const getIcon = (type: SoundType) => {
  switch (type) {
    case 'drone': return Target;
    case 'gunshot': return Crosshair;
    case 'explosion': return AlertTriangle;
    case 'heavy_vehicle': return Truck;
    default: return Target;
  }
};

const getThreatBadgeClass = (level: Detection['threatLevel']) => {
  switch (level) {
    case 'critical': return 'bg-destructive text-destructive-foreground';
    case 'high': return 'bg-tactical-amber text-primary-foreground';
    case 'medium': return 'bg-warning text-warning-foreground';
    case 'low': return 'bg-primary text-primary-foreground';
    default: return 'bg-muted text-muted-foreground';
  }
};

export const DetectionLog = ({ detections, onClear }: DetectionLogProps) => {
  return (
    <div className="tactical-border bg-card/50 p-6 rounded-lg h-full flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-mono text-sm font-semibold text-primary tracking-wider">
          DETECTION LOG
        </h2>
        <div className="flex items-center gap-4">
          <span className="font-mono text-xs text-muted-foreground">
            {detections.length} ENTRIES
          </span>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClear}
            disabled={detections.length === 0}
            className="font-mono text-xs h-8"
          >
            <Trash2 className="h-3 w-3 mr-1" />
            CLEAR
          </Button>
        </div>
      </div>

      <ScrollArea className="flex-1 -mx-2 px-2">
        <AnimatePresence mode="popLayout">
          {detections.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Target className="h-12 w-12 text-muted-foreground/30 mb-4" />
              <p className="font-mono text-sm text-muted-foreground">
                No detections recorded
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {detections.map((detection, index) => {
                const IconComponent = getIcon(detection.type);
                
                return (
                  <motion.div
                    key={detection.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                    transition={{ delay: index * 0.05 }}
                    className="flex items-center gap-3 p-3 rounded bg-muted/30 hover:bg-muted/50 transition-colors"
                  >
                    <IconComponent className="h-5 w-5 text-primary flex-shrink-0" />
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm font-semibold text-foreground uppercase">
                          {detection.type}
                        </span>
                        <span className={`px-2 py-0.5 rounded text-xs font-mono ${getThreatBadgeClass(detection.threatLevel)}`}>
                          {detection.threatLevel.toUpperCase()}
                        </span>
                      </div>
                      <p className="font-mono text-xs text-muted-foreground">
                        {detection.timestamp.toLocaleTimeString('en-US', { hour12: false })}
                      </p>
                    </div>

                    <div className="text-right flex-shrink-0">
                      <p className="font-mono text-sm font-bold text-primary">
                        {detection.distance}m
                      </p>
                      <p className="font-mono text-xs text-muted-foreground">
                        {(detection.confidence * 100).toFixed(0)}%
                      </p>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </AnimatePresence>
      </ScrollArea>
    </div>
  );
};
