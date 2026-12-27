import { act } from 'react';
import { describe, it, expect, vi } from 'vitest';
import { WindowProvider } from '@/features/desktop/WindowContext';
import { BootingScreen } from '@/components/retro/BootingScreen';
import { UserSignInScreen } from '@/components/retro/UserSignInScreen';
import { TopMenuBar } from '@/components/retro/TopMenuBar';
import { RetroDesktopIcons } from '@/components/retro/RetroDesktopIcons';
import { RetroDock } from '@/components/retro/RetroDock';
import { TextEditorApp } from '@/components/applications/TextEditorApp';
import { CalculatorApp } from '@/components/applications/CalculatorApp';
import { MessagesApp } from '@/components/applications/MessagesApp';
import { BrowserApp } from '@/components/applications/BrowserApp';
import { MusicPlayerApp } from '@/components/applications/MusicPlayerApp';
import { createRoot } from 'react-dom/client';

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

describe('Retro Desktop Redesign Components', () => {
  it('renders BootingScreen with pixel logo and system notices', () => {
    const onComplete = vi.fn();
    const container = document.createElement('div');
    const root = createRoot(container);

    act(() => {
      root.render(<BootingScreen loaded={1} onComplete={onComplete} />);
    });

    expect(container.textContent).toContain('Before you start');
    expect(container.textContent).toContain('Dvalin OS has sound. Headphones recommended.');
    expect(container.textContent).toContain('Enter fullscreen');
    expect(container.querySelector('[role="progressbar"]')).toBeDefined();
    act(() => root.unmount()); // stops its progress timer
  });

  it('renders UserSignInScreen with Durin avatar, password input, and comic bubble', () => {
    const onSignIn = vi.fn();
    const container = document.createElement('div');
    const root = createRoot(container);

    act(() => {
      root.render(<UserSignInScreen onSignIn={onSignIn} />);
    });

    expect(container.textContent).toContain('Durin');
    expect(container.textContent).toContain("It's open.");
    expect(container.textContent).toContain('Just press Enter.');
    const input = container.querySelector('input[type="password"]');
    expect(input).toBeDefined();
    // The only link to /about that search engines find in the running page
    const about = Array.from(container.querySelectorAll('a')).find((link) => link.textContent === 'What is Dvalin OS?');
    expect(about?.getAttribute('href')).toMatch(/\/about$/);
  });

  it('renders TopMenuBar with logo, menus, Wi-Fi, battery, and clock', () => {
    const container = document.createElement('div');
    const root = createRoot(container);

    act(() => {
      root.render(
        <WindowProvider>
          <TopMenuBar />
        </WindowProvider>
      );
    });

    expect(container.textContent).toContain('File');
    expect(container.textContent).toContain('Edit');
    expect(container.textContent).toContain('View');
  });

  it('renders RetroDesktopIcons with left and right columns', () => {
    const container = document.createElement('div');
    const root = createRoot(container);

    act(() => {
      root.render(
        <WindowProvider>
          <RetroDesktopIcons />
        </WindowProvider>
      );
    });

    expect(container.textContent).toContain('ReadMe.txt');
    expect(container.textContent).toContain('Calculator');
    expect(container.textContent).toContain("Durin's Journal");
    expect(container.textContent).toContain('archive');
    expect(container.textContent).toContain('Control Panel');
    expect(container.textContent).toContain('My Socials');
    expect(container.textContent).toContain('Community');

    // Click My Socials to open modal
    const buttons = Array.from(container.querySelectorAll('button'));
    const socialsBtn = buttons.find((b) => b.textContent?.includes('My Socials'));
    expect(socialsBtn).toBeDefined();

    act(() => {
      socialsBtn?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });

    const modal = container.querySelector('[data-testid="my-socials-modal"]');
    expect(modal).not.toBeNull();
    expect(modal?.textContent).toContain('Twitter');
    expect(modal?.textContent).toContain('Instagram');
    expect(modal?.textContent).toContain('YouTube');
    expect(modal?.textContent).toContain('LinkedIn');
    expect(modal?.textContent).toContain('GitHub');
    expect(modal?.textContent).toContain('Website');

    const links = Array.from(modal?.querySelectorAll('a') || []);
    expect(links.find((a) => a.href.includes('x.com/azeemnadeemy'))).toBeDefined();
    expect(links.find((a) => a.href.includes('instagram.com/azeemahmad.me'))).toBeDefined();
    expect(links.find((a) => a.href.includes('youtube.com/@AzeemAhmad-v7o'))).toBeDefined();
    expect(links.find((a) => a.href.includes('linkedin.com/in/azeem-ahmad327'))).toBeDefined();
    expect(links.find((a) => a.href.includes('github.com/code-azeemahmad'))).toBeDefined();
    expect(links.find((a) => a.href.includes('azeemahmad.me'))).toBeDefined();

    // Click close button
    const closeBtn = modal?.querySelector('button[aria-label="Close Socials Menu"]');
    expect(closeBtn).toBeDefined();
    act(() => {
      closeBtn?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    expect(container.querySelector('[data-testid="my-socials-modal"]')).toBeNull();
  });

  it('renders RetroDock with floating dock items including Music and Text Editor and shows tooltip on hover', () => {
    const container = document.createElement('div');
    const root = createRoot(container);

    act(() => {
      root.render(
        <WindowProvider>
          <RetroDock />
        </WindowProvider>
      );
    });

    const buttons = container.querySelectorAll('button');
    expect(buttons.length).toBe(7);
    // Two unread conversations
    expect(container.querySelector('button[aria-label="Messages"]')?.textContent).toContain('2 unread');

    // Text Editor button exists
    const textEditorBtn = Array.from(buttons).find((b) => b.getAttribute('aria-label') === 'Text Editor');
    expect(textEditorBtn).toBeDefined();

    // Music button exists
    const musicBtn = Array.from(buttons).find((b) => b.getAttribute('aria-label') === 'Music');
    expect(musicBtn).toBeDefined();

    // Terminal button hover test
    const terminalBtn = Array.from(buttons).find((b) => b.getAttribute('aria-label') === 'Terminal');
    expect(terminalBtn).toBeDefined();

    // Hover Terminal
    act(() => {
      terminalBtn?.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    });

    const terminalTooltip = container.querySelector('[data-testid="dock-tooltip-terminal"]');
    expect(terminalTooltip).toBeDefined();
    expect(terminalTooltip?.textContent).toContain('Terminal');
    expect(terminalTooltip?.className).toContain('opacity-100');

    // Move away
    act(() => {
      terminalBtn?.dispatchEvent(new MouseEvent('mouseout', { bubbles: true }));
    });

    expect(terminalTooltip?.className).toContain('opacity-0');
  });

  it('renders TextEditorApp with ReadMe.txt and tabs', () => {
    const container = document.createElement('div');
    const root = createRoot(container);

    act(() => {
      root.render(<TextEditorApp />);
    });

    expect(container.textContent).toContain('ReadMe.txt');
    expect(container.textContent).toContain("Durin's Journal.txt");
    expect(container.textContent).toContain('WELCOME TO DVALIN OS');
    expect(container.querySelector('textarea')).toBeDefined();
  });

  it('calculates with the mouse and the keyboard, and reuses an earlier result', () => {
    const container = document.createElement('div');
    const root = createRoot(container);
    act(() => root.render(<CalculatorApp />));
    const value = () => container.querySelector('[data-testid="calculator-value"]')?.textContent;
    const press = (label: string) => act(() => container.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)!.click());
    ['7', 'Multiply', '6', 'Equals'].forEach(press);
    expect(value()).toBe('42');

    const app = container.querySelector('[data-window-focus]')!;
    for (const key of ['8', '/', '4', 'Enter']) {
      act(() => { app.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })); });
    }
    expect(value()).toBe('2');

    const earlier = Array.from(container.querySelectorAll<HTMLButtonElement>('aside button')).find((b) => b.textContent?.includes('7 × 6'))!;
    act(() => earlier.click());
    expect(value()).toBe('42');
    act(() => root.unmount());
  });

  it('lets the user ask Durin something', () => {
    vi.useFakeTimers();
    const container = document.createElement('div');
    const root = createRoot(container);
    act(() => root.render(<MessagesApp />));
    act(() => Array.from(container.querySelectorAll('button')).find((el) => el.textContent?.includes('Durin'))!.click());
    expect(container.textContent).toContain('Welcome to Dvalin OS');

    const input = container.querySelector('input')!;
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, 'where are my deleted files?');
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    act(() => { container.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); });
    expect(container.textContent).toContain('Durin is typing');
    act(() => { vi.runAllTimers(); });
    expect(container.querySelector('[role="log"] section:last-child')?.textContent).toMatch(/Text Editor|Trash/);
    act(() => root.unmount());
    vi.useRealTimers();
  });

  it.each([
    { host: 'a server with the proxy', hasProxy: true },
    { host: 'static hosting', hasProxy: false },
  ])('BrowserApp opens a website in a sandboxed frame on $host', async ({ hasProxy }) => {
    const headers: Record<string, string> = hasProxy ? { 'X-WebOS-Proxy': '1' } : {};
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { headers })));
    const container = document.createElement('div');
    const root = createRoot(container);

    await act(async () => {
      root.render(
        <WindowProvider>
          <BrowserApp />
        </WindowProvider>
      );
    });

    // Check home portal elements
    expect(container.querySelector('input[type="range"][aria-label="Year to browse"]')).not.toBeNull();
    expect(container.textContent).toContain('Hacker News');
    expect(container.textContent).toContain('Wikipedia');

    // Click Wikipedia bookmark
    const buttons = Array.from(container.querySelectorAll('button'));
    const wikiBtn = buttons.find((b) => b.textContent?.includes('Wikipedia'));
    expect(wikiBtn).toBeDefined();

    act(() => {
      wikiBtn?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });

    const iframe = container.querySelector('iframe');
    expect(iframe).not.toBeNull();
    const site = 'https://en.m.wikipedia.org/';
    expect(iframe?.getAttribute('src')).toBe(hasProxy ? `/api/proxy?url=${encodeURIComponent(site)}` : site);
    expect(iframe?.getAttribute('sandbox')?.includes('allow-same-origin')).toBe(!hasProxy);
    expect(iframe?.getAttribute('allow')).not.toContain('clipboard');

    act(() => {
      root.unmount();
    });
    vi.unstubAllGlobals();
  });

  it('renders MusicPlayerApp with vinyl CD, track title, and interactive disc playback', () => {
    const container = document.createElement('div');
    const root = createRoot(container);

    act(() => {
      root.render(<MusicPlayerApp />);
    });

    // Initial default track GREEN
    expect(container.textContent).toContain('GREEN');
    expect(container.textContent).toContain('Pixel Records. Stereo audio.');
    expect(container.textContent).toContain('Discs');

    const vinyl = container.querySelector('[data-testid="vinyl-cd-record"]');
    expect(vinyl).toBeDefined();
    // Initially not playing, so no spin class
    expect(vinyl?.className).not.toContain('animate-[spin_3.5s_linear_infinite]');

    // Find and click Play button
    const playBtn = container.querySelector<HTMLButtonElement>('button[aria-label=\"Play\"]');
    expect(playBtn).toBeDefined();

    act(() => {
      playBtn?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });

    // Now playing
    expect(container.querySelector('button[aria-label=\"Pause\"]')).not.toBeNull();
    expect(vinyl?.className).toContain('animate-[spin_3.5s_linear_infinite]');

    // Switch to PURPLE disc
    const purpleDiscBtn = container.querySelector('button[title="PURPLE"]');
    expect(purpleDiscBtn).toBeDefined();

    act(() => {
      purpleDiscBtn?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });

    expect(container.textContent).toContain('PURPLE');
    expect(container.textContent).toContain('Dreamy Lo-Fi Synthwave');
    // Button state resets to Play on track switch
    expect(container.querySelector('button[aria-label=\"Play\"]')).not.toBeNull();
    expect(vinyl?.className).not.toContain('animate-[spin_3.5s_linear_infinite]');

    // Click Play on the new track
    const playPurpleBtn = container.querySelector<HTMLButtonElement>('button[aria-label=\"Play\"]');
    act(() => {
      playPurpleBtn?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });

    expect(container.querySelector('button[aria-label=\"Pause\"]')).not.toBeNull();
    expect(vinyl?.className).toContain('animate-[spin_3.5s_linear_infinite]');

    // Click Pause
    const pauseBtn = container.querySelector<HTMLButtonElement>('button[aria-label=\"Pause\"]');
    act(() => {
      pauseBtn?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });

    expect(container.querySelector('button[aria-label=\"Play\"]')).not.toBeNull();
    expect(vinyl?.className).not.toContain('animate-[spin_3.5s_linear_infinite]');

    act(() => {
      root.unmount();
    });
  });
});
