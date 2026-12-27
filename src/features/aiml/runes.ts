import { drawStrokes, Point } from './drawing';
import type { Drawing } from './network';

export interface Rune {
  name: string;
  drawing: Drawing;
}

const STROKES: Readonly<Record<string, readonly (readonly Point[])[]>> = {
  // Fehu, wealth
  Gold: [[[5, 2], [5, 14]], [[5, 7], [11, 3]], [[5, 11], [11, 7]]],
  // Dagaz, day
  Day: [[[3, 3], [3, 13], [13, 3], [13, 13], [3, 3]]],
  // Kenaz, torch
  Torch: [[[11, 2.5], [5, 8], [11, 13.5]]],
};

/** What Dvalin drew, so that there is something to teach at once. */
export const DVALINS_RUNES: readonly Rune[] = Object.entries(STROKES).map(([name, strokes]) => ({ name, drawing: drawStrokes(strokes) }));

export const NAME_LENGTH = 10;

/** A name to show, also while the field is empty. */
export const getName = ({ name }: Rune, index: number): string => name.trim() || `Rune ${index + 1}`;
