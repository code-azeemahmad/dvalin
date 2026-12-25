import React, { memo, useEffect, useMemo, useRef } from 'react';
import { TextRange } from '@/features/editor/textSearch';
import { EditorPreferences } from '@/features/editor/editorPreferences';

const INDENT = '  ';

interface EditorSurfaceProps {
  content: string;
  caretLine: number;
  matches: readonly TextRange[];
  activeMatch: number;
  preferences: EditorPreferences;
  textareaRef: React.RefObject<HTMLTextAreaElement>;
  onChange: (content: string) => void;
  onCaretMove: () => void;
}

/** Edits like typing does, so the browser's own undo keeps working. */
export function insertText(textarea: HTMLTextAreaElement, text: string, onChange: (content: string) => void): void {
  const { selectionStart, selectionEnd, value } = textarea;
  textarea.focus();
  if (document.execCommand?.(text ? 'insertText' : 'delete', false, text)) return;
  onChange(value.slice(0, selectionStart) + text + value.slice(selectionEnd));
}

interface LineProps {
  number: number;
  text: string;
  isCurrent: boolean;
  isPaper: boolean;
  /** Ranges within this line, as "start-end" pairs; a string so unchanged lines are not drawn again */
  marks: string;
  activeMark: string;
}

const Line = memo<LineProps>(({ number, text, isCurrent, isPaper, marks, activeMark }) => {
  const parts: React.ReactNode[] = [];
  let position = 0;
  for (const mark of marks ? marks.split(' ') : []) {
    const [start, end] = mark.split('-').map(Number);
    const isActive = mark === activeMark;
    parts.push(
      text.slice(position, start),
      <mark key={mark} data-active={isActive || undefined} className={`rounded-sm text-transparent ${isActive ? 'bg-[#f5792a]/80' : 'bg-[#ffd75e]/50'}`}>
        {text.slice(start, end)}
      </mark>
    );
    position = end;
  }
  const highlight = isPaper ? 'bg-ink/[0.06]' : 'bg-white/[0.06]';
  return (
    <div data-line={number} className={`editor-line ${isCurrent ? `${highlight} editor-line-current` : ''}`}>
      {parts}
      {text.slice(position) || '\u200b'}
    </div>
  );
});
Line.displayName = 'Line';

/**
 * A transparent text area over a copy of the text. The copy draws line numbers, the current line and
 * search results, and gives the text area its height, so everything scrolls together, wrapped or not.
 */
export const EditorSurface: React.FC<EditorSurfaceProps> = (props) => {
  const { content, caretLine, matches, activeMatch, preferences, textareaRef, onChange, onCaretMove } = props;
  const { isPaper, isWrapped, fontSize } = preferences;
  const copyRef = useRef<HTMLDivElement>(null);
  /** Escape lets the next Tab leave the text, for people who use only the keyboard. */
  const isTabFreeRef = useRef<boolean>(false);

  const lines = useMemo(() => {
    let offset = 0;
    let next = 0;
    return content.split('\n').map((text) => {
      const marks: string[] = [];
      while (next < matches.length && matches[next].start <= offset + text.length) {
        marks.push(`${matches[next].start - offset}-${matches[next].end - offset}`);
        next += 1;
      }
      const line = { text, start: offset, marks: marks.join(' ') };
      offset += text.length + 1;
      return line;
    });
  }, [content, matches]);

  const active = matches[activeMatch];
  useEffect(() => {
    copyRef.current?.querySelector('mark[data-active]')?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  }, [active?.start, active?.end]);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>): void => {
    if (event.key === 'Escape') isTabFreeRef.current = true;
    if (event.key !== 'Tab' || event.shiftKey || isTabFreeRef.current) return;
    event.preventDefault();
    insertText(event.currentTarget, INDENT, onChange);
  };

  const digits = Math.max(2, String(lines.length).length);
  const style = { fontSize, '--gutter': `${digits + 3}ch` } as React.CSSProperties;
  return (
    <div
      className={`editor-scroll min-h-0 flex-1 overflow-auto font-mono ${isPaper ? 'bg-porcelain text-ink' : 'bg-tide-abyss text-tide-ice'}`}
      onMouseDown={(event) => {
        // A click below the last line also goes to the text
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        textareaRef.current?.focus();
      }}
    >
      <div className={`editor-surface ${isWrapped ? 'editor-wrapped' : ''}`} style={style}>
        <div ref={copyRef} aria-hidden="true" className="editor-copy">
          {lines.map(({ text, start, marks }, index) => (
            <Line
              key={index}
              number={index + 1}
              text={text}
              isCurrent={index + 1 === caretLine}
              isPaper={isPaper}
              marks={marks}
              activeMark={active && active.start >= start && active.end <= start + text.length ? `${active.start - start}-${active.end - start}` : ''}
            />
          ))}
        </div>
        <textarea
          ref={textareaRef}
          value={content}
          onChange={(event) => onChange(event.target.value)}
          onSelect={onCaretMove}
          onKeyDown={handleKeyDown}
          onFocus={() => {
            isTabFreeRef.current = false;
          }}
          spellCheck={false}
          aria-label="Document text"
          placeholder="Start writing"
          className="editor-input select-text"
        />
      </div>
    </div>
  );
};
