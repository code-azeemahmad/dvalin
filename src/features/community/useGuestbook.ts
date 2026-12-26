import { useCallback, useEffect, useRef, useState } from 'react';
import { CommunityError, deleteComment, loadComments, saveComment } from './communityApi';
import type { CommentDraft, VisitorComment } from './types';

export type LoadStatus = 'loading' | 'ready' | 'failed';

export interface Guestbook {
  comments: readonly VisitorComment[];
  mine: VisitorComment | undefined;
  loadStatus: LoadStatus;
  /** Why loading, posting or deleting failed last. */
  error: string | null;
  isBusy: boolean;
  reload: () => Promise<void>;
  /** True once the server has stored the comment. */
  post: (draft: CommentDraft) => Promise<boolean>;
  remove: () => Promise<boolean>;
}

const describeError = (error: unknown): string => (error instanceof CommunityError ? error.message : 'Something went wrong. Please try again.');
const byNewest = (a: VisitorComment, b: VisitorComment): number => Date.parse(b.createdAt) - Date.parse(a.createdAt);

export function useGuestbook(): Guestbook {
  const [comments, setComments] = useState<readonly VisitorComment[]>([]);
  const [loadStatus, setLoadStatus] = useState<LoadStatus>('loading');
  const [error, setError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState<boolean>(false);
  const latestLoadRef = useRef<number>(0);

  const reload = useCallback(async (): Promise<void> => {
    latestLoadRef.current += 1;
    const load = latestLoadRef.current;
    setLoadStatus('loading');
    setError(null);
    try {
      const loaded = await loadComments();
      if (load !== latestLoadRef.current) return;
      setComments([...loaded].sort(byNewest));
      setLoadStatus('ready');
    } catch (reason: unknown) {
      if (load !== latestLoadRef.current) return;
      setError(describeError(reason));
      setLoadStatus('failed');
    }
  }, []);

  useEffect(() => {
    void reload();
    return () => {
      latestLoadRef.current += 1;
    };
  }, [reload]);

  const change = async (action: () => Promise<VisitorComment | null>): Promise<boolean> => {
    setIsBusy(true);
    setError(null);
    try {
      const saved = await action();
      setComments((previous) => [...(saved ? [saved] : []), ...previous.filter(({ isMine }) => !isMine)].sort(byNewest));
      return true;
    } catch (reason: unknown) {
      setError(describeError(reason));
      return false;
    } finally {
      setIsBusy(false);
    }
  };

  return {
    comments,
    mine: comments.find(({ isMine }) => isMine),
    loadStatus,
    error,
    isBusy,
    reload,
    post: (draft) => change(() => saveComment(draft)),
    remove: () => change(async () => {
      await deleteComment();
      return null;
    }),
  };
}
