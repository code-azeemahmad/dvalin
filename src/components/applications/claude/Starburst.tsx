import React from 'react';
import { CORAL } from '@/features/claude/crab';

/** Angle in degrees, then length */
const RAYS: readonly (readonly [number, number])[] = [
  [4, 46], [36, 42], [62, 38], [84, 40], [112, 42], [140, 38], [170, 34], [196, 30], [222, 34], [252, 38], [280, 40], [304, 44], [334, 44],
];

export const Starburst: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="-50 -50 100 100" aria-hidden="true" className={className}>
    <g fill={CORAL}>
      {RAYS.map(([angle, length]) => (
        <path key={angle} transform={`rotate(${angle})`} d={`M-2 0 L-4.6 ${-length + 5} Q-4.6 ${-length} 0 ${-length} Q4.6 ${-length} 4.6 ${-length + 5} L2 0 Z`} />
      ))}
      <circle r="8" />
    </g>
  </svg>
);
