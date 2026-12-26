import type { VisitorComment } from '@/features/community/types';
import { CommentStore, WRITES_PER_HOUR } from '../../server/community/commentStore';

/** Behaves like the database, for tests only. */
export function createMemoryCommentStore(): CommentStore & { hide: (id: string) => void } {
  let rows: { owner: string; isHidden: boolean; comment: Omit<VisitorComment, 'isMine'> }[] = [];
  const writes = new Map<string, number>();
  return {
    list: async (owner) => rows.filter((row) => !row.isHidden).map((row) => ({ ...row.comment, isMine: row.owner === owner })),
    save: async (owner, draft) => {
      const existing = rows.find((row) => row.owner === owner);
      if (existing?.isHidden) return null;
      const now = new Date().toISOString();
      const comment = { id: existing?.comment.id ?? `id-${rows.length + 1}`, createdAt: existing?.comment.createdAt ?? now, updatedAt: now, ...draft };
      rows = [{ owner, isHidden: false, comment }, ...rows.filter((row) => row !== existing)];
      return { ...comment, isMine: true };
    },
    remove: async (owner) => {
      rows = rows
        .filter((row) => row.owner !== owner || row.isHidden)
        .map((row) => (row.owner === owner ? { ...row, comment: { ...row.comment, name: '-', message: '-' } } : row));
    },
    allowWrite: async (address) => {
      const count = (writes.get(address) ?? 0) + 1;
      writes.set(address, count);
      return count <= WRITES_PER_HOUR;
    },
    hide: (id) => {
      rows = rows.map((row) => (row.comment.id === id ? { ...row, isHidden: true } : row));
    },
  };
}
