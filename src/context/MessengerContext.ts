import { createContext } from "react";
import type { Timestamp } from "firebase/firestore";

export interface ConversationSummary {
  unreadCount: number;
  lastMessage: string;
  lastMessageAt: number;
  lastSenderId: string;
  otherLastReadAt: Timestamp | null;
}

export interface MessengerContextType {
  unreadCount: number;

  conversations: Record<
    string,
    ConversationSummary
  >;

  mutedConversationIds: string[];

  isMuted: (
    conversationId: string
  ) => boolean;

  toggleMuted: (
    conversationId: string
  ) => Promise<void>;

  markAsRead: (
    conversationId: string,
    timestamp: Timestamp
  ) => Promise<void>;
}

export const MessengerContext =
  createContext<MessengerContextType | null>(null);