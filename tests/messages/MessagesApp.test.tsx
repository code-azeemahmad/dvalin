import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MessagesApp } from '@/components/applications/MessagesApp';
import { RetroDock } from '@/components/retro/RetroDock';
import { WindowProvider } from '@/features/desktop/WindowContext';
import { CONVERSATIONS } from '@/features/messages/conversations';
import { createMessageStore, getMessageStore, type MessageStore } from '@/features/messages/messageStore';

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
let store: MessageStore;

const buttons = (): HTMLButtonElement[] => Array.from(container.querySelectorAll('button'));
const click = (label: string): void =>
  act(() => buttons().find((el) => el.getAttribute('aria-label') === label || el.textContent?.includes(label))!.click());
const type = (text: string): void =>
  act(() => {
    const input = container.querySelector('input')!;
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, text);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
const rows = (): number => container.querySelectorAll('ul button').length;
const status = (): string | null | undefined => container.querySelector('[role="status"]')?.textContent;
const log = (): string => container.querySelector('[role="log"]')?.textContent ?? '';
const render = (isShown = true): void => act(() => root.render(<MessagesApp store={store} isShown={isShown} />));

beforeEach(() => {
  vi.useFakeTimers();
  store = createMessageStore(CONVERSATIONS, { getItem: () => null, setItem: () => undefined });
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.useRealTimers();
});

describe('Messages', () => {
  it('lists the conversations and searches names and messages', () => {
    render();
    expect(rows()).toBe(6);
    expect(status()).toBe('6 conversations, 2 unread');
    type('LIGHTHOUSE');
    expect(rows()).toBe(1);
    expect(container.querySelector('ul')?.textContent).toContain('Runa');
    type('zebra');
    expect(status()).toBe('0 found');
    expect(container.textContent).toContain('Nothing found for “zebra”');
  });

  it('opens a conversation, marks it read, and goes back to it in the list', () => {
    render();
    click('Noor');
    expect(log()).toContain('She loves lemon');
    expect(document.activeElement).toBe(container.querySelector('input[aria-label="Message"]'));
    click('Back to conversations');
    expect(status()).toBe('6 conversations, 1 unread');
    expect(document.activeElement?.textContent).toContain('Noor');
  });

  it('goes back with Escape', () => {
    render();
    click('Pip');
    act(() => { container.querySelector('input')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); });
    expect(rows()).toBe(6);
  });

  it('sends a suggestion, shows typing, then the answers and new suggestions', () => {
    render();
    click('Noor');
    click('Lemon. It is her day.');
    expect(log()).toContain('Noor is typing');
    expect(log()).toContain('Read ');
    expect(container.querySelector('[role="group"]')).toBeNull();
    act(() => { vi.runAllTimers(); });
    expect(log()).toContain('Lemon it is');
    expect(log()).not.toContain('is typing');
    expect(container.querySelector('[role="group"]')?.textContent).toContain('I can pick up the cake');
    expect(store.getSnapshot().chats.find(({ id }) => id === 'noor')?.isUnread).toBe(false);
  });

  it('sends a written message as plain text', () => {
    render();
    click('Halvard');
    expect(container.querySelector<HTMLButtonElement>('[aria-label="Send"]')!.disabled).toBe(true);
    type('<b>hello</b>');
    act(() => { container.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); });
    expect(log()).toContain('<b>hello</b>');
    expect(container.querySelector('b')).toBeNull();
    expect(container.querySelector('input')!.value).toBe('');
  });

  it.each([
    ['in the list', () => click('Back to conversations')],
    ['with the window minimized', () => render(false)],
  ])('an answer that arrives %s is unread', (_, leave) => {
    render();
    click('Pip');
    click('Hum');
    leave();
    act(() => { vi.runAllTimers(); });
    expect(store.getSnapshot().chats[0]).toMatchObject({ id: 'pip', isUnread: true });
  });

  it('says when messages cannot be saved', () => {
    store = createMessageStore(CONVERSATIONS, { getItem: () => null, setItem: () => { throw new Error('full'); } });
    render();
    expect(container.querySelector('[role="alert"]')?.textContent).toContain('cannot be saved');
  });

  it("the dock's badge counts unread conversations until all are read", () => {
    act(() => root.render(<WindowProvider><RetroDock /></WindowProvider>));
    const badge = () => container.querySelector('#dock-unread')?.textContent;
    expect(badge()).toBe('2 unread');
    act(() => getMessageStore().markRead('durin'));
    expect(badge()).toBe('1 unread');
    act(() => getMessageStore().markRead('noor'));
    expect(badge()).toBeUndefined();
  });
});
