import React, { useState } from 'react';
import { useSettings } from '@/features/settings/useSettings';
import { resolveAssetPath } from '@/utils/assetPath';
import { FOCUS_RING } from '@/components/shared/styles';

interface UserSignInScreenProps {
  onSignIn: () => void;
}

export const UserSignInScreen: React.FC<UserSignInScreenProps> = ({ onSignIn }) => {
  const { settings } = useSettings();
  const [password, setPassword] = useState<string>('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSignIn();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center select-none overflow-hidden">
      {/* Background with blurred wallpaper */}
      <div
        className="absolute inset-0 bg-cover bg-center filter blur-md scale-105"
        style={{ backgroundImage: `url("${resolveAssetPath(settings.wallpaper)}")` }}
      />
      {/* Dark overlay for contrast */}
      <div className="absolute inset-0 bg-black/35 backdrop-blur-sm" />

      {/* Sign-in Card */}
      <div className="relative z-10 flex flex-col items-center">
        {/* User Avatar Doodle */}
        <div className="w-20 h-20 rounded-full bg-white border-2 border-black shadow-xl overflow-hidden flex items-center justify-center mb-3">
          <svg
            viewBox="0 0 100 100"
            className="w-16 h-16"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Doodle character with hat/glasses matching reference */}
            {/* Hat */}
            <path
              d="M20 40 C20 20, 60 15, 80 35 C70 38, 50 35, 20 40 Z"
              fill="#5c4033"
              stroke="#000"
              strokeWidth="3"
            />
            {/* Head circle */}
            <circle cx="50" cy="55" r="26" fill="#fff" stroke="#000" strokeWidth="3" />
            {/* Sunglasses */}
            <rect x="36" y="47" width="12" height="9" rx="2" fill="#000" />
            <rect x="52" y="47" width="12" height="9" rx="2" fill="#000" />
            <line x1="48" y1="51" x2="52" y2="51" stroke="#000" strokeWidth="3" />
            {/* Smile */}
            <path
              d="M44 65 Q50 71 56 65"
              fill="none"
              stroke="#000"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            {/* Headphones */}
            <path
              d="M26 50 C23 45, 23 60, 27 63"
              stroke="#000"
              strokeWidth="4"
              strokeLinecap="round"
            />
            <path
              d="M74 50 C77 45, 77 60, 73 63"
              stroke="#000"
              strokeWidth="4"
              strokeLinecap="round"
            />
          </svg>
        </div>

        {/* Username */}
        <h2 className="text-xl font-bold text-white tracking-wide drop-shadow-md mb-4 font-sans">
          Durin
        </h2>

        {/* Password input & Speech bubble */}
        <form onSubmit={handleSubmit} className="relative flex flex-col items-center">
          <div className="relative">
            <input
              type="password"
              autoFocus
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="w-56 px-5 py-2.5 rounded-full bg-tide-abyss/70 border border-tide-glow/60 text-white placeholder-tide-ice text-center text-xs tracking-wider focus:outline-none focus:ring-2 focus:ring-tide-glow focus:bg-tide-abyss/90 backdrop-blur-md shadow-lg transition-all"
            />

            {/* Comic speech bubble: "It's open. Just press Enter." Below the input on phones, where it does not fit beside it */}
            <div
              onClick={onSignIn}
              className="relative mx-auto mt-4 w-fit sm:absolute sm:left-full sm:top-1/2 sm:ml-3 sm:mt-0 sm:-translate-y-1/2 bg-white text-ink border-2 border-black rounded-sm px-3 py-1.5 font-mono text-[11px] font-bold shadow-[3px_3px_0px_rgba(0,0,0,0.8)] cursor-pointer hover:bg-porcelain transition-transform active:translate-x-0.5 active:translate-y-0.5 whitespace-nowrap"
            >
              {/* Pointer arrow pointing up, or left beside the input */}
              <div className="absolute -top-2 left-1/2 h-0 w-0 -translate-x-1/2 border-x-[6px] border-b-[8px] border-x-transparent border-b-black sm:hidden" />
              <div className="absolute -top-[5px] left-1/2 h-0 w-0 -translate-x-1/2 border-x-[5px] border-b-[6px] border-x-transparent border-b-white sm:hidden" />
              <div
                className="hidden sm:block absolute -left-2 top-1/2 -translate-y-1/2 w-0 h-0 border-y-[6px] border-y-transparent border-r-[8px] border-r-black"
              />
              <div
                className="hidden sm:block absolute -left-[5px] top-1/2 -translate-y-1/2 w-0 h-0 border-y-[5px] border-y-transparent border-r-[6px] border-r-white"
              />
              <div>It's open.</div>
              <div>Just press Enter.</div>
            </div>
          </div>
        </form>
      </div>

      {/* The page as search engines see it ends here, so it says what this is */}
      <p className="absolute inset-x-0 bottom-6 z-10 px-6 text-center font-mono text-xs text-tide-ice">
        A retro desktop in your browser.{' '}
        <a href={resolveAssetPath('about')} target="_blank" rel="noopener" className={`inline-block rounded underline hover:text-white ${FOCUS_RING}`}>
          What is Dvalin OS?
        </a>
      </p>
    </div>
  );
};
