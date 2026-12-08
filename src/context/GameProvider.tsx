import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";

import {
  GameContext,
  GameActionsContext,
} from "./GameContext";

import type {
  GameContextType,
  GameActionsContextType,
} from "./GameContext";

import { useAuth } from "./AuthContext";

import type { Game } from "../types";

import {
  createGame,
  updateGameTracker,
  updateGame,
  deleteGame,
  subscribeToGames,
  toggleAchievement,
} from "../services/gameService";

import {
  createAchievement,
  updateAchievement,
  deleteAchievement,
  changeAchievementProgress,
  toggleAchievementSubtask,
  updateAchievementNotes,
} from "../services/achievementService";

import {
  getErrorMessage,
} from "../utils/achievementUtils";

function GameStore({
  children,
  userId,
}: {
  children: ReactNode;
  userId: string;
}) {
  const [games, setGames] = useState<Game[]>([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] =
    useState<string | null>(null);

  const [retryKey, setRetryKey] =
    useState(0);

  useEffect(() => {
    return subscribeToGames(
      userId,
      (updatedGames) => {
        setGames(updatedGames);
        setLoading(false);
      },
      (subscriptionError) => {
        setError(
          getErrorMessage(subscriptionError)
        );

        setLoading(false);
      }
    );
  }, [userId, retryKey]);

  const actions = useMemo<GameActionsContextType>(() => ({
    updateTracker: (gameId, patch) =>
      updateGameTracker(userId, gameId, patch),

    addGame: (input) =>
      createGame(userId, input),

    editGame: (gameId, input) =>
      updateGame(userId, gameId, input),

    removeGame: (gameId) =>
      deleteGame(userId, gameId),

    toggleAchievement: (
      gameId,
      achievementId
    ) =>
      toggleAchievement(
        userId,
        gameId,
        achievementId
      ),

    addAchievement: (gameId, input) =>
      createAchievement(
        userId,
        gameId,
        input
      ),

    editAchievement: (
      gameId,
      achievementId,
      input
    ) =>
      updateAchievement(
        userId,
        gameId,
        achievementId,
        input
      ),

    removeAchievement: (
      gameId,
      achievementId
    ) =>
      deleteAchievement(
        userId,
        gameId,
        achievementId
      ),

    changeProgress: (
      gameId,
      achievementId,
      delta
    ) =>
      changeAchievementProgress(
        userId,
        gameId,
        achievementId,
        delta
      ),

    toggleSubtask: (
      gameId,
      achievementId,
      subtaskId
    ) =>
      toggleAchievementSubtask(
        userId,
        gameId,
        achievementId,
        subtaskId
      ),

    saveNotes: (
      gameId,
      achievementId,
      notes
    ) =>
      updateAchievementNotes(
        userId,
        gameId,
        achievementId,
        notes
      ),

    clearError: () => setError(null),
  }), [userId]);

  const value = useMemo<GameContextType>(() => ({
    games: games.filter(
      game => game.trackerStatus !== "wishlist"
    ),
    wishlistGames: games.filter(
      game => game.trackerStatus === "wishlist"
    ),
    trackerGames: games,
    loading,
    error,
    ...actions,
  }), [games, loading, error, actions]);

  function retryConnection() {
    setError(null);
    setLoading(true);
    setRetryKey((previous) => previous + 1);
  }

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner" />
        <p>Synchronizowanie biblioteki...</p>
      </div>
    );
  }

  return (
    <GameActionsContext.Provider value={actions}>
    <GameContext.Provider value={value}>
      {error && (
        <div
          className="global-error"
          role="alert"
        >
          <span>
            Błąd Firestore: {error}
          </span>

          <button onClick={retryConnection}>
            Ponów
          </button>

          <button
            onClick={() => setError(null)}
          >
            Zamknij
          </button>
        </div>
      )}

      {children}
    </GameContext.Provider>
    </GameActionsContext.Provider>
  );
}

export function GameProvider({
  children,
}: {
  children: ReactNode;
}) {
  const { user } = useAuth();

  if (!user) {
    return (
      <div className="loading-screen">
        <p>
          Zaloguj się, aby uzyskać dostęp
          do biblioteki.
        </p>
      </div>
    );
  }

  return (
    <GameStore
      key={user.uid}
      userId={user.uid}
    >
      {children}
    </GameStore>
  );
}