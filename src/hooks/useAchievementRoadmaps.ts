
import { useMemo } from "react";

import type { Game } from "../types";
import type { Roadmap } from "../types/roadmap";

import { useGames } from "../context/GameContext";

import { readRoadmap } from "../services/roadmapService";

export function useAchievementRoadmaps(
  userId: string | undefined,
  games: Game[],
  enabled: boolean
) {
  const {
    loading: gamesLoading,
    error: gamesError,
  } = useGames();

  const active = enabled && Boolean(userId);

  const roadmaps = useMemo(() => {
    const result: Record<string, Roadmap> = {};

    if (!active) {
      return result;
    }

    for (const game of games) {
      result[game.id] = readRoadmap(game.roadmap);
    }

    return result;
  }, [games, active]);

  const errors = useMemo(() => {
    const result: Record<string, string> = {};

    if (!active || !gamesError) {
      return result;
    }

    for (const game of games) {
      result[game.id] = gamesError;
    }

    return result;
  }, [games, active, gamesError]);

  return {
    roadmaps,
    errors,
    loading: active && gamesLoading,
  };
}
