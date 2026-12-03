import type { Game } from "../types";

import { PLATFORMS } from "../types";

import { getGameProgress } from "./gameProgress";

import {
  ACHIEVEMENT_CATEGORIES,
} from "./achievementUtils";

import {
  getRarityPercent,
  getRarityCategory,
  getDifficultyValue,
} from "./achievementFilters";

import type {
  AchievementItem,
} from "./achievementFilters";

export interface StatisticsGroup {
  name: string;
  total: number;
  completed: number;
  remaining: number;
  percentage: number;
}

export const STATISTICS_COLORS = {
  blue: "#66c0f4",
  green: "#91ba54",
  gold: "#e8bd68",
  purple: "#b49ae8",
  red: "#e58b8b",
  muted: "#63768a",
  cyan: "#56c9c1",
};

export function calculatePercentage(
  completed: number,
  total: number
): number {
  if (total <= 0) return 0;

  return Math.round(
    (completed / total) * 1000
  ) / 10;
}

function createGroup(
  name: string,
  total: number,
  completed: number
): StatisticsGroup {
  return {
    name,
    total,
    completed,
    remaining: total - completed,
    percentage: calculatePercentage(
      completed,
      total
    ),
  };
}

export function getAllAchievementItems(
  games: Game[]
): AchievementItem[] {
  return games.flatMap((game) =>
    game.achievements.map((achievement) => ({
      game,
      achievement,
    }))
  );
}

export function getLibraryStatistics(
  games: Game[]
) {
  const gameStats = games.map((game) => ({
    game,
    ...getGameProgress(game),
  }));

  const items = getAllAchievementItems(games);

  const completedItems = items.filter(
    ({ achievement }) => achievement.completed
  );

  const totalAchievements = items.length;

  const completedAchievements =
    completedItems.length;

  const completedGames = gameStats.filter(
    (item) => item.isCompleted
  ).length;

  const inProgressGames = gameStats.filter(
    (item) => item.status === "in_progress"
  ).length;

  const notStartedGames = gameStats.filter(
    (item) => item.status === "not_started"
  ).length;

  const gamesWithAchievements =
    gameStats.filter((item) => item.total > 0);

  const averageGameProgress =
    gamesWithAchievements.length > 0
      ? Math.round(
          (
            gamesWithAchievements.reduce(
              (sum, item) =>
                sum +
                (item.completed / item.total) * 100,
              0
            ) / gamesWithAchievements.length
          ) * 10
        ) / 10
      : 0;

  const overallProgress = calculatePercentage(
    completedAchievements,
    totalAchievements
  );

  const perfectGamePercentage =
    calculatePercentage(
      completedGames,
      games.length
    );

  const missableAchievements = items.filter(
    ({ achievement }) =>
      achievement.missable &&
      !achievement.completed
  ).length;

  const onlineAchievements = items.filter(
    ({ achievement }) =>
      achievement.online &&
      !achievement.completed
  ).length;

  const completedWithRarity =
    completedItems.filter(
      ({ achievement }) =>
        getRarityPercent(achievement) !== null
    );

  const averageRarity =
    completedWithRarity.length > 0
      ? Math.round(
          (
            completedWithRarity.reduce(
              (sum, { achievement }) =>
                sum +
                (getRarityPercent(achievement) ?? 0),
              0
            ) / completedWithRarity.length
          ) * 10
        ) / 10
      : null;

  return {
    totalGames: games.length,
    completedGames,
    inProgressGames,
    notStartedGames,
    totalAchievements,
    completedAchievements,

    remainingAchievements:
      totalAchievements - completedAchievements,

    averageGameProgress,
    overallProgress,
    perfectGamePercentage,
    missableAchievements,
    onlineAchievements,
    averageRarity,

    gamesWithoutAchievements:
      games.length - gamesWithAchievements.length,
  };
}

export function getPlatformStatistics(
  games: Game[]
) {
  return PLATFORMS.map((platform) => {
    const platformGames = games.filter(
      (game) => game.platform === platform
    );

    const items =
      getAllAchievementItems(platformGames);

    const completed = items.filter(
      ({ achievement }) => achievement.completed
    ).length;

    return {
      ...createGroup(
        platform === "Other" ? "Inne" : platform,
        items.length,
        completed
      ),

      games: platformGames.length,

      completedGames: platformGames.filter(
        (game) =>
          getGameProgress(game).isCompleted
      ).length,
    };
  }).filter((item) => item.games > 0);
}

