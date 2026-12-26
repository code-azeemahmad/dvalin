import { Terminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import { PALETTE } from '@/features/desktop/palette';
import type { EmulatorManager } from '../EmulatorManager';

const RESIZE_DELAY_MS = 250;
const TERMINAL_OPTIONS = {
  cursorBlink: true,
  fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
  fontSize: 13,
  scrollback: 5000,
  // Text without a colour of its own gets the desktop's; the 16 colours a program can choose stay as they are
  theme: { background: PALETTE.abyss, foreground: PALETTE.ice, cursor: PALETTE.accent, cursorAccent: PALETTE.abyss, selectionBackground: PALETTE.line },
};

type TerminalSource = Pick<EmulatorManager, 'getTerminalPort' | 'getAgentPort' | 'runGuestCommand'>;

/** Tells the guest how big the terminal is, over the other serial line, so nothing is typed into the shell. */
function sendSize(source: TerminalSource, terminal: Terminal): void {
  if (!source.getAgentPort().getIsReady()) return;
  const size = `rows ${terminal.rows} cols ${terminal.cols}`;
  // The file lets a new shell (after `exit`) start with the right size.
  source.runGuestCommand(`echo ${size} > /tmp/.webos-terminal-size; sudo stty -F /dev/ttyS0 ${size}`).catch(() => {
    // The guest went away; the size is sent again when its agent shell is back.
  });
}

/** Draws the guest's ttyS0 inside `element`. Returns a function that disconnects it. */
export function connectTerminal(element: HTMLElement, source: TerminalSource): () => void {
  const port = source.getTerminalPort();
  const terminal = new Terminal(TERMINAL_OPTIONS);
  const fit = new FitAddon();
  terminal.loadAddon(fit);
  terminal.open(element);

  let isConnected = true;
  let resizeTimer: ReturnType<typeof setTimeout> | undefined;
  const scheduleSize = (): void => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => sendSize(source, terminal), RESIZE_DELAY_MS);
  };

  // Accept input only after old output is drawn, so replies to old terminal queries are not sent to the shell.
  terminal.write(port.getBacklog(), () => {
    if (!isConnected) return;
    terminal.onData((data) => {
      if (port.getIsReady()) port.send(data);
    });
  });

  const stopData = port.onData((data) => terminal.write(data));
  const stopReady = source.getAgentPort().onReadyChange((ready) => {
    if (ready) scheduleSize();
  });
  terminal.onResize(scheduleSize);

  const observer = new ResizeObserver(() => {
    if (element.clientWidth > 0 && element.clientHeight > 0) fit.fit();
  });
  observer.observe(element);
  scheduleSize();
  terminal.focus();

  return () => {
    isConnected = false;
    clearTimeout(resizeTimer);
    observer.disconnect();
    stopReady();
    stopData();
    terminal.dispose();
  };
}
