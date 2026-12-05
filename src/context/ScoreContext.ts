
import { createContext } from "react";

import type {
  CompletionistScore,
  GameScore,
} from "../types/score";

export interface ScoreContextType {
  score: CompletionistScore | null;

  loading: boolean;

  error: string | null;

  isReady: boolean;

  gameScores: ReadonlyMap<string, GameScore>;

  getGameScore: (
    gameId: string
  ) => GameScore | undefined;
}

export const ScoreContext =
  createContext<ScoreContextType | null>(null);
