import React, { useRef, useState } from 'react';
import { countCharacters, MAX_MESSAGE_LENGTH, MAX_NAME_LENGTH } from '@/features/community/limits';
import type { CommentDraft } from '@/features/community/types';
import type { Guestbook } from '@/features/community/useGuestbook';
import { ACCENT_BUTTON, CARD, HEADER, PAPER_BUTTON, PAPER_FIELD, RED_BUTTON } from './styles';

const EMOJI = ['😀', '😂', '😍', '🥹', '😎', '🤔', '😮', '😭', '🙌', '👏', '👍', '🙏', '❤️', '🔥', '✨', '🌟', '🎉', '🎮', '🎵', '🐉', '🦀', '👻', '🌱', '🚀'];

interface WriteFormProps {
  guestbook: Guestbook;
  draft: CommentDraft;
  onDraft: (draft: CommentDraft) => void;
  onBack: () => void;
  onPosted: () => void;
  onDeleted: () => void;
}

export const WriteForm: React.FC<WriteFormProps> = ({ guestbook, draft, onDraft, onBack, onPosted, onDeleted }) => {
  const { mine, isBusy, error } = guestbook;
  const { name, message } = draft;
  const [isEmojiOpen, setIsEmojiOpen] = useState<boolean>(false);
  const [isDeleteAsked, setIsDeleteAsked] = useState<boolean>(false);
  const messageRef = useRef<HTMLTextAreaElement>(null);

  const left = MAX_MESSAGE_LENGTH - countCharacters(message.trim());
  const describeLeft = `${Math.abs(left)} ${Math.abs(left) === 1 ? 'character' : 'characters'} ${left < 0 ? 'too many' : 'left'}`;
  const isNameTooLong = countCharacters(name.trim()) > MAX_NAME_LENGTH;
  const canPost = !isBusy && name.trim() !== '' && message.trim() !== '' && left >= 0 && !isNameTooLong;

  const post = async (event: React.FormEvent): Promise<void> => {
    event.preventDefault();
    if (canPost && (await guestbook.post(draft))) onPosted();
  };

  const remove = async (): Promise<void> => {
    if (await guestbook.remove()) onDeleted();
    else setIsDeleteAsked(false);
  };

  const addEmoji = (emoji: string): void => {
    const field = messageRef.current;
    const start = field?.selectionStart ?? message.length;
    const end = field?.selectionEnd ?? message.length;
    onDraft({ ...draft, message: message.slice(0, start) + emoji + message.slice(end) });
    setIsEmojiOpen(false);
    // After React has put the new text in, which moves the cursor to the end
    requestAnimationFrame(() => {
      field?.focus();
      field?.setSelectionRange(start + emoji.length, start + emoji.length);
    });
  };

  return (
    <>
      <div className={`${HEADER} flex items-center gap-4 py-2.5`}>
        <button type="button" onClick={onBack} className={PAPER_BUTTON}>Back</button>
        <h2 className="font-mono text-sm font-bold text-white">{mine ? 'Edit Your Message' : 'Write a Message'}</h2>
      </div>
      <form onSubmit={(event) => void post(event)} className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-4 pr-5">
        <input type="text" autoFocus aria-label="Your name" placeholder="Your name…" autoComplete="nickname" value={name} disabled={isBusy} onChange={(event) => onDraft({ ...draft, name: event.target.value })} className={`${PAPER_FIELD} shrink-0 px-3 py-2`} />
        {isNameTooLong && <p role="alert" className="text-xs text-white">The name can have at most {MAX_NAME_LENGTH} characters.</p>}
        <textarea ref={messageRef} aria-label="Your message" placeholder="Leave a message…" value={message} disabled={isBusy} onChange={(event) => onDraft({ ...draft, message: event.target.value })} className={`${PAPER_FIELD} min-h-28 flex-1 resize-none px-3 py-2 leading-relaxed`} />
        <p className={`text-right font-mono text-[11px] ${left < 0 ? 'font-bold text-accent' : 'text-tide-ice'}`}>
          {describeLeft}
        </p>
        {error && <p role="alert" className="border-2 border-black bg-tide-bar p-2.5 text-xs text-white">{error}</p>}

        {isEmojiOpen && (
          <div role="group" aria-label="Emoji" className={`${CARD} grid shrink-0 grid-cols-8 gap-1 p-2`}>
            {EMOJI.map((emoji) => (
              <button key={emoji} type="button" aria-label={`Add ${emoji}`} onClick={() => addEmoji(emoji)} className="cursor-pointer rounded py-1 text-lg leading-none hover:bg-black/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-black">{emoji}</button>
            ))}
          </div>
        )}

        <div className="flex shrink-0 flex-wrap items-center gap-3 pb-1">
          <button type="button" aria-expanded={isEmojiOpen} disabled={isBusy} onClick={() => setIsEmojiOpen(!isEmojiOpen)} className={PAPER_BUTTON}>Add Emoji</button>
          {mine && (
            <button type="button" disabled={isBusy} onClick={() => (isDeleteAsked ? void remove() : setIsDeleteAsked(true))} className={isDeleteAsked ? RED_BUTTON : PAPER_BUTTON}>
              {isDeleteAsked ? 'Really delete it?' : 'Delete'}
            </button>
          )}
          <button type="submit" disabled={!canPost} className={`${ACCENT_BUTTON} ml-auto`}>
            {isBusy ? 'Please wait…' : mine ? 'Save Message' : 'Post Message'}
          </button>
        </div>
      </form>
    </>
  );
};
