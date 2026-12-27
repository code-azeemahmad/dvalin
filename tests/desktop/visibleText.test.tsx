import { readFileSync } from 'node:fs';
import { act } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { APP_REGISTRY } from '@/features/desktop/appRegistry';
import { WindowProvider } from '@/features/desktop/WindowContext';
import { DEFAULT_DOCUMENTS } from '@/features/editor/defaultDocuments';
import { CONVERSATIONS } from '@/features/messages/conversations';
import { getReply } from '@/features/messages/durin';
import type { EmulatorStatus } from '@/features/emulator/types';
import { EmulatorManager } from '@/features/emulator/EmulatorManager';
import { AboutApp } from '@/components/applications/AboutApp';
import { EraseMemoryApp } from '@/components/applications/EraseMemoryApp';
import { LicensesApp } from '@/components/applications/LicensesApp';
import { ShutDownApp } from '@/components/applications/ShutDownApp';
import { SystemInfoApp } from '@/components/applications/SystemInfoApp';
import { OffScreen } from '@/components/retro/OffScreen';
import { AimlApp } from '@/components/applications/AimlApp';
import { BrowserApp } from '@/components/applications/BrowserApp';
import { CalculatorApp } from '@/components/applications/CalculatorApp';
import { ClaudeApp } from '@/components/applications/ClaudeApp';
import { CommunityApp } from '@/components/applications/CommunityApp';
import { ControlPanelApp } from '@/components/applications/ControlPanelApp';
import { FileExplorerApp } from '@/components/applications/FileExplorerApp';
import { MessagesApp } from '@/components/applications/MessagesApp';
import { MineApp } from '@/components/applications/MineApp';
import { MusicPlayerApp } from '@/components/applications/MusicPlayerApp';
import { TerminalApp } from '@/components/applications/TerminalApp';
import { TextEditorApp } from '@/components/applications/TextEditorApp';
import { TrashApp } from '@/components/applications/TrashApp';
import { BootingScreen } from '@/components/retro/BootingScreen';
import { RetroDesktopIcons } from '@/components/retro/RetroDesktopIcons';
import { RetroDock } from '@/components/retro/RetroDock';
import { TopMenuBar } from '@/components/retro/TopMenuBar';
import { UserSignInScreen } from '@/components/retro/UserSignInScreen';

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

vi.mock('@/features/emulator/serial/connectTerminal', () => ({
  connectTerminal: () => () => undefined,
}));

/** How the OS is made is not part of the OS. */
const TECHNOLOGY =
  /tiny\s?core|v86|x86|web\s?assembly|wasm|seabios|busybox|\breact\b|linux|kernel|emulat|virtual machine|\bvm\b|snapshot|web-based|webos|javascript|typescript|\bvite\b|indexeddb|localstorage/i;
const SHOWN_ATTRIBUTES = ['title', 'aria-label', 'placeholder', 'alt', 'aria-valuetext'];
const STATUSES: readonly EmulatorStatus[] = ['idle', 'initializing', 'booting', 'running', 'capturing', 'saving', 'restoring', 'shutting-down', 'stopping', 'restarting', 'stopped', 'error'];

const SCREENS: Record<string, React.ReactElement> = {
  'boot screen': <BootingScreen loaded={1} onComplete={() => undefined} />,
  'sign-in': <UserSignInScreen onSignIn={() => undefined} />,
  'desktop icons': <RetroDesktopIcons />,
  dock: <RetroDock />,
  'menu bar': <TopMenuBar />,
  About: <AboutApp />,
  'System Info': <SystemInfoApp />,
  Licenses: <LicensesApp />,
  'Erase Memory': <EraseMemoryApp />,
  'Shut Down': <ShutDownApp onShutDown={() => undefined} />,
  'shutting down': <OffScreen isOff={false} onTurnOn={() => undefined} />,
  off: <OffScreen isOff onTurnOn={() => undefined} />,
  Browser: <BrowserApp />,
  Calculator: <CalculatorApp />,
  Claude: <ClaudeApp />,
  Community: <CommunityApp />,
  'Control Panel': <ControlPanelApp />,
  'File Explorer': <FileExplorerApp />,
  Messages: <MessagesApp />,
  "Dvalin's Mine": <MineApp isActive />,
  AIML: <AimlApp />,
  'Music Player': <MusicPlayerApp />,
  'Text Editor': <TextEditorApp />,
  Trash: <TrashApp />,
};

