import type { CommentDraft, VisitorComment } from './types';

const COMMENTS_URL = '/api/comments';
const TIMEOUT_MS = 12_000;

/** The message is meant for the user. */
export class CommunityError extends Error {}

function isComment(value: unknown): value is VisitorComment {
  if (typeof value !== 'object' || value === null) return false;
  const { id, name, message, createdAt, updatedAt, isMine } = value as Record<string, unknown>;
  return (
    [id, name, message, createdAt, updatedAt].every((text) => typeof text === 'string') &&
    !Number.isNaN(Date.parse(createdAt as string)) &&
    typeof isMine === 'boolean'
  );
}

/** A host without a server may answer with a web page, so nothing in the answer is taken for granted. */
async function request(method: 'GET' | 'PUT' | 'DELETE', failure: string, draft?: CommentDraft): Promise<Record<string, unknown>> {
  let response: Response;
  let answer: { success?: unknown; data?: unknown; error?: unknown } | null;
  try {
    response = await fetch(COMMENTS_URL, {
      method,
      signal: AbortSignal.timeout(TIMEOUT_MS),
      ...(draft && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(draft) }),
    });
    answer = (await response.json()) as typeof answer;
  } catch {
    throw new CommunityError(failure);
  }
  if (response.ok && answer?.success === true && typeof answer.data === 'object' && answer.data !== null) return answer.data as Record<string, unknown>;
  // The server explains what the user can change; its other errors say nothing useful
  const isUserError = response.status >= 400 && response.status < 500 && typeof answer?.error === 'string';
  throw new CommunityError(isUserError ? (answer?.error as string) : failure);
}

export async function loadComments(): Promise<VisitorComment[]> {
  const failure = 'Comments from other visitors cannot be loaded right now.';
  const { comments } = await request('GET', failure);
  if (!Array.isArray(comments)) throw new CommunityError(failure);
  return comments.filter(isComment);
}

export async function saveComment(draft: CommentDraft): Promise<VisitorComment> {
  const failure = 'Your comment could not be posted. Your text is still here; please try again.';
  const { comment } = await request('PUT', failure, draft);
  if (!isComment(comment)) throw new CommunityError(failure);
  return comment;
}

export async function deleteComment(): Promise<void> {
  await request('DELETE', 'Your comment could not be deleted. Please try again.');
}
