import React, { useState } from 'react';
import type { CommentDraft } from '@/features/community/types';
import { useGuestbook } from '@/features/community/useGuestbook';
import { playSound } from '@/features/sound/systemSounds';
import { Notice, NoticeContent } from '@/components/shared/Notice';
import { CommentList } from './community/CommentList';
import { CreatorMessage } from './community/CreatorMessage';
import { WriteForm } from './community/WriteForm';

const EMPTY_DRAFT: CommentDraft = { name: '', message: '' };

/** Visitors' comments on the left, the creator's message on the right. */
export const CommunityApp: React.FC = () => {
  const guestbook = useGuestbook();
  const [isWriting, setIsWriting] = useState<boolean>(false);
  /** Null until something is typed, so the form starts with the posted comment. */
  const [draft, setDraft] = useState<CommentDraft | null>(null);
  const [notice, setNotice] = useState<NoticeContent | null>(null);

  const { mine } = guestbook;
  const posted: CommentDraft = mine ? { name: mine.name, message: mine.message } : EMPTY_DRAFT;

  const finish = (text: string): void => {
    setDraft(null);
    setIsWriting(false);
    setNotice({ text });
  };

  return (
    <div className="community relative h-full w-full select-none overflow-hidden bg-tide-deep text-tide-ice">
      <div className="community-sides flex h-full">
        <section aria-label="Visitor Guestbook" className="community-guestbook flex min-h-0 min-w-0 flex-1 flex-col border-black">
          {isWriting ? (
            <WriteForm
              guestbook={guestbook}
              draft={draft ?? posted}
              onDraft={setDraft}
              onBack={() => setIsWriting(false)}
              onPosted={() => {
                playSound('posted');
                finish(mine ? 'Message saved! ✨' : 'Message posted! ✨');
              }}
              onDeleted={() => {
                playSound('throwAway');
                finish('Your comment was deleted.');
              }}
            />
          ) : (
            <CommentList guestbook={guestbook} onWrite={() => setIsWriting(true)} />
          )}
        </section>
        <CreatorMessage />
      </div>
      {notice && <Notice notice={notice} onClose={() => setNotice(null)} />}
    </div>
  );
};
