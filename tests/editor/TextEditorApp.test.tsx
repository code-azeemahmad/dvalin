import { act } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
let container: HTMLDivElement;
let root: Root;

const button = (name: string) =>
  Array.from(container.querySelectorAll('button')).find((el) => (el.getAttribute('aria-label') ?? el.textContent)?.trim() === name)!;
const click = (name: string) => act(() => button(name).click());
const createDocument = () =>
  act(async () => {
    button('New document').click();
    await new Promise((resolve) => setTimeout(resolve, 5)); // the text takes the focus
  });
const text = () => container.querySelector<HTMLTextAreaElement>('textarea')!;
const field = (label: string) => container.querySelector<HTMLInputElement>(`input[aria-label="${label}"]`)!;
const type = (target: HTMLInputElement | HTMLTextAreaElement, value: string) =>
  act(() => {
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(target), 'value')!.set!.call(target, value);
    target.dispatchEvent(new Event('input', { bubbles: true }));
  });
const press = (target: Element, key: string, options: KeyboardEventInit = {}) => {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...options });
  act(() => void target.dispatchEvent(event));
  return event;
};
/** A fresh module copy stands for a new visit to the page. */
const visit = async () => {
  vi.resetModules();
  const { TextEditorApp } = await import('@/components/applications/TextEditorApp');
  if (root) act(() => root.unmount());
  root = createRoot(container);
  await act(async () => root.render(<TextEditorApp />));
};

beforeEach(async () => {
  window.localStorage.clear();
  container = document.body.appendChild(document.createElement('div'));
  await visit();
});
afterEach(() => container.remove());

describe('TextEditorApp', () => {
  it('keeps what was typed for the next visit', async () => {
    await createDocument();
    type(text(), 'remember me');
    await visit();
    click('Untitled.txt');
    expect(text().value).toBe('remember me');
    expect(container.textContent).toContain('Saved in this browser');
  });

  it('renames a document, and brings a deleted one back', async () => {
    await createDocument();
    click('Rename Untitled.txt');
    type(field('Document name'), 'plan.md');
    press(field('Document name'), 'Enter');
    expect(button('plan.md')).toBeDefined();
    type(text(), 'keep');
    click('Delete plan.md');
    expect(button('plan.md')).toBeUndefined();
    click('Undo');
    expect(text().value).toBe('keep');
  });

  it('finds, steps through and replaces text', async () => {
    await createDocument();
    type(text(), 'one two one\nOne');
    press(text(), 'f', { ctrlKey: true });
    type(field('Find'), 'one');
    expect(container.textContent).toContain('1 of 3');
    press(field('Find'), 'Enter');
    expect(container.textContent).toContain('2 of 3');
    type(field('Replace with'), '1');
    click('Replace');
    expect(text().value).toBe('one two 1\nOne');
    click('Match case');
    click('Replace all');
    expect(text().value).toBe('1 two 1\nOne');
    press(field('Find'), 'Escape');
    expect(field('Find')).toBeNull();
  });

  it('indents with Tab, but lets Tab leave the text after Escape', async () => {
    await createDocument();
    expect(press(text(), 'Tab').defaultPrevented).toBe(true);
    expect(text().value).toBe('  ');
    press(text(), 'Escape');
    expect(press(text(), 'Tab').defaultPrevented).toBe(false);
  });

  it('opens text files from the computer and refuses others', async () => {
    const pick = async (file: File) => {
      const input = container.querySelector<HTMLInputElement>('input[type="file"]')!;
      Object.defineProperty(input, 'files', { value: [file], configurable: true });
      await act(async () => {
        input.dispatchEvent(new Event('change', { bubbles: true }));
        await new Promise((resolve) => setTimeout(resolve, 20));
      });
    };
    const make = (content: string, name: string) => Object.assign(new File([content], name), { text: async () => content });
    await pick(make('a\r\nb', 'dos.txt'));
    expect(text().value).toBe('a\nb');
    await pick(make('\0\0', 'image.bin'));
    expect(container.textContent).toContain('image.bin is not a text file');
    await pick(make('x'.repeat(1024 * 1024 + 1), 'huge.log'));
    expect(container.textContent).toContain('huge.log is larger than 1 MB');
    expect(text().value).toBe('a\nb');
  });

  it('remembers how the text is shown', async () => {
    click('Switch to paper');
    click('Larger text');
    await visit();
    expect(button('Switch to night')).toBeDefined();
    expect(container.querySelector<HTMLElement>('.editor-surface')!.style.fontSize).toBe('15px');
  });
});
