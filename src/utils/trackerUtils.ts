import type {
  Game,
  TrackerStatus,
  GamePriority,
} from "../types";

import { getGameProgress } from "./gameProgress";

export const TRACKER_COLUMNS: {
  id: TrackerStatus;
  label: string;
  color: string;
}[] = [
  {
    id: "wishlist",
    label: "Lista życzeń",
    color: "#b49ae8",
  },
  {
    id: "backlog",
    label: "Do ogrania",
    color: "#9aafc3",
  },
  {
    id: "playing",
    label: "W trakcie",
    color: "#66c0f4",
  },
  {
    id: "paused",
    label: "Wstrzymane",
    color: "#e8bd68",
  },
  {
    id: "finished",
    label: "Ukończono",
    color: "#91ba54",
  },
];

export const GAME_PRIORITIES: {
  id: GamePriority;
  label: string;
  color: string;
}[] = [
  {
    id: "low",
    label: "Niski",
    color: "#66c0f4",
  },
  {
    id: "medium",
    label: "Średni",
    color: "#e8bd68",
  },
  {
    id: "high",
    label: "Wysoki",
    color: "#ef8585",
  },
];

export function getTrackerStatus(
  game: Game
): TrackerStatus {
  if (
    game.trackerStatus &&
    TRACKER_COLUMNS.some(
      column => column.id === game.trackerStatus
    )
  ) {
    return game.trackerStatus;
  }

  const progress = getGameProgress(game);

  if (progress.isCompleted) return "finished";
  if (progress.completed > 0) return "playing";

  return "backlog";
}

export function getGamePriority(
  game: Game
): GamePriority {
  return GAME_PRIORITIES.some(
    priority => priority.id === game.priority
  )
    ? game.priority!
    : "medium";
}
