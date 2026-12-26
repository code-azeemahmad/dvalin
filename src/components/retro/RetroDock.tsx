import React, { useRef, useState, useSyncExternalStore } from 'react';
import { useWindowManager } from '@/features/desktop/WindowContext';
import { getMessageStore } from '@/features/messages/messageStore';
import { PixelIcon, PixelIconName } from '@/components/shared/PixelIcon';

interface DockItem {
  id: string;
  name: string;
  renderIcon: () => React.ReactNode;
}

const DOCK_ITEMS: readonly DockItem[] = [
  {
    id: 'file-explorer',
    name: 'File Explorer',
    renderIcon: () => (
      <div className="w-12 h-12 rounded-xl bg-porcelain border border-black/40 shadow-md flex items-center justify-center transition-shadow group-hover:shadow-2xl">
        <svg viewBox="0 0 36 36" className="w-9 h-9" fill="none">
          {/* Monitor housing */}
          <rect x="5" y="4" width="26" height="22" rx="3" fill="#e2e8f0" stroke="#1a202c" strokeWidth="1.8" />
          {/* Screen */}
          <rect x="8" y="7" width="20" height="15" rx="1.5" fill="#38bdf8" stroke="#0f172a" strokeWidth="1.2" />
          {/* Cute face :3 */}
          <rect x="12" y="11" width="2.5" height="2.5" rx="0.5" fill="#0f172a" />
          <rect x="21.5" y="11" width="2.5" height="2.5" rx="0.5" fill="#0f172a" />
          <path d="M14 16.5 C15 18, 16 18, 17.5 16.5 C19 18, 20 18, 21 16.5" stroke="#0f172a" strokeWidth="1.3" strokeLinecap="round" />
          {/* Base */}
          <rect x="14" y="26" width="8" height="3" fill="#94a3b8" stroke="#1a202c" strokeWidth="1.4" />
          <rect x="9" y="29" width="18" height="3" rx="1" fill="#cbd5e1" stroke="#1a202c" strokeWidth="1.4" />
          {/* Power led */}
          <circle cx="23" cy="30.5" r="0.8" fill="#ef4444" />
        </svg>
      </div>
    ),
  },
  {
    id: 'browser',
    name: 'Browser',
    renderIcon: () => (
      <div className="w-12 h-12 rounded-xl bg-porcelain border border-black/40 shadow-md flex items-center justify-center transition-shadow group-hover:shadow-2xl">
        <svg viewBox="0 0 36 36" className="w-9 h-9" fill="none">
          {/* Globe */}
          <circle cx="18" cy="18" r="13" fill="#22c55e" stroke="#14532d" strokeWidth="1.8" />
          <ellipse cx="18" cy="18" rx="13" ry="5" stroke="#15803d" strokeWidth="1.2" />
          <ellipse cx="18" cy="18" rx="5" ry="13" stroke="#15803d" strokeWidth="1.2" />
          <line x1="18" y1="5" x2="18" y2="31" stroke="#15803d" strokeWidth="1.2" />
          {/* WWW banner */}
          <rect x="4" y="14" width="28" height="8" rx="1.5" fill="#0f172a" stroke="#1e293b" strokeWidth="1" />
          <text x="18" y="20" fill="#f8fafc" fontSize="5.5" fontWeight="900" fontFamily="monospace" textAnchor="middle" letterSpacing="0.5">
            WWW
          </text>
        </svg>
      </div>
    ),
  },
  {
    id: 'text-editor',
    name: 'Text Editor',
    renderIcon: () => (
      <div className="w-12 h-12 rounded-xl bg-porcelain border border-black/40 shadow-md flex items-center justify-center transition-shadow group-hover:shadow-2xl">
        <svg viewBox="0 0 36 36" className="w-8.5 h-8.5" fill="none">
          {/* Notepad sheet with corner fold */}
          <path
            d="M9 5 C9 4, 23 4, 23 4 L28 9 L28 31 C28 32, 9 32, 9 31 Z"
            fill="#fef08a"
            stroke="#854d0e"
            strokeWidth="1.5"
          />
          <path d="M23 4 L23 9 L28 9" fill="#fde047" stroke="#854d0e" strokeWidth="1.3" />
          {/* Ruled lines */}
          <line x1="13" y1="13" x2="21" y2="13" stroke="#ca8a04" strokeWidth="1.4" strokeLinecap="round" />
          <line x1="13" y1="17" x2="24" y2="17" stroke="#ca8a04" strokeWidth="1.4" strokeLinecap="round" />
          <line x1="13" y1="21" x2="24" y2="21" stroke="#ca8a04" strokeWidth="1.4" strokeLinecap="round" />
          <line x1="13" y1="25" x2="19" y2="25" stroke="#ca8a04" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      </div>
    ),
  },
  {
    id: 'music',
    name: 'Music',
    renderIcon: () => (
      <div className="w-12 h-12 rounded-xl bg-[#22262d] border border-black/50 shadow-md flex items-center justify-center transition-shadow group-hover:shadow-2xl">
        <svg viewBox="0 0 36 36" className="w-9 h-9" fill="none">
          {/* Eighth notes matching dock reference */}
          <path
            d="M11 23 C9.5 23 8 24.2 8 25.8 C8 27.5 9.5 29 11.5 29 C13.5 29 14.5 27.5 14.5 25.8 L14.5 11 L25 8.5 L25 21 C23.5 21 22 22.2 22 23.8 C22 25.5 23.5 27 25.5 27 C27.5 27 28.5 25.5 28.5 23.8 L28.5 5.5 L11 8.5 Z"
            fill="#9d2f62"
            stroke="#581636"
            strokeWidth="1.3"
          />
        </svg>
      </div>
    ),
  },
  {
    id: 'messages',
    name: 'Messages',
    renderIcon: () => (
      <div className="w-12 h-12 rounded-xl bg-[#0066ff] border border-blue-900/50 shadow-md flex items-center justify-center relative transition-shadow group-hover:shadow-2xl">
        <svg viewBox="0 0 36 36" className="w-8.5 h-8.5" fill="none">
          {/* White speech bubble */}
          <path
            d="M7 8 C7 5.5 29 5.5 29 8 L29 20 C29 23 21 23 16 23 L9 28 L10.5 23 L7 23 C7 23 7 10 7 8 Z"
            fill="#ffffff"
            stroke="#1e3a8a"
            strokeWidth="1.6"
          />
        </svg>
      </div>
    ),
  },
  {
    id: 'terminal',
    name: 'Terminal',
    renderIcon: () => (
      <div className="w-12 h-12 rounded-xl bg-[#1f242c] border border-black/60 shadow-md flex items-center justify-center transition-shadow group-hover:shadow-2xl">
        <svg viewBox="0 0 36 36" className="w-9 h-9" fill="none">
          {/* Pixel Green > */}
          <path
            d="M10 11 L18 17 L10 23"
            stroke="#4ade80"
            strokeWidth="3.2"
            strokeLinecap="square"
            strokeLinejoin="miter"
          />
          {/* Pixel Green Cursor _ */}
          <rect x="20" y="21" width="7" height="3" fill="#4ade80" />
        </svg>
      </div>
    ),
  },
  {
    id: 'trash',
    name: 'Trash',
    renderIcon: () => (
      <div className="w-12 h-12 rounded-xl bg-porcelain border border-black/40 shadow-md flex items-center justify-center transition-shadow group-hover:shadow-2xl">
        <svg viewBox="0 0 36 36" className="w-9 h-9" fill="none">
          {/* Trash Lid */}
          <ellipse cx="18" cy="9.5" rx="10" ry="2.2" fill="#93c5fd" stroke="#1e3a8a" strokeWidth="1.4" />
          <rect x="16" y="5.5" width="4" height="2.5" rx="0.5" fill="#60a5fa" stroke="#1e3a8a" strokeWidth="1.2" />
          {/* Trash Body */}
          <path d="M9.5 9.5 L11.5 28.5 C11.5 30.5 24.5 30.5 24.5 28.5 L26.5 9.5" fill="#bfdbfe" stroke="#1e3a8a" strokeWidth="1.5" />
          {/* Ribs */}
          <line x1="14" y1="12.5" x2="14.5" y2="27.5" stroke="#3b82f6" strokeWidth="1.3" strokeLinecap="round" />
          <line x1="18" y1="12.5" x2="18" y2="28" stroke="#3b82f6" strokeWidth="1.3" strokeLinecap="round" />
          <line x1="22" y1="12.5" x2="21.5" y2="27.5" stroke="#3b82f6" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      </div>
    ),
  },
];

