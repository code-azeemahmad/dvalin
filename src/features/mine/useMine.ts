import { RefObject, useCallback, useEffect, useRef, useState } from 'react';
import { TICK_MS } from './balance';
import { readBestHaul, saveBestHaul } from './bestHaul';
import { drawMine, getDwarfPlace, Picture } from './drawMine';
import { Effects } from './effects';
import { getEvents } from './events';
import { getPointerDirection } from './pointer';
import { bank, startRun, step } from './rules';
import { MineSounds } from './sounds';
import { ART } from './sprites';
import type { Direction, Run } from './types';
import { prefersReducedMotion } from '@/utils/reducedMotion';

/** After a hiccup the game goes on from there instead of catching up. */
const MAX_FRAME_MS = 100;
const SEEDS = 2 ** 31;
/** How long a lost run can be watched before the message comes */
const ENDING_MS = 700;
/** About so many tiles fit in a window. */
const TILES_IN_VIEW = { width: 17, height: 11 };

export type Phase = 'ready' | 'playing' | 'paused' | 'over';

export interface Mine {
  phase: Phase;
  run: Run;
  best: number;
  /** Whether the run that just ended set the best haul */
  isBest: boolean;
  start: () => void;
  pause: () => void;
  resume: () => void;
  bankHaul: () => void;
  press: (direction: Direction) => void;
  release: (direction: Direction) => void;
  /** A finger or mouse button that is down at this place on the screen, or null once it is up */
  point: (place: ScreenPlace | null) => void;
}

export interface ScreenPlace {
  clientX: number;
  clientY: number;
}

const makeRun = (): Run => startRun(Math.floor(Math.random() * SEEDS));

/** Gives the canvas one pixel for each art pixel; the browser enlarges it by a whole number of screen pixels. */
function paint(canvas: HTMLCanvasElement | null, picture: Picture): void {
  const ctx = canvas?.getContext('2d');
  const frame = canvas?.parentElement;
  if (!canvas || !ctx || !frame || frame.clientWidth === 0) return;
  const ratio = window.devicePixelRatio || 1;
  const [screenWidth, screenHeight] = [frame.clientWidth * ratio, frame.clientHeight * ratio];
  const scale = Math.max(1, Math.round(Math.min(screenWidth / TILES_IN_VIEW.width, screenHeight / TILES_IN_VIEW.height) / ART));
  const width = Math.ceil(screenWidth / scale);
  const height = Math.ceil(screenHeight / scale);
  if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height });
  Object.assign(canvas.style, { width: `${(width * scale) / ratio}px`, height: `${(height * scale) / ratio}px` });
  drawMine(ctx, width, height, picture);
}

/** Which way a place on the screen is from Dvalin, also when the desktop is scaled */
function aim(canvas: HTMLCanvasElement | null, run: Run, place: ScreenPlace | null): Direction | null {
  const rect = canvas?.getBoundingClientRect();
  if (!canvas || !rect?.width || !place) return null;
  const [x, y] = getDwarfPlace(run, canvas.width, canvas.height);
  return getPointerDirection(((place.clientX - rect.left) / rect.width) * canvas.width - x, ((place.clientY - rect.top) / rect.height) * canvas.height - y);
}

