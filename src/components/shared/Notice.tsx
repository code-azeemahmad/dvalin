import React, { useEffect, useRef } from 'react';
import { playSound } from '@/features/sound/systemSounds';

const NOTICE_MS = 7_000;

export interface NoticeContent {
  text: string;
  undo?: () => void;
}

/** A short message at the bottom of an app that goes away by itself. */
export const Notice: React.FC<{ notice: NoticeContent; onClose: () => void }> = ({ notice, onClose }) => {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  useEffect(() => {
    const timer = setTimeout(() => onCloseRef.current(), NOTICE_MS);
    return () => clearTimeout(timer);
  }, [notice]);

  return (
    <div role="status" className="absolute bottom-10 left-1/2 z-10 flex max-w-[90%] -translate-x-1/2 items-center gap-4 border-2 border-black bg-white px-3.5 py-2 font-mono text-xs font-bold text-ink shadow-[3px_3px_0_#000]">
      <span className="w-max max-w-full">{notice.text}</span>
      {notice.undo && (
        <button
          type="button"
          onClick={() => {
            notice.undo?.();
            playSound('bringBack');
            onClose();
          }}
          className="shrink-0 cursor-pointer underline underline-offset-2"
        >
          Undo
        </button>
      )}
    </div>
  );
};
