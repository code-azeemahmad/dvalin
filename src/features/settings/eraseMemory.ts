import { SnapshotStorage } from '@/services/persistence';

/** Every key the OS keeps in this browser starts with this. */
const KEY_PREFIX = 'webos_';

/**
 * Removes the documents, settings, messages, game scores and saved sessions of this browser.
 * The sessions go first: when that fails, nothing else has been removed yet.
 */
export async function eraseMemory(): Promise<void> {
  if (typeof indexedDB !== 'undefined') await SnapshotStorage.getInstance().clearAllSnapshots();
  const storage = window.localStorage;
  const keys = Array.from({ length: storage.length }, (_, index) => storage.key(index));
  for (const key of keys) {
    if (key?.startsWith(KEY_PREFIX)) storage.removeItem(key);
  }
}
