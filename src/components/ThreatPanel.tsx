import { motion } from 'framer-motion';
import { AlertTriangle, Target, Crosshair, Truck } from 'lucide-react';
import { Detection, SoundType } from '@/hooks/useAudioDetection';

interface ThreatPanelProps {
  latestDetection: Detection | null;
}

const getSoundConfig = (type: SoundType) => {
  switch (type) {
    case 'drone':
      return {
        icon: Target,
        label: 'DRONE',
        description: 'Unmanned Aerial Vehicle Detected',
        color: 'text-warning',
        bgColor: 'bg-warning/20',
        borderColor: 'border-warning',
      };
    case 'gunshot':
      return {
        icon: Crosshair,
        label: 'GUNSHOT',
        description: 'Firearm Discharge Detected',
        color: 'text-destructive',
        bgColor: 'bg-destructive/20',
        borderColor: 'border-destructive',
      };
    case 'explosion':
      return {
        icon: AlertTriangle,
        label: 'EXPLOSION',
        description: 'Explosive Detonation Detected',
        color: 'text-destructive',
        bgColor: 'bg-destructive/20',
        borderColor: 'border-destructive',
      };
    case 'heavy_vehicle':
      return {
        icon: Truck,
        label: 'HEAVY VEHICLE',
        description: 'Heavy Vehicle Activity Detected',
        color: 'text-warning',
        bgColor: 'bg-warning/20',
        borderColor: 'border-warning',
      };
    default:
      return {
        icon: Target,
        label: 'UNKNOWN',
        description: 'Unidentified Sound',
        color: 'text-muted-foreground',
        bgColor: 'bg-muted/20',
        borderColor: 'border-muted',
      };
  }
};

const getThreatLevelConfig = (level: Detection['threatLevel']) => {
  switch (level) {
    case 'critical':
      return { label: 'CRITICAL', color: 'text-destructive', bg: 'bg-destructive' };
    case 'high':
      return { label: 'HIGH', color: 'text-tactical-amber', bg: 'bg-tactical-amber' };
    case 'medium':
      return { label: 'MEDIUM', color: 'text-warning', bg: 'bg-warning' };
    case 'low':
      return { label: 'LOW', color: 'text-primary', bg: 'bg-primary' };
    default:
      return { label: 'UNKNOWN', color: 'text-muted', bg: 'bg-muted' };
  }
};

export const ThreatPanel = ({ latestDetection }: ThreatPanelProps) => {
  if (!latestDetection) {
    return (
      <div className="tactical-border bg-card/50 p-6 rounded-lg h-full flex flex-col items-center justify-center">
        <Target className="h-16 w-16 text-muted-foreground/30 mb-4" />
        <p className="font-mono text-sm text-muted-foreground text-center">
          NO ACTIVE THREATS
        </p>
        <p className="font-mono text-xs text-muted-foreground/50 mt-2 text-center">
          Waiting for audio detection...
        </p>
      </div>
    );
  }

  const soundConfig = getSoundConfig(latestDetection.type);
  const threatConfig = getThreatLevelConfig(latestDetection.threatLevel);
  const IconComponent = soundConfig.icon;

  return (
    <motion.div 
      className={`tactical-border ${soundConfig.bgColor} p-6 rounded-lg h-full border ${soundConfig.borderColor}`}
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ 
        opacity: 1, 
        scale: 1,
        boxShadow: latestDetection.threatLevel === 'critical' 
          ? ['0 0 20px hsl(0 85% 50% / 0.3)', '0 0 40px hsl(0 85% 50% / 0.5)', '0 0 20px hsl(0 85% 50% / 0.3)']
          : 'none'
      }}
      transition={{ 
        duration: 0.3,
        boxShadow: { duration: 1, repeat: latestDetection.threatLevel === 'critical' ? Infinity : 0 }
      }}
      key={latestDetection.id}
    >
      <div className="flex items-center justify-between mb-6">
        <h2 className="font-mono text-sm font-semibold text-primary tracking-wider">
          THREAT ANALYSIS
        </h2>
        <motion.div 
          className={`px-3 py-1 rounded ${threatConfig.bg}`}
          animate={{ 
            opacity: latestDetection.threatLevel === 'critical' ? [0.7, 1, 0.7] : 1 
          }}
          transition={{ duration: 0.5, repeat: latestDetection.threatLevel === 'critical' ? Infinity : 0 }}
        >
          <span className="font-mono text-xs font-bold text-primary-foreground">
            {threatConfig.label} THREAT
          </span>
        </motion.div>
      </div>

      <div className="flex flex-col items-center text-center mb-6">
        <motion.div
          animate={{ 
            scale: latestDetection.threatLevel === 'critical' ? [1, 1.1, 1] : 1 
          }}
          transition={{ duration: 0.5, repeat: latestDetection.threatLevel === 'critical' ? Infinity : 0 }}
        >
          <IconComponent className={`h-20 w-20 ${soundConfig.color} mb-4`} />
        </motion.div>
        <h3 className={`font-mono text-3xl font-bold ${soundConfig.color} tracking-wider`}>
          {soundConfig.label}
        </h3>
        <p className="font-mono text-xs text-muted-foreground mt-2">
          {soundConfig.description}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="bg-muted/30 p-4 rounded">
          <p className="font-mono text-xs text-muted-foreground mb-1">DISTANCE</p>
          <p className="font-mono text-2xl font-bold text-primary">
            {latestDetection.distance}
            <span className="text-sm ml-1">m</span>
          </p>
        </div>
        <div className="bg-muted/30 p-4 rounded">
          <p className="font-mono text-xs text-muted-foreground mb-1">CONFIDENCE</p>
          <p className="font-mono text-2xl font-bold text-primary">
            {(latestDetection.confidence * 100).toFixed(0)}
            <span className="text-sm ml-1">%</span>
          </p>
        </div>
      </div>

      <div className="mt-4 bg-muted/30 p-4 rounded">
        <p className="font-mono text-xs text-muted-foreground mb-1">DETECTED AT</p>
        <p className="font-mono text-lg text-primary">
          {latestDetection.timestamp.toLocaleTimeString('en-US', { 
            hour12: false, 
            hour: '2-digit', 
            minute: '2-digit', 
            second: '2-digit' 
          })}
        </p>
      </div>
    </motion.div>
  );
};
