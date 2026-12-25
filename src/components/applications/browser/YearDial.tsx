import React, { useEffect, useState } from 'react';
import { FIRST_ARCHIVE_YEAR } from '@/features/browser/address';

interface YearDialProps {
  year: number | null;
  onChange: (year: number | null) => void;
}

/** The last stop on the dial is today's web. */
export const YearDial: React.FC<YearDialProps> = ({ year, onChange }) => {
  const today = new Date().getFullYear();
  const [value, setValue] = useState<number>(year ?? today);
  useEffect(() => setValue(year ?? today), [year, today]);
  const label = value === today ? 'Today' : String(value);

  return (
    <div className="flex items-center gap-5">
      <output className="w-36 shrink-0 font-mono text-4xl font-bold tabular-nums text-white">{label}</output>
      <div className="min-w-0 flex-1">
        <input
          type="range"
          min={FIRST_ARCHIVE_YEAR}
          max={today}
          value={value}
          aria-label="Year to browse"
          aria-valuetext={label}
          onChange={(event) => {
            const next = Number(event.target.value);
            setValue(next);
            onChange(next === today ? null : next);
          }}
          className="year-dial w-full cursor-pointer"
        />
        <div className="mt-1 flex justify-between font-mono text-[11px] text-tide-mist" aria-hidden="true">
          <span>{FIRST_ARCHIVE_YEAR}</span>
          <span>{Math.round((FIRST_ARCHIVE_YEAR + today) / 2)}</span>
          <span>Today</span>
        </div>
      </div>
    </div>
  );
};
