import React, { useEffect } from 'react';
import { Pause, Play, SkipBack, SkipForward, Volume2, VolumeX } from 'lucide-react';
import { useSettings } from '@/features/settings/useSettings';
import { getStepMs, MUSIC_TRACKS, MusicTrack, TRACK_STEPS } from '@/features/music/tracks';
import { usePlayer } from '@/features/music/usePlayer';
import { VolumeSlider } from '@/components/shared/VolumeSlider';
import { returnFocusAfterMouse } from '@/utils/returnFocus';
import { Disc } from './music/Disc';
import { Visualizer } from './music/Visualizer';

const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tide-glow';
const ROUND = `flex cursor-pointer items-center justify-center rounded-full text-tide-ice hover:bg-white/15 hover:text-white ${FOCUS}`;

function formatTime(milliseconds: number): string {
  const seconds = Math.floor(milliseconds / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

const TrackList: React.FC<{ current: MusicTrack; isPlaying: boolean; onSelect: (track: MusicTrack) => void }> = ({ current, isPlaying, onSelect }) => (
  <section aria-label="Discs" className="flex w-64 shrink-0 flex-col border-l border-tide-line bg-tide-abyss">
    <h3 className="shrink-0 px-4 pb-1.5 pt-3.5 text-xs font-bold text-tide-mist">Discs</h3>
    <ul className="min-h-0 flex-1 space-y-1 overflow-y-auto p-2 pt-0">
      {MUSIC_TRACKS.map((track) => {
        const isCurrent = track.id === current.id;
        return (
          <li key={track.id}>
            <button
              type="button"
              title={track.name}
              aria-current={isCurrent || undefined}
              onClick={() => onSelect(track)}
              className={`flex w-full cursor-pointer items-center gap-3 rounded-lg p-2 text-left ${FOCUS} ${isCurrent ? 'bg-tide-bar' : 'hover:bg-white/5'}`}
            >
              <Disc color={track.color} isSpinning={isCurrent && isPlaying} className="h-9 w-9" />
              <span className="min-w-0">
                <span className={`block font-mono text-xs font-bold ${isCurrent ? 'text-tide-glow' : 'text-white'}`}>{track.name}</span>
                <span className="block text-[11px] leading-snug text-tide-mist">{track.subtitle}</span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  </section>
);

export const MusicPlayerApp: React.FC<{ document?: { id: string } }> = ({ document: requested }) => {
  const { settings, setVolume, setIsMuted } = useSettings();
  const { volume, isMuted } = settings;
  const player = usePlayer(isMuted ? 0 : volume / 100);
  const { track, isPlaying, step, select } = player;

  // A disc opened from the File Explorer
  useEffect(() => {
    const disc = MUSIC_TRACKS.find(({ id }) => id === requested?.id);
    if (disc) select(disc);
  }, [requested, select]);
  const stepMs = getStepMs(track);

  const handleKeyDown = (event: React.KeyboardEvent): void => {
    if (event.key !== ' ') return;
    // A button that was reached with Tab does its own work
    if (event.target instanceof HTMLButtonElement) return;
    event.preventDefault();
    player.toggle();
  };

  return (
    <div
      tabIndex={-1}
      data-window-focus
      data-testid="music-player-app"
      onKeyDown={handleKeyDown}
      onClick={returnFocusAfterMouse}
      className="flex h-full w-full select-none flex-col bg-tide-deep text-tide-ice outline-none"
    >
      <div className="flex min-h-0 flex-1">
        <div className="flex min-w-0 flex-1 flex-col items-center justify-center gap-4 overflow-hidden px-6 py-4 text-center">
          <Disc testId="vinyl-cd-record" color={track.color} isSpinning={isPlaying} className="aspect-square h-[45%] max-h-72 min-h-28" />
          <div>
            <h2 className="font-mono text-xl font-bold text-white">{track.name}</h2>
            <p className="mt-0.5 text-xs text-tide-mist">{track.subtitle}</p>
          </div>
          <Visualizer isPlaying={isPlaying} getAnalyser={player.getAnalyser} />
        </div>
        <TrackList current={track} isPlaying={isPlaying} onSelect={select} />
      </div>

      <div className="flex shrink-0 items-center gap-4 border-t border-tide-line bg-tide-bar px-4 py-2.5">
        <div className="flex shrink-0 items-center gap-1.5">
          <button type="button" aria-label="Previous disc" title="Previous disc" onClick={() => player.skip(-1)} className={`${ROUND} h-8 w-8`}>
            <SkipBack className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label={isPlaying ? 'Pause' : 'Play'}
            title={isPlaying ? 'Pause (space bar)' : 'Play (space bar)'}
            onClick={player.toggle}
            className={`flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border-2 border-black bg-accent text-ink shadow-[0_3px_0_#000] hover:brightness-90 active:translate-y-[3px] active:shadow-none ${FOCUS}`}
          >
            {isPlaying ? <Pause className="h-5 w-5 fill-current" /> : <Play className="ml-0.5 h-5 w-5 fill-current" />}
          </button>
          <button type="button" aria-label="Next disc" title="Next disc" onClick={() => player.skip(1)} className={`${ROUND} h-8 w-8`}>
            <SkipForward className="h-4 w-4" />
          </button>
        </div>

        <div className="flex min-w-0 flex-1 items-center gap-2.5 font-mono text-[11px] tabular-nums">
          <span className="w-8 text-right">{formatTime(step * stepMs)}</span>
          <input
            type="range"
            min={0}
            max={TRACK_STEPS - 1}
            value={step}
            aria-label="Position in the track"
            aria-valuetext={formatTime(step * stepMs)}
            onChange={(event) => player.seek(Number(event.target.value))}
            className="slider min-w-0 flex-1"
            style={{ '--filled': `${(step / (TRACK_STEPS - 1)) * 100}%` } as React.CSSProperties}
          />
          <span className="w-8">{formatTime(TRACK_STEPS * stepMs)}</span>
        </div>

        <div className="flex w-32 shrink-0 items-center gap-1.5">
          <button type="button" aria-label={isMuted ? 'Turn sound on' : 'Turn sound off'} title={isMuted ? 'Turn sound on' : 'Turn sound off'} onClick={() => setIsMuted(!isMuted)} className={`${ROUND} h-8 w-8 shrink-0`}>
            {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
          <VolumeSlider volume={volume} isMuted={isMuted} onChange={setVolume} />
        </div>
      </div>
    </div>
  );
};
