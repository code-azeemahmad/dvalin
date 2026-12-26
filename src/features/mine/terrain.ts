import {
  BOULDER_SHARE, CAVE_SHARE, FLASK_SHARE, GEM_VEINS, getLavaChance, getStoneShare, MAX_POOL_WIDTH, MINE_WIDTH, SAFE_DEPTH,
} from './balance';
import type { Row, Tile } from './types';

/** The safe way down changes column once in so many rows. */
const BEND_ROWS = 4;

/** Keeps the dice for different questions about one place apart. */
const DICE = { kind: 1, gem: 2, boulder: 3, pool: 4, poolStart: 5, poolWidth: 6, way: 7 } as const;

/** A number from 0 up to 1 that is always the same for the same place. */
function roll(seed: number, x: number, y: number, die: number): number {
  let hash = Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(x + 1, 0xc2b2ae35) ^ Math.imul(y + 1, 0x27d4eb2f) ^ Math.imul(die, 0x165667b1);
  hash = Math.imul(hash ^ (hash >>> 15), 0x2c1b3c6d);
  hash = Math.imul(hash ^ (hash >>> 12), 0x297a2d39);
  return ((hash ^ (hash >>> 15)) >>> 0) / 2 ** 32;
}

const getWayColumn = (seed: number, y: number): number => Math.floor(roll(seed, 0, Math.floor(y / BEND_ROWS), DICE.way) * MINE_WIDTH);

/** Whether a tile is on the way down that is kept free of lava and boulders. */
function isOnWay(seed: number, x: number, y: number): boolean {
  const above = getWayColumn(seed, y - 1);
  const here = getWayColumn(seed, y);
  return x >= Math.min(above, here) && x <= Math.max(above, here);
}

function isLava(seed: number, x: number, y: number): boolean {
  if (y <= SAFE_DEPTH || roll(seed, 0, y, DICE.pool) >= getLavaChance(y)) return false;
  const start = Math.floor(roll(seed, 0, y, DICE.poolStart) * MINE_WIDTH);
  const width = 1 + Math.floor(roll(seed, 0, y, DICE.poolWidth) * MAX_POOL_WIDTH);
  return x >= start && x < start + width && !isOnWay(seed, x, y);
}

/** What a tile is before boulders are placed */
function getGround(seed: number, x: number, y: number): Tile {
  if (y === 0) return 'open';
  if (isLava(seed, x, y)) return 'lava';
  const luck = roll(seed, x, y, DICE.gem);
  let passed = 0;
  for (const { gem, from, share } of GEM_VEINS) {
    if (y < from) continue;
    passed += share;
    if (luck < passed) return gem;
  }
  if (luck < passed + FLASK_SHARE) return 'flask';
  const kind = roll(seed, x, y, DICE.kind);
  if (kind < CAVE_SHARE) return 'open';
  return kind < CAVE_SHARE + getStoneShare(y) ? 'stone' : 'earth';
}

function getTile(seed: number, x: number, y: number): Tile {
  const ground = getGround(seed, x, y);
  const canHoldBoulder = y > SAFE_DEPTH && (ground === 'earth' || ground === 'stone') && !isOnWay(seed, x, y);
  if (!canHoldBoulder || roll(seed, x, y, DICE.boulder) >= BOULDER_SHARE) return ground;
  // Nothing falls before the player has touched it
  return getGround(seed, x, y + 1) === 'open' ? ground : 'boulder';
}

/** One row of the mine. It depends only on the seed and the depth, so rows can be made when they are needed. */
export const makeRow = (seed: number, y: number): Row => Array.from({ length: MINE_WIDTH }, (_, x) => getTile(seed, x, y));
