import React from 'react';
import { BerryLogo } from '@/components/retro/BerryLogo';
import { getTheme } from '@/features/desktop/themes';
import { OS_VERSION } from '@/features/desktop/version';
import type { EmulatorStatus } from '@/features/emulator/types';
import { useEmulator } from '@/features/emulator/useEmulator';
import { EmulatorManager } from '@/features/emulator/EmulatorManager';
import { useSettings } from '@/features/settings/useSettings';

const BYTES_PER_MB = 1024 * 1024;

function getStateName(status: EmulatorStatus): string {
  if (status === 'running' || status === 'capturing' || status === 'saving') return 'Running';
  if (status === 'idle' || status === 'stopped') return 'Off';
  if (status === 'error') return 'Did not start';
  return status === 'shutting-down' || status === 'stopping' ? 'Shutting down' : 'Starting';
}

export const SystemInfoApp: React.FC = () => {
  const { status } = useEmulator();
  const { settings } = useSettings();
  const facts: readonly [string, string][] = [
    ['System', `Dvalin OS ${OS_VERSION}`],
    ['State', getStateName(status)],
    ['Memory', `${EmulatorManager.getInstance().getConfig().memorySize / BYTES_PER_MB} MB`],
    ['Screen', `${window.screen.width} × ${window.screen.height}`],
    ['Theme', getTheme(settings.theme).name],
  ];

  return (
    <div className="flex h-full w-full select-none items-center gap-6 overflow-y-auto bg-tide-deep px-6 py-5 text-tide-ice">
      <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border-2 border-black bg-porcelain shadow-[0_4px_0_#000]">
        <BerryLogo size={52} />
      </div>
      <dl className="grid min-w-0 grid-cols-[auto_1fr] gap-x-4 gap-y-2.5 font-mono text-[13px]">
        {facts.map(([name, value]) => (
          <React.Fragment key={name}>
            <dt className="font-bold text-white">{name}</dt>
            <dd>{value}</dd>
          </React.Fragment>
        ))}
      </dl>
    </div>
  );
};
