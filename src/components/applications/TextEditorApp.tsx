import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { EditorDocument, getDocumentStore } from '@/features/editor/documentStore';
import { useEditorPreferences } from '@/features/editor/editorPreferences';
import { getCaret, replaceAllMatches } from '@/features/editor/textSearch';
import { useFind } from '@/features/editor/useFind';
import { DocumentList } from './editor/DocumentList';
import { EditorSurface, insertText } from './editor/EditorSurface';
import { EditorToolbar } from './editor/EditorToolbar';
import { FindBar } from './editor/FindBar';

const MAX_FILE_BYTES = 1024 * 1024;
const NOTICE_MS = 7_000;
const COPIED_MS = 2_000;

interface Notice {
  text: string;
  undo?: () => void;
}

interface TextEditorAppProps {
  document?: { id: string };
}

function download({ title, content }: EditorDocument): void {
  const url = URL.createObjectURL(new Blob([content], { type: 'text/plain;charset=utf-8' }));
  const link = window.document.createElement('a');
  link.href = url;
  link.download = title;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

export const TextEditorApp: React.FC<TextEditorAppProps> = ({ document: requested }) => {
  const store = getDocumentStore();
  const { documents, isSaved } = useSyncExternalStore(store.subscribe, store.getSnapshot);
  const [activeId, setActiveId] = useState<string>(requested?.id ?? documents[0].id);
  const [preferences, changePreferences] = useEditorPreferences();
  const [caret, setCaret] = useState({ line: 1, column: 1 });
  const [notice, setNotice] = useState<Notice | null>(null);
  const [hasCopied, setHasCopied] = useState<boolean>(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const doc = documents.find(({ id }) => id === activeId) ?? documents[0];
  const find = useFind(doc.content);

  useEffect(() => {
    if (requested) setActiveId(requested.id);
  }, [requested]);
  useEffect(() => setCaret({ line: 1, column: 1 }), [doc.id]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), NOTICE_MS);
    return () => clearTimeout(timer);
  }, [notice]);
  useEffect(() => {
    if (!hasCopied) return;
    const timer = setTimeout(() => setHasCopied(false), COPIED_MS);
    return () => clearTimeout(timer);
  }, [hasCopied]);

  const setContent = (content: string): void => store.update(doc.id, { content });

  const moveCaret = (): void => {
    const textarea = textareaRef.current;
    if (textarea) setCaret(getCaret(textarea.value, textarea.selectionEnd));
  };

  const openFind = (): void => {
    const textarea = textareaRef.current;
    find.open(textarea ? textarea.value.slice(textarea.selectionStart, textarea.selectionEnd) : '');
  };

  const closeFind = (): void => {
    const match = find.matches[find.activeMatch];
    find.close();
    textareaRef.current?.focus();
    if (match) textareaRef.current?.setSelectionRange(match.start, match.end);
  };

  const replaceRange = (start: number, end: number, text: string): void => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const focused = window.document.activeElement;
    textarea.focus();
    textarea.setSelectionRange(start, end);
    insertText(textarea, text, setContent);
    if (focused instanceof HTMLElement) focused.focus();
  };

  const replaceOne = (): void => {
    const match = find.matches[find.activeMatch];
    if (match) replaceRange(match.start, match.end, find.state.replacement);
  };

  const replaceAll = (): void => {
    const { query, replacement, matchCase } = find.state;
    const count = find.matches.length;
    replaceRange(0, doc.content.length, replaceAllMatches(doc.content, query, replacement, matchCase));
    setNotice({ text: `Replaced ${count} ${count === 1 ? 'match' : 'matches'}` });
  };

  const openFile = async (file: File | undefined): Promise<void> => {
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) {
      setNotice({ text: `${file.name} is larger than 1 MB, the most this editor opens` });
      return;
    }
    try {
      const text = await file.text();
      if (text.includes('\0')) {
        setNotice({ text: `${file.name} is not a text file` });
        return;
      }
      setActiveId(store.create(file.name, text.replace(/\r\n?/g, '\n')));
    } catch {
      setNotice({ text: `${file.name} could not be read` });
    }
  };

  const copyAll = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(doc.content);
      setHasCopied(true);
    } catch {
      setNotice({ text: 'The browser did not allow copying. Select the text and press Ctrl+C.' });
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent): void => {
    if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
    const key = event.key.toLowerCase();
    if (key === 'f' || key === 'h') openFind();
    else if (key === 's') setNotice({ text: isSaved ? 'Already saved. This editor saves while you type.' : 'Not saved. The browser refused to store the text.' });
    else return;
    event.preventDefault();
  };

  const words = doc.content.trim() ? doc.content.trim().split(/\s+/).length : 0;

  return (
    <div onKeyDown={handleKeyDown} className="relative flex h-full w-full select-none flex-col overflow-hidden bg-tide-deep font-sans text-tide-ice">
      <EditorToolbar
        title={doc.title}
        preferences={preferences}
        hasCopied={hasCopied}
        onChange={changePreferences}
        onFind={openFind}
        onCopy={() => void copyAll()}
        onDownload={() => download(doc)}
      />
      <div className="flex min-h-0 flex-1">
        {preferences.isListOpen && (
          <DocumentList
            documents={documents}
            activeId={doc.id}
            onSelect={setActiveId}
            onCreate={() => {
              setActiveId(store.create());
              setTimeout(() => textareaRef.current?.focus(), 0);
            }}
            onOpenFile={() => fileRef.current?.click()}
            onRename={(id, title) => store.update(id, { title })}
            onRemove={(removed) => {
              const undo = store.remove(removed.id);
              setNotice({
                text: `Deleted ${removed.title}`,
                undo: () => {
                  undo();
                  setActiveId(removed.id);
                },
              });
            }}
            onRestore={(edited) => setNotice({ text: `Restored the original ${edited.title}`, undo: store.restoreOriginal(edited.id) })}
          />
        )}
        <div className="flex min-w-0 flex-1 flex-col">
          {find.isOpen && (
            <FindBar
              state={find.state}
              matchCount={find.matches.length}
              activeMatch={find.activeMatch}
              focusRequest={find.focusRequest}
              onChange={find.change}
              onStep={find.step}
              onReplace={replaceOne}
              onReplaceAll={replaceAll}
              onClose={closeFind}
            />
          )}
          <EditorSurface
            key={doc.id}
            content={doc.content}
            caretLine={caret.line}
            matches={find.matches}
            activeMatch={find.activeMatch}
            preferences={preferences}
            textareaRef={textareaRef}
            onChange={setContent}
            onCaretMove={moveCaret}
          />
        </div>
      </div>

      {notice && (
        <div role="status" className="absolute bottom-10 left-1/2 z-10 flex -translate-x-1/2 items-center gap-4 whitespace-nowrap border-2 border-black bg-white px-3.5 py-2 font-mono text-xs font-bold text-ink shadow-[3px_3px_0_#000]">
          {notice.text}
          {notice.undo && (
            <button
              type="button"
              onClick={() => {
                notice.undo?.();
                setNotice(null);
              }}
              className="cursor-pointer underline underline-offset-2"
            >
              Undo
            </button>
          )}
        </div>
      )}

      <div className="flex h-7 shrink-0 items-center justify-between gap-3 border-t border-tide-line bg-tide-bar pl-3 pr-6 text-[11px] tabular-nums">
        <span className={isSaved ? '' : 'font-bold text-[#ffd75e]'}>
          {isSaved ? 'Saved in this browser' : 'Not saved: the browser refused to store the text. Download it to keep it.'}
        </span>
        <span className="shrink-0">
          Line {caret.line}, column {caret.column}
          <span className="ml-4">{words} {words === 1 ? 'word' : 'words'}</span>
        </span>
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="text/*,.txt,.md,.sh,.c,.h,.py,.js,.ts,.json,.csv,.log,.conf"
        className="hidden"
        aria-hidden="true"
        tabIndex={-1}
        onChange={(event) => {
          void openFile(event.target.files?.[0]);
          event.target.value = '';
        }}
      />
    </div>
  );
};
