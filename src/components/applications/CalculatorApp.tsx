import React, { useReducer, useState } from 'react';
import { Delete, History } from 'lucide-react';
import { CalculatorAction, calculatorReducer, CalculatorState, describe, INITIAL_STATE, readKey } from '@/features/calculator/calculator';
import { playSound, SystemSound } from '@/features/sound/systemSounds';
import { returnFocusAfterMouse } from '@/utils/returnFocus';
import { CalculatorHistory } from './calculator/CalculatorHistory';

type KeyStyle = 'number' | 'tool' | 'operator' | 'equals';

interface CalculatorKey {
  label: string;
  name?: string;
  icon?: React.ReactNode;
  style: KeyStyle;
  action: CalculatorAction;
}

const digit = (label: string): CalculatorKey => ({ label, style: 'number', action: { type: 'digit', digit: label } });

const KEYS: readonly CalculatorKey[] = [
  { label: 'C', name: 'Clear', style: 'tool', action: { type: 'clear' } },
  { label: '+/−', name: 'Change sign', style: 'tool', action: { type: 'sign' } },
  { label: '%', name: 'Percent', style: 'tool', action: { type: 'percent' } },
  { label: '÷', name: 'Divide', style: 'operator', action: { type: 'operator', operator: '÷' } },
  digit('7'), digit('8'), digit('9'),
  { label: '×', name: 'Multiply', style: 'operator', action: { type: 'operator', operator: '×' } },
  digit('4'), digit('5'), digit('6'),
  { label: '−', name: 'Subtract', style: 'operator', action: { type: 'operator', operator: '−' } },
  digit('1'), digit('2'), digit('3'),
  { label: '+', name: 'Add', style: 'operator', action: { type: 'operator', operator: '+' } },
  digit('0'),
  { label: '.', name: 'Decimal point', style: 'number', action: { type: 'point' } },
  { label: 'Delete', style: 'number', icon: <Delete className="mx-auto h-5 w-5" aria-hidden="true" />, action: { type: 'delete' } },
  { label: '=', name: 'Equals', style: 'equals', action: { type: 'equals' } },
];

const KEY_COLORS: Record<KeyStyle, string> = {
  number: 'bg-porcelain text-ink hover:brightness-110',
  tool: 'bg-tide-mist text-ink hover:brightness-110',
  operator: 'bg-tide-bar text-accent hover:bg-tide-line hover:text-white',
  equals: 'bg-accent text-ink hover:brightness-90',
};

/** Long results stay whole: the digits get smaller. */
const getValueSize = (value: string): string => (value.length <= 11 ? 'text-4xl' : value.length <= 15 ? 'text-3xl' : 'text-xl');

function getSound(state: CalculatorState, action: CalculatorAction): SystemSound {
  if (action.type !== 'equals') return 'key';
  const next = calculatorReducer(state, action);
  if (next.error) return 'error';
  return next.isResult ? 'result' : 'key';
}

export const CalculatorApp: React.FC = () => {
  const [state, dispatch] = useReducer(calculatorReducer, INITIAL_STATE);
  const [isHistoryOpen, setIsHistoryOpen] = useState<boolean>(false);
  const { expression, value, preview } = describe(state);

  const press = (action: CalculatorAction): void => {
    playSound(getSound(state, action));
    dispatch(action);
  };

  const handleKeyDown = (event: React.KeyboardEvent): void => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    // Enter on a button that was reached with Tab presses that button
    const isOnButton = event.target instanceof HTMLButtonElement;
    if (event.key === 'Enter' && isOnButton) return;
    const action = readKey(event.key);
    if (!action) return;
    event.preventDefault();
    press(action);
  };

  return (
    <div tabIndex={-1} data-window-focus onKeyDown={handleKeyDown} onClick={returnFocusAfterMouse} className="calculator flex h-full w-full select-none bg-tide-deep font-mono text-tide-ice outline-none">
      <div className="mx-auto flex min-w-0 max-w-md flex-1 flex-col gap-3 p-3.5">
        <div className="shrink-0 rounded-xl border-2 border-black bg-tide-abyss px-4 pb-3 pt-2.5">
          <div className="flex h-6 items-center justify-between gap-3">
            <button
              type="button"
              aria-pressed={isHistoryOpen}
              onClick={() => setIsHistoryOpen(!isHistoryOpen)}
              className="calculator-toggle -ml-1.5 flex shrink-0 cursor-pointer items-center gap-1.5 rounded-md px-1.5 py-0.5 text-[11px] text-tide-mist hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-tide-glow"
            >
              <History className="h-3.5 w-3.5" aria-hidden="true" />
              {isHistoryOpen ? 'Keys' : 'History'}
            </button>
            {/* The end of a long sum matters most, so it is cut off at its start */}
            <span data-testid="calculator-expression" className="flex min-w-0 flex-1 justify-end overflow-hidden whitespace-nowrap text-sm text-tide-mist">
              <span>{expression}</span>
            </span>
          </div>
          <output aria-live="polite" data-testid="calculator-value" className={`flex h-12 select-text items-center justify-end whitespace-nowrap font-bold tabular-nums text-white ${getValueSize(value)}`}>
            {value}
          </output>
          <div className="h-5 text-right text-sm tabular-nums text-tide-glow">{preview !== null && `= ${preview}`}</div>
        </div>

        {isHistoryOpen && (
          <div className="calculator-drawer min-h-0 flex-1">
            <CalculatorHistory
              history={state.history}
              onUse={(result) => {
                dispatch({ type: 'use', value: result });
                setIsHistoryOpen(false);
              }}
              onClear={() => dispatch({ type: 'clearHistory' })}
            />
          </div>
        )}
        <div className={`min-h-0 flex-1 auto-rows-fr grid-cols-4 gap-2 ${isHistoryOpen ? 'calculator-keys-behind hidden' : 'grid'}`}>
          {KEYS.map(({ label, name, icon, style, action }) => (
            <button
              key={label}
              type="button"
              aria-label={name ?? label}
              onClick={() => press(action)}
              className={`max-h-20 cursor-pointer rounded-lg border-2 border-black text-lg font-bold shadow-[0_3px_0_#000] active:translate-y-[3px] active:shadow-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tide-glow ${KEY_COLORS[style]}`}
            >
              {icon ?? label}
            </button>
          ))}
        </div>
      </div>

      <aside className="calculator-side w-64 shrink-0 border-l border-tide-line bg-tide-abyss p-3">
        <CalculatorHistory
          history={state.history}
          onUse={(result) => dispatch({ type: 'use', value: result })}
          onClear={() => dispatch({ type: 'clearHistory' })}
        />
      </aside>
    </div>
  );
};
