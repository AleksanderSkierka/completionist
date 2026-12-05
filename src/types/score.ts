
export type ScoreRarity =
  | "common"
  | "uncommon"
  | "rare"
  | "very_rare"
  | "legendary"
  | "unknown";

export type ScoreBonusType =
  | "base_game"
  | "dlc"
  | "full_game"
  | "roadmap";

export type ScoreRankId =
  | "rookie"
  | "explorer"
  | "collector"
  | "achievement_hunter"
  | "elite_hunter"
  | "completion_master"
  | "grandmaster"
  | "completionist_legend";

export interface ScoreRank {
  id: ScoreRankId;
  name: string;
  minLevel: number;
  color: string;
  icon: string;
}

export interface ScoreRarityDefinition {
  id: ScoreRarity;
  name: string;
  range: string;
  xp: number;
  color: string;
}

export interface ScoreBonusDefinition {
  id: ScoreBonusType;
  name: string;
  description: string;
  xp: number;
  color: string;
}

export interface ScoreLevelProgress {
  level: number;
  nextLevel: number;

  totalXP: number;

  currentLevelXP: number;
  nextLevelXP: number;

  earnedXP: number;
  requiredXP: number;
  remainingXP: number;

  percentage: number;

  rank: ScoreRank;
  nextRank: ScoreRank | null;
}

export interface ScoreRarityBreakdown {
  rarity: ScoreRarity;
  name: string;
  color: string;

  count: number;
  xpPerAchievement: number;
  totalXP: number;
}

export interface ScoreBonusBreakdown {
  type: ScoreBonusType;
  name: string;
  color: string;

  count: number;
  xpPerBonus: number;
  totalXP: number;
}

export interface ScoreBreakdown {
  achievementXP: number;
  bonusXP: number;
  totalXP: number;

  rarities: ScoreRarityBreakdown[];
  bonuses: ScoreBonusBreakdown[];
}

export interface GameScore {
  gameId: string;
  gameTitle: string;

  totalAchievements: number;
  completedAchievements: number;

  achievementXP: number;
  bonusXP: number;
  totalXP: number;

  baseGameCompleted: boolean;
  fullGameCompleted: boolean;
  roadmapCompleted: boolean;

  totalDlc: number;
  completedDlc: number;

  rarities: ScoreRarityBreakdown[];
  bonuses: ScoreBonusBreakdown[];
}

export interface ScoreStatistics {
  totalGames: number;
  gamesWithCompletedAchievements: number;

  totalAchievements: number;
  completedAchievements: number;

  completedBaseGames: number;
  completedGames: number;
  completedDlc: number;
  completedRoadmaps: number;

  legendaryAchievements: number;

  steamConfirmedAchievements: number;
  steamUnconfirmedAchievements: number;

  currentStreak: number;
  longestStreak: number;
  activeDays: number;
}

export type BadgeCategory =
  | "achievement_collector"
  | "perfectionist"
  | "legend_hunter"
  | "on_fire"
  | "roadmap_master"
  | "dlc_conqueror"
  | "game_explorer"
  | "veteran";

export type BadgeTier = 1 | 2 | 3 | 4 | 5;

export type BadgeMetric =
  | "completedAchievements"
  | "completedGames"
  | "legendaryAchievements"
  | "longestStreak"
  | "completedRoadmaps"
  | "completedDlc"
  | "gamesWithCompletedAchievements"
  | "level";

export interface BadgeTierDefinition {
  tier: BadgeTier;
  name: string;
  roman: string;
  color: string;
}

export interface BadgeCategoryDefinition {
  id: BadgeCategory;
  name: string;
  description: string;
  icon: string;
  color: string;
  metric: BadgeMetric;

  thresholds: readonly [
    number,
    number,
    number,
    number,
    number
  ];
}

export interface BadgeDefinition {
  id: string;
  category: BadgeCategory;
  tier: BadgeTier;

  name: string;
  description: string;

  icon: string;
  color: string;
  categoryColor: string;

  metric: BadgeMetric;
  target: number;
}

export interface BadgeProgress {
  badge: BadgeDefinition;

  current: number;
  target: number;
  remaining: number;

  percentage: number;
  unlocked: boolean;
}

export interface BadgeSummary {
  total: number;
  unlocked: number;
  locked: number;
  percentage: number;

  badges: BadgeProgress[];
  unlockedBadges: BadgeProgress[];
  lockedBadges: BadgeProgress[];

  nextBadge: BadgeProgress | null;
}

export interface CompletionistScore {
  totalXP: number;

  level: ScoreLevelProgress;
  breakdown: ScoreBreakdown;
  statistics: ScoreStatistics;

  games: GameScore[];

  badges: BadgeSummary;
}

export type ScoreNotificationType =
  | "xp_gained"
  | "level_up"
  | "rank_up"
  | "badge_unlocked";

export interface ScoreNotification {
  id: string;
  type: ScoreNotificationType;

  title: string;
  description: string;

  xp?: number;
  level?: number;
  rank?: ScoreRank;
  badge?: BadgeDefinition;

  createdAt: string;
}
