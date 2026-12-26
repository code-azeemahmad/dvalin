import React from 'react';
import { CARD } from './styles';

export const LoadingBox: React.FC = () => (
  <div role="status" className={`${CARD} mx-auto mt-10 w-full max-w-sm p-4 text-center font-mono`}>
    <p className="text-sm font-bold">Loading Guestbook</p>
    <div className="community-progress my-3 h-5 overflow-hidden border-2 border-black" aria-hidden="true">
      <div className="community-progress-bar h-full w-1/4 bg-[#2fbf4b]" />
    </div>
    <p className="text-xs">Reading messages from other visitors…</p>
  </div>
);
