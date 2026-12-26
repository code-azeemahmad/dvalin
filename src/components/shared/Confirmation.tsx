import React from 'react';
import { useWindowManager } from '@/features/desktop/WindowContext';
import { playSound } from '@/features/sound/systemSounds';
import { DANGER_BUTTON, PLAIN_BUTTON } from './styles';

interface ConfirmationProps {
  /** The window this question fills; Cancel closes it. */
  appId: string;
  question: string;
  action: string;
  onConfirm: () => void;
  isBusy?: boolean;
  /** Why it did not work */
  error?: string;
  children: React.ReactNode;
}

/** A window that asks before something that ends or removes the user's work. */
export const Confirmation: React.FC<ConfirmationProps> = ({ appId, question, action, onConfirm, isBusy = false, error, children }) => {
  const { windows, closeWindow } = useWindowManager();
  const cancel = (): void => {
    const own = windows.find((win) => win.appId === appId && win.isOpen);
    if (!own) return;
    playSound('close');
    closeWindow(own.id);
  };

  return (
    <div className="flex h-full w-full select-none flex-col overflow-y-auto bg-tide-deep px-6 py-5 text-sm leading-relaxed text-tide-ice">
      <h1 className="font-mono font-bold text-white">{question}</h1>
      <div className="mt-3 space-y-3">{children}</div>
      {error && <p role="alert" className="mt-3 text-xs text-accent">{error}</p>}
      <div className="mt-auto flex justify-end gap-2 pt-4">
        {/* Enter cancels, so nothing is lost by accident */}
        <button type="button" data-window-focus disabled={isBusy} onClick={cancel} className={PLAIN_BUTTON}>Cancel</button>
        <button type="button" disabled={isBusy} onClick={onConfirm} className={DANGER_BUTTON}>{action}</button>
      </div>
    </div>
  );
};
