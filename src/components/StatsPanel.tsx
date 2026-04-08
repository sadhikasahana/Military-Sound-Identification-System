import { motion } from 'framer-motion';
import { Target, Crosshair, AlertTriangle, Truck } from 'lucide-react';
import { Detection, SoundType } from '@/hooks/useAudioDetection';

interface StatsPanelProps {
  detections: Detection[];
}

export const StatsPanel = ({ detections }: StatsPanelProps) => {
  const countByType = (type: SoundType) => 
    detections.filter(d => d.type === type).length;

  const countByThreat = (level: Detection['threatLevel']) =>
    detections.filter(d => d.threatLevel === level).length;

  const stats = [
    { type: 'drone' as SoundType, icon: Target, count: countByType('drone'), color: 'text-warning' },
    { type: 'gunshot' as SoundType, icon: Crosshair, count: countByType('gunshot'), color: 'text-destructive' },
    { type: 'explosion' as SoundType, icon: AlertTriangle, count: countByType('explosion'), color: 'text-destructive' },
    { type: 'heavy_vehicle' as SoundType, icon: Truck, count: countByType('heavy_vehicle'), color: 'text-warning' },
  ];

  const threatStats = [
    { level: 'critical' as const, label: 'CRITICAL', count: countByThreat('critical'), color: 'bg-destructive' },
    { level: 'high' as const, label: 'HIGH', count: countByThreat('high'), color: 'bg-tactical-amber' },
    { level: 'medium' as const, label: 'MEDIUM', count: countByThreat('medium'), color: 'bg-warning' },
    { level: 'low' as const, label: 'LOW', count: countByThreat('low'), color: 'bg-primary' },
  ];

  return (
    <div className="tactical-border bg-card/50 p-6 rounded-lg">
      <h2 className="font-mono text-sm font-semibold text-primary tracking-wider mb-4">
        DETECTION STATISTICS
      </h2>

      {/* Sound type stats */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        {stats.map(({ type, icon: Icon, count, color }) => (
          <motion.div
            key={type}
            className="bg-muted/30 p-4 rounded text-center"
            whileHover={{ scale: 1.02 }}
          >
            <Icon className={`h-6 w-6 ${color} mx-auto mb-2`} />
            <p className="font-mono text-2xl font-bold text-foreground">{count}</p>
            <p className="font-mono text-xs text-muted-foreground uppercase">{type}</p>
          </motion.div>
        ))}
      </div>

      {/* Threat level breakdown */}
      <h3 className="font-mono text-xs text-muted-foreground mb-3">THREAT LEVEL BREAKDOWN</h3>
      <div className="space-y-2">
        {threatStats.map(({ level, label, count, color }) => {
          const percentage = detections.length > 0 ? (count / detections.length) * 100 : 0;
          
          return (
            <div key={level} className="flex items-center gap-3">
              <span className="font-mono text-xs text-muted-foreground w-16">{label}</span>
              <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                <motion.div
                  className={`h-full ${color}`}
                  initial={{ width: 0 }}
                  animate={{ width: `${percentage}%` }}
                  transition={{ duration: 0.5 }}
                />
              </div>
              <span className="font-mono text-xs text-foreground w-8 text-right">{count}</span>
            </div>
          );
        })}
      </div>

      {/* Total */}
      <div className="mt-6 pt-4 border-t border-primary/20">
        <div className="flex items-center justify-between">
          <span className="font-mono text-sm text-muted-foreground">TOTAL DETECTIONS</span>
          <span className="font-mono text-2xl font-bold text-primary">{detections.length}</span>
        </div>
      </div>
    </div>
  );
};
