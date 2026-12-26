import { MINE_WIDTH } from './balance';
import { ART } from './sprites';

/** Rows of open air that can be seen above the ground */
export const SKY_ROWS = 5;
const SKY_HEIGHT = SKY_ROWS * ART;
const SKY = ['#0b1430', '#101d40', '#182a52', '#233a63', '#33496f'];
const STARS = 40;
const HUT_COLUMN = 7;

function drawSky(ctx: CanvasRenderingContext2D, width: number, ground: number, time: number): void {
  const band = SKY_HEIGHT / SKY.length;
  ctx.fillStyle = SKY[0];
  ctx.fillRect(0, 0, width, ground);
  SKY.forEach((color, index) => {
    ctx.fillStyle = color;
    ctx.fillRect(0, Math.round(ground - SKY_HEIGHT + index * band), width, Math.ceil(band));
  });
  for (let star = 0; star < STARS; star += 1) {
    ctx.fillStyle = Math.sin(time * 1.5 + star * 2.4) > 0.75 ? '#ffffff' : '#7f93bd';
    ctx.fillRect((star * 97 + 13) % width, ground - 30 - ((star * 53) % (SKY_HEIGHT - 30)), 1, 1);
  }
  const moonX = Math.round(width * 0.78);
  ctx.fillStyle = '#f4ecc8';
  ctx.fillRect(moonX + 2, ground - 70, 8, 12);
  ctx.fillRect(moonX, ground - 68, 12, 8);
  ctx.fillStyle = '#d9cfa4';
  ctx.fillRect(moonX + 3, ground - 66, 2, 2);
  ctx.fillRect(moonX + 7, ground - 62, 2, 2);
}

function drawMountains(ctx: CanvasRenderingContext2D, width: number, ground: number, left: number): void {
  for (let x = 0; x < width; x += 1) {
    const far = x + left * 0.3; // Far things pass more slowly
    const peak = Math.abs(((far + 20) % 74) - 37) * 0.8 + Math.abs(((far + 9) % 31) - 15) * 0.4;
    const top = Math.round(ground - 6 - peak);
    ctx.fillStyle = '#1b2947';
    ctx.fillRect(x, top, 1, ground - top);
    if (peak <= 26) continue;
    ctx.fillStyle = '#c7d5ea';
    ctx.fillRect(x, top, 1, Math.round(peak - 25));
  }
}

/** Dvalin's house, with a light in the window */
function drawHut(ctx: CanvasRenderingContext2D, x: number, ground: number): void {
  const fill = (color: string, left: number, top: number, width: number, height: number): void => {
    ctx.fillStyle = color;
    ctx.fillRect(x + left, ground - top, width, height);
  };
  fill('#4b3020', 3, 16, 26, 16);
  for (let plank = 0; plank < 4; plank += 1) fill('#3a2417', 3, 13 - plank * 4, 26, 1);
  for (let row = 0; row < 8; row += 1) fill(row % 3 === 2 ? '#24435b' : '#335b78', 8 - row, 24 - row, 16 + row * 2, 1);
  fill('#5f5a68', 22, 29, 4, 8);
  fill('#ffd75e', 8, 12, 6, 6);
  fill('#6b4630', 10, 12, 1, 6);
  fill('#6b4630', 8, 10, 6, 1);
  fill('#2a1a10', 19, 11, 6, 11);
  fill('#ffd75e', 23, 6, 1, 1);
}

/** Night above the mine. Ground is where the earth begins on the screen. */
export function drawSurface(ctx: CanvasRenderingContext2D, width: number, ground: number, left: number, time: number): void {
  if (ground <= 0) return;
  drawSky(ctx, width, ground, time);
  drawMountains(ctx, width, ground, left);
  drawHut(ctx, HUT_COLUMN * ART - left, ground);
}

export function drawGrass(ctx: CanvasRenderingContext2D, ground: number, left: number, isOpen: (column: number) => boolean): void {
  for (let column = 0; column < MINE_WIDTH; column += 1) {
    if (isOpen(column)) continue;
    const x = column * ART - left;
    ctx.fillStyle = '#4f9a4a';
    ctx.fillRect(x, ground, ART, 3);
    ctx.fillStyle = '#78c25f';
    ctx.fillRect(x, ground, ART, 1);
    ctx.fillStyle = '#4f9a4a';
    for (const [offset, height] of [[1, 2], [5, 1], [8, 2], [13, 1]]) ctx.fillRect(x + offset, ground - height, 1, height);
    ctx.fillRect(x + 3, ground + 3, 2, 1);
    ctx.fillRect(x + 10, ground + 3, 3, 1);
  }
}
