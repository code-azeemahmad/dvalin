import React, { useEffect, useRef, useState } from 'react';
import '@xterm/xterm/css/xterm.css';
import { useEmulator } from '@/features/emulator/useEmulator';
import { EmulatorManager } from '@/features/emulator/EmulatorManager';
import { DownloadProgress, EmulatorStatus } from '@/features/emulator/types';
import { PRIMARY_BUTTON } from '@/components/shared/styles';
import { getTheme } from '@/features/desktop/themes';
import { useSettings } from '@/features/settings/useSettings';
import { connectTerminal, getTerminalColors, TerminalConnection } from '@/features/emulator/serial/connectTerminal';

interface TerminalNotice {
  message: string;
  canStart: boolean;
}

function getNotice(status: EmulatorStatus, isReady: boolean): TerminalNotice | null {
  switch (status) {
    case 'idle':
    case 'stopped':
      return { message: 'The system is off.', canStart: true };
    case 'error':
      return { message: 'The system could not start. Check your connection, then start it again.', canStart: true };
    case 'capturing':
    case 'saving':
      return { message: 'Saving your session. The Terminal pauses for a moment.', canStart: false };
    case 'restoring':
      return { message: 'Going back to your session…', canStart: false };
    case 'stopping':
    case 'shutting-down':
      return { message: 'The system is shutting down…', canStart: false };
    default:
      return isReady ? null : { message: 'The system is starting. The first start can take a few minutes.', canStart: false };
  }
}

const toMegabytes = (bytes: number): string => (bytes / 1024 / 1024).toFixed(1);

const DownloadNotice: React.FC<{ progress: DownloadProgress }> = ({ progress: { loaded, total, percent } }) => (
  <div className="shrink-0 px-3 py-2 space-y-1.5 bg-tide-bar border-b border-tide-line text-xs text-tide-ice">
    <span>
      Getting the system ready: {total > 0 ? `${toMegabytes(loaded)} of ${toMegabytes(total)} MB (${percent}%)` : `${toMegabytes(loaded)} MB`}
    </span>
    <div
      role="progressbar"
      aria-label="Getting the system ready"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={total > 0 ? percent : undefined}
      className="h-1.5 rounded-full bg-tide-abyss overflow-hidden"
    >
      <div className="h-full rounded-full bg-accent" style={{ width: `${percent}%` }} />
    </div>
  </div>
);

/** A real terminal: keys go to the guest shell on ttyS0, and its bytes are drawn unchanged. */
export const TerminalApp: React.FC = () => {
  const manager = EmulatorManager.getInstance();
  const { status, progress, bootWithSnapshotFastResume } = useEmulator();
  const screenRef = useRef<HTMLDivElement>(null);
  const connectionRef = useRef<TerminalConnection | null>(null);
  const { palette } = getTheme(useSettings().settings.theme);
  const [isReady, setIsReady] = useState<boolean>(manager.getIsShellReady());

  useEffect(() => {
    setIsReady(manager.getIsShellReady());
    return manager.getTerminalPort().onReadyChange(setIsReady);
  }, [manager]);

  useEffect(() => {
    if (!screenRef.current) return;
    const connection = connectTerminal(screenRef.current, manager);
    connectionRef.current = connection;
    return connection.disconnect;
  }, [manager]);

  useEffect(() => connectionRef.current?.setColors(getTerminalColors(palette)), [palette]);

  const notice = getNotice(status, isReady);

  return (
    <div className="flex-1 min-h-0 flex flex-col w-full h-full bg-tide-abyss overflow-hidden">
      {progress && <DownloadNotice progress={progress} />}
      {notice && !progress && (
        <div role="status" className="shrink-0 flex items-center justify-between gap-3 px-3 py-2 bg-tide-bar border-b border-tide-line text-xs text-tide-ice">
          <span>{notice.message}</span>
          {notice.canStart && (
            <button
              type="button"
              onClick={() => void bootWithSnapshotFastResume()}
              className={PRIMARY_BUTTON}
            >
              Start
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
