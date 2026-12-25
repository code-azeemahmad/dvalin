import type { WindowPosition } from '@/features/desktop/types';
import { prefersReducedMotion } from '@/utils/reducedMotion';

const SMALL = 0.12;
const OPEN_MS = 220;
const LEAVE_MS = 160;
const RESIZE_MS = 180;
const EASE_OUT = 'cubic-bezier(0.2, 0.9, 0.3, 1)';
const EASE_IN = 'cubic-bezier(0.5, 0, 0.9, 0.4)';

type Rect = Pick<DOMRect, 'left' | 'top' | 'width' | 'height'>;

function animate(element: HTMLElement, keyframes: Keyframe[], options: KeyframeAnimationOptions, onDone?: () => void): () => void {
  const prefersLess = prefersReducedMotion();
  if (prefersLess || typeof element.animate !== 'function') {
    onDone?.();
    return () => undefined;
  }
  const animation = element.animate(keyframes, options);
  if (onDone) animation.onfinish = onDone;
  return () => animation.cancel();
}

/** The desktop is scaled, so a distance on the screen is a different distance inside it. */
function shrinkTo(element: HTMLElement, point: WindowPosition, scale: number): Keyframe {
  const { left, top, width, height } = element.getBoundingClientRect();
  const x = (point.x - left - width / 2) / scale;
  const y = (point.y - top - height / 2) / scale;
  return { transform: `translate(${x}px, ${y}px) scale(${SMALL})`, opacity: 0 };
}

const IN_PLACE: Keyframe = { transform: 'none', opacity: 1 };

/** Every function returns a function that stops the animation. */
export const growFrom = (element: HTMLElement, point: WindowPosition, scale: number): (() => void) =>
  animate(element, [shrinkTo(element, point, scale), IN_PLACE], { duration: OPEN_MS, easing: EASE_OUT });

export const shrinkInto = (element: HTMLElement, point: WindowPosition, scale: number, onDone: () => void): (() => void) =>
  animate(element, [IN_PLACE, shrinkTo(element, point, scale)], { duration: LEAVE_MS, easing: EASE_IN }, onDone);

/** `forwards` keeps the window invisible until React has removed it. */
export const fadeAway = (element: HTMLElement, onDone: () => void): (() => void) =>
  animate(element, [IN_PLACE, { transform: 'scale(0.94)', opacity: 0 }], { duration: LEAVE_MS, easing: EASE_IN, fill: 'forwards' }, onDone);

/** The window already has its new size; it starts out drawn over its old place. */
export function changeSizeFrom(element: HTMLElement, from: Rect, scale: number): () => void {
  const to = element.getBoundingClientRect();
  if (!to.width || !to.height) return () => undefined;
  const start = `translate(${(from.left - to.left) / scale}px, ${(from.top - to.top) / scale}px) scale(${from.width / to.width}, ${from.height / to.height})`;
  return animate(
    element,
    [{ transform: start, transformOrigin: '0 0' }, { transform: 'none', transformOrigin: '0 0' }],
    { duration: RESIZE_MS, easing: EASE_OUT }
  );
}

/** Where a minimized window goes: its icon in the dock. */
export function getDockPoint(appId: string): WindowPosition {
  const icon = document.querySelector(`[data-dock-app="${appId}"]`)?.getBoundingClientRect();
  if (!icon?.width) return { x: window.innerWidth / 2, y: window.innerHeight };
  return { x: icon.left + icon.width / 2, y: Math.min(icon.top + icon.height / 2, window.innerHeight) };
}
