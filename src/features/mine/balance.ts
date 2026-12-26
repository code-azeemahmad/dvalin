import type { Gem } from './types';

/** Every number that decides how the game feels. */

export const TICK_MS = 60;

/** How long things take, in ticks */
export const TICKS = { walk: 2, dig: 4, climb: 5, shake: 8, fall: 2 } as const;

export const MINE_WIDTH = 24;
/** Down to this depth there is no lava and there are no boulders. */
export const SAFE_DEPTH = 5;

export const FULL_LIGHT = 100;
export const FLASK_LIGHT = 25;
/** Units per second just below the surface */
const BASE_BURN = 0.4;
/** At this depth the lantern burns twice as fast, at double the depth three times. */
const BURN_DEPTH = 40;

export const getBurnPerTick = (depth: number): number => (depth === 0 ? 0 : (BASE_BURN * (1 + depth / BURN_DEPTH) * TICK_MS) / 1000);

export const GEM_VALUES: Readonly<Record<Gem, number>> = { copper: 10, silver: 25, ruby: 60, mithril: 150 };

/** The best first. Each is found from its depth on, in this share of the tiles. */
export const GEM_VEINS: readonly { gem: Gem; from: number; share: number }[] = [
  { gem: 'mithril', from: 60, share: 0.012 },
  { gem: 'ruby', from: 30, share: 0.018 },
  { gem: 'silver', from: 15, share: 0.025 },
  { gem: 'copper', from: 1, share: 0.035 },
];

export const FLASK_SHARE = 0.007;
export const CAVE_SHARE = 0.05;
export const BOULDER_SHARE = 0.05;

/** Stone and lava become more common on the way down, up to a limit. */
export const getStoneShare = (depth: number): number => Math.min(0.3, 0.04 + depth * 0.003);
/** The chance that a row has a pool of lava */
export const getLavaChance = (depth: number): number => Math.min(0.55, 0.12 + depth * 0.005);
export const MAX_POOL_WIDTH = 4;
