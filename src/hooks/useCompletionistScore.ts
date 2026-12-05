
import { useContext } from "react";

import {
  ScoreContext,
} from "../context/ScoreContext";

import type {
  ScoreContextType,
} from "../context/ScoreContext";

export function useCompletionistScore():
  ScoreContextType {
  const context =
    useContext(ScoreContext);

  if (!context) {
    throw new Error(
      "useCompletionistScore musi być używany " +
      "wewnątrz ScoreProvider."
    );
  }

  return context;
}
