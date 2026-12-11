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

export interface SharedGame {
  type: "game";
  title: string;
  platform: string;
  coverUrl: string;
  totalAchievements: number;
  completedAchievements: number;
}

export interface SharedAchievement {
  type: "achievement";
  title: string;
  gameTitle: string;
  iconUrl: string;
  completed: boolean;
  rarity: number | null;
  xp: number;
}

export type MessageAttachment =
  | SharedGame
  | SharedAchievement;

export interface MessageDocument {
  senderId: string;
  text: string;
  createdAt: Timestamp | null;

  editedAt?: Timestamp | null;
  deletedAt?: Timestamp | null;
  replyTo?: string | null;

  reactions?: Record<string, MessageReaction>;

  attachment?: MessageAttachment | null;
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