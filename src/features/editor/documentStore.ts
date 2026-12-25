import { DEFAULT_DOCUMENTS } from './defaultDocuments';

export const DOCUMENTS_KEY = 'webos_documents_v1';
const DEFAULT_TITLE = 'Untitled.txt';

interface StoredDocument {
  id: string;
  title: string;
  content: string;
}

export interface EditorDocument extends StoredDocument {
  /** Built-in documents can be restored but not deleted. */
  isBuiltIn: boolean;
  isEdited: boolean;
}

export interface DeletedDocument extends StoredDocument {
  /** Milliseconds since 1970 */
  deletedAt: number;
}

export interface DocumentsSnapshot {
  documents: readonly EditorDocument[];
  /** Newest first */
  trash: readonly DeletedDocument[];
  /** False when the browser refused to store the last change. */
  isSaved: boolean;
}

export type DocumentStore = ReturnType<typeof createDocumentStore>;

function isStoredDocument(value: unknown): value is StoredDocument {
  if (typeof value !== 'object' || value === null) return false;
  const { id, title, content } = value as Record<string, unknown>;
  return typeof id === 'string' && typeof title === 'string' && typeof content === 'string';
}

function isDeletedDocument(value: unknown): value is DeletedDocument {
  return isStoredDocument(value) && typeof (value as Partial<DeletedDocument>).deletedAt === 'number';
}

function readStored(storage: Pick<Storage, 'getItem'>): { documents: StoredDocument[]; trash: DeletedDocument[] } {
  try {
    const parsed = JSON.parse(storage.getItem(DOCUMENTS_KEY) ?? '{}') as { documents?: unknown; trash?: unknown } | null;
    return {
      documents: Array.isArray(parsed?.documents) ? parsed.documents.filter(isStoredDocument) : [],
      trash: Array.isArray(parsed?.trash) ? parsed.trash.filter(isDeletedDocument) : [],
    };
  } catch {
    return { documents: [], trash: [] }; // Unreadable storage: start with the originals
  }
}

function findFreeTitle(wanted: string, documents: readonly EditorDocument[]): string {
  const taken = new Set(documents.map(({ title }) => title));
  const [, name, extension] = /^(.*?)(\.[^.]*)?$/s.exec(wanted) ?? ['', wanted, ''];
  let title = wanted;
  for (let number = 2; taken.has(title); number += 1) title = `${name} ${number}${extension ?? ''}`;
  return title;
}

/** Keeps the Text Editor's documents in this browser. Every change is stored at once. */
export function createDocumentStore(originals: readonly StoredDocument[], storage: Pick<Storage, 'getItem' | 'setItem'>) {
  const isOriginal = (id: string): boolean => originals.some((original) => original.id === id);

  const load = (): DocumentsSnapshot => {
    const { documents: stored, trash } = readStored(storage);
    const builtIn = originals.map((original) => {
      const edited = stored.find(({ id }) => id === original.id);
      return { ...original, ...edited, isBuiltIn: true, isEdited: edited !== undefined };
    });
    const own = stored.filter(({ id }) => !isOriginal(id)).map((doc) => ({ ...doc, isBuiltIn: false, isEdited: true }));
    return { documents: [...builtIn, ...own], trash, isSaved: true };
  };

  let snapshot = load();
  const listeners = new Set<() => void>();
  const publish = (next: DocumentsSnapshot): void => {
    snapshot = next;
    listeners.forEach((listener) => listener());
  };

  const save = (documents: readonly EditorDocument[], trash = snapshot.trash): void => {
    const stored = documents.filter(({ isEdited }) => isEdited).map(({ id, title, content }) => ({ id, title, content }));
    let isSaved = true;
    try {
      storage.setItem(DOCUMENTS_KEY, JSON.stringify({ documents: stored, trash }));
    } catch {
      isSaved = false; // Full or blocked; the editor tells the user
    }
    publish({ documents, trash, isSaved });
  };

  const replace = (id: string, change: Partial<EditorDocument>): void =>
    save(snapshot.documents.map((doc) => (doc.id === id ? { ...doc, ...change } : doc)));

  const handleStorage = (event: StorageEvent): void => {
    if (event.key === DOCUMENTS_KEY || event.key === null) publish(load());
  };

  return {
    getSnapshot: (): DocumentsSnapshot => snapshot,

    subscribe(listener: () => void): () => void {
      if (listeners.size === 0) {
        window.addEventListener('storage', handleStorage);
        // Another tab may have changed the documents while no editor was open here
        if (snapshot.isSaved) snapshot = load();
      }
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) window.removeEventListener('storage', handleStorage);
      };
    },

    create(title = DEFAULT_TITLE, content = ''): string {
      const id = `doc-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
      const doc = { id, title: findFreeTitle(title, snapshot.documents), content, isBuiltIn: false, isEdited: true };
      save([...snapshot.documents, doc]);
      return id;
    },

    update(id: string, { title, content }: { title?: string; content?: string }): void {
      const newTitle = title?.trim();
      replace(id, { ...(newTitle && { title: newTitle }), ...(content !== undefined && { content }), isEdited: true });
    },

    /** Moves the document to the trash. Returns a function that brings it back to its place. */
    remove(id: string): () => void {
      const index = snapshot.documents.findIndex((doc) => doc.id === id);
      const removed = snapshot.documents[index];
      if (!removed || removed.isBuiltIn) return () => undefined;
      const { title, content } = removed;
      const rest = snapshot.documents.filter((doc) => doc.id !== id);
      save(rest, [{ id, title, content, deletedAt: Date.now() }, ...snapshot.trash]);
      return () => {
        if (snapshot.documents.some((doc) => doc.id === id)) return; // Already restored from the trash
        const { documents, trash } = snapshot;
        save([...documents.slice(0, index), removed, ...documents.slice(index)], trash.filter((doc) => doc.id !== id));
      };
    },

    restoreFromTrash(id: string): void {
      const deleted = snapshot.trash.find((doc) => doc.id === id);
      if (!deleted) return;
      const { documents, trash } = snapshot;
      const restored = { id, title: findFreeTitle(deleted.title, documents), content: deleted.content, isBuiltIn: false, isEdited: true };
      save([...documents, restored], trash.filter((doc) => doc.id !== id));
    },

    emptyTrash(): void {
      save(snapshot.documents, []);
    },

    /** Returns a function that brings the user's version back. */
    restoreOriginal(id: string): () => void {
      const original = originals.find((doc) => doc.id === id);
      const edited = snapshot.documents.find((doc) => doc.id === id);
      if (!original || !edited) return () => undefined;
      replace(id, { ...original, isEdited: false });
      return () => replace(id, edited);
    },
  };
}

let sharedStore: DocumentStore | null = null;

/** All editor windows show the same documents. */
export function getDocumentStore(): DocumentStore {
  sharedStore ??= createDocumentStore(DEFAULT_DOCUMENTS, window.localStorage);
  return sharedStore;
}
