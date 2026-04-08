import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Shield, Radio, Wifi } from 'lucide-react';

interface TacticalHeaderProps {
  isListening: boolean;
  modelStatus: 'loading' | 'ready' | 'error';
}

export const TacticalHeader = ({ isListening, modelStatus }: TacticalHeaderProps) => {
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const currentTime = now.toLocaleTimeString('en-US', { hour12: false });
  const currentDate = now.toLocaleDateString('en-US', {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });

  return (
    <header className="tactical-border bg-card/80 backdrop-blur-sm">
      <div className="flex items-center justify-between px-6 py-4">
        <div className="flex items-center gap-4">
          <motion.div
            className="flex items-center gap-3"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
          >
            <Shield className="h-8 w-8 text-primary" />
            <div>
              <h1 className="font-mono text-xl font-bold tracking-wider text-primary">
                ACOUSTIC DEFENSE SYSTEM
              </h1>
              <p className="font-mono text-xs text-muted-foreground tracking-widest">
                SOUND THREAT DETECTION
              </p>
            </div>
          </motion.div>
        </div>

        <div className="flex items-center gap-8">
          {/* System Status */}
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <motion.div
                className={`h-2 w-2 rounded-full ${modelStatus === 'ready' ? 'bg-primary' :
                  modelStatus === 'loading' ? 'bg-warning' : 'bg-destructive'
                  }`}
                animate={{ opacity: modelStatus === 'loading' ? [0.5, 1, 0.5] : 1 }}
                transition={{ duration: 1, repeat: modelStatus === 'loading' ? Infinity : 0 }}
              />
              {/* <span className="font-mono text-xs text-muted-foreground">
                AI: {modelStatus.toUpperCase()}
              </span> */}
            </div>

            {/* <div className="flex items-center gap-2">
              <motion.div
                className={`h-2 w-2 rounded-full ${isListening ? 'bg-primary' : 'bg-muted-foreground'}`}
                animate={{ opacity: isListening ? [0.5, 1, 0.5] : 0.5 }}
                transition={{ duration: 0.5, repeat: isListening ? Infinity : 0 }}
              />
              <Radio className={`h-4 w-4 ${isListening ? 'text-primary' : 'text-muted-foreground'}`} />
              <span className="font-mono text-xs text-muted-foreground">
                {isListening ? 'ACTIVE' : 'STANDBY'}
              </span>
            </div> */}

            <div className="flex items-center gap-2">
              <Wifi className="h-4 w-4 text-primary" />
              <span className="font-mono text-xs text-muted-foreground">ONLINE</span>
            </div>
          </div>

          {/* DateTime */}
          <div className="text-right">
            <p className="font-mono text-lg font-bold text-primary tracking-wider">{currentTime}</p>
            <p className="font-mono text-xs text-muted-foreground">{currentDate.toUpperCase()}</p>
          </div>
        </div>
      </div>

      {/* Scanning line */}
      {isListening && (
        <div className="relative h-0.5 overflow-hidden bg-muted">
          <motion.div
            className="absolute inset-y-0 w-32 bg-gradient-to-r from-transparent via-primary to-transparent"
            animate={{ x: ['-100%', '400%'] }}
            transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
          />
        </div>
      )}
    </header>
  );
};
