import { describe, expect, it } from 'vitest';
import { MINE_WIDTH, SAFE_DEPTH } from '@/features/mine/balance';
import { makeRow } from '@/features/mine/terrain';
import type { Row, Tile } from '@/features/mine/types';

const SEEDS = 500;
const DEPTH = 200;
const makeMine = (seed: number, depth: number): readonly Row[] => Array.from({ length: depth + 1 }, (_, y) => makeRow(seed, y));
const isDeadly = (tile: Tile): boolean => tile === 'lava' || tile === 'boulder';

/** The deepest row that can be reached without lava, and without a boulder in the way. */
function findDeepest(mine: readonly Row[]): number {
  const seen = new Set<number>([0]);
  const queue = [0];
  let deepest = 0;
  for (let next = queue.pop(); next !== undefined; next = queue.pop()) {
    const x = next % MINE_WIDTH;
    const y = Math.floor(next / MINE_WIDTH);
    deepest = Math.max(deepest, y);
    for (const [dx, dy] of [[0, -1], [-1, 0], [1, 0], [0, 1]]) {
      const tile = mine[y + dy]?.[x + dx];
      const key = (y + dy) * MINE_WIDTH + x + dx;
      if (tile === undefined || isDeadly(tile) || seen.has(key)) continue;
      seen.add(key);
      queue.push(key);
    }
  }
  return deepest;
}

describe('the mine', () => {
  it('is the same for the same seed, and different for another', () => {
    expect(makeMine(7, 60)).toEqual(makeMine(7, 60));
    expect(makeMine(7, 60)).not.toEqual(makeMine(8, 60));
  });

  it('starts under an open surface', () => {
    expect(makeRow(1, 0)).toEqual(Array(MINE_WIDTH).fill('open'));
    expect(makeRow(1, 1)).toHaveLength(MINE_WIDTH);
  });

  it('is fair, whatever the seed', () => {
    for (let seed = 0; seed < SEEDS; seed += 1) {
      const mine = makeMine(seed, DEPTH);
      expect(findDeepest(mine), `seed ${seed}`).toBe(DEPTH);
      expect(mine.slice(0, SAFE_DEPTH + 1).flat().some(isDeadly), `seed ${seed}`).toBe(false);
      const isUnsupported = mine.some((row, y) => row.some((tile, x) => tile === 'boulder' && mine[y + 1]?.[x] === 'open'));
      expect(isUnsupported, `seed ${seed}`).toBe(false);
    }
  }, 60_000);

  it('hides better gems deeper down', () => {
    const findFirst = (tile: Tile): number =>
      Math.min(...Array.from({ length: 50 }, (_, seed) => makeMine(seed, 120).findIndex((row) => row.includes(tile))).filter((y) => y >= 0));
    expect(findFirst('copper')).toBeLessThan(5);
    expect(findFirst('silver')).toBeGreaterThanOrEqual(15);
    expect(findFirst('ruby')).toBeGreaterThanOrEqual(30);
    expect(findFirst('mithril')).toBeGreaterThanOrEqual(60);
    expect(findFirst('mithril')).toBeLessThan(120);
  });
});

it('spreads what it hides as the balance says, in every part of the mine', () => {
  const tiles = Array.from({ length: 300 }, (_, seed) => makeMine(seed * 7_919_317, 14).slice(1)).flat();
  const count = (tile: Tile, rows = tiles): number => rows.flat().filter((kind) => kind === tile).length;
  const total = tiles.length * MINE_WIDTH;
  expect(count('copper') / total).toBeCloseTo(0.035, 2);
  expect(count('copper') / count('flask')).toBeGreaterThan(4);
  expect(count('copper') / count('flask')).toBeLessThan(6.5);
  // Also from left to right
  for (let x = 0; x < MINE_WIDTH; x += 1) expect(count('copper', tiles.map((row) => [row[x]])) / tiles.length).toBeGreaterThan(0.025);
});
