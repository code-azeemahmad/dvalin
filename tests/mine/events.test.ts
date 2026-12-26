import { expect, it } from 'vitest';
import { GEM_VALUES, TICKS } from '@/features/mine/balance';
import { getEvents, MineEvent } from '@/features/mine/events';
import { bank, startRun, step } from '@/features/mine/rules';
import type { Direction, Row, Run, Tile } from '@/features/mine/types';

const LETTERS: Record<string, Tile> = { '.': 'open', '#': 'earth', S: 'stone', O: 'boulder', L: 'lava', F: 'flask', r: 'ruby' };
function draw(...lines: string[]): Run {
  const y = lines.findIndex((line) => line.includes('@'));
  const x = lines[y].indexOf('@');
  const rows: Row[] = lines.map((line) => Array.from(line.replace('@', '.'), (letter) => LETTERS[letter]));
  return { ...startRun(1), rows: [...rows, ...Array.from({ length: 40 }, (): Row => Array(lines[0].length).fill('stone'))], x, y, fromX: x, fromY: y };
}
/** Everything that happens while a key is pressed once, or nothing is done. */
function watch(run: Run, ticks: number, direction: Direction | null = null): readonly MineEvent[] {
  const events: MineEvent[] = [];
  let before = run;
  for (let tick = 0; tick < ticks; tick += 1) {
    const after = step(before, tick === 0 ? direction : null);
    events.push(...getEvents(before, after));
    before = after;
  }
  return events;
}

it.each([
  ['#', { kind: 'dug', tile: 'earth' }],
  ['S', { kind: 'chipped', tile: 'stone' }],
  ['F', { kind: 'oil', tile: 'flask' }],
  ['r', { kind: 'found', tile: 'ruby', value: GEM_VALUES.ruby }],
])('tells once what a dig into %s did, and where', (letter, expected) => {
  expect(watch(draw('...', `.@${letter}`), 10, 'right')).toEqual([{ ...expected, x: 2, y: 1 }]);
});

it('says nothing about walking', () => {
  expect(watch(draw('...', '.@.'), 6, 'right')).toEqual([]);
});

it('tells when a boulder comes loose and when it lands', () => {
  const events = watch(draw('...', '.O.', '...', '@..', '###'), TICKS.shake + 6 * TICKS.fall);
  expect(events).toEqual([
    { kind: 'loosened', x: 1, y: 1, tile: 'boulder' },
    { kind: 'landed', x: 1, y: 3, tile: 'boulder' },
  ]);
});

it('warns when the lantern gets low, once for each limit', () => {
  const run = { ...draw('...', '.@.'), light: 25.01 };
  expect(watch(run, 20).map(({ kind }) => kind)).toEqual(['dim']);
});

it('tells how a run ended', () => {
  expect(watch(draw('...', '.@L'), 3, 'right')).toEqual([{ kind: 'lost', x: 2, y: 1, tile: 'lava' }]);
  const home = { ...draw('.@.'), haul: 10 };
  expect(getEvents(home, bank(home))).toMatchObject([{ kind: 'banked' }]);
});
