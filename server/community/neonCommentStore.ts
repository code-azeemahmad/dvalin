import { neon } from '@neondatabase/serverless';
import type { VisitorComment } from '../../src/features/community/types.js';
import { CommentStore, LISTED_COMMENTS, WRITES_PER_HOUR } from './commentStore.js';

const QUERY_TIMEOUT_MS = 8_000;

interface CommentRow {
  id: string;
  name: string;
  message: string;
  created_at: Date | string;
  updated_at: Date | string;
  is_mine: boolean;
}

const toComment = (row: CommentRow): VisitorComment => ({
  id: row.id,
  name: row.name,
  message: row.message,
  createdAt: new Date(row.created_at).toISOString(),
  updatedAt: new Date(row.updated_at).toISOString(),
  isMine: row.is_mine,
});

/** Tables: scripts/migrate-community.mjs. Values in the templates are sent as query parameters. */
export function createNeonCommentStore(databaseUrl: string): CommentStore {
  // A timeout signal works once, so every query gets its own
  const connect = () => neon(databaseUrl, { fetchOptions: { signal: AbortSignal.timeout(QUERY_TIMEOUT_MS) } });

  return {
    async list(ownerHash) {
      const sql = connect();
      const rows = await sql`
        SELECT id, name, message, created_at, updated_at, owner_hash = ${ownerHash} AS is_mine
        FROM community_comments
        WHERE NOT is_hidden AND (
          owner_hash = ${ownerHash}
          OR id IN (SELECT id FROM community_comments WHERE NOT is_hidden ORDER BY created_at DESC LIMIT ${LISTED_COMMENTS})
        )
        ORDER BY created_at DESC`;
      return (rows as CommentRow[]).map(toComment);
    },

    async save(ownerHash, { name, message }) {
      const sql = connect();
      const rows = await sql`
        INSERT INTO community_comments AS saved (owner_hash, name, message)
        VALUES (${ownerHash}, ${name}, ${message})
        ON CONFLICT (owner_hash) DO UPDATE
          SET name = EXCLUDED.name, message = EXCLUDED.message, updated_at = now()
          WHERE NOT saved.is_hidden
        RETURNING id, name, message, created_at, updated_at, true AS is_mine`;
      const [row] = rows as CommentRow[];
      return row ? toComment(row) : null;
    },

    async remove(ownerHash) {
      const sql = connect();
      // Of a hidden comment only the text goes. The row stays, or its writer could post again
      await sql.transaction([
        sql`UPDATE community_comments SET name = '-', message = '-' WHERE owner_hash = ${ownerHash} AND is_hidden`,
        sql`DELETE FROM community_comments WHERE owner_hash = ${ownerHash} AND NOT is_hidden`,
      ]);
    },

    async allowWrite(addressHash) {
      const sql = connect();
      await sql`DELETE FROM community_posts WHERE posted_at < now() - interval '1 day'`;
      // The lock makes writes from one address wait for each other, or many at once would all be counted as the first
      const [, rows] = await sql.transaction([
        sql`SELECT 1 FROM (SELECT pg_advisory_xact_lock(hashtextextended(${addressHash}, 0))) AS locked`,
        sql`
          INSERT INTO community_posts (address_hash)
          SELECT ${addressHash}
          WHERE (
            SELECT count(*) FROM community_posts
            WHERE address_hash = ${addressHash} AND posted_at > now() - interval '1 hour'
          ) < ${WRITES_PER_HOUR}
          RETURNING 1 AS allowed`,
      ]);
      return rows.length > 0;
    },
  };
}
