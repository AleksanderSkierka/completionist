import type { Game } from "../types";

export const BASE_GAME_COLOR = "#91ba54";

const DLC_COLORS = [
  "#66c0f4",
  "#b49ae8",
  "#e8bd68",
  "#56c9c1",
  "#e58b8b",
  "#f39c62",
  "#e58dcc",
  "#8e9df5",
];

export function getDlcColor(name: string) {
  let hash = 0;

  for (const char of name.trim().toLowerCase()) {
    hash =
      (Math.imul(hash, 31) + char.charCodeAt(0)) >>> 0;
  }

  return DLC_COLORS[hash % DLC_COLORS.length];
}

export function getDlcProgress(games: readonly Game[]) {
  const groups = new Map<
    string,
    {
      name: string;
      total: number;
      completed: number;
      color: string;
    }
  >();

  for (const game of games) {
    for (const achievement of game.achievements) {
      const name = achievement.dlc?.trim() || "";
      const key = name.toLowerCase();

      const group = groups.get(key) ?? {
        name: name || "Gra podstawowa",
        total: 0,
        completed: 0,
        color: name
          ? getDlcColor(name)
          : BASE_GAME_COLOR,
      };

      group.total++;

      if (achievement.completed) {
        group.completed++;
      }

      groups.set(key, group);
    }
  }

  return [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b, "pl"))
    .map(([key, group]) => ({
      key,
      ...group,
      remaining: group.total - group.completed,
      percentage:
        (group.completed / group.total) * 100,
    }));
}