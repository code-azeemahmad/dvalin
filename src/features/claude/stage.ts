import { CORAL, CRAB_HEIGHT, CRAB_WIDTH, CrabPose, drawCrab } from './crab';
import { BrickPlace, Layout, layOutWords } from './letters';

interface Brick {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Its place in the words; null for a loose brick */
  key: string | null;
  /** 0 to 1 while it flies to its place, then 1 */
  flight: number;
  fromX: number;
  fromY: number;
  /** Where a loose brick comes to rest, in bricks above the floor */
  layer: number;
  /** Seconds since it came loose with nothing left to build */
  idle: number;
}

const RUBBLE = '#8f4a35';
const JOINT = '#b85f42';
const GRAVITY = 1500;
const PADDING = 22;
/** The part of the height for the words; the crab has the rest */
const WORDS_SHARE = 0.7;
const FLOOR_GAP = 14;
const FLIGHT_SECONDS = 0.42;
const MAX_BUILD_SECONDS = 2.6;
const MIN_BRICKS_PER_SECOND = 130;
const DELIVERY_SECONDS = 0.9;
const FADE_AFTER = 0.8;
const FADE_SECONDS = 0.5;
const RUN_SPEED = 620;
const STROLL_SPEED = 45;
const LEAVE_SPEED = 1150;
const JUMP_SPEED = 430;
/** Kept free for the starburst in the corner */
const CORNER = 104;

type Whereabouts = 'here' | 'leaving' | 'away';

/**
 * The crab and the bricks. It is changed in place, not copied, because
 * hundreds of bricks move 60 times a second.
 */
export class Stage {
  private width = 0;
  private height = 0;
  private words = '';
  private layout: Layout = { brick: 0, places: [] };
  private places = new Map<string, BrickPlace>();
  private bricks: Brick[] = [];
  private queue: string[] = [];
  private bricksPerSecond = MIN_BRICKS_PER_SECOND;
  private owed = 0;
  private wait = 0;
  private time = 0;
  private crab = { x: -120, jump: 0, vy: 0, goal: 60, stride: 0, isWalking: false };
  private whereabouts: Whereabouts = 'here';
  private pointer: { x: number; y: number } | null = null;

  constructor(
    private readonly isStill: boolean,
    private readonly random: () => number = Math.random
  ) {}

  get isBuilt(): boolean {
    return this.queue.length === 0 && this.bricks.every(({ key, flight }) => key === null || flight === 1);
  }
  get isCrabAway(): boolean {
    return this.whereabouts === 'away';
  }
  get brickCount(): number {
    return this.bricks.length;
  }

  private get pixel(): number {
    return Math.max(3, Math.min(9, this.width / 150));
  }
  private get floor(): number {
    return this.height - FLOOR_GAP;
  }

  resize(width: number, height: number): void {
    if (width === this.width && height === this.height) return;
    const isFirst = this.width === 0;
    this.width = width;
    this.height = height;
    if (isFirst && !this.isStill) {
      this.arrange();
      this.deliver();
    } else this.arrange();
  }

  setWords(words: string): void {
    if (words === this.words) return;
    this.words = words;
    this.arrange();
  }

  lookAt(x: number, y: number): void {
    this.pointer = { x, y };
  }

  /** The first bricks fall in from above. */
  private deliver(): void {
    this.wait = DELIVERY_SECONDS;
    this.bricks = this.queue.map(() => ({
      ...this.makeBrick(PADDING + this.random() * (this.width - 2 * PADDING), -this.random() * this.height),
      vy: 300,
    }));
  }

  private makeBrick(x: number, y: number): Brick {
    return { x, y, vx: 0, vy: 0, key: null, flight: 0, fromX: x, fromY: y, layer: Math.floor(this.random() ** 2 * 4), idle: 0 };
  }

  private arrange(): void {
    if (this.width === 0) return;
    const { brick, places } = layOutWords(this.words, this.width - 2 * PADDING, this.height * WORDS_SHARE - PADDING);
    this.layout = { brick, places: places.map((place) => ({ ...place, x: place.x + PADDING, y: place.y + PADDING })) };
    this.places = new Map(this.layout.places.map((place) => [place.key, place]));
    for (const candidate of this.bricks) {
      if (candidate.key !== null && !this.places.has(candidate.key)) this.knockLoose(candidate);
    }
    this.planWork();
    if (this.isStill) this.finishAtOnce();
  }

