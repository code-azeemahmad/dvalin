import { FULL_LIGHT, MINE_WIDTH, TICKS } from './balance';
import type { Effects } from './effects';
import { ART, getBand } from './sprites';
import { drawGrass, drawSurface, SKY_ROWS } from './surface';
import { HALO, LAVA_FRAMES, makeTextures, Textures, VARIANTS } from './textures';
import type { Run, Tile } from './types';

const ROCK = '#0c0908';
const DARKNESS = '7, 5, 10';
/** Rings of light around the lantern: how far they reach, and how dark it is from there on */
const RINGS: readonly (readonly [number, number])[] = [[0, 0], [0.5, 0], [0.5, 0.2], [0.65, 0.2], [0.65, 0.42], [0.78, 0.42], [0.78, 0.66], [0.9, 0.66], [0.9, 0.84], [1, 0.84], [1, 0.95]];
/** In tiles */
const LIGHT_RADIUS = { least: 1.8, extra: 3.6 };
/** How strongly a find can be seen in the dark */
const SHINE: Partial<Record<Tile, number>> = { lava: 0.75, copper: 0.18, silver: 0.28, ruby: 0.4, mithril: 0.55, flask: 0.32 };
const LAVA_FRAMES_PER_SECOND = 5;
const STEPS_PER_TILE = 2;

/** Three pixels wide, five high, one number per row */
const DIGITS = [[7, 5, 5, 5, 7], [2, 6, 2, 2, 7], [7, 1, 7, 4, 7], [7, 1, 7, 1, 7], [5, 5, 7, 1, 1], [7, 4, 7, 1, 7], [7, 4, 7, 5, 7], [7, 1, 1, 2, 2], [7, 5, 7, 5, 7], [7, 5, 7, 1, 7]];

interface View {
  /** All in art pixels */
  width: number;
  height: number;
  left: number;
  top: number;
}

type Visit = (kind: Tile, x: number, y: number, screenX: number, screenY: number) => void;

/** Where Dvalin is between two tiles. Progress is the part of the current tick that has passed. */
function getPosition({ x, y, fromX, fromY, action }: Run, progress: number): [number, number] {
  if (action?.kind !== 'move') return [x, y];
  const part = Math.min(1, (action.elapsed + progress) / action.total);
  return [fromX + (x - fromX) * part, fromY + (y - fromY) * part];
}

function getView(width: number, height: number, x: number, y: number): View {
  const mineWidth = MINE_WIDTH * ART;
  const centred = Math.round((x + 0.5) * ART - width / 2);
  return {
    width,
    height,
    left: mineWidth <= width ? Math.round((mineWidth - width) / 2) : Math.max(0, Math.min(mineWidth - width, centred)),
    top: Math.max((1 - SKY_ROWS) * ART, Math.round((y + 0.5) * ART - height / 2)),
  };
}

/** The middle of the tile Dvalin is in, in art pixels from the top left corner of the picture */
export function getDwarfPlace({ x, y }: Run, width: number, height: number): [number, number] {
  const { left, top } = getView(width, height, x, y);
  return [(x + 0.5) * ART - left, (y + 0.5) * ART - top];
}

function forEachTile({ rows }: Run, { width, height, left, top }: View, visit: Visit): void {
  const lastY = Math.min(rows.length - 1, Math.floor((top + height) / ART));
  const lastX = Math.min(MINE_WIDTH - 1, Math.floor((left + width) / ART));
  for (let y = Math.max(1, Math.floor(top / ART)); y <= lastY; y += 1) {
    for (let x = Math.max(0, Math.floor(left / ART)); x <= lastX; x += 1) visit(rows[y][x], x, y, x * ART - left, y * ART - top);
  }
}

