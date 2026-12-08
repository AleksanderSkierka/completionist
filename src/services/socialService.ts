import {
  doc,
  getDoc,
  setDoc,
  onSnapshot,
  serverTimestamp,
} from "firebase/firestore";

import { db } from "../lib/firebase";

import type {
  CompletionistScore,
} from "../types/score";

import type {
  SocialStatistics,
} from "../types/social";

export type SocialStatisticsInput =
  Omit<SocialStatistics, "updatedAt">;

/* =========================================
   FIREBASE REFERENCES
   ========================================= */

function getDatabase() {
  if (!db) {
    throw new Error(
      "Firebase nie został zainicjalizowany."
    );
  }

  return db;
}

function statisticsRef(userId: string) {
  return doc(
    getDatabase(),
    "socialStatistics",
    userId
  );
}

/* =========================================
   BUILD SOCIAL STATISTICS
   ========================================= */

export function buildSocialStatistics(
  score: CompletionistScore
): SocialStatisticsInput {
  const unlockedBadgeIds =
    score.badges.unlockedBadges
      .map(item => item.badge.id)
      .sort();

  return {
    schemaVersion: 1,

    totalXP: score.totalXP,
    level: score.level.level,
    rankId: score.level.rank.id,

    totalGames:
      score.statistics.totalGames,

    completedGames:
      score.statistics.completedGames,

    totalAchievements:
      score.statistics.totalAchievements,

    completedAchievements:
      score.statistics.completedAchievements,

    unlockedBadges:
      unlockedBadgeIds.length,

    unlockedBadgeIds,
  };
}

/* =========================================
   STATISTICS COMPARISON
   ========================================= */

function statisticsAreEqual(
  current: SocialStatistics,
  next: SocialStatisticsInput
): boolean {
  return (
    current.schemaVersion === next.schemaVersion &&
    current.totalXP === next.totalXP &&
    current.level === next.level &&
    current.rankId === next.rankId &&
    current.totalGames === next.totalGames &&
    current.completedGames === next.completedGames &&
    current.totalAchievements ===
      next.totalAchievements &&
    current.completedAchievements ===
      next.completedAchievements &&
    current.unlockedBadges === next.unlockedBadges &&
    JSON.stringify(current.unlockedBadgeIds) ===
      JSON.stringify(next.unlockedBadgeIds)
  );
}

/* =========================================
   SYNCHRONIZE STATISTICS
   ========================================= */

export async function syncSocialStatistics(
  userId: string,
  statistics: SocialStatisticsInput
): Promise<void> {
  const reference = statisticsRef(userId);

  const snapshot = await getDoc(reference);

  if (snapshot.exists()) {
    const current =
      snapshot.data() as SocialStatistics;

    if (
      statisticsAreEqual(current, statistics)
    ) {
      return;
    }
  }

  await setDoc(reference, {
    ...statistics,
    updatedAt: serverTimestamp(),
  });
}

/* =========================================
   READ STATISTICS
   ========================================= */

export async function getSocialStatistics(
  userId: string
): Promise<SocialStatistics | null> {
  const snapshot = await getDoc(
    statisticsRef(userId)
  );

  return snapshot.exists()
    ? snapshot.data() as SocialStatistics
    : null;
}

/* =========================================
   REAL-TIME STATISTICS
   ========================================= */

export function subscribeToSocialStatistics(
  userId: string,
  onChange: (
    statistics: SocialStatistics | null
  ) => void,
  onError: (error: Error) => void
) {
  return onSnapshot(
    statisticsRef(userId),

    snapshot => {
      onChange(
        snapshot.exists()
          ? snapshot.data() as SocialStatistics
          : null
      );
    },

    onError
  );
}
