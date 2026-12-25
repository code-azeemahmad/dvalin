import React, { useRef, useEffect, useState } from 'react';
import { EmulatorManager } from '@/features/emulator/EmulatorManager';
import { attachScreen } from '@/features/emulator/screenHost';
import { EmulatorStatus } from '@/features/emulator/types';
import { MousePointer, Maximize2 } from 'lucide-react';

interface EmulatorDisplayProps {
  status: EmulatorStatus;
  width?: number;
  height?: number;
}

export const EmulatorDisplay: React.FC<EmulatorDisplayProps> = ({
  status,
  width = 640,
  height = 400,
}) => {
  const areaRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [fitScale, setFitScale] = useState<number>(1);
  const [isFocused, setIsFocused] = useState<boolean>(false);
  const manager = EmulatorManager.getInstance();

  // Borrow the VM's one screen element while this component is visible
  useEffect(() => {
    if (!containerRef.current) return;
    return attachScreen(containerRef.current);
  }, []);

  // Shrink the guest screen to fit the window; never enlarge it
  useEffect(() => {
    const area = areaRef.current;
    if (!area) return;
    const observer = new ResizeObserver(() => {
      if (area.clientWidth === 0 || area.clientHeight === 0) return;
      setFitScale(Math.min(1, area.clientWidth / width, area.clientHeight / height));
    });
    observer.observe(area);
    return () => observer.disconnect();
  }, [width, height]);

  // Keys reach the guest's screen only while it has focus
  useEffect(() => {
    manager.setKeyboardCapture(isFocused);
    return () => manager.setKeyboardCapture(false);
  }, [manager, isFocused]);

  // Handle escape to release cursor and blur
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsFocused(false);
        if (document.pointerLockElement) {
          document.exitPointerLock();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleContainerClick = () => {
    setIsFocused(true);
    if (containerRef.current) {
      containerRef.current.focus();
    }
    if (status === 'running') {
      manager.lockMouse();
    }
  };

  return (
    <div className="relative flex flex-col items-center justify-center w-full h-full bg-slate-950 p-4 select-none">
      {/* Display frame */}
      <div ref={areaRef} className="flex-1 min-h-0 w-full flex items-center justify-center">
      <div
        className={`relative flex items-center justify-center bg-black rounded-lg shadow-2xl border transition-all duration-200 overflow-hidden ${
          isFocused ? 'border-sky-500 ring-2 ring-sky-500/30' : 'border-slate-800'
        }`}
        style={{ width: `${width * fitScale}px`, height: `${height * fitScale}px` }}
        onClick={handleContainerClick}
        tabIndex={0}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
      >
        {/* The VM's screen element is placed here by attachScreen */}
        <div
          ref={containerRef}
          tabIndex={0}
          className="absolute left-0 top-0 outline-hidden"
          style={{
            width: `${width}px`,
            height: `${height}px`,
            transform: `scale(${fitScale})`,
            transformOrigin: 'top left',
            cursor: status === 'running' ? 'crosshair' : 'default',
          }}
        />

        {/* Hover overlay hint */}
        {status === 'running' && !isFocused && (
          <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-xs flex items-center justify-center cursor-pointer pointer-events-none">
            <div className="bg-slate-900/90 border border-slate-700 px-4 py-2 rounded-md shadow-lg flex items-center space-x-2 text-sky-400 text-sm font-medium">
              <MousePointer className="w-4 h-4 animate-bounce" />
              <span>Click to capture keyboard and mouse</span>
            </div>
          </div>
        )}
      </div>

      </div>

      {/* Helper notes */}
      <div className="mt-3 flex items-center space-x-4 text-xs text-slate-400">
        <span className="flex items-center space-x-1">
          <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
          <span>VGA Display ({width}×{height})</span>
        </span>
        <span>•</span>
        <span>Press <kbd className="px-1.5 py-0.5 bg-slate-800 border border-slate-700 rounded text-slate-300">Esc</kbd> to release cursor</span>
        <span>•</span>
        <button
          onClick={() => manager.goFullscreen()}
          className="text-sky-400 hover:text-sky-300 flex items-center space-x-1 cursor-pointer"
        >
          <Maximize2 className="w-3.5 h-3.5" />
          <span>Fullscreen</span>
        </button>
      </div>
    </div>
  );
};
