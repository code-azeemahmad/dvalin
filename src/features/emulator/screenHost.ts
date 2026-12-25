/**
 * Owns the one DOM element v86 draws into. React components borrow it while they are visible;
 * the rest of the time it waits, hidden, in the page. v86 keeps a reference to it for its whole life,
 * so it must never be recreated.
 */

const SCREEN_ID = 'v86-screen-container';
let screenElement: HTMLElement | null = null;
let parkingElement: HTMLElement | null = null;

function createScreenElement(): HTMLElement {
  const screen = document.createElement('div');
  screen.id = SCREEN_ID;
  screen.className = 'relative flex items-center justify-center overflow-hidden outline-hidden';

  // v86 requires a text-mode element followed by a canvas.
  const text = document.createElement('div');
  Object.assign(text.style, {
    whiteSpace: 'pre',
    font: '14px monospace',
    lineHeight: '14px',
    color: '#f8fafc',
    backgroundColor: '#000000',
  });
  const canvas = document.createElement('canvas');
  canvas.style.display = 'none';
  screen.append(text, canvas);
  return screen;
}

function getParkingElement(): HTMLElement {
  if (!parkingElement?.isConnected) {
    parkingElement = document.createElement('div');
    parkingElement.setAttribute('aria-hidden', 'true');
    Object.assign(parkingElement.style, {
      position: 'absolute',
      width: '1px',
      height: '1px',
      opacity: '0',
      overflow: 'hidden',
      pointerEvents: 'none',
      zIndex: '-100',
    });
    document.body.append(parkingElement);
  }
  return parkingElement;
}

export function getScreenElement(): HTMLElement | null {
  if (typeof document === 'undefined') return null;
  if (!screenElement) {
    screenElement = createScreenElement();
    getParkingElement().append(screenElement);
  }
  return screenElement;
}

/** Shows the VM screen inside `slot`. Returns a function that hides it again. */
export function attachScreen(slot: HTMLElement): () => void {
  const screen = getScreenElement();
  if (!screen) return () => {};
  slot.append(screen);
  return () => {
    if (screen.parentElement === slot) getParkingElement().append(screen);
  };
}