/** Light on the edge of the rock and shadow under it make tunnels look dug. */
function drawEdges(ctx: CanvasRenderingContext2D, { rows }: Run, x: number, y: number, screenX: number, screenY: number): void {
  const isRock = (column: number, row: number): boolean => row > 0 && (rows[row]?.[column] ?? 'earth') !== 'open';
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  if (isRock(x, y - 1)) ctx.fillRect(screenX, screenY, ART, 3);
  if (isRock(x - 1, y)) ctx.fillRect(screenX, screenY, 2, ART);
  if (isRock(x + 1, y)) ctx.fillRect(screenX + ART - 1, screenY, 1, ART);
  if (!isRock(x, y + 1)) return;
  ctx.fillStyle = getBand(y).light;
  ctx.fillRect(screenX, screenY + ART - 1, ART, 1);
}

function drawTiles(ctx: CanvasRenderingContext2D, textures: Textures, run: Run, view: View, progress: number, time: number): void {
  const lavaFrame = Math.floor(time * LAVA_FRAMES_PER_SECOND) % LAVA_FRAMES;
  const boulders: [number, number][] = [];
  forEachTile(run, view, (kind, x, y, screenX, screenY) => {
    const band = getBand(y);
    const variant = (x * 7 + y * 13 + ((x * y) % 5)) % VARIANTS;
    const loose = kind === 'boulder' ? run.loose.find((boulder) => boulder.x === x && boulder.y === y) : undefined;
    if (kind === 'lava') {
      ctx.drawImage(textures.lava[lavaFrame], screenX, screenY);
      return;
    }
    if (kind === 'stone' || kind === 'cracked' || kind === 'crumbling') {
      ctx.drawImage(textures.stone[kind], screenX, screenY);
      return;
    }
    if (kind === 'open' || loose) {
      ctx.drawImage(textures.cave(band, variant), screenX, screenY);
      drawEdges(ctx, run, x, y, screenX, screenY);
    } else ctx.drawImage(textures.earth(band, variant), screenX, screenY);
    const find = textures.finds[kind];
    if (find) ctx.drawImage(find, screenX, screenY);
    if (kind !== 'boulder') return;
    const isFalling = loose !== undefined && loose.ticks >= TICKS.shake;
    const hasJustMoved = isFalling && (loose.ticks - TICKS.shake) % TICKS.fall === 0;
    const shakeX = loose && !isFalling ? (loose.ticks % 2) * 2 - 1 : 0;
    boulders.push([screenX + shakeX, screenY - (hasJustMoved ? Math.round((1 - progress) * ART) : 0)]);
  });
  for (const [x, y] of boulders) ctx.drawImage(textures.boulder, x, y); // Over the tiles they fall through
}

function drawDwarf(ctx: CanvasRenderingContext2D, textures: Textures, run: Run, x: number, y: number, progress: number): void {
  const { facing, action, fromX, fromY } = run;
  const isLeft = facing === 'left';
  const part = action ? Math.min(1, (action.elapsed + progress) / action.total) : 0;
  const isWalking = action?.kind === 'move';
  const isEven = (fromX + fromY) % 2 === 0;
  const pose = isWalking ? 1 + ((Math.floor(part * STEPS_PER_TILE) + (isEven ? 0 : 1)) % 2) : 0;
  ctx.drawImage((isLeft ? textures.dwarfLeft : textures.dwarf)[pose], x, y);
  // The pickaxe: over the shoulder, or swung at the rock
  const aim = facing === 'up' ? -1.1 : facing === 'down' ? 1 : 0;
  const angle = action?.kind === 'dig' ? aim - 0.9 + 1.7 * part * part : isWalking ? -0.5 : -0.35;
  ctx.save();
  ctx.translate(x + (isLeft ? 4 : 12), y + 11);
  ctx.scale(isLeft ? -1 : 1, 1);
  ctx.rotate(angle);
  ctx.drawImage(textures.pickaxe, 0, -textures.pickaxe.height);
  ctx.restore();
}

function drawEffects(ctx: CanvasRenderingContext2D, { particles, labels }: Effects, { left, top }: View): void {
  for (const { x, y, size, color } of particles) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x) - left, Math.round(y) - top, size, size);
  }
  for (const { text, x, y } of labels) {
    const startX = Math.round(x) - left - text.length * 2;
    const startY = Math.round(y) - top;
    for (const [color, offset] of [['#1a1210', 1], ['#fff3b0', 0]] as const) {
      ctx.fillStyle = color;
      Array.from(text).forEach((digit, index) =>
        DIGITS[Number(digit)].forEach((bits, row) => {
          for (let column = 0; column < 3; column += 1) if (bits & (4 >> column)) ctx.fillRect(startX + index * 4 + column + offset, startY + row + offset, 1, 1);
        })
      );
    }
  }
}

