import React, { useMemo, useState } from 'react';
import { drawVisitor, PORTRAITS } from '@/features/community/portraits';
import { SEED_COMMENTS } from '@/features/community/seedComments';
import type { VisitorComment } from '@/features/community/types';
import type { Guestbook, LoadStatus } from '@/features/community/useGuestbook';
import { PixelIcon } from '@/components/shared/PixelIcon';
import { CommentCard, CommentCardProps } from './CommentCard';
import { LoadingBox } from './LoadingBox';
import { ACCENT_BUTTON, HEADER, PAPER_BUTTON, PAPER_FIELD } from './styles';

type ListedComment = CommentCardProps & { id: string };

const SEED_CARDS: readonly ListedComment[] = SEED_COMMENTS.map(({ source, portrait, ...comment }) => ({ ...comment, tag: source, portrait: PORTRAITS[portrait] }));

const toCard = ({ id, name, message, createdAt, updatedAt, isMine }: VisitorComment): ListedComment => ({
  id, name, message, createdAt,
  isEdited: updatedAt !== createdAt,
  tag: isMine ? 'You' : undefined,
  portrait: drawVisitor(id),
});

const describePosting = (loadStatus: LoadStatus, hasPosted: boolean): string => {
  if (loadStatus === 'loading') return 'Loading posting status…';
  if (loadStatus === 'failed') return 'Posting needs a connection to the guestbook.';
  return hasPosted ? 'Your comment is posted. You can edit or delete it.' : 'Everyone can leave one comment.';
};

export const CommentList: React.FC<{ guestbook: Guestbook; onWrite: () => void }> = ({ guestbook, onWrite }) => {
  const { comments, mine, loadStatus, error, reload } = guestbook;
  const [search, setSearch] = useState<string>('');

  const wanted = search.trim().toLowerCase();
  const allCards = useMemo(
    () => [...comments.map(toCard), ...SEED_CARDS].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)),
    [comments]
  );
  const cards = allCards.filter(({ name, tag, message }) => [name, tag, message].join('\n').toLowerCase().includes(wanted));

  return (
    <>
      <div className={`${HEADER} py-2.5`}>
        <div className="flex items-center gap-2.5">
          <PixelIcon name="guestbook" className="h-7 w-7 shrink-0" />
          <h2 className="font-mono text-sm font-bold text-white">Visitor Guestbook</h2>
        </div>
        <div className="mt-2 flex items-center gap-3">
          <input type="search" aria-label="Search comments" placeholder="Search comments…" value={search} onChange={(event) => setSearch(event.target.value)} className={`${PAPER_FIELD} flex-1 px-2 py-1.5`} />
          <button type="button" onClick={onWrite} disabled={loadStatus !== 'ready'} className={ACCENT_BUTTON}>
            {mine ? 'Edit your comment' : 'Post your own message'}
          </button>
        </div>
        <p role="status" className="mt-2 font-mono text-[11px] text-tide-ice">{describePosting(loadStatus, mine !== undefined)}</p>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-4 pr-5">
        {loadStatus === 'loading' ? (
          <LoadingBox />
        ) : (
          <>
            {loadStatus === 'failed' && (
              <div role="alert" className="mb-4 flex flex-wrap items-center gap-3 border-2 border-black bg-tide-bar p-3 text-xs text-white">
                <p className="min-w-0 flex-1 basis-40">{error}</p>
                <button type="button" onClick={() => void reload()} className={PAPER_BUTTON}>Try again</button>
              </div>
            )}
            {cards.length === 0 && <p className="mt-8 text-center font-mono text-xs text-tide-ice">No comment contains “{search.trim()}”.</p>}
            <ul aria-label="Comments" className="flex flex-col gap-4">
              {cards.map(({ id, ...card }) => <CommentCard key={id} {...card} />)}
            </ul>
          </>
        )}
      </div>
    </>
  );
};
