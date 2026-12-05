
import type {
  ScoreRank,
  ScoreLevelProgress,
} from "../types/score";

import {
  SCORE_LEVEL_CONFIG,
  SCORE_RANKS,
} from "../config/scoreConfig";


// ============================================================
// INPUT NORMALIZATION
// ============================================================

function normalizeXP(xp: number): number {
  if (!Number.isFinite(xp)) {
    return 0;
  }

  return Math.max(
    0,
    Math.min(
      Number.MAX_SAFE_INTEGER,
      Math.floor(xp)
    )
  );
}


function normalizeLevel(level: number): number {
  if (!Number.isFinite(level)) {
    return SCORE_LEVEL_CONFIG.startingLevel;
  }

  return Math.max(
    SCORE_LEVEL_CONFIG.startingLevel,
    Math.floor(level)
  );
}


// ============================================================
// LEVEL CALCULATIONS
// ============================================================

export function getXPForLevel(
  level: number
): number {
  const normalizedLevel = normalizeLevel(level);

  const steps =
    normalizedLevel -
    SCORE_LEVEL_CONFIG.startingLevel;

  return (
    SCORE_LEVEL_CONFIG.xpMultiplier *
    steps *
    (steps + 1)
  ) / 2;
}


export function getLevelFromXP(
  xp: number
): number {
  const totalXP = normalizeXP(xp);

  const multiplier =
    SCORE_LEVEL_CONFIG.xpMultiplier;

  const steps = Math.floor(
    (
      Math.sqrt(
        1 + (8 * totalXP) / multiplier
      ) - 1
    ) / 2
  );

  let level =
    SCORE_LEVEL_CONFIG.startingLevel +
    steps;

  // Protect against floating-point rounding
  // near exact level thresholds.

  while (
    level > SCORE_LEVEL_CONFIG.startingLevel &&
    getXPForLevel(level) > totalXP
  ) {
    level--;
  }

  while (
    getXPForLevel(level + 1) <= totalXP
  ) {
    level++;
  }

  return level;
}


export function getXPToNextLevel(
  xp: number
): number {
  const totalXP = normalizeXP(xp);

  const level =
    getLevelFromXP(totalXP);

  const nextLevelXP =
    getXPForLevel(level + 1);

  return Math.max(
    0,
    nextLevelXP - totalXP
  );
}


// ============================================================
// PLAYER RANKS
// ============================================================

export function getRankForLevel(
  level: number
): ScoreRank {
  const normalizedLevel =
    normalizeLevel(level);

  for (
    let index = SCORE_RANKS.length - 1;
    index >= 0;
    index--
  ) {
    const rank = SCORE_RANKS[index];

    if (normalizedLevel >= rank.minLevel) {
      return rank;
    }
  }

  return SCORE_RANKS[0];
}


export function getNextRank(
  level: number
): ScoreRank | null {
  const normalizedLevel =
    normalizeLevel(level);

  return (
    SCORE_RANKS.find(
      (rank) =>
        rank.minLevel > normalizedLevel
    ) ?? null
  );
}


export function getRankFromXP(
  xp: number
): ScoreRank {
  return getRankForLevel(
    getLevelFromXP(xp)
  );
}


export function getXPToNextRank(
  xp: number
): number | null {
  const totalXP = normalizeXP(xp);

  const level =
    getLevelFromXP(totalXP);

  const nextRank =
    getNextRank(level);

  if (!nextRank) {
    return null;
  }

  return Math.max(
    0,
    getXPForLevel(nextRank.minLevel) -
      totalXP
  );
}


// ============================================================
// LEVEL PROGRESS
// ============================================================

export function getLevelProgress(
  xp: number
): ScoreLevelProgress {
  const totalXP =
    normalizeXP(xp);

  const level =
    getLevelFromXP(totalXP);

  const nextLevel =
    level + 1;

  const currentLevelXP =
    getXPForLevel(level);

  const nextLevelXP =
    getXPForLevel(nextLevel);

  const earnedXP =
    totalXP - currentLevelXP;

  const requiredXP =
    nextLevelXP - currentLevelXP;

  const remainingXP =
    Math.max(
      0,
      nextLevelXP - totalXP
    );

  const percentage =
    requiredXP > 0
      ? Math.min(
          100,
          Math.max(
            0,
            (earnedXP / requiredXP) * 100
          )
        )
      : 0;

  return {
    level,
    nextLevel,

    totalXP,

    currentLevelXP,
    nextLevelXP,

    earnedXP,
    requiredXP,
    remainingXP,

    percentage,

    rank: getRankForLevel(level),
    nextRank: getNextRank(level),
  };
}


// ============================================================
// COMPLETE PLAYER LEVEL
// ============================================================

export function calculatePlayerLevel(
  xp: number
): ScoreLevelProgress {
  return getLevelProgress(xp);
}
