import { describe, expect, it } from 'vitest';
import { FLASK_LIGHT, FULL_LIGHT, GEM_VALUES, TICK_MS, TICKS } from '@/features/mine/balance';
import { bank, canBank, startRun, step } from '@/features/mine/rules';
import type { Direction, Row, Run, Tile } from '@/features/mine/types';

const LETTERS: Record<string, Tile> = {
  '.': 'open', '#': 'earth', S: 'stone', O: 'boulder', L: 'lava', F: 'flask', c: 'copper', s: 'silver', r: 'ruby', m: 'mithril',
};

/** A small mine from a drawing. The first line is the surface; @ is Dvalin, in an open tile. */
function draw(...lines: string[]): Run {
  const y = lines.findIndex((line) => line.includes('@'));
  const x = lines[y].indexOf('@');
  const rows: Row[] = lines.map((line) => Array.from(line.replace('@', '.'), (letter) => LETTERS[letter]));
  const floor: Row[] = Array.from({ length: 40 }, () => Array(lines[0].length).fill('stone'));
  return { ...startRun(1), rows: [...rows, ...floor], x, y, fromX: x, fromY: y };
}
const wait = (run: Run, ticks: number, direction: Direction | null = null): Run =>
  Array.from({ length: ticks }).reduce<Run>((state) => step(state, direction), run);
/** Presses a key once and waits until Dvalin is done. */
function press(run: Run, direction: Direction): Run {
  let next = step(run, direction);
  while (next.action) next = step(next, null);
  return next;
}

describe('moving and digging', () => {
  it('walks through open space, and climbs more slowly', () => {
    const run = draw('...', '.@.', '...');
    expect(press(run, 'left')).toMatchObject({ x: 0, y: 1, facing: 'left' });
    expect(press(run, 'down')).toMatchObject({ x: 1, y: 2 });
    expect(wait(step(run, 'right'), TICKS.walk).action).toBeNull();
    expect(wait(step(run, 'up'), TICKS.walk).action).not.toBeNull();
    expect(wait(step(run, 'up'), TICKS.climb).action).toBeNull();
  });

  it('digs first, then moves in while the key is held', () => {
    const run = draw('...', '.@#');
    const dug = press(run, 'right');
    expect(dug).toMatchObject({ x: 1 });
    expect(dug.rows[1][2]).toBe('open');
    expect(wait(run, 1 + TICKS.dig, 'right')).toMatchObject({ x: 2 });
  });

  it('needs three digs for stone', () => {
    const twice = press(press(draw('...', '.@S'), 'right'), 'right');
    expect(twice.rows[1][2]).not.toBe('open');
    expect(press(twice, 'right').rows[1][2]).toBe('open');
  });

  it('stays inside the mine, and does not move boulders', () => {
    expect(press(draw('...', '@..'), 'left')).toMatchObject({ x: 0 });
    expect(press(draw('.@.', '###'), 'up')).toMatchObject({ y: 0 });
    expect(press(draw('...', '@O#', '###'), 'right')).toMatchObject({ x: 0, status: 'playing' });
  });

  it('never changes an earlier state', () => {
    const run = draw('...', '.@c');
    const before = structuredClone(run);
    press(run, 'right');
    expect(run).toEqual(before);
  });

  it('makes more mine on the way down', () => {
    let run = startRun(3);
    const before = run.rows.length;
    // A straight shaft, whatever is in the way
    for (let y = 0; y < 30; y += 1) {
      const rows = run.rows.map((row, index) => (index === y + 1 ? row.map((): Tile => 'open') : row));
      run = { ...press({ ...run, rows: rows.map((row) => row.map((tile): Tile => (tile === 'boulder' ? 'stone' : tile))) }, 'down'), light: FULL_LIGHT };
    }
    expect(run).toMatchObject({ y: 30, deepest: 30, status: 'playing' });
    expect(run.rows.length).toBeGreaterThan(before);
  });
});

describe('what is found', () => {
  it.each([['c', 'copper'], ['s', 'silver'], ['r', 'ruby'], ['m', 'mithril']] as const)('%s is worth its price', (letter, gem) => {
    expect(press(draw('...', `.@${letter}`), 'right').haul).toBe(GEM_VALUES[gem]);
  });

  it('refills the lantern from a flask, but not above full', () => {
    const run = draw('...', '.@F');
    expect(press({ ...run, light: 20 }, 'right').light).toBeGreaterThan(20 + FLASK_LIGHT - 2);
    expect(press(run, 'right').light).toBeLessThanOrEqual(FULL_LIGHT);
  });
});

