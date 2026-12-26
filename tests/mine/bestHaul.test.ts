import { beforeEach, expect, it } from 'vitest';
import { BEST_HAUL_KEY, readBestHaul, saveBestHaul } from '@/features/mine/bestHaul';

beforeEach(() => window.localStorage.clear());

it('starts at nothing and keeps the best haul', () => {
  expect(readBestHaul(window.localStorage)).toBe(0);
  saveBestHaul(window.localStorage, 340);
  expect(readBestHaul(window.localStorage)).toBe(340);
});

it.each(['', 'nonsense', 'null', '[]', '{}', '{"best":"9"}', '{"best":-5}', '{"best":1.5}', '{"best":1e999}'])('reads %j as nothing', (stored) => {
  window.localStorage.setItem(BEST_HAUL_KEY, stored);
  expect(readBestHaul(window.localStorage)).toBe(0);
});

it('works without storage', () => {
  const refuse = (): never => { throw new Error('blocked'); };
  const blocked = { getItem: refuse, setItem: refuse };
  expect(readBestHaul(blocked)).toBe(0);
  expect(() => saveBestHaul(blocked, 10)).not.toThrow();
});
