/** Block letters, five rows high. One '#' is a cell of BRICKS_PER_CELL by BRICKS_PER_CELL bricks. */
const LETTERS: Record<string, string> = {
  A: '#### #..# #### #..# #..#',
  B: '###. #..# ###. #..# ###.',
  C: '#### #... #... #... ####',
  D: '###. #..# #..# #..# ###.',
  E: '#### #... ###. #... ####',
  F: '#### #... ###. #... #...',
  G: '#### #... #.## #..# ####',
  H: '#..# #..# #### #..# #..#',
  I: '### .#. .#. .#. ###',
  J: '..## ...# ...# #..# ####',
  K: '#..# #.#. ##.. #.#. #..#',
  L: '#... #... #... #... ####',
  M: '#...# ##.## #.#.# #...# #...#',
  N: '#...# ##..# #.#.# #..## #...#',
  O: '#### #..# #..# #..# ####',
  P: '#### #..# #### #... #...',
  Q: '#### #..# #..# #.## ####',
  R: '#### #..# ###. #..# #..#',
  S: '#### #... #### ...# ####',
  T: '##### ..#.. ..#.. ..#.. ..#..',
  U: '#..# #..# #..# #..# ####',
  V: '#...# #...# #...# .#.#. ..#..',
  W: '#...# #...# #.#.# ##.## #...#',
  X: '#...# .#.#. ..#.. .#.#. #...#',
  Y: '#...# .#.#. ..#.. ..#.. ..#..',
  Z: '#### ..## .##. ##.. ####',
  0: '.##. #..# #..# #..# .##.',
  1: '##. .#. .#. .#. ###',
  2: '###. ...# .##. #... ####',
  3: '###. ...# .##. ...# ###.',
  4: '#..# #..# #### ...# ...#',
  5: '#### #... ###. ...# ###.',
  6: '.### #... ###. #..# .##.',
  7: '#### ...# ..#. .#.. .#..',
  8: '.##. #..# .##. #..# .##.',
  9: '.##. #..# .### ...# ###.',
  '!': '# # # . #',
  '?': '###. ...# .##. .... .#..',
  '.': '. . . . #',
  ',': '.. .. .. .# #.',
  "'": '# # . . .',
  '-': '... ... ### ... ...',
  '+': '... .#. ### .#. ...',
  ':': '. # . # .',
};

export const DEFAULT_WORDS = 'CLAUDE CODE';
export const MAX_LETTERS = 16;
export const BRICKS_PER_CELL = 2;
const ROWS = 5;
/** Between lines, in cells */
const LINE_GAP = 1.5;
/** Shared by a letter and the offset outline behind it */
const LETTER_GAP = 1;
const MAX_CELL = 64;

/** Keeps what can be built from bricks. */
export function cleanWords(text: string): string {
  return Array.from(text.toUpperCase())
    .filter((letter) => letter === ' ' || LETTERS[letter])
    .join('')
    .replace(/^ +/, '')
    .replace(/ {2,}/g, ' ')
    .slice(0, MAX_LETTERS);
}

export interface BrickPlace {
  /** The same for a brick that stays when more is typed */
  key: string;
  /** Which letter of the text it belongs to */
  letter: number;
  x: number;
  y: number;
}

export interface Layout {
  brick: number;
  /** In building order */
  places: BrickPlace[];
}

const getWidth = (letter: string): number => LETTERS[letter].indexOf(' ');
const measure = (line: string): number =>
  Array.from(line).reduce((sum, letter) => sum + (letter === ' ' ? 2 : getWidth(letter)) + LETTER_GAP, -LETTER_GAP);

/** Every way to break the words into lines. */
function breakLines([first, ...rest]: readonly string[]): string[][] {
  if (rest.length === 0) return [[first]];
  return breakLines(rest).flatMap((lines) => [[first, ...lines], [`${first} ${lines[0]}`, ...lines.slice(1)]]);
}

/** Sets the words as large as the space allows, from the top left. */
export function layOutWords(text: string, width: number, height: number): Layout {
  const words = text.split(' ').filter(Boolean);
  if (words.length === 0 || width <= 0 || height <= 0) return { brick: 0, places: [] };
  const options = breakLines(words).map((lines) => ({
    lines,
    cell: Math.min(width / Math.max(...lines.map(measure)), height / (lines.length * (ROWS + LINE_GAP) - LINE_GAP), MAX_CELL),
  }));
  const { lines, cell } = options.reduce((best, option) => (option.cell > best.cell ? option : best));
  const brick = cell / BRICKS_PER_CELL;

  const places: BrickPlace[] = [];
  let letterIndex = 0;
  lines.forEach((line, lineIndex) => {
    let left = 0;
    for (const letter of line) {
      if (letter === ' ') {
        left += 2 + LETTER_GAP;
      } else {
        places.push(...placeLetter(letter, letterIndex, left * cell, lineIndex * (ROWS + LINE_GAP) * cell, brick));
        left += getWidth(letter) + LETTER_GAP;
        letterIndex += 1;
      }
    }
  });
  return { brick, places };
}

function placeLetter(letter: string, index: number, left: number, top: number, brick: number): BrickPlace[] {
  const rows = LETTERS[letter].split(' ');
  const places: BrickPlace[] = [];
  for (let column = 0; column < rows[0].length * BRICKS_PER_CELL; column += 1) {
    for (let row = ROWS * BRICKS_PER_CELL - 1; row >= 0; row -= 1) {
      if (rows[Math.floor(row / BRICKS_PER_CELL)][Math.floor(column / BRICKS_PER_CELL)] !== '#') continue;
      places.push({ key: `${index}${letter}${column},${row}`, letter: index, x: left + column * brick, y: top + row * brick });
    }
  }
  return places;
}
