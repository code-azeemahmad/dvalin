import type { WindowPosition } from './types';

let launchPoint: WindowPosition | null = null;

/** Remembers where the user last clicked, so a window can grow from the icon or menu that opened it. */
export function trackLaunchPoint(): () => void {
  const handleClick = (event: MouseEvent): void => {
    if (event.detail > 0 || !(event.target instanceof Element)) {
      launchPoint = { x: event.clientX, y: event.clientY };
      return;
    }
    // A click made with the keyboard has no position
    const { left, top, width, height } = event.target.getBoundingClientRect();
    launchPoint = { x: left + width / 2, y: top + height / 2 };
  };
  window.addEventListener('click', handleClick, { capture: true });
  return () => window.removeEventListener('click', handleClick, { capture: true });
}

/** In screen pixels; null before the first click. */
export const getLaunchPoint = (): WindowPosition | null => launchPoint;