/** Apps that appear in the dock only while they run. */
const RUNNING_ICONS: Record<string, PixelIconName> = {
  calculator: 'calculator',
  'control-panel': 'sliders',
  about: 'info',
  claude: 'crab',
  community: 'guestbook',
  mine: 'pickaxe',
};

export const RetroDock: React.FC = () => {
  const { openWindow, minimizeWindow, activeWindowId, windows } = useWindowManager();
  const [hoveredApp, setHoveredApp] = useState<string | null>(null);
  const dockRef = useRef<HTMLElement>(null);
  const [isRevealed, setIsRevealed] = useState<boolean>(false);

  const isCovered = windows.some(({ isOpen, isMinimized, isMaximized }) => isOpen && !isMinimized && isMaximized);
  const isHidden = isCovered && !isRevealed;
  const messageStore = getMessageStore();
  const { unreadCount } = useSyncExternalStore(messageStore.subscribe, messageStore.getSnapshot);

  const running: DockItem[] = windows
    .filter(({ appId, isOpen }) => isOpen && RUNNING_ICONS[appId])
    .map(({ appId, title }) => ({
      id: appId,
      name: title,
      renderIcon: () => (
        <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-black/40 bg-porcelain shadow-md">
          <PixelIcon name={RUNNING_ICONS[appId]} className="h-9 w-9" />
        </div>
      ),
    }));

  const activate = (appId: string): void => {
    const win = windows.find((candidate) => candidate.appId === appId && candidate.isOpen);
    if (win && win.id === activeWindowId && !win.isMinimized) minimizeWindow(win.id);
    else openWindow(appId);
  };

  const renderItem = ({ id, name, renderIcon }: DockItem): React.ReactNode => (
    <button
      key={id}
      type="button"
      data-dock-app={id}
      onClick={() => activate(id)}
      onMouseEnter={() => setHoveredApp(id)}
      onMouseLeave={() => setHoveredApp(null)}
      onFocus={() => setHoveredApp(id)}
      onBlur={() => setHoveredApp(null)}
      aria-label={name}
      aria-describedby={id === 'messages' && unreadCount > 0 ? 'dock-unread' : undefined}
      className="group relative z-10 flex cursor-pointer flex-col items-center rounded-xl transition-transform duration-200 ease-out hover:z-30 hover:-translate-y-2 hover:scale-[1.18] focus:outline-none focus-visible:ring-2 focus-visible:ring-tide-glow active:scale-95 motion-reduce:transition-none"
    >
      <div
        data-testid={`dock-tooltip-${id}`}
        role="tooltip"
        className={`pointer-events-none absolute -top-9 left-1/2 z-40 -translate-x-1/2 whitespace-nowrap rounded-md border border-tide-line bg-tide-abyss px-2.5 py-1 font-mono text-xs font-bold text-white shadow-xl transition-opacity duration-150 ${
          hoveredApp === id ? 'opacity-100' : 'opacity-0'
        }`}
      >
        {name}
      </div>
      <div className="relative">
        {renderIcon()}
        {id === 'messages' && unreadCount > 0 && (
          <span id="dock-unread" className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-[#c62828] font-mono text-[10px] font-bold leading-none text-white">
            {unreadCount}
            <span className="sr-only"> unread</span>
          </span>
        )}
      </div>
      <span className={`mt-1 h-1.5 w-1.5 rounded-full ${windows.some((win) => win.appId === id && win.isOpen) ? 'bg-accent' : 'bg-transparent'}`} />
    </button>
  );

  return (
    <>
      {isCovered && (
        <div
          data-testid="dock-edge"
          onMouseEnter={() => setIsRevealed(true)}
          onMouseLeave={(event) => {
            // Away from the edge without going to the dock
            const goesToDock = event.relatedTarget instanceof Node && dockRef.current?.contains(event.relatedTarget);
            if (!goesToDock) setIsRevealed(false);
          }}
          className="fixed inset-x-0 bottom-0 z-[60] flex h-1.5 items-end justify-center"
        >
          <span className="h-1 w-28 rounded-t-full bg-tide-glow/70" />
        </div>
      )}
      <nav
        ref={dockRef}
        aria-label="Application Dock"
        data-hidden={isHidden || undefined}
        onMouseLeave={() => setIsRevealed(false)}
        onFocus={(event) => {
          // Reached with the keyboard; a click must not keep the dock open
          if (event.target.matches(':focus-visible')) setIsRevealed(true);
        }}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setIsRevealed(false);
        }}
        className={`fixed bottom-0 left-1/2 z-[70] -translate-x-1/2 select-none px-4 pb-3 pt-2 transition-transform duration-200 ease-out motion-reduce:transition-none ${
          isHidden ? 'pointer-events-none translate-y-[130%]' : ''
        }`}
      >
        <div className="flex items-end gap-3 rounded-2xl border border-tide-glow/30 bg-tide-deep/70 px-4 pb-1.5 pt-2.5 shadow-2xl shadow-black/50 backdrop-blur-xl">
          {DOCK_ITEMS.map(renderItem)}
          {running.length > 0 && <span className="mb-4 h-10 w-px self-center bg-tide-glow/40" aria-hidden="true" />}
          {running.map(renderItem)}
        </div>
      </nav>
    </>
  );
};
