import { createCommentsHandler, RequestHandler } from './commentsHandler.js';
import { createNeonCommentStore } from './neonCommentStore.js';

let handler: RequestHandler | null = null;

/** Reads its settings on the first request, so a copy of the site without a database still starts. */
export const handleComments: RequestHandler = async (request) => {
  const { DATABASE_URL: databaseUrl, COMMUNITY_HASH_KEY: hashKey } = process.env;
  if (!databaseUrl || !hashKey) {
    return Response.json({ success: false, data: null, error: 'This copy of the site has no guestbook.' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
  handler ??= createCommentsHandler({ store: createNeonCommentStore(databaseUrl), hashKey });
  return handler(request);
};
