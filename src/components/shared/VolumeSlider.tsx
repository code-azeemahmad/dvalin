import React from 'react';

interface VolumeSliderProps {
  volume: number;
  isMuted: boolean;
  onChange: (volume: number) => void;
}

export const VolumeSlider: React.FC<VolumeSliderProps> = ({ volume, isMuted, onChange }) => {
  const shown = isMuted ? 0 : volume;
  return (
    <input
      type="range"
      min={0}
      max={100}
      value={shown}
      disabled={isMuted}
      aria-label="Volume"
      onChange={(event) => onChange(Number(event.target.value))}
      className="slider min-w-0 flex-1"
      style={{ '--filled': `${shown}%` } as React.CSSProperties}
    />
  );
};
