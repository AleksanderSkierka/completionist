import type { Timestamp } from "firebase/firestore";

export interface FeedAchievement {
  id: string;
  name: string;
  description: string;
  iconUrl: string;
  rarity: number | null;
  xp: number;
  completedAt: string;
  hidden: boolean;
}

export interface FeedGame {
  id: string;
  title: string;
  coverUrl: string;
  platform: string;
  steamAppId: number | null;
  achievements: FeedAchievement[];
  achievementCount: number;
  earnedXP: number;
}

export interface DailyActivityInput {
  authorId: string;
  date: string;
  achievementCount: number;
  earnedXP: number;
  games: FeedGame[];
}

export interface DailyActivityPost
  extends DailyActivityInput {
  id: string;
  instanceId?: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export type ActivityFeedFilter =
  | "friends"
  | "everyone"
  | "mine";

export type ActivityReaction =
  | "like"
  | "fire"
  | "trophy"
  | "heart";

export interface ActivityReactionDocument {
  userId: string;
  type: ActivityReaction;
  updatedAt: Timestamp | null;
}

export type ActivityReactionCounts = Record<
  ActivityReaction,
  number
>;

export interface ActivityReactionSummary {
  counts: ActivityReactionCounts;
  total: number;
  ownReaction: ActivityReaction | null;
}