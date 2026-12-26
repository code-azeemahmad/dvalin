import type { MineEvent, MineEventKind } from './events';
import { ART, getBand } from './sprites';
import type { Tile } from './types';

/** Places and speeds are in art pixels, from the top left corner of the mine. */
export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  color: string;
  size: number;
  /** Seconds left */
  life: number;
}

/** What a gem was worth, rising from where it was */
export interface Label {
  text: string;
  x: number;
  y: number;
  life: number;
}

interface Burst {
  count: number;
  speed: number;
  gravity: number;
  life: number;
}

const MAX_PARTICLES = 150;
const LABEL_SECONDS = 0.9;
const LABEL_SPEED = 18;
const SHAKE_SECONDS = 0.25;
const SHAKE_REACH = 2;

const BURSTS: Partial<Record<MineEventKind, Burst>> = {
  dug: { count: 8, speed: 45, gravity: 220, life: 0.45 },
  chipped: { count: 6, speed: 60, gravity: 220, life: 0.35 },
  found: { count: 16, speed: 55, gravity: 30, life: 0.7 },
  oil: { count: 12, speed: 40, gravity: -30, life: 0.8 },
  loosened: { count: 4, speed: 14, gravity: 160, life: 0.5 },
  landed: { count: 14, speed: 60, gravity: 120, life: 0.45 },
  lost: { count: 26, speed: 70, gravity: -20, life: 0.9 },
};

const STONE_COLORS = ['#8f8a96', '#6b6672', '#b5afbc'];
const COLORS: Partial<Record<Tile, readonly string[]>> = {
  stone: STONE_COLORS, cracked: STONE_COLORS, crumbling: STONE_COLORS, boulder: STONE_COLORS,
  copper: ['#ffb877', '#d07a3c', '#fff0d8'], silver: ['#ffffff', '#b9c7d3', '#e8f2fa'], ruby: ['#ff8fa3', '#e02c50', '#ffffff'],
  mithril: ['#c3f5ff', '#5fd2f5', '#ffffff'], flask: ['#ffc93d', '#fff0a6', '#ffffff'], lava: ['#ff8a2b', '#ffd34d', '#e23c14'],
  open: ['#ffd75e', '#6f6875', '#4a4450'],
};

function getColors({ tile, y }: MineEvent): readonly string[] {
  const { base, dark, light } = getBand(y);
  return COLORS[tile] ?? [base, dark, light];
}

/**
 * Particles, rising numbers and shaking. It is changed in place, not copied,
 * because everything moves with every picture. With isStill, nothing here moves.
 */
export class Effects {
  /** Seconds, for everything that glows or flickers */
  time = 0;
  particles: Particle[] = [];
  labels: Label[] = [];
  private shakeLeft = 0;

  constructor(
    readonly isStill: boolean,
    private readonly random: () => number = Math.random
  ) {}

  /** How far the picture is off its place, in art pixels */
  get shake(): number {
    if (this.shakeLeft <= 0) return 0;
    return Math.ceil((this.shakeLeft / SHAKE_SECONDS) * SHAKE_REACH);
  }

  clear(): void {
    this.particles = [];
    this.labels = [];
    this.shakeLeft = 0;
  }

  show(events: readonly MineEvent[]): void {
    if (this.isStill) return;
    for (const event of events) {
      const burst = BURSTS[event.kind];
      if (burst) this.scatter(event, burst);
      if (event.kind === 'landed') this.shakeLeft = SHAKE_SECONDS;
      if (event.value) this.labels.push({ text: String(event.value), x: (event.x + 0.5) * ART, y: event.y * ART, life: LABEL_SECONDS });
    }
    this.particles = this.particles.slice(-MAX_PARTICLES);
  }

  step(seconds: number): void {
    if (this.isStill) return;
    this.time += seconds;
    this.shakeLeft = Math.max(0, this.shakeLeft - seconds);
    for (const particle of this.particles) {
      particle.vy += particle.gravity * seconds;
      particle.x += particle.vx * seconds;
      particle.y += particle.vy * seconds;
      particle.life -= seconds;
    }
    for (const label of this.labels) {
      label.y -= LABEL_SPEED * seconds;
      label.life -= seconds;
    }
    this.particles = this.particles.filter(({ life }) => life > 0);
    this.labels = this.labels.filter(({ life }) => life > 0);
  }

  private scatter(event: MineEvent, { count, speed, gravity, life }: Burst): void {
    const colors = getColors(event);
    // A boulder throws up dust where it touches the ground
    const middleY = (event.y + (event.kind === 'landed' || event.kind === 'loosened' ? 0.95 : 0.5)) * ART;
    for (let index = 0; index < count; index += 1) {
      const angle = this.random() * 2 * Math.PI;
      const pace = speed * (0.4 + 0.6 * this.random());
      this.particles.push({
        x: (event.x + 0.25 + 0.5 * this.random()) * ART,
        y: middleY,
        vx: Math.cos(angle) * pace,
        vy: Math.sin(angle) * pace * (event.kind === 'landed' ? 0.4 : 1) - speed * 0.3,
        gravity,
        color: colors[index % colors.length],
        size: this.random() < 0.35 ? 2 : 1,
        life: life * (0.5 + 0.5 * this.random()),
      });
    }
  }
}
