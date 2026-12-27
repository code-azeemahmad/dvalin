import React, { useMemo } from 'react';
import { INPUTS, Network, NEURONS } from '@/features/aiml/network';
import { InkGrid } from './InkGrid';

interface NeuronWallProps {
  network: Network;
  /** How strongly each neuron fires at this moment; left out, all are shown alike. */
  firing?: Float32Array;
}

/** Every neuron as the picture it looks for. */
export const NeuronWall: React.FC<NeuronWallProps> = ({ network, firing }) => {
  const looks = useMemo(() => Array.from({ length: NEURONS }, (_, n) => network.look.subarray(n * INPUTS, (n + 1) * INPUTS)), [network]);
  return (
    <figure className="min-w-0">
      <div role="img" aria-label={`What each of the ${NEURONS} neurons looks for`} className="grid grid-cols-8 gap-1.5">
        {looks.map((look, n) => (
          <InkGrid
            key={n}
            values={look}
            isSigned
            aria-hidden="true"
            className="w-full rounded"
            style={firing && { opacity: 0.25 + 0.75 * Math.abs(firing[n]), boxShadow: `0 0 0 ${Math.abs(firing[n]) > 0.6 ? 2 : 0}px rgb(var(--${firing[n] > 0 ? 'glow' : 'mist'}))` }}
          />
        ))}
      </div>
      <figcaption className="mt-2 text-[11px] leading-relaxed text-tide-mist">
        {NEURONS} neurons, each drawn as the picture it looks for. <span className="text-tide-glow">Blue</span>: ink here excites it.{' '}
        <span className="text-[#f5792a]">Orange</span>: ink here calms it.{firing && ' The bright ones are firing now.'}
      </figcaption>
    </figure>
  );
};
