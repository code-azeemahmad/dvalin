import React, { useMemo } from 'react';

export interface PixelDrawing {
  colors: Readonly<Record<string, string>>;
  /** A square of one character per pixel; characters without a colour are transparent. */
  rows: readonly string[];
}

/** One path per colour: far fewer elements than one per pixel. Neighbours in a row become one bar. */
function toPaths({ colors, rows }: PixelDrawing): readonly { fill: string; d: string }[] {
  return Object.entries(colors).flatMap(([pixel, fill]) => {
    const d = rows
      .flatMap((row, y) => Array.from(row.matchAll(new RegExp(`${pixel}+`, 'g')), ({ index, 0: bar }) => `M${index} ${y}h${bar.length}v1h-${bar.length}z`))
      .join('');
    return d ? [{ fill, d }] : [];
  });
}

interface PixelArtProps extends PixelDrawing {
  className?: string;
  style?: React.CSSProperties;
}

/** Decorative: whatever it shows is always written next to it. */
export const PixelArt: React.FC<PixelArtProps> = ({ colors, rows, className, style }) => {
  const paths = useMemo(() => toPaths({ colors, rows }), [colors, rows]);
  return (
    <svg viewBox={`0 0 ${rows.length} ${rows.length}`} shapeRendering="crispEdges" aria-hidden="true" className={className} style={style}>
      {paths.map(({ fill, d }) => <path key={fill} fill={fill} d={d} />)}
    </svg>
  );
};
