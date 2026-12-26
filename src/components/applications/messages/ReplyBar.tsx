import React, { useRef, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { MAX_MESSAGE_LENGTH } from '@/features/messages/messageStore';
import { FOCUS_RING } from '@/components/shared/styles';

interface ReplyBarProps {
  suggestions: readonly string[];
  onSend: (text: string) => void;
}

export const ReplyBar: React.FC<ReplyBarProps> = ({ suggestions, onSend }) => {
  const [draft, setDraft] = useState<string>('');
  const inputRef = useRef<HTMLInputElement>(null);

  const submit = (event: React.FormEvent): void => {
    event.preventDefault();
    if (!draft.trim()) return;
    onSend(draft);
    setDraft('');
  };

  const choose = (suggestion: string): void => {
    onSend(suggestion);
    inputRef.current?.focus(); // The chosen button disappears
  };

  return (
    <div className="shrink-0 border-t-2 border-black bg-tide-bar px-4 py-3">
      {suggestions.length > 0 && (
        <div role="group" aria-label="Suggested replies" className="mb-3 flex flex-wrap gap-2">
          {suggestions.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => choose(suggestion)}
              className={`cursor-pointer rounded-full border-2 border-black bg-porcelain px-3 py-1 text-left font-mono text-xs font-bold text-ink shadow-[2px_2px_0_#000] hover:bg-black hover:text-white active:translate-x-0.5 active:translate-y-0.5 active:shadow-none ${FOCUS_RING}`}
            >
              {suggestion}
            </button>
          ))}
        </div>
      )}
      <form onSubmit={submit} className="flex items-center gap-2.5">
        <input
          ref={inputRef}
          type="text"
          data-window-focus
          autoComplete="off"
          maxLength={MAX_MESSAGE_LENGTH}
          placeholder={suggestions.length > 0 ? 'Choose a reply, or write one' : 'Message'}
          aria-label="Message"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          className="min-w-0 flex-1 select-text rounded-full border-2 border-black bg-tide-abyss px-4 py-2 font-mono text-xs text-white outline-none placeholder:text-tide-mist focus:border-tide-glow"
        />
        <button
          type="submit"
          aria-label="Send"
          title="Send"
          disabled={!draft.trim()}
          className={`flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border-2 border-black bg-accent text-ink enabled:hover:brightness-110 disabled:cursor-default disabled:opacity-45 ${FOCUS_RING}`}
        >
          <ArrowUp className="h-4 w-4" aria-hidden="true" />
        </button>
      </form>
    </div>
  );
};
