
import type {
  BadgeTier,
  BadgeTierDefinition,
  BadgeCategoryDefinition,
  BadgeDefinition,
} from "../types/score";

export const BADGE_TIERS: Record<
  BadgeTier,
  BadgeTierDefinition
> = {
  1: {
    tier: 1,
    name: "Bronze",
    roman: "I",
    color: "#b87942",
  },
  2: {
    tier: 2,
    name: "Silver",
    roman: "II",
    color: "#aeb9c7",
  },
  3: {
    tier: 3,
    name: "Gold",
    roman: "III",
    color: "#e8bd68",
  },
  4: {
    tier: 4,
    name: "Platinum",
    roman: "IV",
    color: "#83b9dd",
  },
  5: {
    tier: 5,
    name: "Diamond",
    roman: "V",
    color: "#b49ae8",
  },
};

export const BADGE_CATEGORIES: readonly BadgeCategoryDefinition[] = [
  {
    id: "achievement_collector",
    name: "Achievement Collector",
    description: "Zdobywanie osiągnięć w grach.",
    icon: "medal",
    color: "#66c0f4",
    metric: "completedAchievements",
    thresholds: [10, 50, 100, 500, 1000],
  },
  {
    id: "perfectionist",
    name: "Perfectionist",
    description: "Ukończenie gier w 100%.",
    icon: "trophy",
    color: "#e8bd68",
    metric: "completedGames",
    thresholds: [1, 5, 10, 25, 50],
  },
  {
    id: "legend_hunter",
    name: "Legend Hunter",
    description: "Zdobywanie legendarnych osiągnięć.",
    icon: "gem",
    color: "#b49ae8",
    metric: "legendaryAchievements",
    thresholds: [1, 5, 10, 25, 50],
  },
  {
    id: "on_fire",
    name: "On Fire",
    description:
      "Zdobywanie osiągnięć przez kolejne dni.",
    icon: "flame",
    color: "#f39c62",
    metric: "longestStreak",
    thresholds: [3, 7, 14, 30, 100],
  },
  {
    id: "roadmap_master",
    name: "Roadmap Master",
    description: "Ukończenie roadmap gier.",
    icon: "route",
    color: "#91ba54",
    metric: "completedRoadmaps",
    thresholds: [1, 5, 10, 25, 50],
  },
  {
    id: "dlc_conqueror",
    name: "DLC Conqueror",
    description: "Ukończenie dodatków do gier.",
    icon: "puzzle",
    color: "#56c9c1",
    metric: "completedDlc",
    thresholds: [1, 5, 10, 25, 50],
  },
  {
    id: "game_explorer",
    name: "Game Explorer",
    description:
      "Zdobywanie osiągnięć w różnych grach.",
    icon: "gamepad-2",
    color: "#91ba54",
    metric: "gamesWithCompletedAchievements",
    thresholds: [5, 10, 25, 50, 100],
  },
  {
    id: "veteran",
    name: "Veteran",
    description:
      "Osiąganie kolejnych poziomów Completionist.",
    icon: "shield",
    color: "#e8bd68",
    metric: "level",
    thresholds: [10, 25, 50, 75, 100],
  },
];

function getBadgeDescription(
  category: BadgeCategoryDefinition,
  target: number
): string {
  switch (category.metric) {
    case "completedAchievements":
      return `Liczba zdobytych osiągnięć: ${target}.`;

    case "completedGames":
      return `Liczba gier ukończonych w 100%: ${target}.`;

    case "legendaryAchievements":
      return `Liczba zdobytych legendarnych osiągnięć: ${target}.`;

    case "longestStreak":
      return `Seria kolejnych dni ze zdobytym osiągnięciem: ${target}.`;

    case "completedRoadmaps":
      return `Liczba ukończonych roadmap: ${target}.`;

    case "completedDlc":
      return `Liczba ukończonych dodatków DLC: ${target}.`;

    case "gamesWithCompletedAchievements":
      return `Liczba różnych gier ze zdobytym osiągnięciem: ${target}.`;

    case "level":
      return `Osiągnij ${target}. poziom Completionist.`;
  }
}

export const BADGE_DEFINITIONS: readonly BadgeDefinition[] =
  BADGE_CATEGORIES.flatMap((category) =>
    category.thresholds.map((target, index) => {
      const tier = (index + 1) as BadgeTier;
      const tierDefinition = BADGE_TIERS[tier];

      return {
        id: `${category.id}_${tier}`,

        category: category.id,
        tier,

        name: `${category.name} ${tierDefinition.roman}`,

        description: getBadgeDescription(
          category,
          target
        ),

        icon: category.icon,
        color: tierDefinition.color,
        categoryColor: category.color,

        metric: category.metric,
        target,
      };
    })
  );

export const TOTAL_BADGES = BADGE_DEFINITIONS.length;
