import React, { useLayoutEffect, useRef } from 'react';
import { PALETTE } from '@/features/desktop/palette';
import { GRID } from '@/features/aiml/network';

type Colour = readonly [number, number, number];

const toColour = (hex: string): Colour => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)) as unknown as Colour;
const EMPTY = toColour(PALETTE.abyss);
const INK = toColour(PALETTE.ice);
const FOR = toColour(PALETTE.glow);
/** The orange of the desktop's pixel icons. */
const AGAINST = toColour('#f5792a');

interface InkGridProps extends React.HTMLAttributes<HTMLCanvasElement> {
  /** One number per square. */
  values: Float32Array;
  /** Ink goes from 0 to 1. Signed numbers get two colours, as strong as the largest of them. */
  isSigned?: boolean;
}

/** Sixteen by sixteen numbers as a picture. */
export const InkGrid: React.FC<InkGridProps> = ({ values, isSigned = false, className = '', ...rest }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const largest = isSigned ? values.reduce((most, value) => Math.max(most, Math.abs(value)), 0) || 1 : 1;
    const image = ctx.createImageData(GRID, GRID);
    values.forEach((value, i) => {
      const full = !isSigned ? INK : value > 0 ? FOR : AGAINST;
      const strength = Math.min(1, Math.abs(value) / largest);
      image.data.set([...EMPTY.map((from, c) => from + (full[c] - from) * strength), 255], i * 4);
    });
    ctx.putImageData(image, 0, 0);
  }, [values, isSigned]);
  return <canvas ref={canvasRef} width={GRID} height={GRID} className={`block aspect-square [image-rendering:pixelated] ${className}`} {...rest} />;
};
