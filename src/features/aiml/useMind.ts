import { useCallback, useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '@/utils/reducedMotion';
import { LESSON_STEPS, takeExam, takeStep } from './lesson';
import { createNetwork, Network } from './network';
import { DVALINS_RUNES, Rune } from './runes';

const STEPS_PER_FRAME = 4;
/** With less motion the pictures change a few times, not all the time. */
const CALM_STEPS_PER_FRAME = 100;

export interface Mind {
  runes: readonly Rune[];
  network: Network;
  /** The error at every moment of the last lesson. */
  errors: readonly number[];
  steps: number;
  /** The result of the last exam, from 0 to 1; null before the first lesson. */
  score: number | null;
  isLearning: boolean;
  changeRune: (index: number, change: (rune: Rune) => Rune) => void;
  teach: () => void;
  forget: () => void;
}

interface Progress {
  network: Network;
  errors: readonly number[];
  steps: number;
  score: number | null;
}

const newProgress = (): Progress => ({ network: createNetwork(Math.random), errors: [], steps: 0, score: null });

/** One small mind that knows only what it is taught. It lives as long as its window's app; nothing is stored. */
export function useMind(): Mind {
  const [runes, setRunes] = useState<readonly Rune[]>(DVALINS_RUNES);
  const [progress, setProgress] = useState<Progress>(newProgress);
  const [isLearning, setIsLearning] = useState<boolean>(false);
  const latestRef = useRef({ runes, progress });
  latestRef.current = { runes, progress };

  useEffect(() => {
    if (!isLearning) return;
    const drawings = latestRef.current.runes.map(({ drawing }) => drawing);
    const stepsPerFrame = prefersReducedMotion() ? CALM_STEPS_PER_FRAME : STEPS_PER_FRAME;
    let current: Progress = { ...latestRef.current.progress, errors: [], steps: 0 };
    let frame = 0;
    const tick = (): void => {
      let { network } = current;
      let total = 0;
      for (let i = 0; i < stepsPerFrame; i += 1) {
        const next = takeStep(network, drawings, Math.random);
        network = next.network;
        total += next.error;
      }
      const steps = current.steps + stepsPerFrame;
      const isDone = steps >= LESSON_STEPS;
      current = {
        network,
        steps,
        errors: [...current.errors, total / stepsPerFrame],
        score: isDone ? takeExam(network, drawings, Math.random) : current.score,
      };
      setProgress(current);
      if (isDone) setIsLearning(false);
      else frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [isLearning]);

  const changeRune = useCallback((index: number, change: (rune: Rune) => Rune): void => {
    setRunes((all) => all.map((rune, i) => (i === index ? change(rune) : rune)));
  }, []);

  return {
    runes,
    ...progress,
    isLearning,
    changeRune,
    teach: () => setIsLearning(true),
    forget: () => {
      setIsLearning(false);
      setProgress(newProgress());
    },
  };
}
