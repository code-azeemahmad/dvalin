import React from 'react';
import { formatNumber, HistoryEntry } from '@/features/calculator/calculator';

interface CalculatorHistoryProps {
  history: readonly HistoryEntry[];
  onUse: (result: number) => void;
  onClear: () => void;
}

export const CalculatorHistory: React.FC<CalculatorHistoryProps> = ({ history, onUse, onClear }) => {
  if (history.length === 0) {
    return <p className="px-2 py-6 text-center font-sans text-xs text-tide-mist">Your results appear here. Click one to use it again.</p>;
  }
  return (
    <div className="flex h-full flex-col">
      <ul className="min-h-0 flex-1 overflow-y-auto">
        {history.map(({ expression, result }, index) => (
          <li key={history.length - index}>
            <button
              type="button"
              title="Use this result"
              onClick={() => onUse(result)}
              className="block w-full cursor-pointer rounded-md px-2.5 py-1.5 text-right hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-tide-glow"
            >
              <span className="block break-words text-xs text-tide-mist">{expression}</span>
              <span className="block break-all text-base font-bold tabular-nums text-white">{formatNumber(result)}</span>
            </button>
          </li>
        ))}
      </ul>
      <button type="button" onClick={onClear} className="mt-2 shrink-0 cursor-pointer rounded-md py-1.5 text-xs text-tide-ice hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-tide-glow">
        Clear history
      </button>
    </div>
  );
};
