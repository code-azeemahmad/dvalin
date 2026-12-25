import React, { useEffect, useRef } from 'react';
import { prefersReducedMotion } from '@/utils/reducedMotion';

const BARS = 32;
const BLOCKS = 8;
const WIDTH = 256;
const HEIGHT = 64;
const GAP = 2;
const LOWEST_HZ = 60;
const HIGHEST_HZ = 4_000;
const MAX_LEVEL = 255;

interface VisualizerProps {
  isPlaying: boolean;
  getAnalyser: () => AnalyserNode | null;
}

/** How loud each bar's part of the sound is. Every bar covers the same musical distance. */
export function getLevels(spectrum: Uint8Array, sampleRate: number): number[] {
  const hzPerBin = sampleRate / 2 / spectrum.length;
  const edge = (bar: number): number => Math.floor((LOWEST_HZ * (HIGHEST_HZ / LOWEST_HZ) ** (bar / BARS)) / hzPerBin);
  return Array.from({ length: BARS }, (_, bar) => {
    const part = spectrum.slice(edge(bar), Math.max(edge(bar + 1), edge(bar) + 1));
    return part.reduce((loudest, level) => Math.max(loudest, level), 0) / MAX_LEVEL;
  });
}

function draw(canvas: HTMLCanvasElement, levels: readonly number[]): void {
  const context = canvas.getContext('2d');
  if (!context) return;
  const styles = getComputedStyle(canvas);
  const [bright, dim, top] = ['--glow', '--bar', '--accent'].map((name) => `rgb(${styles.getPropertyValue(name)})`);
  const barWidth = WIDTH / BARS;
  const blockHeight = HEIGHT / BLOCKS;
  context.clearRect(0, 0, WIDTH, HEIGHT);
  levels.forEach((level, bar) => {
    const lit = Math.round(level * BLOCKS);
    for (let block = 0; block < BLOCKS; block += 1) {
      context.fillStyle = block >= lit ? dim : block === lit - 1 ? top : bright;
      context.fillRect(bar * barWidth, HEIGHT - (block + 1) * blockHeight + GAP, barWidth - GAP, blockHeight - GAP);
    }
  });
}

const SILENCE: readonly number[] = Array<number>(BARS).fill(0);

/** Draws the sound that is really playing. */
export const Visualizer: React.FC<VisualizerProps> = ({ isPlaying, getAnalyser }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const getAnalyserRef = useRef(getAnalyser);
  getAnalyserRef.current = getAnalyser;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const prefersLess = prefersReducedMotion();
    if (!isPlaying || prefersLess) {
      draw(canvas, SILENCE);
      return;
    }
    let frame = 0;
    const update = (): void => {
      const analyser = getAnalyserRef.current();
      if (analyser) {
        const spectrum = new Uint8Array(analyser.frequencyBinCount);
        analyser.getByteFrequencyData(spectrum);
        draw(canvas, getLevels(spectrum, analyser.context.sampleRate));
      }
      frame = requestAnimationFrame(update);
    };
    update();
    return () => cancelAnimationFrame(frame);
  }, [isPlaying]);

  return <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} aria-hidden="true" className="h-16 w-full max-w-xs" style={{ imageRendering: 'pixelated' }} />;
};
