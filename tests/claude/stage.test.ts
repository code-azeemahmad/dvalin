import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_WORDS, layOutWords } from '@/features/claude/letters';
import { Stage } from '@/features/claude/stage';

const run = (stage: Stage, seconds: number): void => {
  for (let time = 0; time < seconds; time += 1 / 60) stage.step(1 / 60);
};
const count = (text: string): number => layOutWords(text, 576, 280).places.length;
const openStage = (isStill = false): Stage => {
  const stage = new Stage(isStill, () => 0.5);
  stage.setWords(DEFAULT_WORDS);
  stage.resize(620, 440);
  return stage;
};

describe('Stage', () => {
  it('builds the words within a few seconds', () => {
    const stage = openStage();
    expect(stage.isBuilt).toBe(false);
    run(stage, 4.5);
    expect(stage.isBuilt).toBe(true);
    expect(stage.brickCount).toBe(count(DEFAULT_WORDS));
  });

  it('tears the old words down, builds the new ones and clears up', () => {
    const stage = openStage();
    run(stage, 4.5);
    stage.setWords('HI');
    expect(stage.isBuilt).toBe(false);
    run(stage, 4);
    expect(stage.isBuilt).toBe(true);
    expect(stage.brickCount).toBe(count('HI'));
  });

  it('rebuilds a letter that was knocked down', () => {
    const stage = openStage();
    run(stage, 4.5);
    expect(stage.poke(24, 24)).toBe('letter');
    expect(stage.isBuilt).toBe(false);
    run(stage, 3);
    expect(stage.isBuilt).toBe(true);
    expect(stage.poke(610, 24)).toBeNull();
  });

  it('builds nothing while the crab is away', () => {
    const stage = openStage();
    run(stage, 4.5);
    stage.sendCrabAway();
    run(stage, 1);
    expect(stage.isCrabAway).toBe(true);
    stage.poke(24, 24);
    run(stage, 2);
    expect(stage.isBuilt).toBe(false);
    stage.bringCrabHome();
    run(stage, 3);
    expect(stage.isCrabAway).toBe(false);
    expect(stage.isBuilt).toBe(true);
  });

  it('shows everything at once with reduced motion', () => {
    const stage = openStage(true);
    expect(stage.isBuilt).toBe(true);
    stage.setWords('HI');
    expect(stage.brickCount).toBe(count('HI'));
    stage.sendCrabAway();
    expect(stage.isCrabAway).toBe(true);
  });

  it('draws at every point without impossible numbers', () => {
    const fillRect = vi.fn();
    const ctx = { fillRect, fillStyle: '' } as unknown as CanvasRenderingContext2D;
    const stage = openStage();
    for (let part = 0; part < 6; part += 1) {
      stage.draw(ctx);
      run(stage, 0.8);
    }
    expect(fillRect.mock.calls.flat().every(Number.isFinite)).toBe(true);
  });
});
