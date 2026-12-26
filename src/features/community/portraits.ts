export interface Portrait {
  background: string;
  colors: Readonly<Record<string, string>>;
  /** One character per pixel; a dot shows the background. */
  rows: readonly string[];
}

export type PortraitId = keyof typeof PORTRAITS;

/** Original pixel drawings: 16 by 16, one character per pixel. */
export const PORTRAITS = {
  venti: {
    background: '#bfe8d8',
    colors: { g: '#2e8b6f', d: '#1f5f4d', w: '#ffffff', y: '#ffd75e', h: '#2b3550', t: '#4fd1c0', s: '#ffe0c8', k: '#1c2235', e: '#2aa198', m: '#d9705f' },
    rows: ['................', '....ggggggg.....', '..gggggggggwg...', '.gggggggggwyw...', '.dddddddddddwd..', '.hhhhhhhhhhhhhh.', '.hhhshhssshhshh.', '.hhsssssssssshh.', '.hhskkssssskkhh.', '.hhseesssseeshh.', '.hhssssmmsssshh.', '.hh.ssssssss.hh.', '.tt..wwyywww.tt.', '.tt.ggwwwwgg.tt.', '.t.gggggggggg.t.', '...gggggggggg...'],
  },
  huTao: {
    background: '#f3c9a8',
    colors: { b: '#2b1d1a', r: '#c23b2e', y: '#ffd75e', h: '#5a3325', s: '#ffe3cf', k: '#2b1d1a', e: '#d6402f', m: '#c9554a', w: '#ffffff' },
    rows: ['....bbbbbbb.....', '...bbbbbbbbb....', '...bbbbbbyybrr..', '...brrrrryyrrr..', '.bbbbbbbbbbbbbb.', '.hhhhhhhhhhhhhh.', '.hhhshhssshhshh.', '.hhsssssssssshh.', '.hhskksssskkshh.', '.hhsewsssewsshh.', '.hhssssmmsssshh.', '.hh.ssssssss.hh.', '.hh.bbrrrrbb.hh.', '.hh.bbbyybbb.hh.', '..h.brbbbbrb.h..', '....brbbbbrb....'],
  },
  zhongli: {
    background: '#e9d3a1',
    colors: { h: '#3a2620', o: '#c9792b', s: '#f6d4b5', k: '#241815', e: '#e0a020', m: '#a86a55', b: '#4a3328', y: '#e3b341', w: '#ffffff' },
    rows: ['................', '....hhhhhhhh....', '...hhhhhhhhhh...', '..hhhhhhhhhhhh..', '..hhhhhshhhhhh..', '..hhhhsshhshhh..', '..hhhssssssshh..', '..hssssssssssh..', '..hskksssskksh..', '..hsoessssoesh..', '..hssssssssssh..', '..hhsssmmssshh..', '...h.ssssss.hy..', '..bbbwwwwwwbbb..', '.bbbybbwwbbybbo.', '.bbbybbyybbybbo.'],
  },
  paimon: {
    background: '#23345e',
    colors: { y: '#ffd75e', h: '#f4f1ea', g: '#cfcadb', s: '#ffe3cf', k: '#2a2f4a', e: '#4a5fae', m: '#d9705f', p: '#ffb3a7', w: '#ffffff', b: '#1a2547' },
    rows: ['....y..yy..y....', '....yy.yy.yy....', '....yyyyyyyy....', '...hhhhhhhhhh...', '..hhhhhhhhhhhh..', '.hhhhhhhhhhhhhh.', '.hhhshhhsshhshh.', '.hhsssssssssshh.', '.hhskksssskkshh.', '.hhseesssseeshh.', '.hhppssmmsspphh.', '.gh.ssssssss.hg.', '.gg..wwbbww..gg.', '..g.wwwyywww.g..', '....wwwwwwww....', '...wwwwwwwwww...'],
  },
  nahida: {
    background: '#cfe8b0',
    colors: { h: '#f2f4ec', l: '#8fc26a', g: '#4f9a4a', s: '#ffe8d6', k: '#3a5a3a', e: '#57b04e', m: '#d98a78', w: '#ffffff', y: '#e6c65a' },
    rows: ['................', '....hhhhhhhh....', '..hhhhhhhhhhhh..', '..hhhhhhhhhgghh.', '.hhhhhhhhhgglgh.', '.hhhhhhhhhhggyh.', '.hhhshhssshhshh.', '.lhsssssssssshl.', 'llhskksssskkshll', '.hhseesssseeshh.', '.hhssssmmsssshh.', '.hh.ssssssss.hh.', 'hh...wwggww...hh', 'hh..wwlwwlww..hh', '.h..wwwyywww..h.', '...llwwwwwwll...'],
  },
  raiden: {
    background: '#d9c6f0',
    colors: { h: '#5b3f8c', d: '#432c6b', s: '#ffe3d3', k: '#2d1d4a', e: '#a65fd6', m: '#c46a7a', r: '#d1495b', y: '#ffd75e', w: '#ffffff' },
    rows: ['................', '....hhhhhhhhyy..', '...hhhhhhhhhyry.', '..hhhhhhhhhhhyy.', '..hhhhhhhhhhhr..', '.hhhhhhhhhhhhhh.', '.hhhhshhsshhshh.', '.hhsssssssssshh.', '.hhskksssskkshh.', '.hhseesssseeshh.', '.hhssssmmsssshh.', '.hh.ssssssss.hh.', '.dh..wssssw..hd.', '.dd.hhwrrwhh.dd.', '.dd.hhryyrhh.dd.', '..d.hhhrrhhh.d..'],
  },
  jinx: {
    background: '#f7b8d2',
    colors: { h: '#3aa6dc', d: '#2478ab', s: '#f3ddd6', k: '#23222e', e: '#ef4f9a', m: '#b03a5b', b: '#2a2733', p: '#ef4f9a', c: '#5fb0d8' },
    rows: ['................', '....hhhhhhhh....', '...hhhhhhhhhh...', '..hhhhhhhhhhhh..', '.dhhhhhhhhhhhhd.', '.dhhhhhhhhssshd.', 'dd.hhhhhsssss.dd', 'dd.hhssssssss.dd', 'hh.skksssskks.hh', 'hh.seesssseess.h', 'dd.sssssssms..dd', 'dd..ssmmmmss..dd', 'hh...ssssss...hh', 'hh..bbssssbb..hh', 'dd..bpbbbbpbc.dd', 'dd..bbpbbpbcc.dd'],
  },
  link: {
    background: '#cfe6a8',
    colors: { g: '#3f9142', d: '#2c6b31', h: '#e3b04b', s: '#ffdcb8', k: '#3a2a1a', e: '#3a7bd5', m: '#b8684a', b: '#7a4f2a', y: '#ffd75e' },
    rows: ['.......gggg.....', '.....gggggggg...', '....ggggggggggg.', '...ggggggggg.ggg', '..dddddddddd..gg', '..hhhhhhhhhhh..g', '.hhhhshhshhhhh..', '.hhssssssssshh..', 'sshskkssskkshss.', '.shseessseeshs..', '..hsssssssssh...', '...ssssmmsss....', '....sssssss.....', '..ggggsssgggg...', '.gggggbbbggggg..', '.gggbbbybbbggg..'],
  },
  glados: {
    background: '#20262d',
    colors: { w: '#e8ecef', g: '#aeb8c0', d: '#6b7680', k: '#11151a', o: '#ffb52e', y: '#fff0b0' },
    rows: ['......d..d......', '.....dd..dd.....', '....dddddddd....', '...ggggggggggg..', '..gwwwwwwwwwwg..', '..gwwwwwwwwwwg..', '.gwwwkkkkkkwwwg.', '.gwwkkooookkwwg.', '.gwwkooyyookwwg.', '.gwwkooyyookwwg.', '.gwwkkooookkwwg.', '.gwwwkkkkkkwwwg.', '..gwwwwwwwwwwg..', '..dgwwwwwwwwgd..', '...dggggggggd...', '.....dddddd.....'],
  },
  geralt: {
    background: '#b9b4a6',
    colors: { h: '#eeeeea', g: '#c4c4be', s: '#e8c2a0', k: '#2d2622', e: '#f2b632', r: '#b56a55', b: '#d8d5cd', l: '#4a3a30', y: '#d8dde2' },
    rows: ['................', '.....hhhhhh.....', '...hhhhhhhhhh...', '..hhhhhhhhhhhh..', '..hhhhssssshhh..', '..hhssssssrshh..', '..hhssssssrshh..', '..hskkssssrksh..', '..hsekssssresh..', '..hsssssssrssh..', '..hsbbbbbbbbsh..', '..hbbbkkkkbbbh..', '..g.bbbbbbbb.g..', '..lll.bbbb.lll..', '.llylllyylllyll.', '.lllyllyyllylll.'],
  },
  kirby: {
    background: '#a9dcf5',
    colors: { p: '#ff9ec4', d: '#e8709f', k: '#2a1f3d', b: '#3f63d6', w: '#ffffff', c: '#ff6f91', m: '#b3264a', r: '#d8304f' },
    rows: ['................', '................', '.....pppppp.....', '...pppppppppp...', '..ppppwppwpppp..', '..ppppkppkpppp..', '.pppppkppkppppp.', 'pppppkkppkkppppp', 'ppppppbppbpppppp', 'pppccppppppccppp', '.ppppppmmpppppp.', '..pppppmmppppp..', '..dppppppppppd..', '..rrdppppppdrr..', '.rrrrrd..drrrrr.', '..rrrr....rrrr..'],
  },
  luffy: {
    background: '#8fd0ee',
    colors: { y: '#f2cf6b', d: '#d3a63f', r: '#d8342c', h: '#1d1a1c', s: '#f8cfa6', k: '#1d1a1c', w: '#ffffff', m: '#8d2f2a', c: '#c98a68' },
    rows: ['.....yyyyyy.....', '....yyyyyyyy....', '....yydyydyy....', '....rrrrrrrr....', 'yyyyyyyyyyyyyyyy', '.dddddddddddddd.', '..hhhshhshhhhh..', '..hssssssssssh..', '..hswkssswkssh..', '..hswkssswkssh..', '...scsssssssss..', '...swwwwwwwwss..', '....swwwwwws....', '.....ssssss.....', '...rrrssssrrr...', '..rrrrrssrrrrr..'],
  },
} as const satisfies Record<string, Portrait>;