  private planWork(): void {
    const taken = new Set(this.bricks.map(({ key }) => key));
    this.queue = this.layout.places.filter(({ key }) => !taken.has(key)).map(({ key }) => key);
    this.bricksPerSecond = Math.max(MIN_BRICKS_PER_SECOND, this.queue.length / MAX_BUILD_SECONDS);
  }

  private finishAtOnce(): void {
    this.queue = [];
    this.bricks = this.layout.places.map(({ key, x, y }) => ({ ...this.makeBrick(x, y), key, flight: 1 }));
    this.crab.x = this.crab.goal;
  }

  private knockLoose(brick: Brick): void {
    brick.key = null;
    brick.flight = 0;
    brick.idle = 0;
    brick.vx = (this.random() - 0.5) * 320;
    brick.vy = -this.random() * 260;
  }

  /** A click on the crab makes it jump; a click on a letter knocks the letter down. */
  poke(x: number, y: number): 'crab' | 'letter' | null {
    if (this.isStill) return null;
    if (this.whereabouts === 'here' && Math.abs(x - this.crab.x) < (CRAB_WIDTH / 2) * this.pixel && y > this.floor - this.crab.jump - CRAB_HEIGHT * this.pixel) {
      if (this.crab.jump === 0) this.crab.vy = JUMP_SPEED;
      return 'crab';
    }
    const size = this.layout.brick;
    const hit = this.layout.places.find((place) => x >= place.x && x <= place.x + size && y >= place.y && y <= place.y + size);
    if (!hit) return null;
    for (const brick of this.bricks) {
      if (brick.key !== null && this.places.get(brick.key)?.letter === hit.letter) this.knockLoose(brick);
    }
    this.planWork();
    this.wait = 0.45;
    return 'letter';
  }

  sendCrabAway(): void {
    if (this.whereabouts !== 'here') return;
    this.whereabouts = this.isStill ? 'away' : 'leaving';
    this.crab.vy = LEAVE_SPEED;
  }

  bringCrabHome(): void {
    if (this.whereabouts === 'here') return;
    this.whereabouts = 'here';
    this.crab.vy = 0;
    this.crab.jump = this.isStill ? 0 : this.height;
  }

  step(seconds: number): void {
    if (this.width === 0 || this.isStill) return;
    this.time += seconds;
    this.launchBricks(seconds);
    for (const brick of this.bricks) this.moveBrick(brick, seconds);
    this.bricks = this.bricks.filter(({ idle }) => idle < FADE_AFTER + FADE_SECONDS);
    this.moveCrab(seconds);
  }

  private launchBricks(seconds: number): void {
    this.wait = Math.max(0, this.wait - seconds);
    if (this.queue.length === 0 || this.wait > 0 || this.whereabouts !== 'here') return;
    this.owed += seconds * this.bricksPerSecond;
    const loose = this.bricks.filter(({ key }) => key === null);
    while (this.owed >= 1 && this.queue.length > 0) {
      this.owed -= 1;
      const key = this.queue.shift()!;
      let brick = loose.pop();
      if (!brick) {
        // Nothing lies around: the crab brings its own
        brick = this.makeBrick(this.crab.x, this.floor - this.crab.jump - CRAB_HEIGHT * this.pixel);
        this.bricks.push(brick);
      }
      Object.assign(brick, { key, flight: 0, idle: 0, fromX: brick.x, fromY: brick.y });
      this.crab.goal = this.places.get(key)?.x ?? this.crab.goal;
    }
    if (this.queue.length === 0) this.owed = 0;
  }

  private moveBrick(brick: Brick, seconds: number): void {
    const place = brick.key === null ? undefined : this.places.get(brick.key);
    if (!place) {
      this.dropBrick(brick, seconds);
      return;
    }
    if (brick.flight < 1) {
      brick.flight = Math.min(1, brick.flight + seconds / FLIGHT_SECONDS);
      const eased = 1 - (1 - brick.flight) ** 2;
      brick.x = brick.fromX + (place.x - brick.fromX) * eased;
      brick.y = brick.fromY + (place.y - brick.fromY) * eased - Math.sin(brick.flight * Math.PI) * 40;
      return;
    }
    // Letters slide along when the words get another size
    const pull = Math.min(1, seconds * 16);
    brick.x += (place.x - brick.x) * pull;
    brick.y += (place.y - brick.y) * pull;
  }

