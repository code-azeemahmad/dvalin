import React from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { useSettings } from '@/features/settings/useSettings';
import { playSound } from '@/features/sound/systemSounds';
import { PLAIN_BUTTON } from '@/components/shared/styles';
import { VolumeSlider } from '@/components/shared/VolumeSlider';
import { Section } from './Section';

const SoundButton: React.FC<{ isOn: boolean; name: string; onChange: (isOn: boolean) => void }> = ({ isOn, name, onChange }) => {
  const Icon = isOn ? VolumeX : Volume2;
  return (
    <button
      type="button"
      onClick={() => {
        onChange(!isOn);
        playSound('tick'); // Heard only when sound is now on
      }}
      className={PLAIN_BUTTON}
    >
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      Turn {name} {isOn ? 'off' : 'on'}
    </button>
  );
};

export const SoundSection: React.FC = () => {
  const { settings, setVolume, setIsMuted, setHasSystemSounds } = useSettings();
  const { volume, isMuted, hasSystemSounds } = settings;
  const playExample = (): void => playSound('tick');
  return (
    <>
      <Section title="Volume" note="Sets how loud everything in Dvalin OS is.">
        <div className="flex max-w-md items-center gap-4">
          {/* Once the slider is let go, not at every step */}
          <div className="flex min-w-0 flex-1" onPointerUp={playExample} onKeyUp={(event) => event.key !== 'Tab' && playExample()}>
            <VolumeSlider volume={volume} isMuted={isMuted} onChange={setVolume} />
          </div>
          <span className="w-10 text-right font-mono text-xs tabular-nums text-white">{isMuted ? 0 : volume}%</span>
          <SoundButton isOn={!isMuted} name="sound" onChange={(isOn) => setIsMuted(!isOn)} />
        </div>
      </Section>
      <Section title="System sounds" note="Short sounds for windows, menus, messages and the Trash. Music and games keep their own.">
        <SoundButton isOn={hasSystemSounds} name="system sounds" onChange={setHasSystemSounds} />
      </Section>
    </>
  );
};
