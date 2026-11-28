import type {
  Achievement,
  AchievementCategory,
} from "../types";

export const ACHIEVEMENT_CATEGORIES: {
  value: AchievementCategory;
  label: string;
}[] = [
  { value: "story", label: "Fabuła" },
  { value: "collectible", label: "Znajdźki" },
  { value: "combat", label: "Walka" },
  { value: "exploration", label: "Eksploracja" },
  { value: "challenge", label: "Wyzwanie" },
  { value: "multiplayer", label: "Multiplayer" },
  { value: "other", label: "Inne" },
];

export function getCategoryLabel(
  category: AchievementCategory
) {
  return (
    ACHIEVEMENT_CATEGORIES.find(
      (item) => item.value === category
    )?.label ?? "Inne"
  );
}

export function getDifficultyLabel(
  difficulty?: number
) {
  switch (difficulty) {
    case 1:
      return "Bardzo łatwe";
    case 2:
      return "Łatwe";
    case 3:
      return "Średnie";
    case 4:
      return "Trudne";
    case 5:
      return "Bardzo trudne";
    default:
      return "Nie określono";
  }
}

export function getAchievementProgress(
  achievement: Achievement
) {
  if (achievement.completed) return 100;

  if (
    achievement.progress &&
    achievement.progress.target > 0
  ) {
    return Math.min(
      100,
      Math.max(
        0,
        Math.floor(
          (achievement.progress.current /
            achievement.progress.target) *
            100
        )
      )
    );
  }

  if (achievement.subtasks?.length) {
    const completed =
      achievement.subtasks.filter(
        (task) => task.completed
      ).length;

    return Math.floor(
      (completed / achievement.subtasks.length) *
        100
    );
  }

  return 0;
}

export function getSafeUrl(value: string) {
  try {
    const url = new URL(value);

    if (
      url.protocol === "https:" ||
      url.protocol === "http:"
    ) {
      return url.href;
    }

    return "";
  } catch {
    return "";
  }
}

export function getErrorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Wystąpił nieoczekiwany błąd.";
}