/** Everything outside the lantern's circle goes dark. Fading goes from 0 to 1 while the light dies. */
function drawDarkness(ctx: CanvasRenderingContext2D, run: Run, view: View, x: number, y: number, time: number, fading: number): void {
  const flicker = time > 0 ? Math.sin(time * 9) * 0.6 + Math.sin(time * 23) * 0.4 : 0;
  const radius = Math.max(1, ART * (LIGHT_RADIUS.least + (LIGHT_RADIUS.extra * run.light) / FULL_LIGHT) * (1 - fading) + flicker);
  const light = ctx.createRadialGradient(x, y, 0, x, y, radius);
  for (const [reach, dark] of RINGS) light.addColorStop(reach, `rgba(${DARKNESS}, ${dark})`);
  const ground = Math.max(0, ART - view.top);
  ctx.fillStyle = light;
  ctx.fillRect(0, ground, view.width, view.height - ground);
}

function drawShine(ctx: CanvasRenderingContext2D, textures: Textures, run: Run, view: View, time: number): void {
  const lavaFrame = Math.floor(time * LAVA_FRAMES_PER_SECOND) % LAVA_FRAMES;
  forEachTile(run, view, (kind, x, y, screenX, screenY) => {
    const shine = SHINE[kind];
    if (!shine) return;
    const pulse = time > 0 ? 0.85 + 0.15 * Math.sin(time * 2.5 + x * 1.7 + y) : 1;
    ctx.globalAlpha = shine * pulse;
    const picture = kind === 'lava' ? textures.lava[lavaFrame] : textures.finds[kind];
    if (picture) ctx.drawImage(picture, screenX, screenY);
    const halo = textures.halos[kind];
    if (halo) {
      ctx.globalAlpha *= 0.5;
      ctx.drawImage(halo, screenX + (ART - HALO) / 2, screenY + (ART - HALO) / 2);
    }
    ctx.globalAlpha = 1;
    // Now and then a glint
    if (kind !== 'lava' && time > 0 && Math.sin(time * 1.3 + x * 5.1 + y * 2.3) > 0.985) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(screenX + 5, screenY + 3, 1, 5);
      ctx.fillRect(screenX + 3, screenY + 5, 5, 1);
    }
  });
}

let textures: Textures | null = null;

export interface Picture {
  run: Run;
  /** The part of the current tick that has passed */
  progress: number;
  effects: Effects;
  /** From 0 to 1 after a run is lost */
  ending: number;
}

/** Draws the part of the mine around Dvalin. The canvas has one pixel for each art pixel. */
export function drawMine(ctx: CanvasRenderingContext2D, width: number, height: number, { run, progress, effects, ending }: Picture): void {
  textures ??= makeTextures();
  const { time, shake } = effects;
  const [x, y] = getPosition(run, progress);
  const view = getView(width, height, x, y);
  const [screenX, screenY] = [Math.round(x * ART) - view.left, Math.round(y * ART) - view.top];
  const ground = ART - view.top;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = ROCK;
  ctx.fillRect(0, 0, width, height);
  if (shake > 0) ctx.translate(Math.floor(time * 40) % 2 === 0 ? shake : -shake, 0);
  drawSurface(ctx, width, ground, view.left, time);
  drawTiles(ctx, textures, run, view, progress, time);
  if (ground > 0) drawGrass(ctx, ground, view.left, (column) => run.rows[1][column] === 'open');
  if (run.lostTo === null || run.lostTo === 'dark') drawDwarf(ctx, textures, run, screenX, screenY, progress);
  drawDarkness(ctx, run, view, screenX + ART / 2, screenY + ART / 2, time, run.lostTo === 'dark' ? ending : 0);
  drawShine(ctx, textures, run, view, time);
  drawEffects(ctx, effects, view);
}
