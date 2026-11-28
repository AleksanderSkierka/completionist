
import type { Game, GameStatus } from "../types";

export function getGameProgress(game: Game) {
  const total = game.achievements.length;

  const completed = game.achievements.filter(
    (achievement) => achievement.completed
  ).length;

  const isCompleted =
    total > 0 && completed === total;

  const percentage =
    total === 0
      ? 0
      : isCompleted
      ? 100
      : Math.min(
          99,
          Math.floor((completed / total) * 100)
        );

  const status: GameStatus = isCompleted
    ? "completed"
    : completed > 0
    ? "in_progress"
    : "not_started";

  return {
    total,
    completed,
    percentage,
    isCompleted,
    status,
    remaining: total - completed,
  };
}

export function getSteamCoverUrl(appId: number) {
  return (
    "https://cdn.cloudflare.steamstatic.com" +
    `/steam/apps/${appId}/header.jpg`
  );
}

export function isValidImageUrl(value: string) {
  if (!value.trim()) return true;

  try {
    const url = new URL(value);

    return (
      url.protocol === "https:" ||
      url.protocol === "http:"
    );
  } catch {
    return false;
  }
}
