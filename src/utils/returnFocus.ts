import type { MouseEvent } from 'react';

/**
 * After a mouse click on a button, gives the focus back to the app around it,
 * so the app's own keys keep working. A click made with a key has a `detail` of 0
 * and keeps the focus where it is.
 */
export function returnFocusAfterMouse(event: MouseEvent<HTMLElement>): void {
  if (event.detail === 0 || !(event.target instanceof Element)) return;
  if (event.target.closest('button')) event.currentTarget.focus({ preventScroll: true });
}
