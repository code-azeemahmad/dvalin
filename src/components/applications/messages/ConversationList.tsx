import React, { useLayoutEffect, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import { formatDate } from '@/features/messages/formatTime';
import type { ChatState, ContactId, MessagesSnapshot } from '@/features/messages/types';
import { Portrait } from './Portrait';

interface ConversationListProps {
  snapshot: MessagesSnapshot;
  /** The conversation the user just came back from */
  lastOpenId: ContactId | null;
  onOpen: (id: ContactId) => void;
}

const contains = (text: string, wanted: string): boolean => text.toLowerCase().includes(wanted);

const matches = ({ name, address, messages }: ChatState, wanted: string): boolean =>
  contains(name, wanted) || contains(address, wanted) || messages.some(({ text }) => contains(text, wanted));

export const ConversationList: React.FC<ConversationListProps> = ({ snapshot: { chats, unreadCount }, lastOpenId, onOpen }) => {
  const [query, setQuery] = useState<string>('');
  const lastOpenRef = useRef<HTMLButtonElement>(null);
  const wanted = query.trim().toLowerCase();
  const found = wanted ? chats.filter((chat) => matches(chat, wanted)) : chats;
  const count = wanted ? `${found.length} found` : `${chats.length} conversations${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`;

  // Coming back from a conversation, the keyboard continues where it was
  useLayoutEffect(() => {
    lastOpenRef.current?.focus({ preventScroll: true });
    lastOpenRef.current?.scrollIntoView?.({ block: 'nearest' });
  }, []);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex shrink-0 items-center gap-3 border-b-2 border-black bg-tide-bar px-4 py-3">
        <Search className="h-4 w-4 shrink-0 text-tide-mist" aria-hidden="true" />
        <input
          type="search"
          data-window-focus
          placeholder="Search"
          aria-label="Search conversations"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="min-w-0 flex-1 select-text rounded-full border-2 border-black bg-tide-abyss px-4 py-2 font-mono text-xs text-white outline-none placeholder:text-tide-mist focus:border-tide-glow"
        />
      </div>
      <p role="status" className="shrink-0 border-b border-tide-line px-5 py-2.5 font-mono text-[11px] uppercase tracking-wide text-tide-mist">{count}</p>

      <ul aria-label="Conversations" className="min-h-0 flex-1 overflow-y-auto">
        {found.map(({ id, name, messages, isUnread }) => {
          const isLast = id === lastOpenId;
          return (
            <li key={id} className="border-b border-tide-line/60">
              <button
                ref={isLast ? lastOpenRef : undefined}
                type="button"
                onClick={() => onOpen(id)}
                className={`flex w-full cursor-pointer items-center gap-3 py-3 pl-2 pr-4 text-left font-mono focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-tide-glow ${
                  isLast ? 'bg-black text-white' : 'hover:bg-white/5'
                }`}
              >
                <span className={`h-2 w-2 shrink-0 rounded-full ${isUnread ? 'bg-accent' : ''}`}>
                  {isUnread && <span className="sr-only">Unread: </span>}
                </span>
                <Portrait id={id} className="h-12 w-12" />
                <span className={`min-w-0 flex-1 truncate text-sm ${isUnread ? 'font-bold text-white' : 'text-tide-ice'}`}>{name}</span>
                <span className="shrink-0 text-[11px] text-tide-mist">{formatDate(messages[messages.length - 1].sentAt)}</span>
              </button>
            </li>
          );
        })}
        {found.length === 0 && <li className="break-words px-5 py-8 text-center text-xs text-tide-mist">Nothing found for “{query.trim()}”.</li>}
      </ul>
    </div>
  );
};
