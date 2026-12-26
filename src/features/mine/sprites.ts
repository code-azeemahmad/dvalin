import type { Tile } from './types';

/** A tile is this many art pixels wide and high. */
export const ART = 16;

/** The rock changes colour where better gems begin. */
export interface Band {
  from: number;
  base: string;
  dark: string;
  light: string;
  cave: string;
  caveLight: string;
}

export const BANDS: readonly Band[] = [
  { from: 60, base: '#4a3363', dark: '#372549', light: '#66497f', cave: '#150d1f', caveLight: '#1f142c' },
  { from: 30, base: '#474c69', dark: '#363a53', light: '#616887', cave: '#10121c', caveLight: '#191c2a' },
  { from: 15, base: '#75402f', dark: '#5a3024', light: '#935541', cave: '#1b0f0c', caveLight: '#281713' },
  { from: 0, base: '#6d4c31', dark: '#553a25', light: '#896444', cave: '#19120d', caveLight: '#261b13' },
];

export const getBand = (depth: number): Band => BANDS.find(({ from }) => depth >= from) ?? BANDS[BANDS.length - 1];

export interface Sprite {
  colors: Readonly<Record<string, string>>;
  rows: readonly string[];
}

/** What lies in the rock. Every kind has its own shape, not only its own colour. */
export const FINDS: Partial<Record<Tile, Sprite>> = {
  copper: {
    colors: { d: '#8a4423', m: '#d07a3c', l: '#ffb877' },
    rows: ['................', '................', '................', '.....ddd........', '....dllmd.......', '....dlmmd..dd...', '....dmmmd.dlmd..', '.....ddd..dmmd..', '...........dd...', '..dd............', '.dlmd...ddd.....', '.dmmd..dllmd....', '..dd...dlmmmd...', '.......dmmmmd...', '........dddd....', '................'],
  },
  silver: {
    colors: { d: '#5d6b7b', m: '#b9c7d3', l: '#ffffff' },
    rows: ['................', '................', '.........dd.....', '........dlmd....', '...dd...dlmd....', '..dlmd.dlmmd....', '..dlmd.dlmd.....', '..dlmmddlmd.....', '...dlmdlmmd.dd..', '...dlmdlmd.dlmd.', '....dlmlmddlmd..', '....dlmmmdlmmd..', '.....dmmmmmmd...', '......dddddd....', '................', '................'],
  },
  ruby: {
    colors: { d: '#7d1230', m: '#e02c50', l: '#ff8fa3', w: '#ffffff' },
    rows: ['................', '................', '................', '....dddddddd....', '...dllmllmmmd...', '..dlwlmlllmmmd..', '.dlwllmllllmmmd.', '.dddddddddddddd.', '..dlmmlllmmmmd..', '...dlmmllmmmd...', '....dlmllmmd....', '.....dlmlmd.....', '......dlmd......', '.......dd.......', '................', '................'],
  },
  mithril: {
    colors: { d: '#23698c', m: '#5fd2f5', l: '#c3f5ff', w: '#ffffff' },
    rows: ['.......dd.......', '......dlmd......', '......dlmd......', '..d..dlwlmd..d..', '..dd.dlwlmd.dd..', '..dlddlwlmddmd..', '...dlmlwlmlmd...', '....dlmwmlmd....', '....dmlwlmmd....', '...dlmlwlmlmd...', '..dlddlwlmddmd..', '..dd.dlwlmd.dd..', '..d..dlmlmd..d..', '......dlmd......', '......dmmd......', '.......dd.......'],
  },
  flask: {
    colors: { d: '#5a3d12', c: '#a9713a', g: '#cfe8df', y: '#ffc93d', l: '#fff0a6', o: '#e08f1f' },
    rows: ['................', '................', '......dccd......', '......dccd......', '.....dddddd.....', '......dggd......', '......dggd......', '.....dgggd......', '....dggggyd.....', '...dglyyyyyd....', '...dllyyyyod....', '...dlyyyyyod....', '...dyyyyyood....', '....dyyoood.....', '.....ddddd......', '................'],
  },
};

export const BOULDER: Sprite = {
  colors: { k: '#2b2830', d: '#605a68', m: '#88818f', l: '#aca5b2', w: '#cdc7d1' },
  rows: ['.....kkkkkk.....', '...kkllllmmkk...', '..kllwwlllmmmk..', '.kllwwllllmmmmk.', '.klwwllllmmmmdk.', 'kllwlllmmmddmddk', 'kllllllmmdmmmddk', 'kllllmmmmmmmmddk', 'klllmmmmmmmdmddk', 'kmllmddmmmmmdddk', 'kmmmdmmmmmmddddk', '.kmmmmmmmmdddkk.', '.kmmmmmdmddddkk.', '..kdmmddddddkk..', '...kkddddddkk...', '.....kkkkkk.....'],
};

const DWARF_COLORS = {
  h: '#d3dde6', H: '#8494a5', y: '#fff3b0', Y: '#ffc93d', f: '#f3bd92', F: '#d9946b', k: '#1d1512', b: '#d9692c', B: '#a84a1c', c: '#3b82b8', C: '#275a85', t: '#5b3a22', g: '#ffd75e',
};
const BODY = ['................', '.....hhhhhh.....', '....hhhhhhhh....', '...hhhhhhhhyy...', '...HHHHHHHHYY...', '....fffkfffk....', '....ffffffFF....', '...bbfffffbbb...', '...bbbbbbbbbb...', '..ccbbbbbbbbcc..', '..cccBbbbbBccc..', '..ffCcBbbBcCff..', '....tttggttt....'];
/** Standing, then two steps */
export const DWARF: readonly Sprite[] = [
  ['....CCCCCCCC....', '....CCC..CCC....', '....kkk..kkkk...'],
  ['....CCCCCCCC....', '...CCC...CCCk...', '...kk.....kk....'],
  ['....CCCCCCCC....', '.....CCCCC......', '.....kkkkkk.....'],
].map((legs) => ({ colors: DWARF_COLORS, rows: [...BODY, ...legs] }));

/** Drawn with its handle's end in the bottom left corner, where the hand holds it */
export const PICKAXE: Sprite = {
  colors: { w: '#9a6234', W: '#6f4322', g: '#e3ebf2', G: '#8b99a8' },
  rows: ['...gggg...', '.....gggg.', '.......ggg', '......wwgg', '.....wW.gg', '....wW..gG', '...wW...gG', '..wW....G.', '.wW.......', 'wW........'],
};
