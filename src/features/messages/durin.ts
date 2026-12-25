export const WELCOME_MESSAGES: readonly string[] = [
  'Welcome to Dvalin OS, created and designed by Azeem Ahmad.',
  'I am Durin, your guide. Ask me about any app and I will tell you what it does.',
  "ReadMe.txt on your desktop explains the basics. My journal is there too, if you don't mind the handwriting.",
  'Open the Control Panel to choose a theme. Ember Forge is lovely in the evening.',
  'Double-click the top of a window to fill the whole screen with it.',
  'Everything you write in the Text Editor is saved while you type.',
];

const TIPS: readonly { topic: string; words: RegExp; answer: string }[] = [
  { topic: 'themes', words: /theme|colou?r|wallpaper|background|look/, answer: 'Open the Control Panel and choose Appearance. A theme changes the colours of everything, and any wallpaper goes with it.' },
  { topic: 'windows', words: /window|full ?screen|maximi[sz]e|minimi[sz]e|dock/, answer: 'Double-click the top of a window to fill the screen, and again to go back. Click its dock icon to put it away.' },
  { topic: 'music', words: /music|disc|song|sound|volume|play/, answer: 'Pick a disc in the Music Player and press Play, or the space bar. The volume is in the player and in the Control Panel.' },
  { topic: 'documents', words: /document|file|note|write|text|editor|journal|save/, answer: 'Write in the Text Editor; it saves while you type. The File Explorer shows all your documents.' },
  { topic: 'the Trash', words: /trash|delet|restore|undo|lost/, answer: 'A deleted document waits in the Trash. Press Restore to get it back, any time before you empty the Trash.' },
  { topic: 'the Browser', words: /browser|website|internet|search|year/, answer: 'Type a site or a question in the Browser. Turn the year dial to see sites as they looked long ago.' },
  { topic: 'the Calculator', words: /calculat|sum|number|math/, answer: 'The Calculator works with your keyboard too. Open its history and click a result to use it again.' },
  { topic: 'the Terminal', words: /terminal|command|session/, answer: 'Type commands in the Terminal, for example ls or date. Saved sessions in the Control Panel keep it as you left it.' },
];

const TOPICS = TIPS.map(({ topic }) => topic);

/** Durin knows a tip for every app, and says so when a message is about something else. */
export function getReply(message: string): string {
  const text = message.toLowerCase();
  const tip = TIPS.find(({ words }) => words.test(text));
  if (tip) return tip.answer;
  if (/^\s*(hi|hello|hey|salam)\b/.test(text)) return 'Hello! What would you like to know?';
  if (/thank/.test(text)) return 'You are welcome!';
  return `I only know my way around Dvalin OS. Ask me about ${TOPICS.slice(0, -1).join(', ')} or ${TOPICS[TOPICS.length - 1]}.`;
}
