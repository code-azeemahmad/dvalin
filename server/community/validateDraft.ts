import { countCharacters, MAX_MESSAGE_LENGTH, MAX_NAME_LENGTH } from '../../src/features/community/limits.js';
import type { CommentDraft } from '../../src/features/community/types.js';

export class RequestError extends Error {
  constructor(readonly statusCode: number, message: string) {
    super(message);
  }
}

// Control characters, halves of broken characters, marks that reverse the text around them, and letters that look like nothing
const UNWANTED = /[\p{Cc}\p{Cs}\u202A-\u202E\u2066-\u2069\u115F\u1160\u3164\uFFA0\u2800]/gu;
const VISIBLE = /[\p{L}\p{N}\p{P}\p{S}]/u;

function cleanText(value: unknown, label: string, maxLength: number): string {
  if (typeof value !== 'string') throw new RequestError(400, `Please enter a ${label}.`);
  const lines = value.normalize('NFC').split(/\r\n|\r|\n/);
  const text = lines.map((line) => line.replace(UNWANTED, '').trimEnd()).join('\n').replace(/\n{3,}/g, '\n\n').trim();
  if (!VISIBLE.test(text)) throw new RequestError(400, `Please enter a ${label}.`);
  if (countCharacters(text) > maxLength) throw new RequestError(400, `The ${label} can have at most ${maxLength} characters.`);
  return text;
}

/** Text is stored as written and is safe only because the app never treats it as HTML. */
export function validateDraft(body: unknown): CommentDraft {
  const { name, message } = (typeof body === 'object' && body !== null ? body : {}) as Record<string, unknown>;
  return {
    name: cleanText(typeof name === 'string' ? name.replace(/\s+/g, ' ') : name, 'name', MAX_NAME_LENGTH),
    message: cleanText(message, 'message', MAX_MESSAGE_LENGTH),
  };
}
