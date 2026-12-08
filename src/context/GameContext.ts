import {
  createContext,
  useContext,
} from "react";

import type {
  Game,
  GameInput,
  TrackerStatus,
  GamePriority,
} from "../types";

import type {
  AchievementInput,
} from "../services/achievementService";

export {
  getGameProgress,
} from "../utils/gameProgress";

export interface GameActionsContextType {
  updateTracker: (
    gameId: string,
    patch: {
      trackerStatus?: TrackerStatus;
      priority?: GamePriority;
    }
  ) => Promise<void>;
  addGame: (
    input: GameInput
  ) => Promise<string>;

  editGame: (
    gameId: string,
    input: GameInput
  ) => Promise<void>;

  removeGame: (
    gameId: string
  ) => Promise<void>;

  toggleAchievement: (
    gameId: string,
    achievementId: string
  ) => Promise<void>;

  addAchievement: (
    gameId: string,
    input: AchievementInput
  ) => Promise<string>;

  editAchievement: (
    gameId: string,
    achievementId: string,
    input: AchievementInput
  ) => Promise<void>;

  removeAchievement: (
    gameId: string,
    achievementId: string
  ) => Promise<void>;

  changeProgress: (
    gameId: string,
    achievementId: string,
    delta: number
  ) => Promise<void>;

  toggleSubtask: (
    gameId: string,
    achievementId: string,
    subtaskId: string
  ) => Promise<void>;

  saveNotes: (
    gameId: string,
    achievementId: string,
    notes: string
  ) => Promise<void>;

  clearError: () => void;
}

export interface GameContextType extends GameActionsContextType {
  games: Game[];
  wishlistGames: Game[];
  trackerGames: Game[];
  loading: boolean;
  error: string | null;
}

export const GameActionsContext =
  createContext<GameActionsContextType | null>(null);

export const GameContext =
  createContext<GameContextType | null>(null);

export function useGames() {
  const context = useContext(GameContext);

  if (!context) {
    throw new Error(
      "useGames musi być używany wewnątrz GameProvider."
    );
  }

  return context;
}

export function useGameActions() {
  const context = useContext(GameActionsContext);
  if (!context) {
    throw new Error("useGameActions musi być używany wewnątrz GameProvider.");
  }
  return context;
}
