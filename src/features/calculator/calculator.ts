export type Operator = '+' | '−' | '×' | '÷';
type Token = number | Operator;

export interface HistoryEntry {
  expression: string;
  result: number;
}

export interface CalculatorState {
  /** Numbers and operators already entered. Empty, or ending with an operator. */
  tokens: readonly Token[];
  /** The number being typed; empty right after an operator. */
  entry: string;
  /** The entry is a result, so the next digit starts a new number. */
  isResult: boolean;
  error: string | null;
  /** Newest first */
  history: readonly HistoryEntry[];
}

export type CalculatorAction =
  | { type: 'digit'; digit: string }
  | { type: 'operator'; operator: Operator }
  | { type: 'use'; value: number }
  | { type: 'point' | 'percent' | 'sign' | 'delete' | 'clear' | 'equals' | 'clearHistory' };

const MAX_DIGITS = 12;
const MAX_HISTORY = 50;
/** Hides the rounding of binary fractions: 0.1 + 0.2 is 0.3. */
const PRECISION = 12;

export const INITIAL_STATE: CalculatorState = { tokens: [], entry: '0', isResult: false, error: null, history: [] };

const round = (value: number): number => Number(value.toPrecision(PRECISION));

const isNumber = (token: Token): token is number => typeof token === 'number';

/** Multiplies and divides before it adds and subtracts. Null when a number is divided by zero. */
export function evaluate(tokens: readonly Token[]): number | null {
  const terms: number[] = [];
  let operator: Operator = '+';
  for (const token of tokens) {
    if (!isNumber(token)) {
      operator = token;
      continue;
    }
    const last = terms.length - 1;
    if (operator === '÷' && token === 0) return null;
    if (operator === '×') terms[last] *= token;
    else if (operator === '÷') terms[last] /= token;
    else terms.push(operator === '−' ? -token : token);
  }
  return round(terms.reduce((sum, term) => sum + term, 0));
}

const LARGEST_PLAIN = 1e12;
const SMALLEST_PLAIN = 1e-9;

/** A number the way it can be typed again. */
function toEntry(value: number): string {
  const size = Math.abs(value);
  if (size !== 0 && (size >= LARGEST_PLAIN || size < SMALLEST_PLAIN)) return value.toExponential(6).replace(/\.?0+e/, 'e');
  return value.toFixed(PRECISION).replace(/\.?0+$/, '');
}

/** Groups thousands, also while a number such as "1200." is being typed. */
export function formatEntry(entry: string): string {
  const [whole, ...rest] = entry.split('.');
  if (entry.includes('e')) return entry.replace('-', '−');
  const grouped = whole.replace(/\B(?=(\d{3})+$)/g, ',').replace('-', '−');
  return [grouped, ...rest].join('.');
}

export const formatNumber = (value: number): string => formatEntry(toEntry(value));

const formatTokens = (tokens: readonly Token[]): string =>
  tokens.map((token) => (isNumber(token) ? formatNumber(token) : token)).join(' ');

function getComplete({ tokens, entry }: CalculatorState): readonly Token[] {
  return entry === '' ? tokens.slice(0, -1) : [...tokens, Number(entry)];
}

/** What the display shows: the sum so far, the large number, and the result if = were pressed now. */
export function describe(state: CalculatorState): { expression: string; value: string; preview: string | null } {
  const { tokens, entry, error, isResult, history } = state;
  if (error) return { expression: '', value: error, preview: null };
  const total = evaluate(getComplete(state));
  return {
    expression: isResult && tokens.length === 0 && history[0] ? `${history[0].expression} =` : formatTokens(tokens),
    value: entry === '' ? formatNumber(total ?? 0) : formatEntry(entry),
    preview: tokens.length > 0 && entry !== '' && total !== null ? formatNumber(total) : null,
  };
}

function typeInto(state: CalculatorState, change: (entry: string) => string): CalculatorState {
  const entry = change(state.isResult || state.entry === '' ? '0' : state.entry);
  return { ...state, entry, isResult: false };
}

const appendDigit = (digit: string) => (entry: string): string => {
  if (entry.replace(/\D/g, '').length >= MAX_DIGITS) return entry;
  return entry.replace(/^(-?)0$/, '$1') + digit;
};

function chooseOperator(state: CalculatorState, operator: Operator): CalculatorState {
  const before = state.entry === '' ? state.tokens.slice(0, -1) : [...state.tokens, Number(state.entry)];
  return { ...state, tokens: [...before, operator], entry: '', isResult: false };
}

function calculate(state: CalculatorState): CalculatorState {
  if (state.tokens.length === 0) return state;
  const complete = getComplete(state);
  const result = evaluate(complete);
  if (result === null || !Number.isFinite(result)) {
    const error = result === null ? 'Cannot divide by 0' : 'Too large';
    return { ...INITIAL_STATE, error, history: state.history };
  }
  const history = [{ expression: formatTokens(complete), result }, ...state.history].slice(0, MAX_HISTORY);
  return { ...INITIAL_STATE, entry: toEntry(result), isResult: true, history };
}

function deleteLast(state: CalculatorState): CalculatorState {
  if (state.isResult) return { ...state, entry: '0', isResult: false };
  if (state.entry === '') {
    const previous = state.tokens[state.tokens.length - 2];
    return { ...state, tokens: state.tokens.slice(0, -2), entry: toEntry(Number(previous)) };
  }
  const shorter = state.entry.slice(0, -1);
  if (/\d/.test(shorter)) return { ...state, entry: shorter };
  return { ...state, entry: state.tokens.length > 0 ? '' : '0' };
}

/** Changes the number on the display and keeps the sum. */
function changeValue(state: CalculatorState, change: (value: number) => number): CalculatorState {
  if (state.entry === '') return state;
  return { ...state, entry: toEntry(round(change(Number(state.entry)))) };
}

export function calculatorReducer(previous: CalculatorState, action: CalculatorAction): CalculatorState {
  const state = previous.error ? { ...INITIAL_STATE, history: previous.history } : previous;
  switch (action.type) {
    case 'digit':
      return typeInto(state, appendDigit(action.digit));
    case 'point':
      return typeInto(state, (entry) => (entry.includes('.') ? entry : `${entry}.`));
    case 'operator':
      return chooseOperator(state, action.operator);
    case 'percent':
      return changeValue(state, (value) => value / 100);
    case 'sign':
      return changeValue(state, (value) => (value === 0 ? 0 : -value));
    case 'delete':
      return deleteLast(state);
    case 'equals':
      return calculate(state);
    case 'use':
      return { ...state, entry: toEntry(action.value), isResult: true };
    case 'clear':
      return { ...INITIAL_STATE, history: state.history };
    case 'clearHistory':
      return { ...state, history: [] };
  }
}

const OPERATOR_KEYS: Record<string, Operator> = { '+': '+', '-': '−', '*': '×', x: '×', '/': '÷' };
const COMMAND_KEYS: Record<string, 'point' | 'percent' | 'delete' | 'clear' | 'equals'> = {
  '.': 'point', ',': 'point', '%': 'percent', Backspace: 'delete', Delete: 'clear', Escape: 'clear', c: 'clear', '=': 'equals', Enter: 'equals',
};

export function readKey(key: string): CalculatorAction | null {
  if (/^\d$/.test(key)) return { type: 'digit', digit: key };
  const name = key.length === 1 ? key.toLowerCase() : key;
  if (OPERATOR_KEYS[name]) return { type: 'operator', operator: OPERATOR_KEYS[name] };
  return COMMAND_KEYS[name] ? { type: COMMAND_KEYS[name] } : null;
}
