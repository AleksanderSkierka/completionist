import type {
  Game,
  Achievement,
} from "../types";

import type {
  SharedGame,
  SharedAchievement,
} from "../types/messenger";

import {
  getAchievementXP,
} from "../utils/scoreUtils";

function safeText(
  value: string | undefined,
  fallback: string,
  maxLength = 300
): string {
  return (
    value?.trim() || fallback
  ).slice(0, maxLength);
}

function safeImageUrl(
  value: string | undefined
): string {
  if (
    !value ||
    value.length > 2048
  ) {
    return "";
  }

  try {
    const url = new URL(value);

    if (url.protocol !== "https:") {
      return "";
    }

    return url.href.length <= 2048
      ? url.href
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

/* =========================================
   SHARE GAME
   ========================================= */

export function createSharedGame(
  game: Game
): SharedGame {
  const totalAchievements = Math.min(
    game.achievements.length,
    100000
  );

  const completedAchievements = Math.min(
    game.achievements.filter(
      achievement => achievement.completed
    ).length,
    totalAchievements
  );

  return {
    type: "game",

    title: safeText(
      game.title,
      "Gra"
    ),

    platform: safeText(
      game.platform,
      "Other",
      50
    ),

    coverUrl: safeImageUrl(
      game.coverUrl
    ),

    totalAchievements,

    completedAchievements,
  };
}

/* =========================================
   SHARE ACHIEVEMENT
   ========================================= */

export function createSharedAchievement(
  game: Game,
  achievement: Achievement
): SharedAchievement {
  return {
    type: "achievement",

    title: safeText(
      achievement.name,
      "Osiągnięcie"
    ),

    gameTitle: safeText(
      game.title,
      "Gra"
    ),

    iconUrl: safeImageUrl(
      achievement.iconUrl ||
      achievement.steamIconUrl
    ),

    completed: achievement.completed,

    rarity: safeRarity(
      achievement.steamGlobalPercent
    ),

    xp: getAchievementXP(
      achievement
    ),
  };
}