import { ART, Band, BOULDER, DWARF, FINDS, PICKAXE, Sprite } from './sprites';
import type { Tile } from './types';

export type Picture = HTMLCanvasElement;

/** Tiles of one kind differ a little, so the rock does not look like wallpaper. */
export const VARIANTS = 4;
export const LAVA_FRAMES = 4;

/** Glow around things that shine: its size in art pixels */
export const HALO = 48;

function paint(width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void): Picture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) draw(ctx);
  return canvas;
}

/** The same dice for every texture, so a mine looks the same after a reload */
function makeDice(seed: number): () => number {
  let state = seed * 7919 + 17;
  return () => {
    state = (Math.imul(state, 1103515245) + 12345) >>> 0;
    return (state >>> 8) / 2 ** 24;
  };
}

export function paintSprite({ colors, rows }: Sprite, isMirrored = false): Picture {
  const width = rows[0].length;
  return paint(width, rows.length, (ctx) =>
    rows.forEach((row, y) =>
      Array.from(row).forEach((letter, x) => {
        if (!colors[letter]) return;
        ctx.fillStyle = colors[letter];
        ctx.fillRect(isMirrored ? width - 1 - x : x, y, 1, 1);
      })
    )
  );
}

function speckle(ctx: CanvasRenderingContext2D, roll: () => number, color: string, count: number): void {
  ctx.fillStyle = color;
  for (let index = 0; index < count; index += 1) ctx.fillRect(Math.floor(roll() * ART), Math.floor(roll() * ART), roll() < 0.4 ? 2 : 1, 1);
}

function paintEarth({ base, dark, light }: Band, variant: number): Picture {
  const roll = makeDice(variant + 1);
  return paint(ART, ART, (ctx) => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, ART, ART);
    speckle(ctx, roll, dark, 16);
    speckle(ctx, roll, light, 7);
    // A pebble
    const [x, y] = [2 + Math.floor(roll() * 10), 2 + Math.floor(roll() * 10)];
    ctx.fillStyle = dark;
    ctx.fillRect(x, y + 1, 3, 2);
    ctx.fillStyle = light;
    ctx.fillRect(x, y, 2, 1);
  });
}

function paintCave({ cave, caveLight }: Band, variant: number): Picture {
  const roll = makeDice(variant + 11);
  return paint(ART, ART, (ctx) => {
    ctx.fillStyle = cave;
    ctx.fillRect(0, 0, ART, ART);
    speckle(ctx, roll, caveLight, 9);
  });
}

/** Blocks with a lit edge; the cracks show how much digging is left. */
function paintStone(cracks: number): Picture {
  return paint(ART, ART, (ctx) => {
    ctx.fillStyle = '#4d4955';
    ctx.fillRect(0, 0, ART, ART);
    for (const [x, y, width, height] of [[0, 0, 9, 7], [10, 0, 6, 7], [0, 8, 5, 7], [6, 8, 10, 7]]) {
      ctx.fillStyle = '#7b7684';
      ctx.fillRect(x, y, width, height);
      ctx.fillStyle = '#9a95a3';
      ctx.fillRect(x, y, width, 1);
      ctx.fillStyle = '#65606e';
      ctx.fillRect(x, y + height - 1, width, 1);
    }
    ctx.fillStyle = '#1c191f';
    const lines = [[[7, 0, 1, 4], [8, 3, 1, 4], [6, 6, 2, 1], [5, 7, 1, 4], [6, 10, 1, 3]], [[9, 6, 4, 1], [12, 7, 1, 4], [13, 10, 3, 1], [2, 9, 3, 1], [1, 10, 1, 4], [2, 2, 5, 1], [10, 12, 1, 4]]];
    for (const line of lines.slice(0, cracks)) for (const [x, y, width, height] of line) ctx.fillRect(x, y, width, height);
  });
}

function paintLava(frame: number): Picture {
  return paint(ART, ART, (ctx) => {
    ctx.fillStyle = '#d8400f';
    ctx.fillRect(0, 0, ART, ART);
    for (let y = 0; y < ART; y += 1) {
      for (let x = 0; x < ART; x += 1) {
        // Whole waves, so tiles and frames join up
        const wave = Math.sin(((x + frame * 4) / ART) * 2 * Math.PI + Math.sin((y / ART) * 2 * Math.PI) * 1.5) + Math.sin(((y * 2 - frame * 4) / ART) * 2 * Math.PI);
        if (wave < 0.5) continue;
        ctx.fillStyle = wave > 1.45 ? '#ffe27a' : wave > 1 ? '#ffae34' : '#f56f1c';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
}

function paintHalo(color: string): Picture {
  return paint(HALO, HALO, (ctx) => {
    const middle = HALO / 2;
    const light = ctx.createRadialGradient(middle, middle, 4, middle, middle, middle);
    light.addColorStop(0, `${color}88`);
    light.addColorStop(1, `${color}00`);
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, HALO, HALO);
  });
}

/** Everything that is drawn more than once, painted ahead */
export interface Textures {
  earth: (band: Band, variant: number) => Picture;
  cave: (band: Band, variant: number) => Picture;
  stone: Readonly<Record<'stone' | 'cracked' | 'crumbling', Picture>>;
  finds: Partial<Record<Tile, Picture>>;
  halos: Partial<Record<Tile, Picture>>;
  boulder: Picture;
  lava: readonly Picture[];
  dwarf: readonly Picture[];
  dwarfLeft: readonly Picture[];
  pickaxe: Picture;
}

const HALO_COLORS: Partial<Record<Tile, string>> = { lava: '#ff6a1f', ruby: '#ff3d62', mithril: '#5fd2f5', silver: '#b9d2e8', flask: '#ffc93d' };

function remember(make: (band: Band, variant: number) => Picture): (band: Band, variant: number) => Picture {
  const made = new Map<string, Picture>();
  return (band, variant) => {
    const key = `${band.from}/${variant}`;
    const picture = made.get(key) ?? make(band, variant);
    made.set(key, picture);
    return picture;
  };
}

const mapValues = <T,>(values: Partial<Record<Tile, T>>, make: (value: T) => Picture): Partial<Record<Tile, Picture>> =>
  Object.fromEntries(Object.entries(values).map(([kind, value]) => [kind, make(value as T)]));

export function makeTextures(): Textures {
  return {
    earth: remember(paintEarth),
    cave: remember(paintCave),
    stone: { stone: paintStone(0), cracked: paintStone(1), crumbling: paintStone(2) },
    finds: mapValues(FINDS, (sprite) => paintSprite(sprite)),
    halos: mapValues(HALO_COLORS, paintHalo),
    boulder: paintSprite(BOULDER),
    lava: Array.from({ length: LAVA_FRAMES }, (_, frame) => paintLava(frame)),
    dwarf: DWARF.map((sprite) => paintSprite(sprite)),
    dwarfLeft: DWARF.map((sprite) => paintSprite(sprite, true)),
    pickaxe: paintSprite(PICKAXE),
  };
}
