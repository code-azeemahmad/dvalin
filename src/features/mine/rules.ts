import { FLASK_LIGHT, FULL_LIGHT, GEM_VALUES, getBurnPerTick, MINE_WIDTH, TICKS } from './balance';
import { makeRow } from './terrain';
import type { Direction, Gem, LooseBoulder, LostTo, Row, Run, Tile } from './types';

/** Rows made below Dvalin: more than fit in a window */
const ROWS_AHEAD = 24;

const OFFSETS: Readonly<Record<Direction, readonly [number, number]>> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

/** What is left of a tile after one dig */
const AFTER_DIG: Partial<Record<Tile, Tile>> = { stone: 'cracked', cracked: 'crumbling' };

const isGem = (tile: Tile): tile is Gem => tile in GEM_VALUES;

function setTile(rows: readonly Row[], x: number, y: number, tile: Tile): readonly Row[] {
  return rows.map((row, index) => (index === y ? row.map((old, column) => (column === x ? tile : old)) : row));
}

function makeRowsTo(seed: number, rows: readonly Row[], depth: number): readonly Row[] {
  if (rows.length > depth) return rows;
  return [...rows, ...Array.from({ length: depth + 1 - rows.length }, (_, index) => makeRow(seed, rows.length + index))];
}

export function startRun(seed: number): Run {
  const x = Math.floor(MINE_WIDTH / 2);
  return {
    seed,
    status: 'playing',
    lostTo: null,
    rows: makeRowsTo(seed, [], ROWS_AHEAD),
    x,
    y: 0,
    fromX: x,
    fromY: 0,
    facing: 'right',
    action: null,
    light: FULL_LIGHT,
    haul: 0,
    deepest: 0,
    loose: [],
  };
}

const lose = (run: Run, lostTo: LostTo): Run => ({ ...run, status: 'lost', lostTo });

function finishDig(run: Run, direction: Direction): Run {
  const [dx, dy] = OFFSETS[direction];
  const [x, y] = [run.x + dx, run.y + dy];
  const tile = run.rows[y][x];
  return {
    ...run,
    rows: setTile(run.rows, x, y, AFTER_DIG[tile] ?? 'open'),
    haul: run.haul + (isGem(tile) ? GEM_VALUES[tile] : 0),
    light: tile === 'flask' ? Math.min(FULL_LIGHT, run.light + FLASK_LIGHT) : run.light,
  };
}

function goOn(run: Run): Run {
  const { action } = run;
  if (!action) return run;
  if (action.elapsed + 1 < action.total) return { ...run, action: { ...action, elapsed: action.elapsed + 1 } };
  const done: Run = { ...run, action: null, fromX: run.x, fromY: run.y };
  return action.kind === 'dig' ? finishDig(done, action.direction) : done;
}

function begin(run: Run, direction: Direction): Run {
  const [dx, dy] = OFFSETS[direction];
  const [x, y] = [run.x + dx, run.y + dy];
  const turned: Run = { ...run, facing: direction };
  const tile = run.rows[y]?.[x];
  if (tile === undefined || tile === 'boulder') return turned;
  if (tile !== 'open' && tile !== 'lava') return { ...turned, action: { kind: 'dig', direction, elapsed: 0, total: TICKS.dig } };
  const moved: Run = {
    ...turned,
    x,
    y,
    rows: makeRowsTo(run.seed, run.rows, y + ROWS_AHEAD),
    deepest: Math.max(run.deepest, y),
    action: { kind: 'move', direction, elapsed: 0, total: direction === 'up' ? TICKS.climb : TICKS.walk },
  };
  return tile === 'lava' ? lose(moved, 'lava') : moved;
}

/** Shakes boulders that have nothing under them, and lets them fall one tile at a time. */
function dropBoulders(run: Run): Run {
  let { rows } = run;
  let isHit = false;
  const loose: LooseBoulder[] = [];
  // From the bottom up, so a boulder is not moved twice
  for (let y = rows.length - 2; y >= 0; y -= 1) {
    if (!rows[y].includes('boulder')) continue;
    for (let x = 0; x < rows[y].length; x += 1) {
      if (rows[y][x] !== 'boulder' || rows[y + 1][x] !== 'open') continue;
      const ticks = (run.loose.find((boulder) => boulder.x === x && boulder.y === y)?.ticks ?? 0) + 1;
      const falls = ticks >= TICKS.shake && (ticks - TICKS.shake) % TICKS.fall === 0;
      if (falls) {
        rows = setTile(setTile(rows, x, y, 'open'), x, y + 1, 'boulder');
        isHit ||= run.x === x && run.y === y + 1;
      }
      loose.push({ x, y: falls ? y + 1 : y, ticks });
    }
  }
  if (loose.length === 0 && run.loose.length === 0) return run;
  const next: Run = { ...run, rows, loose };
  return isHit ? lose(next, 'boulder') : next;
}

function burn(run: Run): Run {
  const light = Math.max(0, run.light - getBurnPerTick(run.y));
  const next: Run = { ...run, light };
  return light === 0 ? lose(next, 'dark') : next;
}

/** One tick of the game. The same run and keys always give the same result. */
export function step(run: Run, direction: Direction | null): Run {
  if (run.status !== 'playing') return run;
  const free = goOn(run);
  const acted = free.action || !direction ? free : begin(free, direction);
  if (acted.status !== 'playing') return acted;
  const dropped = dropBoulders(acted);
  return dropped.status === 'playing' ? burn(dropped) : dropped;
}

export const canBank = ({ status, y, haul }: Run): boolean => status === 'playing' && y === 0 && haul > 0;

/** Ends the run with its haul, at the surface. */
export const bank = (run: Run): Run => (canBank(run) ? { ...run, status: 'banked', action: null } : run);
