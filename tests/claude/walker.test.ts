import { describe, expect, it } from 'vitest';
import { leapTo, Ledge, stepWalker, Walker } from '@/features/claude/walker';

const screen: Ledge = { id: 'screen', left: 0, right: 1000, top: 800 };
const win: Ledge = { id: 'window-1', left: 200, right: 600, top: 300 };
const NEVER = () => 0.99;
const run = (walker: Walker, ledges: Ledge[], seconds: number, random = NEVER): Walker => {
  let now = walker;
  for (let time = 0; time < seconds; time += 1 / 60) now = stepWalker(now, ledges, 1 / 60, 1000, random);
  return now;
};
const inAir: Walker = { x: 300, y: 100, vx: 0, vy: 0, direction: 1, ledge: null };

describe('stepWalker', () => {
  it('lands on the first ledge below', () => {
    expect(run(inAir, [screen, win], 1).ledge?.id).toBe('window-1');
    expect(run({ ...inAir, x: 700 }, [screen, win], 1.5).ledge?.id).toBe('screen');
  });

  it('turns round at the end of a ledge', () => {
    const walker = run({ ...inAir, x: 590, y: 300, ledge: win }, [screen, win], 1);
    expect(walker.direction).toBe(-1);
    expect(walker.x).toBeLessThan(600);
  });

  it('rides along on a window that is moved', () => {
    const moved = { ...win, left: 260, right: 660, top: 350 };
    const walker = stepWalker({ ...inAir, y: 300, ledge: win }, [screen, moved], 0, 1000, NEVER);
    expect([walker.x, walker.y]).toEqual([360, 350]);
  });

  it('falls when its window goes away', () => {
    expect(run({ ...inAir, y: 300, ledge: win }, [screen], 1.5).ledge?.id).toBe('screen');
  });

  it('leaps from the bottom of the screen onto a window', () => {
    const walker = run(leapTo({ ...inAir, x: 900, y: 800, ledge: screen }, 400, 300), [screen, win], 1.5);
    expect(walker.ledge?.id).toBe('window-1');
  });
});
