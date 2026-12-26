import React from 'react';
import { CREATOR_MESSAGE } from '@/features/community/creatorMessage';
import { CARD, HEADER } from './styles';

// The date has no time of day, so it must not shift with the reader's time zone
const DATE_FORMAT = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' });

export const CreatorMessage: React.FC = () => {
  const { author, title, createdAt, paragraphs } = CREATOR_MESSAGE;
  return (
    <section aria-label="Messages from the Creator" className="flex min-h-0 min-w-0 flex-1 flex-col">
      <div className={`${HEADER} py-3`}>
        <h2 className="font-mono text-sm font-bold text-white">Messages from the Creator</h2>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        <article className={`${CARD} select-text p-4`}>
          <p className="font-mono text-base font-bold">{author}</p>
          <h3 className="mt-1.5 font-mono text-sm font-bold">{title}</h3>
          <time dateTime={createdAt} className="mt-1 block font-mono text-[10px] text-ink/70">{DATE_FORMAT.format(new Date(createdAt))}</time>
          {paragraphs.map((text) => <p key={text} className="mt-3 text-[13px] leading-relaxed">{text}</p>)}
        </article>
      </div>
    </section>
  );
};
