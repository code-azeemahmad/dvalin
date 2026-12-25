import { describe, it, expect } from 'vitest';
import { toAddress } from '@/features/browser/address';
import { browserSessionReducer, INITIAL_SESSION, SessionAction } from '@/features/browser/browserSession';

const run = (...actions: SessionAction[]) => actions.reduce(browserSessionReducer, INITIAL_SESSION);
const visit = (url: string, year?: number): SessionAction => ({ type: 'visit', target: { url, year } });
const setYear = (year: number | null): SessionAction => ({ type: 'setYear', year });
const now = (session: ReturnType<typeof run>) => session.entries[session.index];
const page = 'https://example.com/';

describe('browser session', () => {
  it('goes back and forward, and drops the forward pages after a new visit', () => {
    const back = run(visit(page), visit('https://b.example/'), { type: 'step', by: -1 });
    expect(now(back).url).toBe(page);
    expect(browserSessionReducer(back, visit('https://c.example/')).entries.map((e) => e.url)).toEqual(['dvalin://welcome', page, 'https://c.example/']);
    expect(run({ type: 'step', by: -1 })).toBe(INITIAL_SESSION);
  });
  it('opens the current page again when the year changes, and remembers the year of each page', () => {
    const travelled = run(visit(page), setYear(1999));
    expect(now(travelled)).toEqual({ url: page, year: 1999 });
    const back = browserSessionReducer(travelled, { type: 'step', by: -1 });
    expect(back.year).toBeNull();
    expect(now(back)).toEqual({ url: page, year: null });
  });
  it('searches today but opens the results in the chosen year', () => {
    const searched = run(setYear(1999), visit(toAddress('x')));
    expect(now(searched).year).toBeNull();
    expect(now(browserSessionReducer(searched, visit(page))).year).toBe(1999);
  });
  it('takes the year from an archive link only when none is chosen', () => {
    expect(run(visit(page, 2003)).year).toBe(2003);
    expect(run(setYear(1999), visit(page, 2003)).year).toBe(1999);
  });
});
