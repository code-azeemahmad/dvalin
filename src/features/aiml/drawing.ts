import { Drawing, GRID, INPUTS, Random } from './network';

export type Point = readonly [x: number, y: number];

const BRUSH = 0.75;
const SOFT_EDGE = 0.7;

export const emptyDrawing = (): Drawing => new Float32Array(INPUTS);
export const isEmpty = (drawing: Drawing): boolean => !drawing.some((ink) => ink > 0.2);

function distanceToLine(x: number, y: number, [ax, ay]: Point, [bx, by]: Point): number {
  const [dx, dy] = [bx - ax, by - ay];
  const along = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - ax - along * dx, y - ay - along * dy);
}

/** The drawing with one more line; points are in squares of the grid. */
export const drawLine = (drawing: Drawing, from: Point, to: Point): Drawing =>
  drawing.map((ink, i) => {
    const distance = distanceToLine((i % GRID) + 0.5, Math.floor(i / GRID) + 0.5, from, to);
    return Math.max(ink, Math.min(1, Math.max(0, 1 - (distance - BRUSH) / SOFT_EDGE)));
  });

export const drawStrokes = (strokes: readonly (readonly Point[])[]): Drawing =>
  strokes.reduce(
    (drawing, stroke) => stroke.slice(1).reduce((soFar, point, i) => drawLine(soFar, stroke[i], point), drawing),
    emptyDrawing(),
  );

const inkAt = (drawing: Drawing, x: number, y: number): number =>
  x < 0 || y < 0 || x >= GRID || y >= GRID ? 0 : drawing[y * GRID + x];

/** Ink between the squares. */
function sample(drawing: Drawing, x: number, y: number): number {
  const [left, top] = [Math.floor(x), Math.floor(y)];
  const [right, down] = [x - left, y - top];
  return (
    (inkAt(drawing, left, top) * (1 - right) + inkAt(drawing, left + 1, top) * right) * (1 - down) +
    (inkAt(drawing, left, top + 1) * (1 - right) + inkAt(drawing, left + 1, top + 1) * right) * down
  );
}

const between = (random: Random, size: number): number => (random() * 2 - 1) * size;

/** The same drawing by a less steady hand: turned, resized, moved and a little dirty. */
export function vary(drawing: Drawing, random: Random): Drawing {
  const angle = between(random, 0.3);
  const width = 1 + between(random, 0.22);
  const height = 1 + between(random, 0.22);
  const [moveX, moveY] = [between(random, 2), between(random, 2)];
  const middle = (GRID - 1) / 2;
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  return drawing.map((_, i) => {
    const x = (i % GRID) - middle - moveX;
    const y = Math.floor(i / GRID) - middle - moveY;
    const ink = sample(drawing, (x * cos + y * sin) / width + middle, (y * cos - x * sin) / height + middle);
    return Math.max(0, Math.min(1, ink + between(random, 0.15)));
  });
}
