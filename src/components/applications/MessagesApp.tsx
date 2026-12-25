import React, { useEffect, useRef, useState } from 'react';
import { Send } from 'lucide-react';
import { getReply, WELCOME_MESSAGES } from '@/features/messages/durin';
import { PRIMARY_BUTTON, TEXT_FIELD } from '@/components/shared/styles';

interface ChatMessage {
  id: number;
  isMine: boolean;
  text: string;
}

const REPLY_MS = 900;
const FIRST_MESSAGES: readonly ChatMessage[] = WELCOME_MESSAGES.map((text, id) => ({ id, isMine: false, text }));

export const MessagesApp: React.FC = () => {
  const [messages, setMessages] = useState<readonly ChatMessage[]>(FIRST_MESSAGES);
  const [draft, setDraft] = useState<string>('');
  const [waiting, setWaiting] = useState<number>(0);
  const endRef = useRef<HTMLDivElement>(null);
  const timersRef = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());

  useEffect(() => {
    const timers = timersRef.current;
    return () => timers.forEach(clearTimeout);
  }, []);
  useEffect(() => {
    if (messages.length > FIRST_MESSAGES.length) endRef.current?.scrollIntoView?.({ block: 'nearest' });
  }, [messages, waiting]);

  const add = (text: string, isMine: boolean): void => setMessages((previous) => [...previous, { id: previous.length, isMine, text }]);

  const send = (event: React.FormEvent): void => {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;
    add(text, true);
    setDraft('');
    setWaiting((count) => count + 1);
    const timer = setTimeout(() => {
      timersRef.current.delete(timer);
      setWaiting((count) => count - 1);
      add(getReply(text), false);
    }, REPLY_MS);
    timersRef.current.add(timer);
  };

  return (
    <div className="flex h-full w-full select-none flex-col overflow-hidden bg-tide-deep text-tide-ice">
      <div className="flex h-14 shrink-0 items-center gap-3 border-b border-tide-line bg-tide-bar px-4">
        <span className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-black bg-accent font-mono text-sm font-bold text-ink" aria-hidden="true">D</span>
        <div>
          <h1 className="font-mono text-sm font-bold text-white">Durin</h1>
          <p className="text-[11px] text-tide-mist">Your guide to Dvalin OS</p>
        </div>
      </div>

      <div role="log" aria-label="Messages" className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
        <ul className="mx-auto flex max-w-2xl flex-col gap-2">
          {messages.map(({ id, isMine, text }) => (
            <li
              key={id}
              className={`max-w-[78%] select-text break-words rounded-2xl px-3.5 py-2 text-[13px] leading-relaxed ${
                isMine ? 'self-end rounded-br-sm bg-accent text-ink' : 'self-start rounded-bl-sm bg-tide-bar text-white'
              }`}
            >
              {text}
            </li>
          ))}
          {waiting > 0 && <li className="self-start px-1 text-xs text-tide-mist">Durin is writing…</li>}
        </ul>
        <div ref={endRef} />
      </div>

      <form onSubmit={send} className="flex shrink-0 gap-2 border-t border-tide-line bg-tide-abyss p-3">
        <input type="text" data-window-focus placeholder="Ask Durin something" aria-label="Message" value={draft} onChange={(event) => setDraft(event.target.value)} className={`${TEXT_FIELD} flex-1 bg-tide-deep`} />
        <button type="submit" disabled={!draft.trim()} className={PRIMARY_BUTTON}>
          <Send className="h-3.5 w-3.5" aria-hidden="true" />
          Send
        </button>
      </form>
    </div>
  );
};
