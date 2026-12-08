import type {
  Achievement,
  Game,
} from "../types";

import type {
  CompletionistScore,
} from "../types/score";

import type {
  SocialGameDocument,
  SocialAchievementDocument,
  SocialGameProgress,
  SocialActivityDayDocument,
} from "../types/social";

import {
  getActivityEntries,
  getDailyActivity,
} from "./activityUtils";

export type SocialGameInput =
  Omit<SocialGameDocument, "updatedAt">;

export type SocialAchievementInput =
  Omit<SocialAchievementDocument, "updatedAt">;

export type SocialProgressInput =
  Omit<SocialGameProgress, "updatedAt">;

export type SocialActivityInput =
  Omit<SocialActivityDayDocument, "updatedAt">;

export interface SocialDocument {
  path: string;
  data:
    | SocialGameInput
    | SocialAchievementInput
    | SocialProgressInput
    | SocialActivityInput;
}

/* =========================================
   SAFE VALUES
   ========================================= */

function safeText(
  value: string | undefined,
  maxLength: number
): string {
  return (value ?? "").trim().slice(0, maxLength);
}

function safeUrl(
  value: string | undefined
): string {
  if (!value || value.length > 2048) {
    return "";
  }

  try {
    const url = new URL(value);

    return url.protocol === "https:"
      ? url.href.length <= 2048
        ? url.href
        : ""
      : "";
  } catch {
    return "";
  }
}

function safeRarity(
  value: number | null | undefined
): number | null {
  if (
    typeof value !== "number" ||
    !Number.isFinite(value) ||
    value < 0 ||
    value > 100
  ) {
    return null;
  }

  return value;
}

function safeCompletedAt(
  achievement: Achievement
): string | null {
  if (
    !achievement.completed ||
    !achievement.completedAt
  ) {
    return null;
  }

  const timestamp = Date.parse(
    achievement.completedAt
  );

  if (!Number.isFinite(timestamp)) {
    return null;
  }

  return new Date(timestamp).toISOString();
}

/* =========================================
   SOCIAL GAME
   ========================================= */

export function buildSocialGame(
  game: Game
): SocialGameInput {
  return {
    title: safeText(game.title, 300) || "Gra",

    platform: game.platform,

    coverUrl: safeUrl(game.coverUrl),

    trackerStatus:
      game.trackerStatus ?? "backlog",

    steamAppId:
      typeof game.steamAppId === "number" &&
      Number.isSafeInteger(game.steamAppId) &&
      game.steamAppId > 0
        ? game.steamAppId
        : null,
  };
}

/* =========================================
   SOCIAL ACHIEVEMENT
   ========================================= */

export function buildSocialAchievement(
  achievement: Achievement
): SocialAchievementInput {
  return {
    name:
      safeText(achievement.name, 300) ||
      "Osiągnięcie",

    description: safeText(
      achievement.description,
      3000
    ),

    iconUrl: safeUrl(
      achievement.steamIconUrl ||
      achievement.iconUrl
    ),

    completed: achievement.completed,

    completedAt: safeCompletedAt(
      achievement
    ),

    hidden: achievement.hidden ?? false,

    rarity: safeRarity(
      achievement.steamGlobalPercent
    ),

    dlc: safeText(achievement.dlc, 300),
  };
}

/* =========================================
   BUILD SOCIAL DOCUMENTS
   ========================================= */

export function buildSocialDocuments(
  userId: string,
  games: Game[],
  score: CompletionistScore
): SocialDocument[] {
  const documents: SocialDocument[] = [];

  const scores = new Map(
    score.games.map(gameScore => [
      gameScore.gameId,
      gameScore,
    ])
  );

  const ownedGames = games.filter(
    game => game.trackerStatus !== "wishlist"
  );

  for (const game of games) {
    const isWishlist =
      game.trackerStatus === "wishlist";

    const collectionName = isWishlist
      ? "socialWishlists"
      : "socialLibraries";

    documents.push({
      path:
        `${collectionName}/${userId}/games/${game.id}`,

      data: buildSocialGame(game),
    });

    if (isWishlist) {
      continue;
    }

    const gameScore = scores.get(game.id);

    const progressPath =
      `socialAchievements/${userId}/games/${game.id}`;

    documents.push({
      path: progressPath,

      data: {
        totalAchievements:
          game.achievements.length,

        completedAchievements:
          game.achievements.filter(
            achievement => achievement.completed
          ).length,

        totalXP: gameScore?.totalXP ?? 0,
      },
    });

    for (const achievement of game.achievements) {
      documents.push({
        path:
          `${progressPath}/achievements/${achievement.id}`,

        data: buildSocialAchievement(
          achievement
        ),
      });
    }
  }

  const dailyActivity = getDailyActivity(
    getActivityEntries(ownedGames)
  );

  for (const [date, count] of dailyActivity) {
    if (count <= 0) continue;

    documents.push({
      path:
        `socialActivity/${userId}/days/${date}`,

      data: {
        count,
      },
    });
  }

  return documents.sort(
    (a, b) => a.path.localeCompare(b.path)
  );
}