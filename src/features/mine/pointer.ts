import { ART } from './sprites';
import type { Direction } from './types';

/** Closer to Dvalin than this, in art pixels, a pointer shows no direction. */
const NEAR = ART * 0.6;

/** Which way a pointer is from Dvalin. Distances are in art pixels. */
export function getPointerDirection(dx: number, dy: number): Direction | null {
  if (Math.max(Math.abs(dx), Math.abs(dy)) < NEAR) return null;
  if (Math.abs(dx) > Math.abs(dy)) return dx < 0 ? 'left' : 'right';
  return dy < 0 ? 'up' : 'down';
}
