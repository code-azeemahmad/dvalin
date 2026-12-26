import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { CRAB_HEIGHT, CRAB_WIDTH, drawCrab, RESTING } from '@/features/claude/crab';
import { Ledge, stepWalker, Walker } from '@/features/claude/walker';
import { prefersReducedMotion } from '@/utils/reducedMotion';

const PIXEL = 4;
const WIDTH = CRAB_WIDTH * PIXEL;
const HEIGHT = CRAB_HEIGHT * PIXEL;
const MAX_STEP = 0.05;
const JUMP_OUT = -520;

/** The tops of the windows and the dock, and the bottom of the screen. */
function findLedges(): Ledge[] {
  const elements = document.querySelectorAll<HTMLElement>('[id^="window-"][role="dialog"], nav[aria-label="Application Dock"] > *');
  const tops = Array.from(elements).flatMap((element, index): Ledge[] => {
    const { left, right, top, width } = element.getBoundingClientRect();
    // No room above it, or not on the screen
    if (width < WIDTH || top < HEIGHT || top > window.innerHeight) return [];
    return [{ id: element.id || `dock-${index}`, left: Math.max(left, WIDTH / 2), right: Math.min(right, window.innerWidth - WIDTH / 2), top }];
  });
  return [...tops.filter(({ left, right }) => right > left), { id: 'screen', left: WIDTH / 2, right: window.innerWidth - WIDTH / 2, top: window.innerHeight }];
}

interface DesktopCrabProps {
  /** Where it jumps out, in screen pixels */
  start: { x: number; y: number };
  onHome: () => void;
}

/** The crab outside its window. It lies over the whole page, so it can walk on every window. */
export const DesktopCrab: React.FC<DesktopCrabProps> = ({ start, onHome }) => {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const button = buttonRef.current;
    const canvas = canvasRef.current;
    if (!button || !canvas) return;
    const ratio = window.devicePixelRatio || 1;
    canvas.width = WIDTH * ratio;
    canvas.height = HEIGHT * ratio;
    const ctx = canvas.getContext('2d');
    ctx?.scale(ratio, ratio);

    const isStill = prefersReducedMotion();
    let walker: Walker = { x: start.x, y: start.y, vx: 0, vy: JUMP_OUT, direction: 1, ledge: null };
    let last = performance.now();
    let frame = 0;
    const show = (now: number): void => {
      button.style.transform = `translate(${walker.x - WIDTH / 2}px, ${walker.y - HEIGHT}px)`;
      if (!ctx) return;
      ctx.clearRect(0, 0, WIDTH, HEIGHT);
      const isInAir = walker.ledge === null;
      drawCrab(ctx, 0, 0, PIXEL, { ...RESTING, stride: now / 130, isWalking: !isInAir && !isStill, hasArmsUp: isInAir, isBlinking: !isStill && now % 3700 < 130, lookX: walker.direction });
    };
    const tick = (now: number): void => {
      const seconds = Math.min(MAX_STEP, (now - last) / 1000);
      last = now;
      const ledges = findLedges();
      if (isStill) {
        const seat = ledges.find(({ id }) => id.startsWith('dock')) ?? ledges[ledges.length - 1];
        walker = { ...walker, x: (seat.left + seat.right) / 2, y: seat.top, ledge: seat };
      } else walker = stepWalker(walker, ledges, seconds, window.innerWidth, Math.random);
      show(now);
      frame = requestAnimationFrame(tick);
    };
    tick(last);
    return () => cancelAnimationFrame(frame);
  }, [start]);

  return createPortal(
    <button
      ref={buttonRef}
      type="button"
      aria-label="Bring Claude home"
      title="Bring Claude home"
      onClick={onHome}
      className="fixed left-0 top-0 z-[80] cursor-pointer focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
      style={{ width: WIDTH, height: HEIGHT }}
    >
      <canvas ref={canvasRef} className="block" style={{ width: WIDTH, height: HEIGHT }} />
    </button>,
    document.body
  );
};
