import type { Timestamp } from "firebase/firestore";
import type { MessageAttachment } from "./messenger";

export type ForumCategory =
  | "general"
  | "games"
  | "achievements"
  | "guides"
  | "looking-for-players"
  | "suggestions";

export interface ForumCategoryDefinition {
  id: ForumCategory;
  name: string;
  description: string;
}

export interface ForumTopicDocument {
  attachment?: MessageAttachment | null;
  authorId: string;
  category: ForumCategory;
  title: string;
  content: string;

  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;

  edited: boolean;
  deleted: boolean;
}

export interface ForumTopic extends ForumTopicDocument {
  id: string;
}

export interface ForumReplyDocument {
  attachment?: MessageAttachment | null;
  authorId: string;
  content: string;
  replyTo: string | null;

  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;

  edited: boolean;
  deleted: boolean;
}

export interface ForumReply extends ForumReplyDocument {
  id: string;
}

export interface CreateForumTopicInput {
  attachment?: MessageAttachment | null;
  category: ForumCategory;
  title: string;
  content: string;
}

export interface UpdateForumTopicInput {
  attachment?: MessageAttachment | null;
  category: ForumCategory;
  title: string;
  content: string;
}

export type ForumSort =
  | "newest"
  | "oldest";