describe('dangers', () => {
  it('burns the lantern faster deeper down, and not at the surface', () => {
    const burn = (y: number): number => FULL_LIGHT - wait({ ...draw('@'), rows: Array(80).fill(['open']), y, fromY: y }, 10).light;
    expect(burn(0)).toBe(0);
    expect(burn(40)).toBeGreaterThan(1.9 * burn(1));
  });

  /** How long a full lantern lasts for someone who stays at one depth */
  const getSeconds = (depth: number): number => {
    let run: Run = { ...draw('@'), rows: Array(160).fill(['open']), y: depth, fromY: depth };
    let ticks = 0;
    for (; run.status === 'playing'; ticks += 1) run = step(run, null);
    return (ticks * TICK_MS) / 1000;
  };

  it('gives time to explore, but less and less on the way down', () => {
    expect(getSeconds(5)).toBeGreaterThan(135);
    expect(getSeconds(5)).toBeLessThan(160);
    expect(getSeconds(40)).toBeGreaterThan(75);
    expect(getSeconds(40)).toBeLessThan(90);
    expect(getSeconds(120)).toBeLessThan(45);
  });

  it('punishes digging straight down without a thought for the way back', () => {
    const dive = (depth: number): { run: Run; seconds: number } => {
      let run: Run = { ...draw('@'), rows: [['open'], ...Array(200).fill(['earth'])] };
      let ticks = 0;
      for (; run.y < depth && run.status === 'playing'; ticks += 1) run = step(run, 'down');
      for (; (run.y > 0 || run.action) && run.status === 'playing'; ticks += 1) run = step(run, 'up');
      return { run, seconds: (ticks * TICK_MS) / 1000 };
    };
    expect(dive(90).run.status).toBe('playing');
    expect(dive(125).run).toMatchObject({ status: 'lost', lostTo: 'dark' });
  });

  it('ends the run when the light goes out', () => {
    expect(wait({ ...draw('...', '.@.'), light: 0.01 }, 1)).toMatchObject({ status: 'lost', lostTo: 'dark' });
  });

  it('ends the run in lava', () => {
    expect(step(draw('...', '.@L'), 'right')).toMatchObject({ status: 'lost', lostTo: 'lava' });
  });

  it('shakes a boulder before it falls, and lets it land', () => {
    const run = draw('...', '.O.', '...', '@..', '###');
    const shaking = wait(run, TICKS.shake - 1);
    expect(shaking.loose).toHaveLength(1);
    expect(shaking.rows[1][1]).toBe('boulder');
    const landed = wait(run, TICKS.shake + 6 * TICKS.fall);
    expect(landed.rows[1][1]).toBe('open');
    expect(landed.rows[3][1]).toBe('boulder');
    expect(landed).toMatchObject({ loose: [], status: 'playing' });
  });

  it('ends the run under a boulder, but leaves time to step aside', () => {
    const run = draw('...', '.O.', '.@.', '###');
    expect(wait(run, TICKS.shake + TICKS.fall)).toMatchObject({ status: 'lost', lostTo: 'boulder' });
    expect(wait(press(run, 'left'), TICKS.shake + 6 * TICKS.fall)).toMatchObject({ status: 'playing' });
  });

  it('drops a pile of boulders one after the other', () => {
    const run = wait(draw('...', '.O.', '.O.', '...', '@..', '###'), 60);
    expect([1, 2, 3, 4].map((y) => run.rows[y][1])).toEqual(['open', 'open', 'boulder', 'boulder']);
  });
});

describe('the end of a run', () => {
  it('banks a haul at the surface only', () => {
    const below = { ...draw('...', '.@.'), haul: 50 };
    expect(canBank(below)).toBe(false);
    expect(bank(below)).toBe(below);
    const home = press(below, 'up');
    expect(canBank(home)).toBe(true);
    expect(bank(home)).toMatchObject({ status: 'banked', haul: 50 });
    expect(canBank({ ...home, haul: 0 })).toBe(false);
  });

  it('stands still afterwards', () => {
    const lost = step(draw('...', '.@L'), 'right');
    expect(step(lost, 'left')).toBe(lost);
    expect(canBank({ ...lost, y: 0, haul: 10 })).toBe(false);
  });
});