/** Runs the game and draws it. It pauses by itself when it is not active, and waits for the player to go on. */
export function useMine(canvasRef: RefObject<HTMLCanvasElement>, isActive: boolean, loudness: number): Mine {
  const [phase, setPhase] = useState<Phase>('ready');
  const [run, setRun] = useState<Run>(makeRun);
  const [best, setBest] = useState<number>(() => readBestHaul(window.localStorage));
  const [isBest, setIsBest] = useState<boolean>(false);
  const runRef = useRef<Run>(run);
  /** The key pressed last comes first */
  const heldRef = useRef<readonly Direction[]>([]);
  /** A key that may be up again before the next tick */
  const tappedRef = useRef<Direction | null>(null);
  const pointerRef = useRef<ScreenPlace | null>(null);

  const [effects] = useState<Effects>(() => new Effects(prefersReducedMotion()));
  const [sounds] = useState<MineSounds>(() => new MineSounds(loudness));

  useEffect(() => sounds.setLoudness(loudness), [sounds, loudness]);
  useEffect(() => () => sounds.close(), [sounds]);

  /** Goes from one state of a run to the next, with what can be seen and heard of it. */
  const show = useCallback((next: Run): void => {
    const events = getEvents(runRef.current, next);
    effects.show(events);
    sounds.play(events);
    runRef.current = next;
    setRun(next);
  }, [effects, sounds]);

  const letGo = useCallback((): void => {
    heldRef.current = [];
    tappedRef.current = null;
    pointerRef.current = null;
  }, []);

  const pause = useCallback((): void => {
    letGo();
    const paused: Phase = runRef.current.status === 'playing' ? 'paused' : 'over';
    setPhase((current) => (current === 'playing' ? paused : current));
  }, [letGo]);

  useEffect(() => {
    if (!isActive) pause();
  }, [isActive, pause]);

  useEffect(() => {
    window.addEventListener('blur', pause);
    return () => window.removeEventListener('blur', pause);
  }, [pause]);

  useEffect(() => {
    if (phase !== 'playing') return;
    let last = performance.now();
    let owed = 0;
    let ending = 0;
    let frame = 0;
    const tick = (): void => {
      const direction = heldRef.current[0] ?? aim(canvasRef.current, runRef.current, pointerRef.current) ?? tappedRef.current;
      const next = step(runRef.current, direction);
      if (!next.action || next.action.elapsed === 0) tappedRef.current = null; // It has been used
      show(next);
    };
    const draw = (now: number): void => {
      const passed = Math.min(MAX_FRAME_MS, Math.max(0, now - last));
      last = now;
      owed += passed;
      effects.step(passed / 1000);
      while (owed >= TICK_MS && runRef.current.status === 'playing') {
        owed -= TICK_MS;
        tick();
      }
      const isLost = runRef.current.status !== 'playing';
      if (isLost) ending += passed;
      paint(canvasRef.current, { run: runRef.current, progress: isLost ? 1 : owed / TICK_MS, effects, ending: Math.min(1, ending / ENDING_MS) });
      if (isLost && (effects.isStill || ending >= ENDING_MS)) {
        letGo();
        setPhase('over');
        return;
      }
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [phase, show, letGo, canvasRef, effects]);

  // Without the loop, the picture is drawn once, and again when the window changes size
  useEffect(() => {
    const canvas = canvasRef.current;
    if (phase === 'playing' || !canvas?.parentElement) return;
    const redraw = (): void => paint(canvas, { run: runRef.current, progress: 0, effects, ending: phase === 'over' ? 1 : 0 });
    redraw();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(redraw);
    observer.observe(canvas.parentElement);
    return () => observer.disconnect();
  }, [phase, run, canvasRef, effects]);

  const start = (): void => {
    letGo();
    if (phase === 'over') {
      effects.clear();
      runRef.current = makeRun(); // Nothing led from the last run to this one
      setRun(runRef.current);
    }
    setIsBest(false);
    setPhase('playing');
  };

  const bankHaul = (): void => {
    const banked = bank(runRef.current);
    if (phase !== 'playing' || banked.status !== 'banked') return;
    show(banked);
    letGo();
    setPhase('over');
    if (banked.haul <= best) return;
    setBest(banked.haul);
    setIsBest(true);
    saveBestHaul(window.localStorage, banked.haul);
  };

  return {
    phase,
    run,
    best,
    isBest,
    start,
    pause,
    resume: () => setPhase((current) => (current === 'paused' ? 'playing' : current)),
    bankHaul,
    press: (direction) => {
      if (phase !== 'playing') return;
      heldRef.current = [direction, ...heldRef.current.filter((held) => held !== direction)];
      tappedRef.current = direction;
    },
    release: (direction) => {
      heldRef.current = heldRef.current.filter((held) => held !== direction);
    },
    point: (place) => {
      if (phase !== 'playing') return;
      if (place && !pointerRef.current) tappedRef.current = aim(canvasRef.current, runRef.current, place);
      pointerRef.current = place;
    },
  };
}
