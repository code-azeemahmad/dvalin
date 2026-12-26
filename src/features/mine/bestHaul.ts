export const BEST_HAUL_KEY = 'webos_mine_v1';

/** The best haul brought home in this browser, or 0. */
export function readBestHaul(storage: Pick<Storage, 'getItem'>): number {
  try {
    const stored = JSON.parse(storage.getItem(BEST_HAUL_KEY) ?? 'null') as { best?: unknown } | null;
    const best = stored?.best;
    return typeof best === 'number' && Number.isSafeInteger(best) && best > 0 ? best : 0;
  } catch {
    return 0; // Unreadable or blocked storage
  }
}

export function saveBestHaul(storage: Pick<Storage, 'setItem'>, best: number): void {
  try {
    storage.setItem(BEST_HAUL_KEY, JSON.stringify({ best }));
  } catch {
    // Storage is full or blocked: the best haul lasts until the game closes
  }
}
