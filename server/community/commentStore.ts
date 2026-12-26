import type { CommentDraft, VisitorComment } from '../../src/features/community/types.js';

export interface CommentStore {
  /** Newest first. The owner's own comment is included however old it is. */
  list: (ownerHash: string) => Promise<VisitorComment[]>;
  /** Creates the owner's only comment or changes it. Null when the site owner has hidden it. */
  save: (ownerHash: string, draft: CommentDraft) => Promise<VisitorComment | null>;
  /** Removes the comment, or only its text when the site owner has hidden it. */
  remove: (ownerHash: string) => Promise<void>;
  /** Counts one write. False when this address has used up its writes for the last hour. */
  allowWrite: (addressHash: string) => Promise<boolean>;
}

export const WRITES_PER_HOUR = 10;
export const LISTED_COMMENTS = 200;
