import React, { useCallback, useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useEmulator } from '@/features/emulator/useEmulator';
import { SnapshotMetadata, SnapshotStorage } from '@/services/persistence';
import { DANGER_BUTTON, PLAIN_BUTTON, PRIMARY_BUTTON, TEXT_FIELD } from '@/components/shared/styles';
import { Section } from './Section';

/** The system makes one session itself after its first start. */
const getTitle = ({ name, tags }: SnapshotMetadata): string => (tags.includes('auto') ? 'Automatic, for a faster start' : name);

const toMegabytes = (bytes: number): string => `${(bytes / 1024 / 1024).toFixed(1)} MB`;

export const SessionsSection: React.FC = () => {
  const { status, captureAndSaveSnapshot, restoreSnapshotById } = useEmulator();
  const [sessions, setSessions] = useState<readonly SnapshotMetadata[]>([]);
  const [name, setName] = useState<string>('');
  const [message, setMessage] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState<boolean>(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const canSave = status === 'running';

  const refresh = useCallback(async (): Promise<void> => {
    try {
      setSessions(await SnapshotStorage.getInstance().listSnapshots());
    } catch {
      setMessage('Your saved sessions could not be read.');
    }
  }, []);
  useEffect(() => void refresh(), [refresh]);

  const run = async (work: () => Promise<unknown>, done: string, failed: string): Promise<void> => {
    setIsBusy(true);
    setMessage(null);
    try {
      await work();
      setMessage(done);
    } catch {
      setMessage(failed); // The full reason is in the system's own log
    } finally {
      setIsBusy(false);
      await refresh();
    }
  };

  const save = (event: React.FormEvent): void => {
    event.preventDefault();
    const title = name.trim();
    if (!title) return;
    void run(() => captureAndSaveSnapshot(title), `Saved "${title}".`, 'The session could not be saved. Delete an old one to make room, then try again.');
    setName('');
  };

  return (
    <Section title="Saved sessions" note="A session holds everything in the Terminal: what is running, its files and its text.">
      <form onSubmit={save} className="flex max-w-md gap-2">
        <input type="text" value={name} onChange={(event) => setName(event.target.value)} placeholder="Name for this session" aria-label="Name for this session" className={`${TEXT_FIELD} flex-1`} />
        <button type="submit" disabled={!name.trim() || !canSave || isBusy} className={PRIMARY_BUTTON}>Save session</button>
      </form>
      <p role="status" className="mt-2 min-h-4 text-xs text-accent">
        {message ?? (canSave ? '' : 'You can save a session once the Terminal is ready.')}
      </p>

      {sessions.length === 0 ? (
        <p className="mt-3 rounded-xl border border-dashed border-tide-line p-6 text-center text-xs text-tide-mist">No saved sessions yet.</p>
      ) : (
        <ul className="mt-3 divide-y divide-tide-line rounded-xl border border-tide-line bg-tide-abyss">
          {sessions.map((session) => ({ ...session, title: getTitle(session) })).map(({ id, title, byteLength, timestamp }) => (
            <li key={id} className="flex items-center gap-2 px-3.5 py-2.5">
              <div className="min-w-0 flex-1">
                <div className="truncate text-xs font-bold text-white">{title}</div>
                <div className="text-[11px] text-tide-mist">{new Date(timestamp).toLocaleString()}, {toMegabytes(byteLength)}</div>
              </div>
              {deletingId === id ? (
                <>
                  <button type="button" onClick={() => setDeletingId(null)} className={PLAIN_BUTTON}>Keep it</button>
                  <button
                    type="button"
                    onClick={() => {
                      setDeletingId(null);
                      void run(() => SnapshotStorage.getInstance().deleteSnapshot(id), `Deleted "${title}".`, `"${title}" could not be deleted.`);
                    }}
                    className={DANGER_BUTTON}
                  >
                    Delete
                  </button>
                </>
              ) : (
                <>
                  <button type="button" disabled={isBusy} onClick={() => void run(() => restoreSnapshotById(id), `You are back in "${title}".`, `"${title}" could not be opened.`)} className={PLAIN_BUTTON}>
                    Go back to it
                  </button>
                  <button type="button" disabled={isBusy} aria-label={`Delete ${title}`} title="Delete" onClick={() => setDeletingId(id)} className={PLAIN_BUTTON}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
};
