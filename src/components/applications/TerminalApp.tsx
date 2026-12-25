import React, { useEffect, useRef, useState } from 'react';
import '@xterm/xterm/css/xterm.css';
import { useEmulator } from '@/features/emulator/useEmulator';
import { EmulatorManager } from '@/features/emulator/EmulatorManager';
import { EmulatorStatus } from '@/features/emulator/types';
import { connectTerminal } from '@/features/emulator/serial/connectTerminal';

interface TerminalNotice {
  message: string;
  canStart: boolean;
}

function getNotice(status: EmulatorStatus, isReady: boolean, error: string | null): TerminalNotice | null {
  switch (status) {
    case 'idle':
    case 'stopped':
      return { message: 'Linux is not running.', canStart: true };
    case 'error':
      return { message: `Linux could not start: ${error ?? 'unknown error'}`, canStart: true };
    case 'capturing':
    case 'saving':
      return { message: 'Saving a snapshot. Linux is paused for a moment.', canStart: false };
    case 'restoring':
      return { message: 'Restoring a snapshot…', canStart: false };
    case 'stopping':
    case 'shutting-down':
      return { message: 'Linux is shutting down…', canStart: false };
    default:
      return isReady ? null : { message: 'Linux is starting. The first start can take a few minutes.', canStart: false };
  }
}

/** A real terminal: keys go to the guest shell on ttyS0, and its bytes are drawn unchanged. */
export const TerminalApp: React.FC = () => {
  const manager = EmulatorManager.getInstance();
  const { status, error, bootWithSnapshotFastResume } = useEmulator();
  const screenRef = useRef<HTMLDivElement>(null);
  const [isReady, setIsReady] = useState<boolean>(manager.getIsShellReady());

  useEffect(() => {
    setIsReady(manager.getIsShellReady());
    return manager.getTerminalPort().onReadyChange(setIsReady);
  }, [manager]);

  useEffect(() => {
    if (!screenRef.current) return;
    return connectTerminal(screenRef.current, manager);
  }, [manager]);

  const notice = getNotice(status, isReady, error);

  return (
    <div className="flex-1 min-h-0 flex flex-col w-full h-full bg-black overflow-hidden">
      {notice && (
        <div role="status" className="shrink-0 flex items-center justify-between gap-3 px-3 py-2 bg-slate-900 border-b border-slate-800 text-xs text-slate-300">
          <span>{notice.message}</span>
          {notice.canStart && (
            <button
              type="button"
              onClick={() => void bootWithSnapshotFastResume()}
              className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-medium cursor-pointer"
            >
              Start Linux
            </button>
          )}
        </div>
      )}
      {/* The padding is outside the measured element: xterm's fit does not subtract it */}
      <div className="flex-1 min-h-0 p-2">
        <div ref={screenRef} data-testid="terminal-screen" className="w-full h-full overflow-hidden select-text" />
      </div>
    </div>
  );
};
