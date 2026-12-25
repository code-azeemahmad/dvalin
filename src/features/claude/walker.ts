/** Something to stand on, in screen pixels. */
export interface Ledge {
  id: string;
  left: number;
  right: number;
  top: number;
}

export interface Walker {
  /** The middle of its feet */
  x: number;
  y: number;
  vx: number;
  vy: number;
  direction: 1 | -1;
  /** What it stands on, as it was last seen; null in the air */
  ledge: Ledge | null;
}

const GRAVITY = 1700;
const WALK_SPEED = 62;
/** On average, in seconds */
const TIME_BETWEEN_LEAPS = 5;
const LEAP_CLEARANCE = 50;

export function leapTo(walker: Walker, x: number, y: number): Walker {
  const rise = Math.max(0, walker.y - y) + LEAP_CLEARANCE;
  const vy = -Math.sqrt(2 * GRAVITY * rise);
  const fall = Math.max(0, y - (walker.y - rise));
  const seconds = -vy / GRAVITY + Math.sqrt((2 * fall) / GRAVITY);
  const vx = (x - walker.x) / seconds;
  return { ...walker, vx, vy, direction: vx < 0 ? -1 : 1, ledge: null };
}

function fly(walker: Walker, ledges: readonly Ledge[], seconds: number, width: number): Walker {
  const vy = walker.vy + GRAVITY * seconds;
  const x = Math.max(0, Math.min(width, walker.x + walker.vx * seconds));
  const y = walker.y + vy * seconds;
  const landing = ledges
    .filter(({ left, right, top }) => vy > 0 && x >= left && x <= right && walker.y <= top && y >= top)
    .sort((a, b) => a.top - b.top)[0];
  if (landing) return { ...walker, x, y: landing.top, vx: 0, vy: 0, ledge: landing };
  return { ...walker, x, y, vy };
}

/**
 * One moment of the crab's walk over the desktop. It rides along on a window
 * that is moved, falls when a window goes away, and leaps to other ledges.
 */
export function stepWalker(walker: Walker, ledges: readonly Ledge[], seconds: number, width: number, random: () => number): Walker {
  const { ledge } = walker;
  if (!ledge) return fly(walker, ledges, seconds, width);
  const now = ledges.find(({ id }) => id === ledge.id);
  if (!now) return { ...walker, vx: 0, vy: 0, ledge: null };

  const others = ledges.filter(({ id }) => id !== ledge.id);
  if (others.length > 0 && random() < seconds / TIME_BETWEEN_LEAPS) {
    const next = others[Math.min(others.length - 1, Math.floor(random() * others.length))];
    return leapTo(walker, next.left + (0.2 + 0.6 * random()) * (next.right - next.left), next.top);
  }
  const x = walker.x + (now.left - ledge.left) + walker.direction * WALK_SPEED * seconds;
  const isAtEnd = x <= now.left || x >= now.right;
  return {
    ...walker,
    x: Math.max(now.left, Math.min(now.right, x)),
    y: now.top,
    direction: isAtEnd ? (x <= now.left ? 1 : -1) : walker.direction,
    ledge: now,
  };
}
