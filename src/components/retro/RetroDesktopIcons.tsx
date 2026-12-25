import React, { useState } from 'react';
import { useWindowManager } from '@/features/desktop/WindowContext';
import { PixelIcon } from '@/components/shared/PixelIcon';
import { MySocialsModal } from './MySocialsModal';

/** The same porcelain tile as in the dock. */
const Tile: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-black/40 bg-porcelain shadow-md">{children}</span>
);

const ReadMeIcon: React.FC = () => (
  <svg viewBox="0 0 48 48" className="h-10 w-10" fill="none">
    <rect x="10" y="6" width="28" height="36" rx="2" fill="#fff" stroke="#2d3748" strokeWidth="2" />
    <rect x="10" y="6" width="28" height="10" fill="#edf2f7" />
    <text x="14" y="14" fill="#2b6cb0" fontSize="7" fontWeight="bold" fontFamily="monospace">
      TXT
    </text>
    <line x1="15" y1="22" x2="33" y2="22" stroke="#718096" strokeWidth="2" strokeLinecap="round" />
    <line x1="15" y1="28" x2="33" y2="28" stroke="#718096" strokeWidth="2" strokeLinecap="round" />
    <line x1="15" y1="34" x2="25" y2="34" stroke="#718096" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

const JournalIcon: React.FC = () => (
  <svg viewBox="0 0 48 48" className="h-10 w-10" fill="none">
    <path
      d="M10 12 C10 8, 38 8, 38 12 L36 36 C36 40, 8 40, 8 36 Z"
      fill="#f6e05e"
      stroke="#b7791f"
      strokeWidth="2"
    />
    <path d="M14 16 Q24 18 34 16" stroke="#975a16" strokeWidth="1.5" />
    <path d="M14 22 Q24 24 34 22" stroke="#975a16" strokeWidth="1.5" />
    <path d="M14 28 Q24 30 30 28" stroke="#975a16" strokeWidth="1.5" />
    {/* Quill feather */}
    <path
      d="M36 8 C42 4, 44 14, 32 28 L30 26 Z"
      fill="#ecc94b"
      stroke="#744210"
      strokeWidth="1.5"
    />
  </svg>
);

const ArchiveIcon: React.FC = () => (
  <svg viewBox="0 0 48 48" className="h-10 w-10" fill="none">
    <path
      d="M6 14 L18 14 L22 18 L42 18 L42 38 L6 38 Z"
      fill="#718096"
      stroke="#2d3748"
      strokeWidth="2"
    />
    {/* Lock icon */}
    <rect x="21" y="24" width="8" height="6" rx="1" fill="#ecc94b" stroke="#744210" strokeWidth="1.5" />
    <path d="M23 24 V21 C23 19, 27 19, 27 21 V24" stroke="#744210" strokeWidth="1.5" fill="none" />
  </svg>
);

const CommunityIcon: React.FC = () => (
  <svg viewBox="0 0 48 48" className="h-10 w-10" fill="none">
    <rect x="8" y="10" width="32" height="28" rx="2" fill="#fff" stroke="#c53030" strokeWidth="2" />
    <path d="M16 18 C14 15, 12 17, 14 20 L20 26 L26 20 C28 17, 26 15, 24 18 Z" fill="#e53e3e" />
    <polygon points="34,16 36,20 40,21 37,24 38,28 34,26 30,28 31,24 28,21 32,20" fill="#ecc94b" />
  </svg>
);

const SocialsIcon: React.FC = () => (
  <span className="grid h-9 w-9 grid-cols-2 gap-0.5 text-[7px] font-bold text-white">
    <span className="flex items-center justify-center rounded bg-black">X</span>
    <span className="flex items-center justify-center rounded bg-gradient-to-tr from-amber-400 via-rose-500 to-purple-600">IG</span>
    <span className="flex items-center justify-center rounded bg-red-600">YT</span>
    <span className="flex items-center justify-center rounded bg-[#0077b5]">IN</span>
  </span>
);

const DesktopIcon: React.FC<{ label: string; onOpen: () => void; children: React.ReactNode }> = ({ label, onOpen, children }) => (
  <button
    type="button"
    onClick={onOpen}
    className="group pointer-events-auto flex w-28 cursor-pointer flex-col items-center rounded-lg p-1.5 hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-tide-glow active:bg-white/20"
  >
    <span className="flex h-12 w-12 items-center justify-center transition-transform group-hover:-translate-y-0.5 motion-reduce:transition-none"><Tile>{children}</Tile></span>
    <span className="mt-1 max-w-full truncate text-center font-mono text-[11px] font-bold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,1)]">
      {label}
    </span>
  </button>
);

export const RetroDesktopIcons: React.FC = () => {
  const { openWindow } = useWindowManager();
  const [isSocialsOpen, setIsSocialsOpen] = useState<boolean>(false);

  return (
    <>
      <div className="pointer-events-none absolute inset-0 z-10 flex select-none justify-between px-2 py-4">
        <div className="flex flex-col gap-4">
          <DesktopIcon label="ReadMe.txt" onOpen={() => openWindow('text-editor', 'readme')}><ReadMeIcon /></DesktopIcon>
          <DesktopIcon label="Calculator" onOpen={() => openWindow('calculator')}><PixelIcon name="calculator" className="h-9 w-9" /></DesktopIcon>
          <DesktopIcon label="Durin's Journal" onOpen={() => openWindow('text-editor', 'journal')}><JournalIcon /></DesktopIcon>
          <DesktopIcon label="archive" onOpen={() => openWindow('file-explorer')}><ArchiveIcon /></DesktopIcon>
        </div>
        <div className="flex flex-col gap-4">
          <DesktopIcon label="Control Panel" onOpen={() => openWindow('control-panel')}><PixelIcon name="sliders" className="h-9 w-9" /></DesktopIcon>
          <DesktopIcon label="My Socials" onOpen={() => setIsSocialsOpen(true)}><SocialsIcon /></DesktopIcon>
          <DesktopIcon label="Community" onOpen={() => openWindow('about')}><CommunityIcon /></DesktopIcon>
          <DesktopIcon label="Claude" onOpen={() => openWindow('claude')}><PixelIcon name="crab" className="h-9 w-9" /></DesktopIcon>
        </div>
      </div>
      <MySocialsModal isOpen={isSocialsOpen} onClose={() => setIsSocialsOpen(false)} />
    </>
  );
};
