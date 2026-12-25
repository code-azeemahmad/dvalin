import { act } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { FileExplorerApp } from '@/components/applications/FileExplorerApp';
import { TrashApp } from '@/components/applications/TrashApp';
import { useWindowManager, WindowProvider } from '@/features/desktop/WindowContext';
import { getDocumentStore } from '@/features/editor/documentStore';
import { useSettings } from '@/features/settings/useSettings';

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
let manager: ReturnType<typeof useWindowManager>;
let settings: ReturnType<typeof useSettings>;
const store = getDocumentStore();

function Probe() {
  manager = useWindowManager();
  settings = useSettings();
  return null;
}

const file = (name: string): HTMLElement | null => container.querySelector(`[role="option"][aria-label="${name}"]`);
const names = (): (string | null)[] => Array.from(container.querySelectorAll('[role="option"]'), (el) => el.getAttribute('aria-label'));
const button = (label: string): HTMLButtonElement =>
  Array.from(container.querySelectorAll('button')).find((el) => el.getAttribute('aria-label') === label || el.textContent?.trim().startsWith(label))!;
const fire = (target: Element, event: Event): void => act(() => { target.dispatchEvent(event); });
const click = (label: string): void => fire(button(label), new MouseEvent('click', { bubbles: true, detail: 1 }));
const key = (target: Element, name: string): void => fire(target, new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }));
const type = (input: HTMLInputElement, text: string): void =>
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, text);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });

beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => root.render(<WindowProvider><Probe /><FileExplorerApp /><section data-testid="trash"><TrashApp /></section></WindowProvider>));
});

afterEach(() => {
  act(() => {
    store.getSnapshot().documents.forEach(({ id }) => store.remove(id));
    store.emptyTrash();
    settings.resetSettings();
  });
  act(() => root.unmount());
  container.remove();
});

describe('File Explorer', () => {
  it('shows the documents of the Text Editor and opens the one that is chosen', () => {
    expect(names()).toEqual(["Durin's Journal.txt", 'ReadMe.txt']);
    fire(file("Durin's Journal.txt")!, new MouseEvent('dblclick', { bubbles: true }));
    expect(manager.windows.at(-1)).toMatchObject({ appId: 'text-editor', document: { id: 'journal' } });
  });

  it('creates, names, deletes and restores a document', () => {
    click('New document');
    const field = container.querySelector<HTMLInputElement>('input[aria-label="Document name"]')!;
    type(field, 'plans.txt');
    key(field, 'Enter');
    expect(names()).toContain('plans.txt');

    key(file('plans.txt')!, 'Delete');
    expect(names()).not.toContain('plans.txt');
    const trash = container.querySelector('[data-testid="trash"]')!;
    expect(trash.textContent).toContain('plans.txt');

    click('Restore plans.txt');
    expect(names()).toContain('plans.txt');
    expect(trash.textContent).toContain('The Trash is empty');
  });

  it('empties the trash only after a second answer', () => {
    act(() => { store.remove(store.create('old.txt')); });
    click('Empty Trash');
    expect(store.getSnapshot().trash).toHaveLength(1);
    click('Delete for good');
    expect(store.getSnapshot().trash).toHaveLength(0);
  });

  it('never offers to delete the documents that come with the desktop', () => {
    fire(file('ReadMe.txt')!, new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
    const menu = container.querySelector('[role="menu"]')!;
    expect(menu.textContent).toBe('OpenRename');
    key(menu, 'Escape');
    expect(container.querySelector('[role="menu"]')).toBeNull();
  });

  it('sets a picture as the wallpaper, and undoes it', () => {
    const before = settings.settings.wallpaper;
    click('Pictures');
    expect(container.querySelector('img[alt="Winter Mountain"]')).not.toBeNull();
    fire(file('Kame House')!, new MouseEvent('dblclick', { bubbles: true }));
    expect(settings.settings.wallpaper).toBe('/wallpapers/kame-house-dragon.webp');
    click('Undo');
    expect(settings.settings.wallpaper).toBe(before);
  });

  it('puts a disc in the Music Player', () => {
    click('Music');
    fire(file('RED')!, new MouseEvent('dblclick', { bubbles: true }));
    expect(manager.windows.at(-1)).toMatchObject({ appId: 'music', document: { id: 'red' } });
  });

  it('searches every place and says when nothing is found', () => {
    const search = container.querySelector<HTMLInputElement>('input[type="search"]')!;
    type(search, 'dragon');
    expect(names()).toEqual(['Blue Dragon', 'Dragon Tide', 'Dvalin Dragon']);
    type(search, 'zzz');
    expect(container.textContent).toContain('Nothing is called “zzz”');
  });

  it('moves through a list with the arrow keys and sorts by its columns', () => {
    click('Music');
    click('Show as a list');
    key(container.querySelector('[role="listbox"]')!, 'ArrowDown');
    expect(file('BLUE')!.getAttribute('aria-selected')).toBe('true');
    key(file('BLUE')!, 'ArrowDown');
    expect(document.activeElement).toBe(file('GOLD'));
    click('Name');
    expect(names()[0]).toBe('SILVER');
  });
});
