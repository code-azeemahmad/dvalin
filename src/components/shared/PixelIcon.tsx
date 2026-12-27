import React from 'react';
import { PixelArt } from './PixelArt';

const COLORS: Record<string, string> = {
  k: '#15202b',
  w: '#ffffff',
  o: '#f5792a',
  b: '#2f8ba6',
  s: '#9fb4b8',
  g: '#1f9d55',
  y: '#ffd75e',
  r: '#e0473c',
  l: '#d3f1f7',
  c: '#d97757',
};

/** One character per pixel, in square drawings; a dot is transparent. */
const ICONS = {
  book: ['............', '.kkkk..kkkk.', '.kwwwkkwwwk.', '.kwsswwsswk.', '.kwwwwwwwwk.', '.kwsswwsswk.', '.kwwwwwwwwk.', '.kwsswwsswk.', '.kwwwkkwwwk.', '.kkkk..kkkk.', '............', '............'],
  chat: ['............', '.kkkkkkkkkk.', '.kooooooook.', '.kowwwwwwok.', '.kooooooook.', '.kowwwwoook.', '.kooooooook.', '.kkkkokkkkk.', '....kok.....', '....kk......', '....k.......', '............'],
  branch: ['............', '..kkk..kkk..', '..kgk..kbk..', '..kkk..kkk..', '...k....k...', '...k....k...', '...kkkkkk...', '...k........', '..kkk.......', '..kyk.......', '..kkk.......', '............'],
  lens: ['............', '...kkkk.....', '..kwwbbk....', '.kwwbbbbk...', '.kwbbbbbk...', '.kbbbbbbk...', '.kbbbbbbk...', '..kbbbbk....', '...kkkkkk...', '.......kyk..', '........kyk.', '.........kk.'],
  shelf: ['............', '.kkk.kkk.kk.', '.krkkbkkkyk.', '.krkkbkgkyk.', '.kwkkbkgkwk.', '.krkkwkgkyk.', '.krkkbkwkyk.', '.krkkbkgkyk.', '.krkkbkgkyk.', 'kkkkkkkkkkkk', 'kooooooooook', 'kkkkkkkkkkkk'],
  weather: ['....k.......', '.k..k..k....', '..kyyyk.....', '..yyyyykkk..', 'kkyyyykwwwk.', '..yyykwwwwwk', '..kkkwwwwwwk', '.kwwwwwwwwwk', '.kwwwwwwwssk', '..kkkkkkkkk.', '..b..b..b...', '.b..b..b....'],
  paper: ['............', '.kkkkkkkkk..', '.kwwwwwwwkk.', '.kwkkkkkwkk.', '.kwwwwwwwkk.', '.kwbbwsswkk.', '.kwbbwwwwkk.', '.kwbbwsswkk.', '.kwwwwwwwkk.', '.kwssssswkk.', '.kkkkkkkkkk.', '............'],
  rocket: ['.....kk.....', '....kwwk....', '....kwwk....', '...kwbbwk...', '...kwbbwk...', '...kwwwwk...', '..kkwwwwkk..', '.krkwwwwkrk.', '.krkwwwwkrk.', '.kk.kkkk.kk.', '.....oy.....', '.....oo.....'],
  house: ['.....kk.....', '....krrk....', '...krrrrk...', '..krrrrrrk..', '.krrrrrrrrk.', 'kkkkkkkkkkkk', '.kwwwwwwwwk.', '.kwbbwwkkwk.', '.kwbbwwkokk.', '.kwwwwwkokk.', '.kkkkkkkkkk.', '............'],
  star: ['.....kk.....', '....kyyk....', '....kyyk....', 'kkkkyyyykkkk', 'kyyyyyyyyyyk', '.kyyyyyyyyk.', '..kyyyyyyk..', '..kyyyyyyk..', '.kyyykkyyyk.', '.kyykk.kyyk.', '.kkk....kkk.', '............'],
  screen: ['kkkkkkkkkkkk', 'kssssssssssk', 'ksbbbbbbbbsk', 'ksbwbbbbwbsk', 'ksbbbbbbbbsk', 'ksbwbbbbwbsk', 'ksbbwwwwbbsk', 'ksbbbbbbbbsk', 'kssssssssgsk', 'kkkkkkkkkkkk', '...kkkkkk...', '..kkkkkkkk..'],
  calculator: ['................', '..kkkkkkkkkkkk..', '..kbbbbbbbbbbk..', '..kbllllllllbk..', '..kbllllklklbk..', '..kbllllllllbk..', '..kbbbbbbbbbbk..', '..kbwwbwwboobk..', '..kbwwbwwboobk..', '..kbbbbbbbbbbk..', '..kbwwbwwbyybk..', '..kbwwbwwbyybk..', '..kbbbbbbbbbbk..', '..kbwwwwwbyybk..', '..kkkkkkkkkkkk..', '................'],
  sliders: ['................', '.kkkkkkkkkkkkkk.', '.kbbbbbbbbbbbbk.', '.kbbyyybbbbbbbk.', '.kbkyyykkkkkkbk.', '.kbbyyybbbbbbbk.', '.kbbbbbbbbbbbbk.', '.kbbbbbbooobbbk.', '.kbkkkkkoookkbk.', '.kbbbbbbooobbbk.', '.kbbbbbbbbbbbbk.', '.kbbbwwwbbbbbbk.', '.kbkkwwwkkkkkbk.', '.kbbbwwwbbbbbbk.', '.kbbbbbbbbbbbbk.', '.kkkkkkkkkkkkkk.'],
  crab: ['.................', '.................', '.................', '..ccccccccccccc..', '..ccccccccccccc..', '..cckccccccckcc..', '..cckccccccckcc..', 'ccccccccccccccccc', 'ccccccccccccccccc', '..ccccccccccccc..', '..ccccccccccccc..', '..c.c.......c.c..', '..c.c.......c.c..', '.................', '.................', '.................', '.................'],
  guestbook: ['................', '.kkkkkk..kkkkkk.', 'kowwwwwkkwwwwwok', 'kowrwrwkkwwywwok', 'korrrrrkkyyyyyok', 'kowrrrwkkwyyywok', 'kowwrwwkkwywywok', 'kowwwwwkkwwwwwok', 'kosssswkkwssssok', 'kowwwwwkkwwwwwok', 'kosssswkkwssssok', 'kowwwwwkkwwwwwok', 'kooooookkooooook', '.kkkkkkkkkkkkkk.', '................', '................'],
  pickaxe: ['............', '..kkkkkk....', '.ksssssskk..', '..kkkksssok.', '.....kkoosk.', '.....kookssk', '....kook.ksk', '...kook..ksk', '..kook...ksk', '.kook.....k.', '.kkk........', '............'],
  mind: ['kkk.........', 'kbkkk.......', 'kkk..k......', '......kkkk..', 'kkk..kyyyyk.', 'kokkkywwyyyk', 'kokkkywyyyyk', 'kkk..kyyyyk.', '......kkkk..', 'kkk..k......', 'kgkkk.......', 'kkk.........'],
  note: ['............', '..kkkkkkk...', '..kwwwwwkk..', '..kwwwwwkkk.', '..kwsssswwk.', '..kwwwwwwwk.', '..kwssssswk.', '..kwwwwwwwk.', '..kwsssswwk.', '..kwwwwwwwk.', '..kkkkkkkkk.', '............'],
  picture: ['............', 'kkkkkkkkkkkk', 'kwwwwwwwwwwk', 'kwbbbbbbbbwk', 'kwbbbbbyybwk', 'kwbbbbbyybwk', 'kwbgbbbbbbwk', 'kwgggbbgbbwk', 'kwggggggggwk', 'kwwwwwwwwwwk', 'kkkkkkkkkkkk', '............'],
  disc: ['....kkkk....', '..kkrrrrkk..', '.krrrrrrrrk.', '.krrrrrrwrk.', 'krrrkkkkrwrk', 'krrrkwwkrrrk', 'krrrkwwkrrrk', 'krrrkkkkrrrk', '.krrrrrrrrk.', '.krrrrrrrrk.', '..kkrrrrkk..', '....kkkk....'],
  info: ['............', '...kkkkkk...', '..kbbbbbbk..', '.kbbbwwbbbk.', '.kbbbbbbbbk.', '.kbbwwwbbbk.', '.kbbbwwbbbk.', '.kbbbwwbbbk.', '.kbbwwwwbbk.', '..kbbbbbbk..', '...kkkkkk...', '............'],
  power: ['............', '.....kk.....', '..kk.kk.kk..', '.krrkkkkrrk.', '.krk.kk.krk.', 'krrk.kk.krrk', 'krrk....krrk', 'krrk....krrk', '.krrk..krrk.', '.krrrkkrrrk.', '..krrrrrrk..', '...kkkkkk...'],
} as const;

export type PixelIconName = keyof typeof ICONS;

/** Drawn like the dock's icons: black outlines on a porcelain tile. */
export const PixelIcon: React.FC<{ name: PixelIconName; className?: string }> = ({ name, className }) => (
  <PixelArt colors={COLORS} rows={ICONS[name]} className={className} />
);
