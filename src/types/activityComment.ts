import type { Timestamp } from "firebase/firestore";

export interface ActivityCommentDocument {
  userId: string;
  text: string;
  replyTo: string | null;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
  edited: boolean;
}

export interface ActivityComment
  extends ActivityCommentDocument {
  id: string;
}

export interface CommentAuthor {
  userId: string;
  displayName: string;
  avatar: string;
}