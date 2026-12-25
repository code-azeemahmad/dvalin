export type MusicGenre = 'chiptune' | 'synthwave' | 'ambient' | 'funk' | 'arcade' | 'jazz';

export interface MusicTrack {
  id: string;
  name: string;
  subtitle: string;
  color: string;
  genre: MusicGenre;
  bpm: number;
  melodyNotes: number[];
  bassNotes: number[];
}

export const MUSIC_TRACKS: MusicTrack[] = [
  {
    id: 'green',
    name: 'GREEN',
    subtitle: 'Pixel Records. Stereo audio.',
    color: '#15803d',
    genre: 'chiptune',
    bpm: 128,
    melodyNotes: [261.63, 329.63, 392.0, 523.25, 392.0, 329.63, 440.0, 392.0, 349.23, 392.0, 440.0, 523.25, 587.33, 523.25, 392.0, 329.63],
    bassNotes: [130.81, 130.81, 164.81, 174.61, 196.0, 174.61, 164.81, 130.81],
  },
  {
    id: 'purple',
    name: 'PURPLE',
    subtitle: 'Dreamy Lo-Fi Synthwave. Mellow Pads.',
    color: '#7e22ce',
    genre: 'synthwave',
    bpm: 84,
    melodyNotes: [293.66, 349.23, 440.0, 523.25, 440.0, 349.23, 392.0, 329.63, 293.66, 349.23, 440.0, 392.0, 349.23, 329.63, 293.66, 261.63],
    bassNotes: [73.42, 73.42, 87.31, 87.31, 98.0, 98.0, 82.41, 73.42],
  },
  {
    id: 'silver',
    name: 'SILVER',
    subtitle: 'Celestial Space Ambient. Crystal Bells.',
    color: '#64748b',
    genre: 'ambient',
    bpm: 96,
    melodyNotes: [349.23, 440.0, 523.25, 659.25, 698.46, 659.25, 523.25, 440.0, 392.0, 493.88, 587.33, 659.25, 587.33, 493.88, 440.0, 349.23],
    bassNotes: [87.31, 87.31, 110.0, 110.0, 98.0, 98.0, 87.31, 87.31],
  },
  {
    id: 'blue',
    name: 'BLUE',
    subtitle: 'Funky Electro Disco Groove. Slap Bass.',
    color: '#1d4ed8',
    genre: 'funk',
    bpm: 118,
    melodyNotes: [196.0, 246.94, 293.66, 392.0, 329.63, 293.66, 392.0, 440.0, 392.0, 329.63, 293.66, 246.94, 220.0, 246.94, 293.66, 196.0],
    bassNotes: [98.0, 196.0, 98.0, 146.83, 110.0, 220.0, 110.0, 98.0],
  },
  {
    id: 'red',
    name: 'RED',
    subtitle: 'Arcade Rush & Beats. Fast 8-Bit Action.',
    color: '#b91c1c',
    genre: 'arcade',
    bpm: 148,
    melodyNotes: [329.63, 392.0, 493.88, 659.25, 622.25, 587.33, 523.25, 493.88, 440.0, 493.88, 523.25, 587.33, 659.25, 587.33, 493.88, 392.0],
    bassNotes: [82.41, 164.81, 82.41, 196.0, 110.0, 220.0, 98.0, 82.41],
  },
  {
    id: 'gold',
    name: 'GOLD',
    subtitle: 'Golden Sunset Jazz. Smooth Chords.',
    color: '#b45309',
    genre: 'jazz',
    bpm: 90,
    melodyNotes: [233.08, 293.66, 349.23, 466.16, 440.0, 349.23, 293.66, 261.63, 293.66, 349.23, 440.0, 466.16, 523.25, 466.16, 349.23, 293.66],
    bassNotes: [116.54, 116.54, 146.83, 130.81, 110.0, 146.83, 116.54, 116.54],
  },
];

/** A track repeats after this many steps; every step plays one melody note. */
export const TRACK_STEPS = 64;

export const getStepMs = ({ bpm }: MusicTrack): number => Math.round((60 / bpm / 2) * 1000);
