import React from 'react';
import { Power } from 'lucide-react';
import { PRIMARY_BUTTON } from '@/components/shared/styles';
import { BerryLogo } from './BerryLogo';

interface OffScreenProps {
  /** False while the system is still shutting down. */
  isOff: boolean;
  onTurnOn: () => void;
}

export const OffScreen: React.FC<OffScreenProps> = ({ isOff, onTurnOn }) => (
  <div className="fixed inset-0 z-50 flex select-none flex-col items-center justify-center gap-6 bg-tide-abyss px-6 text-center font-mono text-tide-ice">
    <div className={isOff ? 'opacity-40' : ''}>
      <BerryLogo size={56} />
    </div>
    <p role="status" className="text-sm">{isOff ? 'Dvalin OS is off. You can close this tab.' : 'Shutting down…'}</p>
    <div className="h-9">
      {isOff && (
        <button type="button" autoFocus onClick={onTurnOn} className={PRIMARY_BUTTON}>
          <Power className="h-3.5 w-3.5" aria-hidden="true" />
          Turn on
        </button>
      )}
    </div>
  </div>
);
