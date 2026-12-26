import React, { useState, useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import { WindowProvider, useWindowManager } from '@/features/desktop/WindowContext';
import { useSettings } from '@/features/settings/useSettings';
import { WindowState } from '@/features/desktop/types';
import { getTheme, getThemeVariables } from '@/features/desktop/themes';
import { EmulatorManager } from '@/features/emulator/EmulatorManager';
import { useEmulator } from '@/features/emulator/useEmulator';
import { DesktopWindow } from './DesktopWindow';
import { BootingScreen } from '@/components/retro/BootingScreen';
import { UserSignInScreen } from '@/components/retro/UserSignInScreen';
import { TopMenuBar } from '@/components/retro/TopMenuBar';
import { RetroDesktopIcons } from '@/components/retro/RetroDesktopIcons';
import { RetroDock } from '@/components/retro/RetroDock';
import { OffScreen } from '@/components/retro/OffScreen';

// Applications
import { TerminalApp } from '@/components/applications/TerminalApp';
import { TextEditorApp } from '@/components/applications/TextEditorApp';
import { FileExplorerApp } from '@/components/applications/FileExplorerApp';
import { CalculatorApp } from '@/components/applications/CalculatorApp';
import { ControlPanelApp } from '@/components/applications/ControlPanelApp';
import { MessagesApp } from '@/components/applications/MessagesApp';
import { BrowserApp } from '@/components/applications/BrowserApp';
import { TrashApp } from '@/components/applications/TrashApp';
import { AboutApp } from '@/components/applications/AboutApp';
import { SystemInfoApp } from '@/components/applications/SystemInfoApp';
import { LicensesApp } from '@/components/applications/LicensesApp';
import { EraseMemoryApp } from '@/components/applications/EraseMemoryApp';
import { ShutDownApp } from '@/components/applications/ShutDownApp';
import { MusicPlayerApp } from '@/components/applications/MusicPlayerApp';
import { ClaudeApp } from '@/components/applications/ClaudeApp';
import { CommunityApp } from '@/components/applications/CommunityApp';
import { MineApp } from '@/components/applications/MineApp';
import { ExperimentsApp } from '@/features/experiments/components/ExperimentsApp';
import { LinuxDesktopApp } from '@/components/applications/LinuxDesktopApp';
import { resolveAssetPath } from '@/utils/assetPath';

type AppContentProps = Pick<WindowState, 'appId' | 'document' | 'isMinimized' | 'isFocused'> & { onShutDown: () => void };

/** Kept as it is while other windows open, move or close. */
const AppContent = React.memo<AppContentProps>(({ appId, document, isMinimized, isFocused, onShutDown }) => {
  switch (appId) {
    case 'terminal':
      return <TerminalApp />;
    case 'text-editor':
      return <TextEditorApp document={document} />;
    case 'file-explorer':
      return <FileExplorerApp />;
    case 'calculator':
      return <CalculatorApp />;
    case 'control-panel':
    case 'settings':
      return <ControlPanelApp />;
    case 'messages':
      return <MessagesApp isShown={!isMinimized} />;
    case 'browser':
      return <BrowserApp />;
    case 'trash':
      return <TrashApp />;
    case 'about':
      return <AboutApp />;
    case 'system-info':
      return <SystemInfoApp />;
    case 'licenses':
      return <LicensesApp />;
    case 'erase-memory':
      return <EraseMemoryApp />;
    case 'shut-down':
      return <ShutDownApp onShutDown={onShutDown} />;
    case 'music':
    case 'music-player':
      return <MusicPlayerApp document={document} />;
    case 'claude':
      return <ClaudeApp />;
    case 'community':
      return <CommunityApp />;
    case 'mine':
      return <MineApp isActive={isFocused && !isMinimized} />;
    case 'os-lab':
      return <ExperimentsApp />;
    case 'linux-desktop':
      return <LinuxDesktopApp />;
    default:
      return null;
  }
});
AppContent.displayName = 'AppContent';

const DesktopContent: React.FC<{ onTurnOn: () => void }> = ({ onTurnOn }) => {
  const { windows } = useWindowManager();
  const { settings } = useSettings();
  const { displayScale, theme, wallpaper } = settings;

  // On the root element, so the page behind the desktop and its scroll bars follow the theme too
  useLayoutEffect(() => {
    for (const [name, value] of Object.entries(getThemeVariables(getTheme(theme)))) {
      document.documentElement.style.setProperty(name, String(value));
    }
  }, [theme]);
  const { bootWithSnapshotFastResume, gracefulShutdown } = useEmulator();

  // Screen state machine: booting -> signin -> desktop -> shutting-down -> off
  const [screenState, setScreenState] = useState<'booting' | 'signin' | 'desktop' | 'shutting-down' | 'off'>('booting');

  const shutDown = useCallback((): void => {
    setScreenState('shutting-down');
    // Before its first prompt the system cannot answer, so there is nothing to wait for
    void gracefulShutdown(EmulatorManager.getInstance().getIsShellReady() ? undefined : 0)
      .catch((error: unknown) => console.warn('The system did not shut down cleanly:', error))
      .finally(() => setScreenState('off'));
  }, [gracefulShutdown]);

  // Started during the boot screen, so the Terminal is ready sooner
  // Only once: a VM the user shuts down later must stay off
  const hasStartedRef = useRef<boolean>(false);
  useEffect(() => {
    if (hasStartedRef.current) return;
    hasStartedRef.current = true;
    void bootWithSnapshotFastResume();
  }, [bootWithSnapshotFastResume]);

  const isCovered = windows.some(({ isOpen, isMinimized, isMaximized }) => isOpen && !isMinimized && isMaximized);

  return (
    <div
      className="relative flex select-none flex-col overflow-hidden bg-tide-abyss font-sans text-tide-ice"
      style={{
        transform: displayScale !== 1 ? `scale(${displayScale})` : undefined,
        transformOrigin: 'top left',
        width: `${100 / displayScale}vw`,
        height: `${100 / displayScale}vh`,
      }}
    >
      {screenState === 'booting' && <BootingScreen onComplete={() => setScreenState('signin')} />}
      {screenState === 'signin' && <UserSignInScreen onSignIn={() => setScreenState('desktop')} />}
      {(screenState === 'shutting-down' || screenState === 'off') && <OffScreen isOff={screenState === 'off'} onTurnOn={onTurnOn} />}
      {screenState === 'desktop' && (
        <div
          className="relative flex h-full w-full flex-1 flex-col overflow-hidden bg-cover bg-center"
          style={{ backgroundImage: `url("${resolveAssetPath(wallpaper)}")` }}
        >
          <TopMenuBar />

          {/* A maximized window lies over the menu bar */}
          <main className={`relative flex-1 overflow-hidden ${isCovered ? 'z-50' : 'z-10'}`}>
            <RetroDesktopIcons />
            {windows
              .filter((win) => win.isOpen)
              .map((win) => (
                <DesktopWindow key={win.id} windowState={win}>
                  <AppContent appId={win.appId} document={win.document} isMinimized={win.isMinimized} isFocused={win.isFocused} onShutDown={shutDown} />
                </DesktopWindow>
              ))}
          </main>

          <RetroDock />
        </div>
      )}
    </div>
  );
};

export const DesktopShell: React.FC = () => {
  // Turning on starts again with no open windows
  const [startCount, setStartCount] = useState<number>(0);
  return (
    <WindowProvider key={startCount}>
      <DesktopContent onTurnOn={() => setStartCount((count) => count + 1)} />
    </WindowProvider>
  );
};
