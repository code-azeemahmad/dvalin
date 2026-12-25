import React, { useState } from 'react';
import { FileText, FolderOpen, Pencil, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { EditorDocument } from '@/features/editor/documentStore';

interface DocumentListProps {
  documents: readonly EditorDocument[];
  activeId: string;
  onSelect: (id: string) => void;
  onCreate: () => void;
  onOpenFile: () => void;
  onRename: (id: string, title: string) => void;
  onRemove: (doc: EditorDocument) => void;
  onRestore: (doc: EditorDocument) => void;
}

const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-tide-glow';
const ACTION = `flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded text-tide-ice hover:bg-white/15 hover:text-white ${FOCUS}`;

const RenameField: React.FC<{ title: string; onDone: (title: string | null) => void }> = ({ title, onDone }) => {
  const [value, setValue] = useState<string>(title);
  return (
    <input
      autoFocus
      type="text"
      value={value}
      aria-label="Document name"
      onFocus={(event) => event.target.setSelectionRange(0, title.replace(/\.[^.]*$/, '').length)}
      onChange={(event) => setValue(event.target.value)}
      onBlur={() => onDone(value)}
      onKeyDown={(event) => {
        if (event.key === 'Enter') onDone(value);
        if (event.key === 'Escape') onDone(null);
      }}
      className="h-7 w-full rounded-md border border-tide-glow bg-tide-abyss px-2 font-mono text-xs text-white outline-none select-text"
    />
  );
};

export const DocumentList: React.FC<DocumentListProps> = (props) => {
  const { documents, activeId, onSelect, onCreate, onOpenFile, onRename, onRemove, onRestore } = props;
  const [renamingId, setRenamingId] = useState<string | null>(null);

  return (
    <nav aria-label="Documents" className="flex w-48 shrink-0 flex-col border-r border-tide-line bg-tide-deep">
      <ul className="min-h-0 flex-1 space-y-0.5 overflow-y-auto p-1.5">
        {documents.map((doc) => {
          const isActive = doc.id === activeId;
          if (doc.id === renamingId) {
            return (
              <li key={doc.id}>
                <RenameField
                  title={doc.title}
                  onDone={(title) => {
                    setRenamingId(null);
                    if (title !== null && title !== doc.title) onRename(doc.id, title);
                  }}
                />
              </li>
            );
          }
          return (
            <li key={doc.id} className={`flex h-7 items-center rounded-md pr-0.5 ${isActive ? 'bg-tide-bar' : 'hover:bg-white/5'}`}>
              <button
                type="button"
                aria-current={isActive || undefined}
                title={doc.title}
                onClick={() => onSelect(doc.id)}
                onDoubleClick={() => setRenamingId(doc.id)}
                className={`flex h-full min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-md pl-2 font-mono text-xs ${FOCUS} ${isActive ? 'font-bold text-white' : 'text-tide-ice'}`}
              >
                <FileText className={`h-3.5 w-3.5 shrink-0 ${isActive ? 'text-[#ffd75e]' : 'text-tide-mist'}`} aria-hidden="true" />
                <span className="truncate">{doc.title}</span>
              </button>
              {isActive && (
                <>
                  <button type="button" aria-label={`Rename ${doc.title}`} title="Rename" onClick={() => setRenamingId(doc.id)} className={ACTION}>
                    <Pencil className="h-3 w-3" />
                  </button>
                  {!doc.isBuiltIn && (
                    <button type="button" aria-label={`Delete ${doc.title}`} title="Delete" onClick={() => onRemove(doc)} className={ACTION}>
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                  {doc.isBuiltIn && doc.isEdited && (
                    <button type="button" aria-label={`Restore the original ${doc.title}`} title="Restore the original" onClick={() => onRestore(doc)} className={ACTION}>
                      <RotateCcw className="h-3 w-3" />
                    </button>
                  )}
                </>
              )}
            </li>
          );
        })}
      </ul>
      <div className="flex shrink-0 flex-col gap-0.5 border-t border-tide-line p-1.5 text-xs text-white">
        <button type="button" onClick={onCreate} className={`flex h-7 cursor-pointer items-center gap-2 rounded-md px-2 hover:bg-white/10 ${FOCUS}`}>
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          New document
        </button>
        <button type="button" onClick={onOpenFile} title="Open a text file from your computer" className={`flex h-7 cursor-pointer items-center gap-2 rounded-md px-2 hover:bg-white/10 ${FOCUS}`}>
          <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
          Open a file
        </button>
      </div>
    </nav>
  );
};
