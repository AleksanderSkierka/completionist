
import type { Game } from "../types";

import type {
  Roadmap,
} from "../types/roadmap";

import type {
  CompletionistScore,
} from "../types/score";

import {
  calculateScoreData,
} from "./scoreUtils";

import {
  calculatePlayerLevel,
} from "./levelUtils";

import {
  calculateBadgeSummary,
} from "./badgeUtils";


// ============================================================
// COMPLETE COMPLETIONIST SCORE
// ============================================================

export function calculateCompletionistScore(
  games: Game[],
  roadmaps: Readonly<Record<string, Roadmap>> = {},
  now = new Date()
): CompletionistScore {
  const scoreData =
    calculateScoreData(
      games,
      roadmaps,
      now
    );

  const level =
    calculatePlayerLevel(
      scoreData.totalXP
    );

  const badges =
    calculateBadgeSummary(
      scoreData.statistics,
      level
    );

  return {
    totalXP: scoreData.totalXP,

    level,

    breakdown: scoreData.breakdown,

    statistics: scoreData.statistics,

    games: scoreData.games,

    badges,
  };
}