  private dropBrick(brick: Brick, seconds: number): void {
    const rest = this.floor - this.layout.brick * (1 + brick.layer);
    brick.vy += GRAVITY * seconds;
    brick.x = Math.max(0, Math.min(this.width - this.layout.brick, brick.x + brick.vx * seconds));
    brick.y += brick.vy * seconds;
    if (brick.y >= rest) {
      brick.y = rest;
      brick.vy = brick.vy > 160 ? brick.vy * -0.3 : 0;
      brick.vx *= 0.6;
    }
    if (this.queue.length === 0) brick.idle += seconds;
  }

  private moveCrab(seconds: number): void {
    const { crab } = this;
    if (this.whereabouts === 'away') return;
    if (crab.jump > 0 || crab.vy > 0) {
      crab.jump += crab.vy * seconds;
      crab.vy -= (this.whereabouts === 'leaving' ? 0 : GRAVITY) * seconds;
      if (this.whereabouts === 'leaving' && crab.jump > this.height) this.whereabouts = 'away';
      if (crab.jump <= 0) {
        crab.jump = 0;
        crab.vy = 0;
      }
    }
    const isBusy = this.queue.length > 0;
    if (isBusy && crab.jump === 0 && this.wait === 0) crab.vy = 150;
    if (!isBusy && Math.abs(crab.goal - crab.x) < 2 && this.random() < seconds / 3) crab.goal = this.random() * this.width;

    const half = (CRAB_WIDTH / 2) * this.pixel;
    const goal = Math.max(half + 6, Math.min(this.width - CORNER - half, crab.goal));
    const distance = goal - crab.x;
    const speed = isBusy || crab.x < 0 ? RUN_SPEED : STROLL_SPEED;
    crab.isWalking = Math.abs(distance) >= 2;
    crab.x += Math.sign(distance) * Math.min(Math.abs(distance), speed * seconds);
    if (crab.isWalking) crab.stride += seconds * (isBusy ? 16 : 7);
    else crab.goal = goal;
  }

  draw(ctx: CanvasRenderingContext2D): void {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, this.width, this.height);
    const size = this.layout.brick;
    if (size > 0) {
      this.drawOutline(ctx, size);
      this.drawBricks(ctx, size);
    }
    if (this.whereabouts === 'away') return;
    const { pixel, crab } = this;
    drawCrab(ctx, crab.x - (CRAB_WIDTH / 2) * pixel, this.floor - crab.jump - CRAB_HEIGHT * pixel, pixel, this.getPose());
  }

  /** The thin line behind finished letters, a little down and to the right. */
  private drawOutline(ctx: CanvasRenderingContext2D, size: number): void {
    const built = this.bricks.filter(({ key, flight }) => key !== null && flight === 1);
    const paint = (color: string, offset: number, grow: number): void => {
      ctx.fillStyle = color;
      for (const { x, y } of built) ctx.fillRect(x + offset - grow, y + offset - grow, size + 2 * grow, size + 2 * grow);
    };
    const line = Math.max(1, size * 0.14);
    paint(CORAL, size * 0.42, line);
    paint('#000', size * 0.42, 0);
    paint('#000', 0, line);
  }

  private drawBricks(ctx: CanvasRenderingContext2D, size: number): void {
    ctx.fillStyle = JOINT;
    for (const { x, y, key, flight } of this.bricks) if (key !== null && flight === 1) ctx.fillRect(x, y, size, size);
    for (const { x, y, key, idle } of this.bricks) {
      ctx.fillStyle = key === null ? RUBBLE : CORAL; // Darker, so the crab stands out
      const left = Math.max(0, 1 - Math.max(0, idle - FADE_AFTER) / FADE_SECONDS);
      const side = (size - 1) * left;
      ctx.fillRect(x + (size - side) / 2, y + (size - side) / 2, side, side);
    }
  }

  private getPose(): CrabPose {
    const { crab, pointer, pixel } = this;
    const isBusy = this.queue.length > 0;
    const reach = (distance: number): number => Math.max(-1, Math.min(1, distance / 120));
    return {
      stride: crab.stride,
      isWalking: crab.isWalking,
      hasArmsUp: isBusy || crab.jump > 0,
      isBlinking: this.time % 3.7 < 0.13 && !this.isStill,
      lookX: pointer ? reach(pointer.x - crab.x) : 0,
      lookY: isBusy ? -1 : pointer ? reach(pointer.y - (this.floor - CRAB_HEIGHT * pixel)) : 0,
    };
  }
}
