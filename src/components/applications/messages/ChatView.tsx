import React, { useLayoutEffect, useMemo, useRef } from 'react';
import { ChevronLeft } from 'lucide-react';
import { formatDay, formatTime, getLastRead, groupMessages } from '@/features/messages/formatTime';
import type { ChatState } from '@/features/messages/types';
import { FOCUS_RING } from '@/components/shared/styles';
import { MessageBubble } from './MessageBubble';
import { Portrait } from './Portrait';
import { ReplyBar } from './ReplyBar';

const NEAR_END_PX = 60;
const DOT_DELAYS_MS = [0, 200, 400];

const TypingDots: React.FC<{ name: string }> = ({ name }) => (
  <div className="mt-4 flex flex-col">
    <MessageBubble isMine={false} hasTail>
      <span className="sr-only">{name} is typing</span>
      <span className="flex h-5 items-center gap-1" aria-hidden="true">
        {DOT_DELAYS_MS.map((delay) => (
          <span key={delay} className="typing-dot h-1.5 w-1.5 rounded-full bg-ink" style={{ animationDelay: `${delay}ms` }} />
        ))}
      </span>
    </MessageBubble>
  </div>
);

interface ChatViewProps {
  chat: ChatState;
  onBack: () => void;
  onSend: (text: string) => void;
}

export const ChatView: React.FC<ChatViewProps> = ({ chat, onBack, onSend }) => {
  const { id, name, address, messages, suggestions, isTyping } = chat;
  const rootRef = useRef<HTMLDivElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const isNearEndRef = useRef<boolean>(true);
  const groups = useMemo(() => groupMessages(messages), [messages]);
  const lastRead = getLastRead({ messages, isTyping });

  useLayoutEffect(() => {
    rootRef.current?.querySelector<HTMLElement>('[data-window-focus]')?.focus({ preventScroll: true });
  }, []);

  // Follows new messages, unless the user is reading older ones
  useLayoutEffect(() => {
    const log = logRef.current;
    if (log && isNearEndRef.current) log.scrollTop = log.scrollHeight;
  }, [messages.length, isTyping, suggestions.length]);

  const handleScroll = ({ currentTarget: log }: React.UIEvent<HTMLElement>): void => {
    isNearEndRef.current = log.scrollHeight - log.scrollTop - log.clientHeight < NEAR_END_PX;
  };

  const send = (text: string): void => {
    isNearEndRef.current = true;
    onSend(text);
  };

  const handleKeyDown = (event: React.KeyboardEvent): void => {
    if (event.key === 'Escape') onBack();
  };

  return (
    <div ref={rootRef} onKeyDown={handleKeyDown} className="flex h-full min-h-0 flex-col">
      <header className="relative flex shrink-0 flex-col items-center border-b-2 border-black bg-tide-bar px-16 py-3 text-center font-mono">
        <button
          type="button"
          aria-label="Back to conversations"
          title="Back to conversations"
          onClick={onBack}
          className={`absolute left-4 top-1/2 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center border-2 border-black bg-porcelain text-ink shadow-[3px_3px_0_#000] hover:bg-white active:shadow-none ${FOCUS_RING}`}
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </button>
        <Portrait id={id} className="h-[72px] w-[72px]" />
        <h1 className="mt-1.5 text-sm font-bold text-white">{name}</h1>
        <p className="max-w-full truncate text-[11px] text-tide-mist">{address}</p>
      </header>

      <div ref={logRef} role="log" aria-label={`Messages with ${name}`} tabIndex={0} onScroll={handleScroll} className="min-h-0 flex-1 overflow-y-auto px-5 pb-4 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-tide-glow">
        <div className="mx-auto max-w-2xl">
          {groups.map((group) => (
            <section key={group.id} className="flex flex-col gap-1 pb-3">
              <h2 className="sticky top-0 z-10 -mx-1 bg-tide-deep py-2.5 text-center font-mono text-[11px] font-bold text-tide-ice">
                <span className="uppercase tracking-wide">{formatDay(group.sentAt)}</span>
                <span className="font-normal text-tide-mist"> at </span>
                {formatTime(group.sentAt)}
              </h2>
              {group.messages.map((message, index) => (
                <React.Fragment key={message.id}>
                  <MessageBubble isMine={group.isMine} hasTail={index === group.messages.length - 1}>{message.text}</MessageBubble>
                  {message.id === lastRead?.id && (
                    <p className="self-end pr-1 font-mono text-[10px] uppercase text-tide-mist">Read {formatTime(lastRead.readAt)}</p>
                  )}
                </React.Fragment>
              ))}
            </section>
          ))}
          {isTyping && <TypingDots name={name} />}
        </div>
      </div>

      <ReplyBar suggestions={suggestions} onSend={send} />
    </div>
  );
};
