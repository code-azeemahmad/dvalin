import React, { useState } from 'react';
import { Confirmation } from '@/components/shared/Confirmation';
import { playSound } from '@/features/sound/systemSounds';
import { eraseMemory } from '@/features/settings/eraseMemory';

const reload = (): void => window.location.reload();

export const EraseMemoryApp: React.FC<{ onErased?: () => void }> = ({ onErased = reload }) => {
  const [isErasing, setIsErasing] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  const erase = async (): Promise<void> => {
    setIsErasing(true);
    setError('');
    try {
      await eraseMemory();
      onErased();
    } catch {
      playSound('error');
      setError('Your memory could not be erased. Close other tabs with Dvalin OS, then try again.');
      setIsErasing(false);
    }
  };

  return (
    <Confirmation
      appId="erase-memory"
      question="Erase everything Dvalin OS remembers about you?"
      action="Erase Memory"
      onConfirm={() => void erase()}
      isBusy={isErasing}
      error={error}
    >
      <p>Your documents, messages, saved sessions, best haul and wallpaper will be gone from this browser.</p>
      <p>What you wrote in the Community guestbook stays, because other visitors can read it.</p>
      <p>Dvalin OS then restarts. You cannot undo this.</p>
    </Confirmation>
  );
};