let container: HTMLDivElement;
let root: Root;

const readScreen = (): string => {
  const attributes = Array.from(container.querySelectorAll('*')).flatMap((el) => SHOWN_ATTRIBUTES.map((name) => el.getAttribute(name) ?? ''));
  return [container.textContent, ...attributes].join('\n');
};

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null)));
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('visible text names no technology', () => {
  it.each(Object.entries(SCREENS))('%s', async (_, screen) => {
    await act(async () => root.render(<WindowProvider>{screen}</WindowProvider>));
    expect(readScreen()).not.toMatch(TECHNOLOGY);
    // Also behind every menu and page the screen has
    for (const label of ['Dvalin Menu', 'File', 'Edit', 'View', 'Appearance', 'Sound', 'Saved sessions', 'Power', 'Pictures', 'Music']) {
      const button = Array.from(container.querySelectorAll('button')).find((el) => (el.getAttribute('aria-label') ?? el.textContent) === label);
      await act(async () => button?.click());
      expect(readScreen()).not.toMatch(TECHNOLOGY);
    }
  });

  it('boot screen, at every step', () => {
    vi.useFakeTimers();
    act(() => root.render(<BootingScreen loaded={1} onComplete={() => undefined} />));
    for (let step = 0; step < 30; step += 1) {
      act(() => { vi.advanceTimersByTime(120); });
      expect(readScreen()).not.toMatch(TECHNOLOGY);
    }
    expect(container.textContent).toContain('100%');
  });

  it.each(STATUSES)('Terminal and Control Panel while the system is %s', async (status) => {
    const manager = EmulatorManager.getInstance();
    vi.spyOn(manager, 'getStatus').mockReturnValue(status);
    vi.spyOn(manager, 'onStateChange').mockReturnValue(() => undefined);
    vi.spyOn(manager, 'getLastError').mockReturnValue('v86 failed');
    await act(async () => root.render(<><TerminalApp /><ControlPanelApp /></>));
    for (const page of ['Saved sessions', 'Power']) {
      await act(async () => Array.from(container.querySelectorAll('button')).find((el) => el.textContent === page)?.click());
      expect(readScreen()).not.toMatch(TECHNOLOGY);
    }
  });

  it('documents, messages, app names and the page before the desktop starts', () => {
    const apps = Object.values(APP_REGISTRY).filter(({ isHidden }) => !isHidden);
    const texts = [
      ...DEFAULT_DOCUMENTS.flatMap(({ title, content }) => [title, content]),
      ...CONVERSATIONS.flatMap(({ name, address, messages, rounds, answer }) => [
        name,
        address,
        ...messages.map(({ text }) => text),
        ...rounds.flat().flatMap(({ text, answers }) => [text, ...answers]),
        ...['hello', 'thanks', 'why?'].map((text) => answer(text, 0)),
        ...[0, 1, 2].map((earlier) => answer('something', earlier)),
      ]),
      getReply('how does the terminal work'),
      getReply('something else'),
      ...apps.flatMap(({ title, description }) => [title, description]),
      // The title and description may name it: people search for it
      new DOMParser().parseFromString(readFileSync('index.html', 'utf8'), 'text/html').body.textContent || 'no text: linux',
    ];
    for (const text of texts) expect(text).not.toMatch(TECHNOLOGY);
  });

  it('ReadMe.txt opens with the welcome banner', () => {
    const banner = [
      '===================================================================',
      '                       WELCOME TO DVALIN OS',
      '                  Created & Designed by Azeem Ahmad',
      '===================================================================',
    ].join('\n');
    expect(DEFAULT_DOCUMENTS[0].content.startsWith(banner)).toBe(true);
  });
});
