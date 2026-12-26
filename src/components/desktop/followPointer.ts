/**
 * Reports how far the pointer has gone since a press, at most once for each picture,
 * and once more when the button is let go. Returns a function that stops it early.
 */
export function followPointer(start: { clientX: number; clientY: number }, onMove: (dx: number, dy: number) => void, onEnd: (dx: number, dy: number) => void): () => void {
  let frame = 0;
  let [dx, dy] = [0, 0];

  const read = (event: MouseEvent): void => {
    dx = event.clientX - start.clientX;
    dy = event.clientY - start.clientY;
  };
  const handleMove = (event: MouseEvent): void => {
    read(event);
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      onMove(dx, dy);
    });
  };
  const stop = (): void => {
    cancelAnimationFrame(frame);
    document.removeEventListener('mousemove', handleMove);
    document.removeEventListener('mouseup', handleUp);
  };
  const handleUp = (): void => {
    stop();
    onEnd(dx, dy);
  };

  document.addEventListener('mousemove', handleMove);
  document.addEventListener('mouseup', handleUp);
  return stop;
}
