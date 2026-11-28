import type { Achievement, Game } from "../types";
import type { Roadmap } from "../types/roadmap";

import {
  getAchievementProgress,
} from "./achievementUtils";

export interface AchievementItem {
  game: Game;
  achievement: Achievement;
}

export interface AchievementFilters {
  search: string;
  status: string;
  category: string;
  type: string;
  dlc: string;
  gameFilter: string;
  sort: string;
  rarity: string;
  difficulty: string;
  roadmap: string;
  advanced: boolean;
}

export const DEFAULT_ACHIEVEMENT_FILTERS: AchievementFilters = {
  search: "",
  status: "all",
  category: "all",
  type: "all",
  dlc: "all",
  gameFilter: "all",
  sort: "name",
  rarity: "all",
  difficulty: "all",
  roadmap: "all",
  advanced: false,
};

export const RARITY_OPTIONS = [
  { value: "all", label: "Dowolna rzadkość" },
  { value: "legendary", label: "Legendarne (<1%)" },
  { value: "very_rare", label: "Bardzo rzadkie (1–<10%)" },
  { value: "rare", label: "Rzadkie (10–<25%)" },
  { value: "uncommon", label: "Niepowszechne (25–<50%)" },
  { value: "common", label: "Powszechne (50–100%)" },
  { value: "unknown", label: "Brak danych Steam" },
];

export const DIFFICULTY_OPTIONS = [
  { value: "all", label: "Dowolna trudność" },
  { value: "1", label: "Bardzo łatwe" },
  { value: "2", label: "Łatwe" },
  { value: "3", label: "Średnie" },
  { value: "4", label: "Trudne" },
  { value: "5", label: "Bardzo trudne" },
  { value: "unknown", label: "Nie określono" },
];

export const SORT_OPTIONS = [
  { value: "name", label: "Nazwa A-Z" },
  { value: "name_desc", label: "Nazwa Z-A" },
  { value: "rarity", label: "Od najrzadszych" },
  { value: "rarity_desc", label: "Od najpowszechniejszych" },
  { value: "difficulty", label: "Od najłatwiejszych" },
  { value: "difficulty_desc", label: "Od najtrudniejszych" },
  { value: "completed_desc", label: "Najnowsze zdobyte" },
  { value: "completed_asc", label: "Najstarsze zdobyte" },
  { value: "progress", label: "Największy postęp" },
];

