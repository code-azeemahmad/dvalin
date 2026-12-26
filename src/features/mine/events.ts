import { GEM_VALUES, TICKS } from './balance';
import type { Direction, Gem, Run, Tile } from './types';

export type MineEventKind = 'dug' | 'chipped' | 'found' | 'oil' | 'loosened' | 'landed' | 'dim' | 'lost' | 'banked';

/** Something that can be seen or heard. */
export interface MineEvent {
  kind: MineEventKind;
  x: number;
  y: number;
  /** What was dug, what fell, or where Dvalin stood */
  tile: Tile;
  /** What a gem is worth */
  value?: number;
}

/** The lantern warns when it drops to these units of light. */
const LOW_LIGHTS = [25, 10];

const DX: Readonly<Record<Direction, number>> = { up: 0, down: 0, left: -1, right: 1 };
const DY: Readonly<Record<Direction, number>> = { up: -1, down: 1, left: 0, right: 0 };

const isGem = (tile: Tile): tile is Gem => tile in GEM_VALUES;

function getDigEvents({ action, x, y, rows }: Run): readonly MineEvent[] {
  if (action?.kind !== 'dig' || action.elapsed + 1 < action.total) return [];
  const place = { x: x + DX[action.direction], y: y + DY[action.direction] };
  const tile = rows[place.y][place.x];
  if (isGem(tile)) return [{ kind: 'found', ...place, tile, value: GEM_VALUES[tile] }];
  if (tile === 'flask') return [{ kind: 'oil', ...place, tile }];
  return [{ kind: tile === 'stone' || tile === 'cracked' ? 'chipped' : 'dug', ...place, tile }];
}

function getBoulderEvents(before: Run, after: Run): readonly MineEvent[] {
  const loosened = after.loose.filter(({ ticks }) => ticks === 1).map(({ x, y }): MineEvent => ({ kind: 'loosened', x, y, tile: 'boulder' }));
  const landed = before.loose
    .filter(({ x, y, ticks }) => ticks >= TICKS.shake && after.rows[y][x] === 'boulder' && !after.loose.some((boulder) => boulder.x === x && boulder.y === y))
    .map(({ x, y }): MineEvent => ({ kind: 'landed', x, y, tile: 'boulder' }));
  return [...loosened, ...landed];
}

/** What happened between two states of a run that follow each other. */
export function getEvents(before: Run, after: Run): readonly MineEvent[] {
  if (before === after) return [];
  const { x, y, light, status, rows } = after;
  const here = { x, y, tile: rows[y][x] };
  if (status === 'banked') return [{ kind: 'banked', ...here }];
  const isDimmer = LOW_LIGHTS.some((limit) => before.light > limit && light <= limit);
  return [
    ...getDigEvents(before),
    ...getBoulderEvents(before, after),
    ...(isDimmer ? [{ kind: 'dim', ...here } as const] : []),
    ...(status === 'lost' ? [{ kind: 'lost', ...here } as const] : []),
  ];
}
