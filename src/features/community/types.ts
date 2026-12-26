export interface CommentDraft {
  name: string;
  message: string;
}

export interface VisitorComment extends CommentDraft {
  id: string;
  /** ISO 8601 */
  createdAt: string;
  updatedAt: string;
  /** Written in this browser, so it can be edited here. */
  isMine: boolean;
}
