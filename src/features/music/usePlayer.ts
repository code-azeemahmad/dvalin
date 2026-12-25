import { useCallback, useEffect, useRef, useState } from 'react';
import { INSTRUMENTS } from './instruments';
import { getStepMs, MUSIC_TRACKS, MusicTrack, TRACK_STEPS } from './tracks';

interface Sound {
  ctx: AudioContext;
  volume: GainNode;
  analyser: AnalyserNode;
}

const ANALYSER_SIZE = 2048;

function openSound(loudness: number): Sound | null {
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  const ctx = new AudioCtx();
  const volume = ctx.createGain();
  volume.gain.value = loudness;
  volume.connect(ctx.destination);
  const analyser = ctx.createAnalyser();
  analyser.fftSize = ANALYSER_SIZE;
  volume.connect(analyser);
  return { ctx, volume, analyser };
}

export interface Player {
  track: MusicTrack;
  isPlaying: boolean;
  /** 0 to TRACK_STEPS - 1 */
  step: number;
  toggle: () => void;
  /** Puts in a disc and waits for Play. */
  select: (track: MusicTrack) => void;
  /** Puts in the next or an earlier disc and waits for Play. */
  skip: (by: number) => void;
  seek: (step: number) => void;
  /** Null until something has been played. */
  getAnalyser: () => AnalyserNode | null;
}

/** Plays the discs. Loudness goes from 0 to 1 and can change during a track. */
export function usePlayer(loudness: number): Player {
  const [track, setTrack] = useState<MusicTrack>(MUSIC_TRACKS[0]);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [step, setStep] = useState<number>(0);
  const soundRef = useRef<Sound | null>(null);
  const stepRef = useRef<number>(0);
  const loudnessRef = useRef<number>(loudness);

  useEffect(() => {
    loudnessRef.current = loudness;
    if (soundRef.current) soundRef.current.volume.gain.value = loudness;
  }, [loudness]);

  const seek = useCallback((next: number): void => {
    stepRef.current = next;
    setStep(next);
  }, []);

  useEffect(() => {
    if (!isPlaying) return;
    const playStep = (): void => {
      soundRef.current ??= openSound(loudnessRef.current);
      const sound = soundRef.current;
      if (!sound) return;
      if (sound.ctx.state === 'suspended') void sound.ctx.resume().catch(() => undefined); // Tried again with the next note
      const { melodyNotes, bassNotes, genre } = track;
      const current = stepRef.current;
      const bass = bassNotes[Math.floor(current / 2) % bassNotes.length];
      INSTRUMENTS[genre](sound.ctx, sound.volume, melodyNotes[current % melodyNotes.length], bass);
      setStep(current);
      stepRef.current = (current + 1) % TRACK_STEPS;
    };
    const timer = window.setInterval(playStep, getStepMs(track));
    return () => clearInterval(timer);
  }, [isPlaying, track]);

  useEffect(
    () => () => {
      void soundRef.current?.ctx.close().catch(() => undefined); // Already closed
      soundRef.current = null;
    },
    []
  );

  const select = useCallback(
    (next: MusicTrack): void => {
      setTrack(next);
      seek(0);
      setIsPlaying(false);
    },
    [seek]
  );

  const skip = (by: number): void => {
    const index = MUSIC_TRACKS.findIndex(({ id }) => id === track.id);
    select(MUSIC_TRACKS[(index + by + MUSIC_TRACKS.length) % MUSIC_TRACKS.length]);
  };

  return {
    track,
    isPlaying,
    step,
    toggle: () => setIsPlaying(!isPlaying),
    select,
    skip,
    seek,
    getAnalyser: () => soundRef.current?.analyser ?? null,
  };
}
