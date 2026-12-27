import React, { useRef } from 'react';
import { drawLine, Point } from '@/features/aiml/drawing';
import { Drawing, GRID } from '@/features/aiml/network';
import { InkGrid } from './InkGrid';

interface DrawPadProps {
  drawing: Drawing;
  label: string;
  isDisabled?: boolean;
  onDraw: (draw: (drawing: Drawing) => Drawing) => void;
  className?: string;
}

function toSquare(event: React.PointerEvent<HTMLCanvasElement>): Point {
  // Measured on the screen, so it is right at every display scale
  const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
  return [((event.clientX - left) / (width || 1)) * GRID, ((event.clientY - top) / (height || 1)) * GRID];
}

/** A sheet to draw on with the mouse, a pen or a finger. */
export const DrawPad: React.FC<DrawPadProps> = ({ drawing, label, isDisabled = false, onDraw, className = '' }) => {
  const lastRef = useRef<Point | null>(null);
  const drawTo = (event: React.PointerEvent<HTMLCanvasElement>): void => {
    const to = toSquare(event);
    const from = lastRef.current ?? to;
    lastRef.current = to;
    onDraw((before) => drawLine(before, from, to));
  };
  const lift = (): void => {
    lastRef.current = null;
  };
  return (
    <InkGrid
      values={drawing}
      role="img"
      aria-label={label}
      onPointerDown={(event) => {
        if (isDisabled || event.button !== 0 || event.isPrimary === false) return;
        event.currentTarget.setPointerCapture?.(event.pointerId);
        drawTo(event);
      }}
      onPointerMove={(event) => {
        if (lastRef.current && !isDisabled && event.isPrimary !== false) drawTo(event);
      }}
      onPointerUp={lift}
      onPointerCancel={lift}
      onContextMenu={(event) => event.preventDefault()}
      className={`touch-none rounded-lg border border-tide-line ${isDisabled ? 'opacity-60' : 'cursor-crosshair hover:border-tide-glow'} ${className}`}
    />
  );
};