export function getRarityPercent(
  achievement: Achievement
): number | null {
  const value = achievement.steamGlobalPercent;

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

export function getRarityCategory(
  achievement: Achievement
): string {
  const value = getRarityPercent(achievement);

  if (value === null) return "unknown";
  if (value < 1) return "legendary";
  if (value < 10) return "very_rare";
  if (value < 25) return "rare";
  if (value < 50) return "uncommon";

  return "common";
}

export function getDifficultyValue(
  achievement: Achievement
): number | null {
  const value = achievement.difficulty;

  if (
    typeof value !== "number" ||
    !Number.isInteger(value) ||
    value < 1 ||
    value > 5
  ) {
    return null;
  }

  return value;
}

export function getCompletedTimestamp(
  achievement: Achievement
): number | null {
  if (
    !achievement.completed ||
    !achievement.completedAt
  ) {
    return null;
  }

  const timestamp = Date.parse(
    achievement.completedAt
  );

  return Number.isFinite(timestamp)
    ? timestamp
    : null;
}

function compareNullableNumbers(
  first: number | null,
  second: number | null,
  descending = false
): number {
  if (first === null && second === null) {
    return 0;
  }

  if (first === null) return 1;
  if (second === null) return -1;

  return descending
    ? second - first
    : first - second;
}

export function getRoadmapStageValue(
  gameId: string,
  stageId: string
): string {
  return `stage:${JSON.stringify([gameId, stageId])}`;
}

export function filterAndSortAchievements(
  items: AchievementItem[],
  filters: AchievementFilters,
  roadmaps: Record<string, Roadmap>
): AchievementItem[] {
  const query = filters.search
    .trim()
    .toLowerCase();

  const assignedByGame = new Map<
    string,
    Set<string>
  >();

  for (const [gameId, roadmap] of Object.entries(roadmaps)) {
    assignedByGame.set(
      gameId,
      new Set(
        roadmap.stages.flatMap(
          (stage) => stage.achievementIds
        )
      )
    );
  }

  return items
    .filter(({ game, achievement }) => {
      const text = [
        achievement.name,
        achievement.description,
        game.title,
      ]
        .join(" ")
        .toLowerCase();

      if (!text.includes(query)) {
        return false;
      }

      if (
        filters.status === "completed" &&
        !achievement.completed
      ) {
        return false;
      }

      if (
        filters.status === "remaining" &&
        achievement.completed
      ) {
        return false;
      }

      if (
        filters.category !== "all" &&
        achievement.category !== filters.category
      ) {
        return false;
      }

      if (
        filters.gameFilter !== "all" &&
        game.id !== filters.gameFilter
      ) {
        return false;
      }

      if (
        filters.type === "missable" &&
        !achievement.missable
      ) {
        return false;
      }

      if (
        filters.type === "online" &&
        !achievement.online
      ) {
        return false;
      }

      if (
        filters.type === "hidden" &&
        !achievement.hidden
      ) {
        return false;
      }

      if (
        filters.dlc === "base" &&
        achievement.dlc
      ) {
        return false;
      }

      if (
        filters.dlc.startsWith("dlc:") &&
        achievement.dlc !== filters.dlc.slice(4)
      ) {
        return false;
      }

      if (
        filters.rarity !== "all" &&
        getRarityCategory(achievement) !== filters.rarity
      ) {
        return false;
      }

      if (filters.difficulty !== "all") {
        const difficulty =
          getDifficultyValue(achievement);

        if (filters.difficulty === "unknown") {
          if (difficulty !== null) return false;
        } else if (
          difficulty !== Number(filters.difficulty)
        ) {
          return false;
        }
      }

      if (filters.roadmap !== "all") {
        const roadmap = roadmaps[game.id];

        // Nie traktujemy niepobranej roadmapy
        // jako pustej roadmapy.
        if (!roadmap) return false;

        const assigned =
          assignedByGame
            .get(game.id)
            ?.has(achievement.id) ?? false;

        if (
          filters.roadmap === "assigned" &&
          !assigned
        ) {
          return false;
        }

        if (
          filters.roadmap === "unassigned" &&
          assigned
        ) {
          return false;
        }

        if (filters.roadmap.startsWith("stage:")) {
          const matchesStage = roadmap.stages.some(
            (stage) =>
              getRoadmapStageValue(
                game.id,
                stage.id
              ) === filters.roadmap &&
              stage.achievementIds.includes(
                achievement.id
              )
          );

          if (!matchesStage) return false;
        }
      }

      return true;
    })
    .sort((a, b) => {
      const first = a.achievement;
      const second = b.achievement;

      let result: number;

      switch (filters.sort) {
        case "name_desc":
          result = second.name.localeCompare(
            first.name,
            "pl"
          );
          break;

        case "rarity":
        case "rarity_desc":
          result = compareNullableNumbers(
            getRarityPercent(first),
            getRarityPercent(second),
            filters.sort === "rarity_desc"
          );
          break;

        case "difficulty":
        case "difficulty_desc":
          result = compareNullableNumbers(
            getDifficultyValue(first),
            getDifficultyValue(second),
            filters.sort === "difficulty_desc"
          );
          break;

        case "completed_desc":
        case "completed_asc":
          result = compareNullableNumbers(
            getCompletedTimestamp(first),
            getCompletedTimestamp(second),
            filters.sort === "completed_desc"
          );
          break;

        case "progress":
          result =
            getAchievementProgress(second) -
            getAchievementProgress(first);
          break;

        default:
          result = first.name.localeCompare(
            second.name,
            "pl"
          );
      }

      return (
        result ||
        first.name.localeCompare(second.name, "pl") ||
        a.game.id.localeCompare(b.game.id) ||
        first.id.localeCompare(second.id)
      );
    });
}

export function countActiveFilters(
  filters: AchievementFilters
): number {
  return [
    filters.search.trim() !== "",
    filters.status !== "all",
    filters.category !== "all",
    filters.type !== "all",
    filters.dlc !== "all",
    filters.gameFilter !== "all",
    filters.rarity !== "all",
    filters.difficulty !== "all",
    filters.roadmap !== "all",
    filters.sort !== "name",
  ].filter(Boolean).length;
}