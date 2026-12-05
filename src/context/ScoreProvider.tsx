
import {
  useEffect,
  useMemo,
  useState,
} from "react";

import type { ReactNode } from "react";

import { ScoreContext } from "./ScoreContext";

import type {
  ScoreContextType,
} from "./ScoreContext";

import { useAuth } from "./AuthContext";

import { useGames } from "./GameContext";

import {
  useAchievementRoadmaps,
} from "../hooks/useAchievementRoadmaps";

import {
  calculateCompletionistScore,
} from "../utils/completionistScoreUtils";

import {
  getErrorMessage,
} from "../utils/achievementUtils";

import {
  getDayKey,
} from "../utils/activityUtils";

import type {
  GameScore,
} from "../types/score";

interface ScoreProviderProps {
  children: ReactNode;
}

const DAY_CHECK_INTERVAL = 30_000;

// ============================================================
// LOCAL DAY TRACKING
// ============================================================

function useLocalDayKey(): string {
  const [dayKey, setDayKey] = useState(
    () => getDayKey(new Date())
  );

  useEffect(() => {
    function refreshDay() {
      const currentDay = getDayKey(new Date());

      setDayKey((previousDay) =>
        previousDay === currentDay
          ? previousDay
          : currentDay
      );
    }

    function handleVisibilityChange() {
      if (document.visibilityState === "visible") {
        refreshDay();
      }
    }

    const intervalId = window.setInterval(
      refreshDay,
      DAY_CHECK_INTERVAL
    );

    window.addEventListener(
      "focus",
      refreshDay
    );

    document.addEventListener(
      "visibilitychange",
      handleVisibilityChange
    );

    refreshDay();

    return () => {
      window.clearInterval(intervalId);

      window.removeEventListener(
        "focus",
        refreshDay
      );

      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange
      );
    };
  }, []);

  return dayKey;
}

// ============================================================
// SCORE PROVIDER
// ============================================================

export function ScoreProvider({
  children,
}: ScoreProviderProps) {
  const {
    user,
    loading: authLoading,
  } = useAuth();

  const {
    games,
    loading: gamesLoading,
    error: gamesError,
  } = useGames();

  const {
    roadmaps,
    errors: roadmapErrors,
    loading: roadmapsLoading,
  } = useAchievementRoadmaps(
    user?.uid,
    games,
    Boolean(user)
  );

  const dayKey = useLocalDayKey();

  const loading =
    authLoading ||
    gamesLoading ||
    roadmapsLoading;

  const roadmapError =
    Object.values(roadmapErrors)[0] ??
    null;

  const sourceError =
    gamesError ?? roadmapError;

  // ==========================================================
  // CALCULATE COMPLETIONIST SCORE
  // ==========================================================

  const result = useMemo(() => {
    if (
      loading ||
      sourceError ||
      !user
    ) {
      return {
        score: null,
        error: sourceError,
      };
    }

    try {
      return {
        score: calculateCompletionistScore(
          games,
          roadmaps,
          new Date()
        ),

        error: null,
      };
    } catch (error) {
      return {
        score: null,
        error: getErrorMessage(error),
      };
    }

    // dayKey intentionally invalidates the score
    // when the local calendar day changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    games,
    roadmaps,
    loading,
    sourceError,
    user,
    dayKey,
  ]);

  const score = result.score;

  const error = result.error;

  // ==========================================================
  // GAME SCORE LOOKUP
  // ==========================================================

  const gameScores = useMemo(() => {
    const result =
      new Map<string, GameScore>();

    if (!score) {
      return result;
    }

    for (const gameScore of score.games) {
      result.set(
        gameScore.gameId,
        gameScore
      );
    }

    return result;
  }, [score]);

  // ==========================================================
  // CONTEXT VALUE
  // ==========================================================

  const value = useMemo<ScoreContextType>(
    () => ({
      score,

      loading,

      error,

      isReady:
        Boolean(user) &&
        !loading &&
        !error &&
        score !== null,

      gameScores,

      getGameScore: (gameId) =>
        gameScores.get(gameId),
    }),
    [
      score,
      loading,
      error,
      user,
      gameScores,
    ]
  );

  return (
    <ScoreContext.Provider value={value}>
      {children}
    </ScoreContext.Provider>
  );
}
