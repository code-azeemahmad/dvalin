import { describe, expect, it } from 'vitest';
import { Effects } from '@/features/mine/effects';
import type { MineEvent } from '@/features/mine/events';

const FOUND: MineEvent = { kind: 'found', x: 3, y: 4, tile: 'ruby', value: 60 };
const LANDED: MineEvent = { kind: 'landed', x: 3, y: 4, tile: 'boulder' };

describe('effects', () => {
  it('throws particles that are gone soon', () => {
    const effects = new Effects(false);
    effects.show([FOUND]);
    expect(effects.particles.length).toBeGreaterThan(0);
    expect(effects.labels).toMatchObject([{ text: '60' }]);
    for (let i = 0; i < 40; i += 1) effects.step(0.05);
    expect(effects.particles).toHaveLength(0);
    expect(effects.labels).toHaveLength(0);
  });

  it('shakes the picture for a moment when a boulder lands', () => {
    const effects = new Effects(false);
    effects.show([LANDED]);
    effects.step(0.02);
    expect(effects.shake).toBeGreaterThan(0);
    effects.step(1);
    expect(effects.shake).toBe(0);
  });

  it('never keeps more particles than can be drawn quickly', () => {
    const effects = new Effects(false);
    for (let i = 0; i < 200; i += 1) effects.show([FOUND, LANDED]);
    expect(effects.particles.length).toBeLessThanOrEqual(150);
  });

  it('keeps still for people who asked for less movement', () => {
    const effects = new Effects(true);
    effects.show([FOUND, LANDED]);
    effects.step(0.5);
    expect(effects).toMatchObject({ particles: [], labels: [], shake: 0, time: 0 });
  });
});
