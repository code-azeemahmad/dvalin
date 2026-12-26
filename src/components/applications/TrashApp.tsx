import React, { useState, useSyncExternalStore } from 'react';
import { RotateCcw } from 'lucide-react';
import { getDocumentStore } from '@/features/editor/documentStore';
import { playSound } from '@/features/sound/systemSounds';
import { Notice, NoticeContent } from '@/components/shared/Notice';
import { PixelIcon } from '@/components/shared/PixelIcon';
import { DANGER_BUTTON, PLAIN_BUTTON } from '@/components/shared/styles';

export const TrashApp: React.FC = () => {
  const store = getDocumentStore();
  const { trash } = useSyncExternalStore(store.subscribe, store.getSnapshot);
  const [isAsking, setIsAsking] = useState<boolean>(false);
  const [notice, setNotice] = useState<NoticeContent | null>(null);
  const count = `${trash.length} ${trash.length === 1 ? 'document' : 'documents'}`;

  const restore = (id: string, title: string): void => {
    store.restoreFromTrash(id);
    playSound('bringBack');
    setNotice({ text: `${title} is back in Documents` });
  };

  return (
    <div className="relative flex h-full w-full select-none flex-col overflow-hidden bg-tide-deep text-tide-ice">
      <div className="flex h-11 shrink-0 items-center gap-2 border-b border-tide-line bg-tide-bar px-3">
        <h1 className="min-w-0 flex-1 truncate font-mono text-xs font-bold text-white">{isAsking ? `Delete ${count} for good?` : 'Deleted documents'}</h1>
        {isAsking ? (
          <>
            <button type="button" onClick={() => setIsAsking(false)} className={PLAIN_BUTTON}>Keep</button>
            <button
              type="button"
              onClick={() => {
                store.emptyTrash();
                playSound('emptyTrash');
                setIsAsking(false);
              }}
              className={DANGER_BUTTON}
            >
              Delete for good
            </button>
          </>
        ) : (
          <button type="button" disabled={trash.length === 0} onClick={() => {
              playSound('ask');
              setIsAsking(true);
            }} className={PLAIN_BUTTON}>Empty Trash</button>
        )}
      </div>

      {trash.length === 0 ? (
        <p className="flex flex-1 items-center justify-center p-6 text-center text-xs text-tide-mist">The Trash is empty. Documents you delete wait here until you empty it.</p>
      ) : (
        <ul className="min-h-0 flex-1 space-y-0.5 overflow-y-auto p-2.5">
          {trash.map(({ id, title, deletedAt }) => (
            <li key={id} className="flex h-11 items-center gap-3 rounded-lg px-2 hover:bg-white/5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded border border-black/40 bg-porcelain">
                <PixelIcon name="note" className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1 truncate font-mono text-xs text-white">{title}</span>
              <span className="shrink-0 text-[11px] text-tide-mist">Deleted {new Date(deletedAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</span>
              <button type="button" aria-label={`Restore ${title}`} onClick={() => restore(id, title)} className={PLAIN_BUTTON}>
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Restore
              </button>
            </li>
          ))}
        </ul>
      )}
      {notice && <Notice notice={notice} onClose={() => setNotice(null)} />}
    </div>
  );
};
