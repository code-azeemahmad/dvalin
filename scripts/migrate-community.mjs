// Creates the guestbook's tables. Safe to run again.
// Usage: vercel env run -- node scripts/migrate-community.mjs
import { neon } from '@neondatabase/serverless';

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error('DATABASE_URL is not set. Run: vercel env run -- node scripts/migrate-community.mjs');
  process.exit(1);
}

const sql = neon(databaseUrl);
await sql.transaction([
  sql`CREATE TABLE IF NOT EXISTS community_comments (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_hash text NOT NULL UNIQUE,
    name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 40),
    message text NOT NULL CHECK (char_length(message) BETWEEN 1 AND 500),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    is_hidden boolean NOT NULL DEFAULT false
  )`,
  sql`CREATE INDEX IF NOT EXISTS community_comments_newest ON community_comments (created_at DESC) WHERE NOT is_hidden`,
  sql`CREATE TABLE IF NOT EXISTS community_posts (
    address_hash text NOT NULL,
    posted_at timestamptz NOT NULL DEFAULT now()
  )`,
  sql`CREATE INDEX IF NOT EXISTS community_posts_by_address ON community_posts (address_hash, posted_at)`,
  sql`CREATE INDEX IF NOT EXISTS community_posts_by_time ON community_posts (posted_at)`,
]);
console.log('The guestbook tables are ready.');
