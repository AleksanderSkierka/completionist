import type { Timestamp } from "firebase/firestore";

import type {
  Platform,
  TrackerStatus,
} from "./index";

import type {
  ScoreRankId,
} from "./score";

import type {
  PrivacySettings,
} from "./settings";

import type {
  FriendIdentity,
} from "./friends";

/* =========================================
   SOCIAL PRIVACY
   ========================================= */

export type SocialSection = Exclude<
  keyof PrivacySettings,
  "allowFriendRequests"
>;

/* =========================================
   SOCIAL STATISTICS
   ========================================= */

export interface SocialStatistics {
  schemaVersion: 1;

  totalXP: number;
  level: number;
  rankId: ScoreRankId;

  totalGames: number;
  completedGames: number;

  totalAchievements: number;
  completedAchievements: number;

  unlockedBadges: number;
  unlockedBadgeIds: string[];

  updatedAt: Timestamp | null;
}

/* =========================================
   SOCIAL LIBRARY
   ========================================= */

export interface SocialGame {
  id: string;
  title: string;
  platform: Platform;
  coverUrl: string;

  trackerStatus: TrackerStatus;

  steamAppId: number | null;

  updatedAt: Timestamp | null;
}

export type SocialGameDocument =
  Omit<SocialGame, "id">;

/* =========================================
   GAME ACHIEVEMENT PROGRESS
   ========================================= */

export interface SocialGameProgress {
  totalAchievements: number;
  completedAchievements: number;
  totalXP: number;

  updatedAt: Timestamp | null;
}

/* =========================================
   SOCIAL ACHIEVEMENTS
   ========================================= */

export interface SocialAchievement {
  id: string;
  name: string;
  description: string;
  iconUrl: string;

  completed: boolean;
  completedAt: string | null;

  hidden: boolean;
  rarity: number | null;
  dlc: string;

  updatedAt: Timestamp | null;
}

export type SocialAchievementDocument =
  Omit<SocialAchievement, "id">;

/* =========================================
   SOCIAL ACTIVITY
   ========================================= */

export interface SocialActivityDay {
  date: string;
  count: number;
  updatedAt: Timestamp | null;
}

export type SocialActivityDayDocument =
  Omit<SocialActivityDay, "date">;

/* =========================================
   FRIEND RANKING
   ========================================= */

export type RankingMetric =
  | "totalXP"
  | "completedGames"
  | "completedAchievements"
  | "unlockedBadges";

export interface RankingEntry {
  identity: FriendIdentity;
  statistics: SocialStatistics;
  isCurrentUser: boolean;
}
