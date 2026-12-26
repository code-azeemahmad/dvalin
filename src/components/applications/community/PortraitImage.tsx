import React, { useMemo } from 'react';
import type { Portrait } from '@/features/community/portraits';

/** One path per colour: a list of 200 comments would otherwise need tens of thousands of elements. */
function drawPaths({ rows, colors }: Portrait): [color: string, path: string][] {
  return Object.entries(colors).map(([letter, color]) => {
    const pixels = rows.flatMap((row, y) => Array.from(row, (pixel, x) => (pixel === letter ? `M${x} ${y}h1v1h-1z` : '')));
    return [color, pixels.join('')];
  });
}

/** Decorative: the name is always written next to it. */
export const PortraitImage: React.FC<{ portrait: Portrait; className?: string }> = ({ portrait, className }) => {
  const paths = useMemo(() => drawPaths(portrait), [portrait]);
  const size = portrait.rows.length;
  return (
    <svg viewBox={`0 0 ${size} ${size}`} shapeRendering="crispEdges" aria-hidden="true" className={className} style={{ backgroundColor: portrait.background }}>
      {paths.map(([color, path], index) => <path key={index} d={path} fill={color} />)}
    </svg>
  );
};
