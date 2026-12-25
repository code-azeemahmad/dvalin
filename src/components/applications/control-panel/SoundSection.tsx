import React from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { useSettings } from '@/features/settings/useSettings';
import { PLAIN_BUTTON } from '@/components/shared/styles';
import { VolumeSlider } from '@/components/shared/VolumeSlider';
import { Section } from './Section';

export const SoundSection: React.FC = () => {
  const { settings, setVolume, setIsMuted } = useSettings();
  const { volume, isMuted } = settings;
  return (
    <Section title="Volume" note="Sets how loud the Music Player is.">
      <div className="flex max-w-md items-center gap-4">
        <VolumeSlider volume={volume} isMuted={isMuted} onChange={setVolume} />
        <span className="w-10 text-right font-mono text-xs tabular-nums text-white">{isMuted ? 0 : volume}%</span>
        <button type="button" onClick={() => setIsMuted(!isMuted)} className={PLAIN_BUTTON}>
          {isMuted ? <Volume2 className="h-3.5 w-3.5" aria-hidden="true" /> : <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />}
          {isMuted ? 'Turn sound on' : 'Turn sound off'}
        </button>
      </div>
    </Section>
  );
};