export function getCategoryStatistics(
  games: Game[]
): StatisticsGroup[] {
  const items = getAllAchievementItems(games);

  return ACHIEVEMENT_CATEGORIES.map(
    (category) => {
      const matching = items.filter(
        ({ achievement }) =>
          achievement.category === category.value
      );

      return createGroup(
        category.label,
        matching.length,
        matching.filter(
          ({ achievement }) =>
            achievement.completed
        ).length
      );
    }
  );
}

export function getRarityStatistics(
  games: Game[]
) {
  const items = getAllAchievementItems(games);

  const categories = [
    {
      value: "legendary",
      name: "Legendarne",
      range: "<1%",
      color: STATISTICS_COLORS.gold,
    },
    {
      value: "very_rare",
      name: "Bardzo rzadkie",
      range: "1–<10%",
      color: STATISTICS_COLORS.purple,
    },
    {
      value: "rare",
      name: "Rzadkie",
      range: "10–<25%",
      color: STATISTICS_COLORS.blue,
    },
    {
      value: "uncommon",
      name: "Niepowszechne",
      range: "25–<50%",
      color: STATISTICS_COLORS.cyan,
    },
    {
      value: "common",
      name: "Powszechne",
      range: "50–100%",
      color: STATISTICS_COLORS.green,
    },
    {
      value: "unknown",
      name: "Brak danych",
      range: "—",
      color: STATISTICS_COLORS.muted,
    },
  ];

  return categories.map((category) => {
    const matching = items.filter(
      ({ achievement }) =>
        getRarityCategory(achievement) ===
        category.value
    );

    return {
      ...createGroup(
        category.name,
        matching.length,
        matching.filter(
          ({ achievement }) =>
            achievement.completed
        ).length
      ),
      color: category.color,
      range: category.range,
    };
  });
}

export function getDifficultyStatistics(
  games: Game[]
) {
  const items = getAllAchievementItems(games);

  const levels = [
    {
      value: 1,
      name: "Bardzo łatwe",
      color: STATISTICS_COLORS.green,
    },
    {
      value: 2,
      name: "Łatwe",
      color: STATISTICS_COLORS.cyan,
    },
    {
      value: 3,
      name: "Średnie",
      color: STATISTICS_COLORS.blue,
    },
    {
      value: 4,
      name: "Trudne",
      color: STATISTICS_COLORS.gold,
    },
    {
      value: 5,
      name: "Bardzo trudne",
      color: STATISTICS_COLORS.red,
    },
    {
      value: null,
      name: "Nie określono",
      color: STATISTICS_COLORS.muted,
    },
  ];

  return levels.map((level) => {
    const matching = items.filter(
      ({ achievement }) =>
        getDifficultyValue(achievement) ===
        level.value
    );

    return {
      ...createGroup(
        level.name,
        matching.length,
        matching.filter(
          ({ achievement }) =>
            achievement.completed
        ).length
      ),
      color: level.color,
    };
  });
}

export function getRarestAchievements(
  games: Game[],
  limit = 5
): AchievementItem[] {
  return getAllAchievementItems(games)
    .filter(
      ({ achievement }) =>
        achievement.completed &&
        getRarityPercent(achievement) !== null
    )
    .sort((a, b) => {
      return (
        (getRarityPercent(a.achievement) ?? 100) -
        (getRarityPercent(b.achievement) ?? 100) ||
        a.achievement.name.localeCompare(
          b.achievement.name,
          "pl"
        )
      );
    })
    .slice(0, limit);
}

export function getClosestGames(
  games: Game[],
  limit = 5
) {
  return games
    .map((game) => ({
      game,
      ...getGameProgress(game),
    }))
    .filter(
      (item) =>
        item.total > 0 &&
        item.completed > 0 &&
        !item.isCompleted
    )
    .sort(
      (a, b) =>
        a.remaining - b.remaining ||
        b.percentage - a.percentage ||
        a.game.title.localeCompare(
          b.game.title,
          "pl"
        )
    )
    .slice(0, limit);
}

export function getGameStatusStatistics(
  games: Game[]
) {
  const stats = getLibraryStatistics(games);

  return [
    {
      name: "Ukończone",
      value: stats.completedGames,
      color: STATISTICS_COLORS.green,
    },
    {
      name: "W trakcie",
      value: stats.inProgressGames,
      color: STATISTICS_COLORS.blue,
    },
    {
      name: "Nierozpoczęte",
      value: stats.notStartedGames,
      color: STATISTICS_COLORS.muted,
    },
  ];
}