const VISITOR_SIZE = 8;
const VISITOR_COLORS = [
  { background: '#ffd9c2', body: '#e0633f' },
  { background: '#c9ecdf', body: '#23836b' },
  { background: '#d5dcfb', body: '#4a5fc7' },
  { background: '#f7d3e4', body: '#b8437e' },
  { background: '#fbeab4', body: '#b9791c' },
  { background: '#dcd3f3', body: '#6f4db3' },
] as const;

/** FNV-1a: small, and the same everywhere. */
function hashText(text: string): number {
  return Array.from(text).reduce((hash, character) => Math.imul(hash ^ (character.codePointAt(0) ?? 0), 0x01000193) >>> 0, 0x811c9dc5);
}

/** A little creature made from the comment's id, so everyone sees the same one. */
export function drawVisitor(id: string): Portrait {
  const hash = hashText(id);
  const { background, body } = VISITOR_COLORS[hashText(`${id} colour`) % VISITOR_COLORS.length];
  const isFilled = (x: number, y: number): boolean => {
    const isCore = x >= 2 && y >= 2 && y <= 5;
    const isEdge = y === 0 || y === VISITOR_SIZE - 1;
    return isCore || (((hash >>> (y * 4 + x)) & 1) === 1 && !(isEdge && x === 0));
  };
  const rows = Array.from({ length: VISITOR_SIZE }, (_, y) => {
    const half = Array.from({ length: VISITOR_SIZE / 2 }, (_, x) => {
      if (y === 3 && x === 2) return 'k';
      return isFilled(x, y) ? 'b' : '.';
    });
    return [...half, ...[...half].reverse()].join('');
  });
  return { background, colors: { b: body, k: '#15202b' }, rows };
}
