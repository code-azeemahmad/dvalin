import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useWindowManager } from '@/features/desktop/WindowContext';
import { cleanWords, DEFAULT_WORDS } from '@/features/claude/letters';
import { Stage } from '@/features/claude/stage';
import { prefersReducedMotion } from '@/utils/reducedMotion';
import { DesktopCrab } from './claude/DesktopCrab';
import { Starburst } from './claude/Starburst';

const MAX_STEP = 0.05;

/** Makes the canvas as sharp as the screen and tells the stage its size. */
function fitCanvas(canvas: HTMLCanvasElement, stage: Stage): number {
  const { clientWidth, clientHeight } = canvas;
  const ratio = window.devicePixelRatio || 1;
  const width = Math.round(clientWidth * ratio);
  const height = Math.round(clientHeight * ratio);
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
    stage.resize(clientWidth, clientHeight);
  }
  return ratio;
}

/** A point on the screen as a point on the canvas, also when the desktop is scaled. */
function toCanvas(canvas: HTMLCanvasElement, event: { clientX: number; clientY: number }): [number, number] {
  const { left, top, width } = canvas.getBoundingClientRect();
  const scale = width / canvas.clientWidth || 1;
  return [(event.clientX - left) / scale, (event.clientY - top) / scale];
}

/** Claude the crab builds the words that are typed, brick by brick. The starburst lets it out onto the desktop. */
export const ClaudeApp: React.FC = () => {
  const { openWindow } = useWindowManager();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<Stage | null>(null);
  const isOutRef = useRef<boolean>(false);
  const [text, setText] = useState<string>('');
  const [exit, setExit] = useState<{ x: number; y: number } | null>(null);
  const words = text.trim() || DEFAULT_WORDS;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const stage = new Stage(prefersReducedMotion());
    stageRef.current = stage;
    const ctx = canvas.getContext('2d');
    let last = performance.now();
    let frame = 0;
    const tick = (now: number): void => {
      frame = requestAnimationFrame(tick);
      const seconds = Math.min(MAX_STEP, (now - last) / 1000);
      last = now;
      if (canvas.clientWidth === 0) return; // The window is put away
      const ratio = fitCanvas(canvas, stage);
      stage.step(seconds);
      if (stage.isCrabAway && !isOutRef.current) {
        isOutRef.current = true;
        const { left, top, width } = canvas.getBoundingClientRect();
        setExit({ x: left + width / 2, y: top });
      }
      ctx?.setTransform(ratio, 0, 0, ratio, 0, 0);
      if (ctx) stage.draw(ctx);
    };
    frame = requestAnimationFrame(tick);
    const follow = (event: PointerEvent): void => stage.lookAt(...toCanvas(canvas, event));
    window.addEventListener('pointermove', follow);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', follow);
      stageRef.current = null;
    };
  }, []);

  useEffect(() => stageRef.current?.setWords(words), [words]);

  const bringHome = useCallback((): void => {
    isOutRef.current = false;
    setExit(null);
    stageRef.current?.bringCrabHome();
  }, []);

  const handleType = (value: string): void => {
    setText(cleanWords(value));
    if (exit) bringHome(); // Nobody else can build
  };

  return (
    <div className="flex h-full w-full flex-col bg-black text-[#f0d5ca]">
      {/* A click here leaves the keyboard in the text field */}
      <div className="relative min-h-0 flex-1" onMouseDown={(event) => event.preventDefault()}>
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={`${words}, in coral bricks`}
          onClick={(event) => stageRef.current?.poke(...toCanvas(event.currentTarget, event))}
          className="absolute inset-0 h-full w-full"
        />
        <button
          type="button"
          aria-label={exit ? 'Call Claude home' : 'Let Claude out'}
          title={exit ? 'Call Claude home' : 'Let Claude out'}
          onClick={() => (exit ? bringHome() : stageRef.current?.sendCrabAway())}
          className="group absolute bottom-3 right-4 cursor-pointer rounded-full p-1 focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#f0d5ca]"
        >
          <Starburst className="h-20 w-20 transition-transform duration-500 group-hover:rotate-45 motion-reduce:transition-none" />
        </button>
      </div>
      <input
        data-window-focus
        type="text"
        value={text}
        onChange={(event) => handleType(event.target.value)}
        aria-label="Words for Claude to build"
        placeholder={exit ? 'Claude is out. Click him, or type, to bring him home.' : 'Type a word and Claude builds it'}
        autoComplete="off"
        spellCheck={false}
        className="h-11 shrink-0 select-text border-t border-[#d97757]/40 bg-black px-5 font-mono text-sm text-white caret-[#d97757] outline-none placeholder:text-[#c9a294] focus:border-[#d97757]"
      />
      {exit && (
        <DesktopCrab
          start={exit}
          onHome={() => {
            openWindow('claude'); // It may be minimized or behind another window
            bringHome();
          }}
        />
      )}
    </div>
  );
};
