import React, { useState } from 'react';
import { Confirmation } from '@/components/shared/Confirmation';
import { EmulatorManager } from '@/features/emulator/EmulatorManager';

export const ShutDownApp: React.FC<{ onShutDown: () => void }> = ({ onShutDown }) => {
  const [error, setError] = useState<string>('');

  const shutDown = (): void => {
    // For example while a session is being saved: ending it now would damage it
    if (EmulatorManager.getInstance().getIsOperationLocked()) setError('The system is busy. Wait a moment, then try again.');
    else onShutDown();
  };

  return (
    <Confirmation appId="shut-down" question="Shut down Dvalin OS?" action="Shut Down" onConfirm={shutDown} error={error}>
      <p>This closes every window and ends everything in the Terminal.</p>
      <p>Your documents, wallpaper and saved sessions stay.</p>
    </Confirmation>
  );
};
