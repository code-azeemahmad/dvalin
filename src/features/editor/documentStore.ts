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

export interface DocumentsSnapshot {
  documents: readonly EditorDocument[];
  /** False when the browser refused to store the last change. */
  isSaved: boolean;
}

export type DocumentStore = ReturnType<typeof createDocumentStore>;

function isStoredDocument(value: unknown): value is StoredDocument {
  if (typeof value !== 'object' || value === null) return false;
  const { id, title, content } = value as Record<string, unknown>;
  return typeof id === 'string' && typeof title === 'string' && typeof content === 'string';
}

function readStored(storage: Pick<Storage, 'getItem'>): StoredDocument[] {
  try {
    const parsed = JSON.parse(storage.getItem(DOCUMENTS_KEY) ?? '{}') as { documents?: unknown } | null;
    return Array.isArray(parsed?.documents) ? parsed.documents.filter(isStoredDocument) : [];
  } catch {
    return []; // Unreadable storage: start with the originals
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
    const stored = readStored(storage);
    const builtIn = originals.map((original) => {
      const edited = stored.find(({ id }) => id === original.id);
      return { ...original, ...edited, isBuiltIn: true, isEdited: edited !== undefined };
    });
    const own = stored.filter(({ id }) => !isOriginal(id)).map((doc) => ({ ...doc, isBuiltIn: false, isEdited: true }));
    return { documents: [...builtIn, ...own], isSaved: true };
  };

  let snapshot = load();
  const listeners = new Set<() => void>();
  const publish = (next: DocumentsSnapshot): void => {
    snapshot = next;
    listeners.forEach((listener) => listener());
  };

  const save = (documents: readonly EditorDocument[]): void => {
    const stored = documents.filter(({ isEdited }) => isEdited).map(({ id, title, content }) => ({ id, title, content }));
    let isSaved = true;
    try {
      storage.setItem(DOCUMENTS_KEY, JSON.stringify({ documents: stored }));
    } catch {
      isSaved = false; // Full or blocked; the editor tells the user
    }
    publish({ documents, isSaved });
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

    /** Returns a function that brings the document back. */
    remove(id: string): () => void {
      const index = snapshot.documents.findIndex((doc) => doc.id === id);
      const removed = snapshot.documents[index];
      if (!removed || removed.isBuiltIn) return () => undefined;
      save(snapshot.documents.filter((doc) => doc.id !== id));
      return () => save([...snapshot.documents.slice(0, index), removed, ...snapshot.documents.slice(index)]);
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
