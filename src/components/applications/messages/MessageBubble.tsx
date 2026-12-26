import React from 'react';

interface MessageBubbleProps {
  isMine: boolean;
  /** The last one of a group points to its writer. */
  hasTail: boolean;
  children: React.ReactNode;
}

export const MessageBubble: React.FC<MessageBubbleProps> = ({ isMine, hasTail, children }) => {
  const side = isMine ? 'self-end bg-accent' : 'self-start bg-tide-ice';
  const tail = hasTail ? `bubble-tail ${isMine ? 'bubble-tail-right' : ''}` : '';
  return (
    <div className={`w-fit max-w-[min(78%,30rem)] select-text whitespace-pre-wrap rounded-2xl border-2 border-black px-3.5 py-2 font-mono text-[13px] leading-relaxed text-ink [overflow-wrap:anywhere] ${side} ${tail}`}>
      {children}
    </div>
  );
};
