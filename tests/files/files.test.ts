import { describe, expect, it } from 'vitest';
import type { EditorDocument } from '@/features/editor/documentStore';
import { describeSize, getFiles, selectFiles } from '@/features/files/files';

const doc = (title: string, content = ''): EditorDocument => ({ id: title, title, content, isBuiltIn: false, isEdited: true });
const files = getFiles([doc('b 10.txt', 'x'.repeat(2048)), doc('b 2.txt', 'é'), doc('Kame notes.txt')]);
const names = (...args: Parameters<typeof selectFiles> extends [unknown, ...infer Rest] ? Rest : never): string[] => selectFiles(files, ...args).map(({ name }) => name);

describe('files', () => {
  it('shows one place at a time, sorted the way people count', () => {
    expect(names('Documents', '', { key: 'name', isDescending: false })).toEqual(['b 2.txt', 'b 10.txt', 'Kame notes.txt']);
    expect(names('Documents', ' ', { key: 'size', isDescending: true })).toEqual(['b 10.txt', 'b 2.txt', 'Kame notes.txt']);
    expect(names('Music', '', { key: 'name', isDescending: false })).toEqual(['BLUE', 'GOLD', 'GREEN', 'PURPLE', 'RED', 'SILVER']);
    expect(names('Pictures', '', { key: 'kind', isDescending: false })).toHaveLength(13);
  });

  it('searches every place', () => {
    expect(names('Music', 'kame', { key: 'kind', isDescending: false })).toEqual(['Kame notes.txt', 'Kame House']);
    expect(names('Music', 'nothing like this', { key: 'name', isDescending: false })).toEqual([]);
  });

  it('gives every file its own id and its real size', () => {
    expect(new Set(files.map(({ id }) => id)).size).toBe(files.length);
    const size = (name: string): string => describeSize(files.find((file) => file.name === name)!);
    expect(size('b 10.txt')).toBe('2.0 KB');
    expect(size('b 2.txt')).toBe('2 bytes');
    expect(size('Makima')).toBe('86 KB');
    expect(size('GREEN')).toBe('15 seconds');
  });
});
