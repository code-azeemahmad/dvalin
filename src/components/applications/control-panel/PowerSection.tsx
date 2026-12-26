import React, { useState } from 'react';
import { useEmulator } from '@/features/emulator/useEmulator';
import { DANGER_BUTTON, PLAIN_BUTTON, PRIMARY_BUTTON } from '@/components/shared/styles';
import { Section } from './Section';

const Row: React.FC<{ title: string; note: string; children: React.ReactNode }> = ({ title, note, children }) => (
  <li className="flex items-center gap-4 px-4 py-3">
    <div className="min-w-0 flex-1">
      <div className="text-xs font-bold text-white">{title}</div>
      <div className="mt-0.5 text-[11px] text-tide-mist">{note}</div>
    </div>
    {children}
  </li>
);

export const PowerSection: React.FC = () => {
  const { status, bootWithSnapshotFastResume, gracefulShutdown, safeRestart } = useEmulator();
  const [message, setMessage] = useState<string>('');
  const isOff = status === 'idle' || status === 'stopped' || status === 'error';
  const isRunning = status === 'running';

  const run = async (work: () => Promise<unknown>): Promise<void> => {
    setMessage('');
    try {
      await work();
    } catch {
      setMessage('That did not work. Wait a moment, then try again.'); // The full reason is in the system's own log
    }
  };

  return (
    <Section title="Power" note="Your documents, wallpaper and saved sessions stay when you restart or shut down.">
      <ul className="divide-y divide-tide-line rounded-xl border border-tide-line bg-tide-abyss">
        {isOff ? (
          <Row title="Start the system" note="The Terminal needs the system to be on.">
            <button type="button" onClick={() => void run(bootWithSnapshotFastResume)} className={PRIMARY_BUTTON}>Start</button>
          </Row>
        ) : (
          <>
            <Row title="Restart the system" note="Ends everything in the Terminal and starts it again.">
              <button type="button" disabled={!isRunning} onClick={() => void run(() => safeRestart('guest-reboot'))} className={PLAIN_BUTTON}>Restart</button>
            </Row>
            <Row title="Shut down the system" note="Ends everything in the Terminal and leaves it off.">
              <button type="button" disabled={!isRunning} onClick={() => void run(() => gracefulShutdown())} className={DANGER_BUTTON}>Shut down</button>
            </Row>
          </>
        )}
        <Row title="Reload the desktop" note="Closes every window and starts Dvalin OS from the beginning.">
          <button type="button" onClick={() => window.location.reload()} className={PLAIN_BUTTON}>Reload</button>
        </Row>
      </ul>
      <p role="status" className="mt-2 min-h-4 text-xs text-accent">{message}</p>
    </Section>
  );
};
