import React from 'react';
import type { Portrait } from '@/features/community/portraits';
import { PortraitImage } from './PortraitImage';
import { CARD } from './styles';

const DATE_FORMAT = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short' });

export interface CommentCardProps {
  name: string;
  /** Shown next to the name: where a character comes from, or that the comment is the reader's own. */
  tag?: string;
  message: string;
  createdAt: string;
  isEdited?: boolean;
  portrait: Portrait;
}

export const CommentCard: React.FC<CommentCardProps> = ({ name, tag, message, createdAt, isEdited, portrait }) => (
  <li className={`${CARD} flex gap-3 p-3`}>
    <PortraitImage portrait={portrait} className="h-12 w-12 shrink-0 border-2 border-black" />
    <div className="min-w-0 flex-1 overflow-hidden">
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <h3 dir="auto" className="min-w-0 select-text break-words font-mono text-sm font-bold">{name}</h3>
        {tag && <span className="border border-ink/50 px-1 font-mono text-[10px] text-ink/80">{tag}</span>}
      </div>
      <p dir="auto" className="mt-1 select-text whitespace-pre-wrap break-words text-[13px] leading-relaxed">{message}</p>
      <p className="mt-1.5 font-mono text-[10px] text-ink/70">
        <time dateTime={createdAt}>{DATE_FORMAT.format(new Date(createdAt))}</time>
        {isEdited && ' · edited'}
      </p>
    </div>
  </li>
);
