import type { Game } from "../types";

import type {
  DailyActivityInput,
  FeedGame,
  FeedAchievement,
} from "../types/activityFeed";

import {
  buildSocialGame,
  buildSocialAchievement,
} from "./socialUtils";

import {
  getAchievementXP,
} from "./scoreUtils";

/* =========================================
   DATE
   ========================================= */

export function getFeedDayKey(
  date: Date = new Date()
): string {
  const year = date.getFullYear();

  const month = String(
    date.getMonth() + 1
  ).padStart(2, "0");

  const day = String(
    date.getDate()
  ).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

/* =========================================
   POST ID
   ========================================= */

export function getActivityPostId(
  userId: string,
  date: string
): string {
  return `${userId}_${date}`;
}

/* =========================================
   DAILY ACTIVITY
   ========================================= */

export function buildDailyActivity(
  userId: string,
  games: Game[],
  date: string
): DailyActivityInput | null {
  const feedGames: FeedGame[] = [];

  for (const game of games) {
    if (game.trackerStatus === "wishlist") {
      continue;
    }

    const achievements: FeedAchievement[] = [];

    for (const achievement of game.achievements) {
      if (
        !achievement.completed ||
        !achievement.completedAt
      ) {
        continue;
      }

      const completedDate = new Date(
        achievement.completedAt
      );

      if (
        !Number.isFinite(completedDate.getTime())
      ) {
        continue;
      }

      if (
        getFeedDayKey(completedDate) !== date
      ) {
        continue;
      }

      const socialAchievement =
        buildSocialAchievement(achievement);

      achievements.push({
        id: achievement.id,

        name: socialAchievement.name,

        description:
          socialAchievement.description,

        iconUrl: socialAchievement.iconUrl,

        rarity: socialAchievement.rarity,

        xp: getAchievementXP(achievement),

        completedAt:
          completedDate.toISOString(),

        hidden: socialAchievement.hidden,
      });
    }

    if (achievements.length === 0) {
      continue;
    }

    achievements.sort(
      (first, second) =>
        second.completedAt.localeCompare(
          first.completedAt
        )
    );

    const socialGame = buildSocialGame(game);

    feedGames.push({
      id: game.id,

      title: socialGame.title,

      coverUrl: socialGame.coverUrl,

      platform: socialGame.platform,

      steamAppId: socialGame.steamAppId,

      achievements,

      achievementCount: achievements.length,

      earnedXP: achievements.reduce(
        (total, achievement) =>
          total + achievement.xp,
        0
      ),
    });
  }

  if (feedGames.length === 0) {
    return null;
  }

  feedGames.sort(
    (first, second) =>
      second.achievementCount -
      first.achievementCount
  );

  return {
    authorId: userId,

    date,

    games: feedGames,

    achievementCount: feedGames.reduce(
      (total, game) =>
        total + game.achievementCount,
      0
    ),

    earnedXP: feedGames.reduce(
      (total, game) =>
        total + game.earnedXP,
      0
    ),
  };
}