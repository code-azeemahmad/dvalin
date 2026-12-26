import { WindowPosition, WindowSize } from './types';

/** Height of TopMenuBar (Tailwind h-10). Windows are placed below it. */
const MENU_BAR_HEIGHT = 40;
/** Height of RetroDock with its margin. It floats above windows, so they end where it starts. */
const DOCK_HEIGHT = 84;

/**
 * The desktop is drawn with a CSS scale, so window coordinates are not screen pixels:
 * one window unit covers `scale` pixels.
 */
export function getDesktopArea(scale: number): WindowSize {
  return { width: window.innerWidth / scale, height: window.innerHeight / scale - MENU_BAR_HEIGHT - DOCK_HEIGHT };
}

/** Shrinks and moves a window so that all of it is visible when it opens. */
export function fitToArea(position: WindowPosition, size: WindowSize, area: WindowSize): { position: WindowPosition; size: WindowSize } {
  const width = Math.min(size.width, area.width);
  const height = Math.min(size.height, area.height);
  return {
    size: { width, height },
    position: {
      x: Math.max(0, Math.min(position.x, area.width - width)),
      y: Math.max(0, Math.min(position.y, area.height - height)),
    },
  };
}

/** Keeps the title bar of a moved window within reach. */
export function clampPosition({ x, y }: WindowPosition, area: WindowSize): WindowPosition {
  return { x: Math.max(-200, Math.min(x, area.width - 100)), y: Math.max(0, Math.min(y, area.height - 40)) };
}

const STAGGER = 26;
const STAGGER_STEPS = 5;

/** Places a new window in the middle, a little lower and to the right for every window already open. */
export function centerInArea(size: WindowSize, area: WindowSize, openWindows: number): { position: WindowPosition; size: WindowSize } {
  const offset = (openWindows % STAGGER_STEPS) * STAGGER;
  const position = { x: Math.round((area.width - size.width) / 2) + offset, y: Math.round((area.height - size.height) / 2) + offset };
  return fitToArea(position, size, area);
}
