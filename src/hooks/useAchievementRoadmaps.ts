import {
  useEffect,
  useState,
} from "react";

import type { Game } from "../types";
import type { Roadmap } from "../types/roadmap";

import {
  subscribeRoadmap,
} from "../services/roadmapService";

import {
  getErrorMessage,
} from "../utils/achievementUtils";

interface RoadmapState {
  key: string;
  roadmaps: Record<string, Roadmap>;
  errors: Record<string, string>;
}

export function useAchievementRoadmaps(
  userId: string | undefined,
  games: Game[],
  enabled: boolean
) {
  const gameIdsKey = JSON.stringify(
    [...new Set(games.map((game) => game.id))].sort()
  );

  const subscriptionKey = JSON.stringify([
    userId,
    gameIdsKey,
    enabled,
  ]);

  const [state, setState] =
    useState<RoadmapState>({
      key: "",
      roadmaps: {},
      errors: {},
    });

  useEffect(() => {
    if (!enabled || !userId) return;

    const gameIds: string[] =
      JSON.parse(gameIdsKey);

    let active = true;

    const subscriptions: (() => void)[] = [];

    function saveRoadmap(
      gameId: string,
      roadmap: Roadmap
    ) {
      if (!active) return;

      setState((previous) => {
        const current =
          previous.key === subscriptionKey
            ? previous
            : {
                key: subscriptionKey,
                roadmaps: {},
                errors: {},
              };

        const errors = {
          ...current.errors,
        };

        delete errors[gameId];

        return {
          key: subscriptionKey,
          roadmaps: {
            ...current.roadmaps,
            [gameId]: roadmap,
          },
          errors,
        };
      });
    }

    function saveError(
      gameId: string,
      error: unknown
    ) {
      if (!active) return;

      setState((previous) => {
        const current =
          previous.key === subscriptionKey
            ? previous
            : {
                key: subscriptionKey,
                roadmaps: {},
                errors: {},
              };

        const roadmaps = {
          ...current.roadmaps,
        };

        delete roadmaps[gameId];

        return {
          key: subscriptionKey,
          roadmaps,
          errors: {
            ...current.errors,
            [gameId]: getErrorMessage(error),
          },
        };
      });
    }

    for (const gameId of gameIds) {
      try {
        const unsubscribe = subscribeRoadmap(
          userId,
          gameId,
          (roadmap) =>
            saveRoadmap(gameId, roadmap),
          (error) =>
            saveError(gameId, error)
        );

        subscriptions.push(unsubscribe);
      } catch (error) {
        saveError(gameId, error);
      }
    }

    return () => {
      active = false;

      subscriptions.forEach(
        (unsubscribe) => unsubscribe()
      );
    };
  }, [
    userId,
    gameIdsKey,
    enabled,
    subscriptionKey,
  ]);

const current: RoadmapState =
  state.key === subscriptionKey
    ? state
    : {
        key: subscriptionKey,
        roadmaps: {},
        errors: {},
      };

  const loadedCount =
    Object.keys(current.roadmaps).length +
    Object.keys(current.errors).length;

  const loading =
    enabled &&
    Boolean(userId) &&
    loadedCount < games.length;

  return {
    roadmaps: current.roadmaps,
    errors: current.errors,
    loading,
  };
}