import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { eraseMemory } from '@/features/settings/eraseMemory';
import { SnapshotStorage } from '@/services/persistence';

beforeEach(() => {
  window.localStorage.clear();
  window.localStorage.setItem('webos_settings_v1', '{}');
  window.localStorage.setItem('webos_documents_v1', '[]');
  window.localStorage.setItem('another_site_tool', 'keep');
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('eraseMemory', () => {
  it('removes everything the OS keeps and nothing else', async () => {
    vi.stubGlobal('indexedDB', {});
    const clear = vi.spyOn(SnapshotStorage.getInstance(), 'clearAllSnapshots').mockResolvedValue();
    await eraseMemory();
    expect(clear).toHaveBeenCalledOnce();
    expect(window.localStorage.getItem('webos_settings_v1')).toBeNull();
    expect(window.localStorage.getItem('webos_documents_v1')).toBeNull();
    expect(window.localStorage.getItem('another_site_tool')).toBe('keep');
  });

  it('keeps the documents when the sessions cannot be erased, so nothing is half done', async () => {
    vi.stubGlobal('indexedDB', {});
    vi.spyOn(SnapshotStorage.getInstance(), 'clearAllSnapshots').mockRejectedValue(new Error('blocked'));
    await expect(eraseMemory()).rejects.toThrow('blocked');
    expect(window.localStorage.getItem('webos_documents_v1')).toBe('[]');
  });

  it('works in a browser that cannot store sessions', async () => {
    vi.stubGlobal('indexedDB', undefined);
    await eraseMemory();
    expect(window.localStorage.getItem('webos_documents_v1')).toBeNull();
  });
});
