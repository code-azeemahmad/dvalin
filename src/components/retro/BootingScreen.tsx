import React, { useState, useEffect, useRef } from 'react';
import { toggleFullscreen } from '@/utils/fullscreen';
import { BerryLogo } from './BerryLogo';

const SHORTEST_BOOT_MS = 2_500;
const TICK_MS = 50;
/** The part of the distance the bar covers per tick, so that it glides over jumps. */
const CATCH_UP = 0.2;

interface BootingScreenProps {
  /** The part of the pictures that is here, from 0 to 1. */
  loaded: number;
  onComplete: () => void;
}

const getStatusText = (progress: number): string => {
  if (progress === 0) return 'Starting Dvalin OS...';
  if (progress < 30) return 'Lighting the lamps...';
  if (progress < 60) return 'Opening the halls...';
  if (progress < 85) return 'Waking the dragon...';
  return progress < 100 ? 'Setting out your desktop...' : 'Ready!';
};

export const BootingScreen: React.FC<BootingScreenProps> = ({ loaded, onComplete }) => {
  const [progress, setProgress] = useState<number>(0);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  useEffect(() => {
    const update = (): void => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', update);
    return () => document.removeEventListener('fullscreenchange', update);
  }, []);

  const loadedRef = useRef<number>(loaded);
  loadedRef.current = loaded;
  useEffect(() => {
    const start = Date.now();
    const interval = setInterval(() => {
      // Never ahead of what has loaded, and never too fast to read the notice
      const goal = Math.floor(100 * Math.min(loadedRef.current, (Date.now() - start) / SHORTEST_BOOT_MS));
      setProgress((shown) => Math.max(shown, Math.min(goal, shown + Math.max(1, Math.ceil((goal - shown) * CATCH_UP)))));
    }, TICK_MS);
    return () => clearInterval(interval);
  }, []);

  // When progress hits 100, transition after a brief pause
  useEffect(() => {
    if (progress >= 100) {
      const timer = setTimeout(() => {
        onComplete();
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [progress, onComplete]);

  // Keyboard shortcut to skip
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
        onComplete();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onComplete]);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-tide-abyss text-white font-mono select-none"
      onClick={() => {
        if (progress > 30) onComplete();
      }}
    >
      <div className="flex flex-col items-center text-center max-w-lg px-6 space-y-6">
        {/* Pixel Berry Logo */}
        <div className="mb-2 transition-transform duration-300 hover:scale-110">
          <BerryLogo size={56} />
        </div>

        {/* System Notice */}
        <div className="space-y-3">
          <div className="text-xs text-tide-mist">
            Before you start
          </div>
          <p className="text-sm font-medium text-tide-ice">
            Dvalin OS has sound. Headphones recommended.
          </p>
          <p className="text-xs text-tide-mist">
            Fullscreen leaves only the desktop.
          </p>
        </div>

        {/* Enter Fullscreen Button */}
        <div className="pt-2">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              void toggleFullscreen();
            }}
            className="px-6 py-2.5 bg-accent text-ink text-xs font-bold rounded-lg border-2 border-black hover:brightness-90 active:translate-y-[3px] active:shadow-none shadow-[0_3px_0_#000] cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tide-glow"
          >
            {isFullscreen ? 'Leave fullscreen' : 'Enter fullscreen'}
          </button>
        </div>

        <p className="text-[11px] text-tide-mist">
          Esc leaves fullscreen whenever you want.
        </p>

        {/* Progress Bar Container */}
        <div className="w-80 pt-4 space-y-2">
          <div className="w-full h-3 bg-tide-deep border border-tide-line rounded-full overflow-hidden p-0.5">
            <div
              role="progressbar"
              aria-label="Starting Dvalin OS"
              aria-valuenow={progress}
              className="h-full rounded-full bg-accent transition-transform duration-150 ease-out"
              style={{ transform: `translateX(${progress - 100}%)` }}
            />
          </div>

          {/* Percentage */}
          <div className="text-xs font-bold text-tide-ice">
            {progress}%
          </div>

          {/* Subtitle status */}
          <div className="text-[11px] text-tide-mist h-4">
            {getStatusText(progress)}
          </div>
        </div>

        {/* Skip hint */}
        <div className="text-[10px] text-tide-mist pt-6">
          Press Enter or click anywhere to skip
        </div>
      </div>
    </div>
  );
};
