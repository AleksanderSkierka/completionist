import type { Timestamp } from "firebase/firestore";

export const MESSAGE_REACTIONS = [
  "👍",
  "❤️",
  "😂",
  "😮",
  "😢",
  "🔥",
] as const;

export type MessageReaction =
  typeof MESSAGE_REACTIONS[number];

export interface MessageDocument {
  senderId: string;
  text: string;
  createdAt: Timestamp | null;

  editedAt?: Timestamp | null;
  deletedAt?: Timestamp | null;
  replyTo?: string | null;

  reactions?: Record<string, MessageReaction>;
}

export interface ChatMessage
  extends MessageDocument {
  id: string;
  pending: boolean;
}

export interface ConversationContact {
  conversationId: string;
  userId: string;
  displayName: string;
  avatar: string;
  friendCode: string;
}