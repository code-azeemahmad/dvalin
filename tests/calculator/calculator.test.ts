import { describe as group, expect, it } from 'vitest';
import { calculatorReducer, describe, INITIAL_STATE, readKey, CalculatorState } from '@/features/calculator/calculator';

/** Presses keys the way a user does; "~" stands for the +/− key. */
function press(keys: string, from: CalculatorState = INITIAL_STATE): CalculatorState {
  return keys.split(' ').flatMap((key) => (/^[\d.]+$/.test(key) ? [...key] : [key])).reduce((state, key) => {
    const action = key === '~' ? ({ type: 'sign' } as const) : readKey(key);
    if (!action) throw new Error(`Unknown key ${key}`);
    return calculatorReducer(state, action);
  }, from);
}
const show = (keys: string): string => describe(press(keys)).value;

group('calculator', () => {
  it.each([
    ['12 + 3 =', '15'],
    ['2 + 3 * 4 =', '14'],
    ['20 - 6 / 3 =', '18'],
    ['0.1 + 0.2 =', '0.3'],
    ['1 / 3 * 3 =', '1'],
    ['2 - 5 =', '−3'],
    ['999999 * 1000 =', '999,999,000'],
    ['5 + =', '5'],
    ['5 + * 3 =', '15'],
    ['5 ~ + 8 =', '3'],
    ['50 %', '0.5'],
    ['200 * 15 % =', '30'],
    ['007', '7'],
    ['1.2.3', '1.23'],
    ['1234567890123456', '123,456,789,012'],
    ['999999999999 * 999999999999 =', '1e+24'],
    ['1 / 8000000000 =', '1.25e−10'],
  ])('%s shows %s', (keys, expected) => expect(show(keys)).toBe(expected));

  it('refuses to divide by zero and goes on with the next number', () => {
    const failed = press('8 / 0 =');
    expect(describe(failed).value).toBe('Cannot divide by 0');
    expect(failed.history).toEqual([]);
    expect(describe(press('4 + 1 =', failed)).value).toBe('5');
  });

  it('starts a new number after a result, or goes on with it after an operator', () => {
    const result = press('2 + 3 =');
    expect(describe(press('7', result)).value).toBe('7');
    expect(describe(press('* 2 =', result)).value).toBe('10');
  });

  it('shows the sum so far and its result while typing', () => {
    expect(describe(press('1200 + 30 *  2'.replace('  ', ' ')))).toEqual({ expression: '1,200 + 30 ×', value: '2', preview: '1,260' });
    expect(describe(press('6 + 4 +'))).toEqual({ expression: '6 + 4 +', value: '10', preview: null });
  });

  it('deletes one step at a time, back into the number before the operator', () => {
    expect(show('123 Backspace')).toBe('12');
    expect(show('1 Backspace Backspace')).toBe('0');
    const back = press('12 + 3 Backspace Backspace');
    expect(describe(back)).toMatchObject({ expression: '', value: '12' });
    expect(show('5 ~ Backspace')).toBe('0');
    expect(show('5 + 5 = Backspace')).toBe('0');
  });

  it('keeps earlier results and uses one in a new sum', () => {
    const state = press('10 / 4 =', press('2 + 3 ='));
    expect(state.history).toEqual([{ expression: '10 ÷ 4', result: 2.5 }, { expression: '2 + 3', result: 5 }]);
    const reused = calculatorReducer(press('100 -', state), { type: 'use', value: 5 });
    expect(describe(press('=', reused)).value).toBe('95');
    expect(press('c', state).history).toHaveLength(2);
    expect(calculatorReducer(state, { type: 'clearHistory' }).history).toEqual([]);
  });

  it('ignores keys it does not know', () => expect(readKey('F5')).toBeNull());
});
