import React from 'react';

/** A record with a coloured label; its size comes from the class name. */
export const Disc: React.FC<{ color: string; isSpinning: boolean; className: string; testId?: string }> = ({ color, isSpinning, className, testId }) => (
  <div
    data-testid={testId}
    className={`${className} relative shrink-0 rounded-full border border-black bg-[#111317] shadow-lg shadow-black/50 motion-reduce:animate-none ${isSpinning ? 'animate-[spin_3.5s_linear_infinite]' : ''}`}
    style={{
      backgroundImage:
        'conic-gradient(from 20deg, transparent 0 8%, rgb(255 255 255 / 0.16) 14%, transparent 22% 50%, rgb(255 255 255 / 0.16) 64%, transparent 72%), repeating-radial-gradient(circle, transparent 0 4%, rgb(255 255 255 / 0.06) 4.5% 5%)',
    }}
  >
    <div className="absolute inset-[31%] rounded-full border border-black/60" style={{ backgroundColor: color }}>
      <div className="absolute inset-x-[42%] top-[12%] h-[14%] bg-white/70" />
      <div className="absolute inset-[38%] rounded-full border border-black/70 bg-porcelain" />
    </div>
  </div>
);
