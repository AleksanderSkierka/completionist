import {
  useEffect,
  useState,
} from "react";

import {
  DEFAULT_ACHIEVEMENT_FILTERS,
  RARITY_OPTIONS,
  DIFFICULTY_OPTIONS,
  SORT_OPTIONS,
} from "../utils/achievementFilters.ts";

import type {
  AchievementFilters,
} from "../utils/achievementFilters.ts";

import {
  ACHIEVEMENT_CATEGORIES,
} from "../utils/achievementUtils";

function readFilters(
  storageKey: string
): AchievementFilters {
  const defaults = {
    ...DEFAULT_ACHIEVEMENT_FILTERS,
  };

  try {
    const raw = localStorage.getItem(storageKey);

    if (!raw) return defaults;

    const saved = JSON.parse(raw);

    if (!saved || typeof saved !== "object") {
      return defaults;
    }

    return {
      search:
        typeof saved.search === "string"
          ? saved.search
          : defaults.search,

      status:
        ["all", "remaining", "completed"].includes(
          saved.status
        )
          ? saved.status
          : defaults.status,

      category:
        saved.category === "all" ||
        ACHIEVEMENT_CATEGORIES.some(
          (item) => item.value === saved.category
        )
          ? saved.category
          : defaults.category,

      type:
        ["all", "missable", "online", "hidden"].includes(
          saved.type
        )
          ? saved.type
          : defaults.type,

      dlc:
        typeof saved.dlc === "string" &&
        (
          saved.dlc === "all" ||
          saved.dlc === "base" ||
          saved.dlc.startsWith("dlc:")
        )
          ? saved.dlc
          : defaults.dlc,

      gameFilter:
        typeof saved.gameFilter === "string"
          ? saved.gameFilter
          : defaults.gameFilter,

      sort:
        SORT_OPTIONS.some(
          (item) => item.value === saved.sort
        )
          ? saved.sort
          : defaults.sort,

      rarity:
        RARITY_OPTIONS.some(
          (item) => item.value === saved.rarity
        )
          ? saved.rarity
          : defaults.rarity,

      difficulty:
        DIFFICULTY_OPTIONS.some(
          (item) => item.value === saved.difficulty
        )
          ? saved.difficulty
          : defaults.difficulty,

      roadmap:
        typeof saved.roadmap === "string" &&
        (
          ["all", "assigned", "unassigned"].includes(
            saved.roadmap
          ) ||
          saved.roadmap.startsWith("stage:")
        )
          ? saved.roadmap
          : defaults.roadmap,

      advanced:
        typeof saved.advanced === "boolean"
          ? saved.advanced
          : defaults.advanced,
    };
  } catch {
    return defaults;
  }
}

export function useAchievementFilters(
  scope: string
) {
  const storageKey =
    `completionist:achievement-filters:v1:${scope}`;

  const [filters, setFilters] =
    useState<AchievementFilters>(
      () => readFilters(storageKey)
    );

  useEffect(() => {
    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify(filters)
      );
    } catch {
      // Aplikacja działa również bez LocalStorage.
    }
  }, [storageKey, filters]);

  function updateFilter<
    K extends keyof AchievementFilters
  >(
    key: K,
    value: AchievementFilters[K]
  ) {
    setFilters((previous) => ({
      ...previous,
      [key]: value,
    }));
  }

  function resetFilters() {
    setFilters({
      ...DEFAULT_ACHIEVEMENT_FILTERS,
    });
  }

  return {
    filters,
    updateFilter,
    resetFilters,
  };
}