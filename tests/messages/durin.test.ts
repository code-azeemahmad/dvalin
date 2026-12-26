import { describe, expect, it } from 'vitest';
import { getReply } from '@/features/messages/durin';

describe("Durin's replies", () => {
  it.each([
    ['How do I change the WALLPAPER?', 'Control Panel'],
    ['i deleted my notes', 'Text Editor'],
    ['where is the trash', 'Restore'],
    ['make it fullscreen', 'Double-click'],
    ['hello', 'Hello'],
    ['thanks', 'welcome'],
  ])('%s', (message, expected) => expect(getReply(message)).toContain(expected));

  it('says what it knows when the message is about something else', () => {
    expect(getReply('What is the capital of France?')).toContain('Ask me about wallpapers, windows');
  });
});
