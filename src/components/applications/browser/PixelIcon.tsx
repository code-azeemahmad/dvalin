import React from 'react';

const COLORS: Record<string, string> = {
  k: '#15202b',
  w: '#ffffff',
  o: '#f5792a',
  b: '#2f8ba6',
  s: '#9fb4b8',
  g: '#1f9d55',
  y: '#ffd75e',
  r: '#e0473c',
};

/** One character per pixel, 12 by 12; a dot is transparent. */
const ICONS = {
  book: ['............', '.kkkk..kkkk.', '.kwwwkkwwwk.', '.kwsswwsswk.', '.kwwwwwwwwk.', '.kwsswwsswk.', '.kwwwwwwwwk.', '.kwsswwsswk.', '.kwwwkkwwwk.', '.kkkk..kkkk.', '............', '............'],
  chat: ['............', '.kkkkkkkkkk.', '.kooooooook.', '.kowwwwwwok.', '.kooooooook.', '.kowwwwoook.', '.kooooooook.', '.kkkkokkkkk.', '....kok.....', '....kk......', '....k.......', '............'],
  branch: ['............', '..kkk..kkk..', '..kgk..kbk..', '..kkk..kkk..', '...k....k...', '...k....k...', '...kkkkkk...', '...k........', '..kkk.......', '..kyk.......', '..kkk.......', '............'],
  chip: ['...k.kk.k...', '..kkkkkkkk..', '..kbbbbbbk..', 'kkkbwwwwbkkk', '..kbwbbwbk..', 'kkkbwbbwbkkk', 'kkkbwbbwbkkk', '..kbwbbwbk..', 'kkkbwwwwbkkk', '..kbbbbbbk..', '..kkkkkkkk..', '...k.kk.k...'],
  lens: ['............', '...kkkk.....', '..kwwbbk....', '.kwwbbbbk...', '.kwbbbbbk...', '.kbbbbbbk...', '.kbbbbbbk...', '..kbbbbk....', '...kkkkkk...', '.......kyk..', '........kyk.', '.........kk.'],
  shelf: ['............', '.kkk.kkk.kk.', '.krkkbkkkyk.', '.krkkbkgkyk.', '.kwkkbkgkwk.', '.krkkwkgkyk.', '.krkkbkwkyk.', '.krkkbkgkyk.', '.krkkbkgkyk.', 'kkkkkkkkkkkk', 'kooooooooook', 'kkkkkkkkkkkk'],
  weather: ['....k.......', '.k..k..k....', '..kyyyk.....', '..yyyyykkk..', 'kkyyyykwwwk.', '..yyykwwwwwk', '..kkkwwwwwwk', '.kwwwwwwwwwk', '.kwwwwwwwssk', '..kkkkkkkkk.', '..b..b..b...', '.b..b..b....'],
  paper: ['............', '.kkkkkkkkk..', '.kwwwwwwwkk.', '.kwkkkkkwkk.', '.kwwwwwwwkk.', '.kwbbwsswkk.', '.kwbbwwwwkk.', '.kwbbwsswkk.', '.kwwwwwwwkk.', '.kwssssswkk.', '.kkkkkkkkkk.', '............'],
  rocket: ['.....kk.....', '....kwwk....', '....kwwk....', '...kwbbwk...', '...kwbbwk...', '...kwwwwk...', '..kkwwwwkk..', '.krkwwwwkrk.', '.krkwwwwkrk.', '.kk.kkkk.kk.', '.....oy.....', '.....oo.....'],
  house: ['.....kk.....', '....krrk....', '...krrrrk...', '..krrrrrrk..', '.krrrrrrrrk.', 'kkkkkkkkkkkk', '.kwwwwwwwwk.', '.kwbbwwkkwk.', '.kwbbwwkokk.', '.kwwwwwkokk.', '.kkkkkkkkkk.', '............'],
  star: ['.....kk.....', '....kyyk....', '....kyyk....', 'kkkkyyyykkkk', 'kyyyyyyyyyyk', '.kyyyyyyyyk.', '..kyyyyyyk..', '..kyyyyyyk..', '.kyyykkyyyk.', '.kyykk.kyyk.', '.kkk....kkk.', '............'],
  screen: ['kkkkkkkkkkkk', 'kssssssssssk', 'ksbbbbbbbbsk', 'ksbwbbbbwbsk', 'ksbbbbbbbbsk', 'ksbwbbbbwbsk', 'ksbbwwwwbbsk', 'ksbbbbbbbbsk', 'kssssssssgsk', 'kkkkkkkkkkkk', '...kkkkkk...', '..kkkkkkkk..'],
} as const;

export type PixelIconName = keyof typeof ICONS;

/** Drawn like the dock's icons: black outlines on a porcelain tile. */
export const PixelIcon: React.FC<{ name: PixelIconName; className?: string }> = ({ name, className }) => (
  <svg viewBox="0 0 12 12" shapeRendering="crispEdges" aria-hidden="true" className={className}>
    {ICONS[name].flatMap((row, y) =>
      Array.from(row, (pixel, x) => (COLORS[pixel] ? <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={COLORS[pixel]} /> : null))
    )}
  </svg>
);
