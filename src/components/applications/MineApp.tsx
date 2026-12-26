import React, { useRef } from 'react';
import type { Direction } from '@/features/mine/types';
import { useMine } from '@/features/mine/useMine';
import { useSettings } from '@/features/settings/useSettings';
import { MineBar } from './mine/MineBar';
import { MineMessage } from './mine/MineMessage';

const DIRECTION_KEYS: Readonly<Record<string, Direction>> = {
  arrowup: 'up', w: 'up', arrowdown: 'down', s: 'down', arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right',
};

const isButton = (target: EventTarget): boolean => target instanceof Element && target.closest('button') !== null;

/** Dvalin's Mine: dig for gems, and climb out before the lantern dies. */
export const MineApp: React.FC<{ isActive: boolean }> = ({ isActive }) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { volume, isMuted } = useSettings().settings;
  const mine = useMine(canvasRef, isActive, isMuted ? 0 : volume / 100);
  const { phase, run } = mine;

  /** A button that was used goes away; the keys must keep working. */
  const takeKeyboard = (): void => rootRef.current?.focus({ preventScroll: true });

  const goOn = (): void => {
    takeKeyboard();
    if (phase === 'paused') mine.resume();
    else mine.start();
  };
  const bankHaul = (): void => {
    takeKeyboard();
    mine.bankHaul();
  };

  const handleKeyDown = (event: React.KeyboardEvent): void => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const key = event.key.toLowerCase();
    const direction = DIRECTION_KEYS[key];
    if (direction) {
      event.preventDefault();
      if (phase === 'playing') takeKeyboard();
      if (!event.repeat) mine.press(direction);
      return;
    }
    const isAction = key === 'enter' || key === ' ' || key === 'p';
    if (!isAction || event.repeat || (key !== 'p' && isButton(event.target))) return;
    event.preventDefault();
    if (key === 'enter') {
      if (phase === 'playing') bankHaul();
      else goOn();
    } else if (phase === 'playing') mine.pause();
    else if (phase === 'paused') goOn();
  };

  const isDownRef = useRef<boolean>(false);
  const handlePointerDown = (event: React.PointerEvent<HTMLCanvasElement>): void => {
    if (event.button !== 0 || event.isPrimary === false) return;
    takeKeyboard();
    // So it is noticed when a finger is lifted outside the mine
    event.currentTarget.setPointerCapture?.(event.pointerId);
    isDownRef.current = true;
    mine.point({ clientX: event.clientX, clientY: event.clientY });
  };
  const handlePointerUp = (event: React.PointerEvent<HTMLCanvasElement>): void => {
    if (event.isPrimary === false) return;
    isDownRef.current = false;
    mine.point(null);
  };

  return (
    <div
      ref={rootRef}
      tabIndex={-1}
      data-window-focus
      onKeyDown={handleKeyDown}
      onKeyUp={(event) => {
        const direction = DIRECTION_KEYS[event.key.toLowerCase()];
        if (direction) mine.release(direction);
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) mine.pause();
      }}
      className="flex h-full w-full select-none flex-col bg-tide-abyss text-tide-ice outline-none"
    >
      <MineBar mine={mine} onBank={bankHaul} />
      <div className="relative min-h-0 flex-1 overflow-hidden">
        <canvas
          ref={canvasRef}
          role="img" aria-label={`The mine, ${run.y} metres deep`}
          onPointerDown={handlePointerDown}
          onPointerMove={(event) => {
            if (isDownRef.current && phase === 'playing' && event.isPrimary !== false) mine.point({ clientX: event.clientX, clientY: event.clientY });
          }}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onContextMenu={(event) => event.preventDefault()} // A long press is not a right click
          className="absolute left-0 top-0 touch-none [image-rendering:pixelated]"
        />
        <MineMessage mine={mine} onContinue={goOn} />
      </div>
    </div>
  );
};
