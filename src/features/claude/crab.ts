export const CORAL = '#d97757';
/** In crab pixels */
export const CRAB_WIDTH = 17;
export const CRAB_HEIGHT = 10;

export interface CrabPose {
  /** Counts up while walking; the legs take turns */
  stride: number;
  isWalking: boolean;
  hasArmsUp: boolean;
  isBlinking: boolean;
  /** Where the eyes look, from -1 to 1 */
  lookX: number;
  lookY: number;
}

export const RESTING: CrabPose = { stride: 0, isWalking: false, hasArmsUp: false, isBlinking: false, lookX: 0, lookY: 0 };

/** Draws the crab with its top left corner at (x, y). */
export function drawCrab(ctx: CanvasRenderingContext2D, x: number, y: number, pixel: number, pose: CrabPose): void {
  const fill = (left: number, top: number, width: number, height: number): void =>
    ctx.fillRect(x + left * pixel, y + top * pixel, width * pixel, height * pixel);
  ctx.fillStyle = CORAL;
  fill(2, 0, 13, 8);
  const armTop = pose.hasArmsUp ? 1 : 4;
  fill(0, armTop, 2, 2);
  fill(15, armTop, 2, 2);
  const isEvenStep = Math.floor(pose.stride) % 2 === 0;
  [2, 4, 12, 14].forEach((left, index) => {
    const isLifted = pose.isWalking && (index % 2 === 0) === isEvenStep;
    fill(left, 8, 1, isLifted ? 1 : 2);
  });
  ctx.fillStyle = '#000';
  const eyeHeight = pose.isBlinking ? 0.4 : 2;
  const eyeTop = 2 + (2 - eyeHeight) / 2 + pose.lookY * 0.8;
  fill(4 + pose.lookX, eyeTop, 1, eyeHeight);
  fill(12 + pose.lookX, eyeTop, 1, eyeHeight);
}
