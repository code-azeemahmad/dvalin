import { beforeEach, describe, it, expect, vi } from 'vitest';
import { createDocumentStore, DOCUMENTS_KEY } from '@/features/editor/documentStore';

const originals = [{ id: 'readme', title: 'ReadMe.txt', content: 'original' }];
const open = () => createDocumentStore(originals, window.localStorage);
beforeEach(() => window.localStorage.clear());

describe('document store', () => {
  it('keeps new and changed documents for the next visit', () => {
    const store = open();
    const id = store.create('notes.txt', 'hello');
    store.update('readme', { content: 'changed' });
    store.update(id, { content: 'hello again' });
    expect(open().getSnapshot().documents).toEqual([
      { id: 'readme', title: 'ReadMe.txt', content: 'changed', isBuiltIn: true, isEdited: true },
      { id, title: 'notes.txt', content: 'hello again', isBuiltIn: false, isEdited: true },
    ]);
  });

  it('does not store built-in documents that were not changed, so later versions reach the user', () => {
    open().create('a.txt');
    const next = createDocumentStore([{ ...originals[0], content: 'new version' }], window.localStorage);
    expect(next.getSnapshot().documents[0]).toMatchObject({ content: 'new version', isEdited: false });
  });

  it('gives every new document a free name', () => {
    const store = open();
    store.create();
    store.create();
    store.create('ReadMe.txt');
    expect(store.getSnapshot().documents.map((d) => d.title)).toEqual(['ReadMe.txt', 'Untitled.txt', 'Untitled 2.txt', 'ReadMe 2.txt']);
  });

  it('restores a deleted document in its place, and a built-in one to its original text', () => {
    const store = open();
    const first = store.create('1.txt', 'one');
    store.create('2.txt', 'two');
    const undo = store.remove(first);
    expect(store.getSnapshot().documents.map((d) => d.title)).toEqual(['ReadMe.txt', '2.txt']);
    undo();
    expect(store.getSnapshot().documents.map((d) => d.title)).toEqual(['ReadMe.txt', '1.txt', '2.txt']);
    store.update('readme', { content: 'changed' });
    store.restoreOriginal('readme')();
    expect(store.getSnapshot().documents[0].content).toBe('changed');
    store.restoreOriginal('readme');
    expect(store.getSnapshot().documents[0]).toMatchObject({ content: 'original', isEdited: false });
  });

  it('keeps deleted documents in the trash until it is emptied', () => {
    const store = open();
    const first = store.create('1.txt', 'one');
    const second = store.create('2.txt', 'two');
    store.remove(first);
    store.remove(second);
    expect(open().getSnapshot().trash.map((d) => [d.title, d.content])).toEqual([['2.txt', 'two'], ['1.txt', 'one']]);
    store.create('1.txt', 'newer');
    store.restoreFromTrash(first);
    expect(store.getSnapshot().documents.at(-1)).toMatchObject({ id: first, title: '1 2.txt', content: 'one' });
    store.emptyTrash();
    expect(open().getSnapshot().trash).toEqual([]);
    expect(open().getSnapshot().documents).toHaveLength(3);
  });

  it('takes a document out of the trash once, however it comes back', () => {
    const store = open();
    const undo = store.remove(store.create('1.txt', 'one'));
    undo();
    expect(store.getSnapshot().trash).toEqual([]);
    const id = store.getSnapshot().documents[1].id;
    const undoAgain = store.remove(id);
    store.restoreFromTrash(id);
    undoAgain();
    expect(store.getSnapshot().documents).toHaveLength(2);
    store.restoreFromTrash('unknown');
    expect(store.getSnapshot().documents).toHaveLength(2);
  });

  it('never deletes a built-in document and ignores an empty name', () => {
    const store = open();
    store.remove('readme');
    store.update('readme', { title: '   ' });
    expect(store.getSnapshot().documents[0].title).toBe('ReadMe.txt');
  });

  it('says so when the browser refuses to store the text, and keeps it on screen', () => {
    const storage = { getItem: () => null, setItem: vi.fn(() => { throw new DOMException('full', 'QuotaExceededError'); }) };
    const store = createDocumentStore(originals, storage);
    store.update('readme', { content: 'long' });
    expect(store.getSnapshot()).toMatchObject({ isSaved: false });
    expect(store.getSnapshot().documents[0].content).toBe('long');
  });

  it.each(['{broken', '[]', '{"documents":[{"id":5}]}', 'null'])('starts with the originals when storage holds %s', (stored) => {
    window.localStorage.setItem(DOCUMENTS_KEY, stored);
    expect(open().getSnapshot().documents.map((d) => d.content)).toEqual(['original']);
  });

  it('follows changes made in another tab', () => {
    const store = open();
    const listener = vi.fn();
    store.subscribe(listener);
    open().create('other.txt');
    window.dispatchEvent(new StorageEvent('storage', { key: DOCUMENTS_KEY }));
    expect(listener).toHaveBeenCalled();
    expect(store.getSnapshot().documents.at(-1)?.title).toBe('other.txt');
  });

  it('catches up when an editor is opened again after another tab made changes', () => {
    const store = open();
    open().create('other.txt');
    store.subscribe(() => undefined);
    expect(store.getSnapshot().documents.at(-1)?.title).toBe('other.txt');
  });
});
