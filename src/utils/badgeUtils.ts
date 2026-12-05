
import type {
  BadgeCategory,
  BadgeDefinition,
  BadgeMetric,
  BadgeProgress,
  BadgeSummary,
  ScoreStatistics,
  ScoreLevelProgress,
} from "../types/score";

import {
  BADGE_DEFINITIONS,
} from "../config/badgeConfig";


// ============================================================
// METRIC NORMALIZATION
// ============================================================

function normalizeMetric(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }

  return Math.max(
    0,
    Math.min(
      Number.MAX_SAFE_INTEGER,
      Math.floor(value)
    )
  );
}


// ============================================================
// BADGE METRICS
// ============================================================

export function getBadgeMetricValue(
  metric: BadgeMetric,
  statistics: ScoreStatistics,
  level: ScoreLevelProgress
): number {
  const value =
    metric === "level"
      ? level.level
      : statistics[metric];

  return normalizeMetric(value);
}


// ============================================================
// SINGLE BADGE PROGRESS
// ============================================================

export function calculateBadgeProgress(
  badge: BadgeDefinition,
  statistics: ScoreStatistics,
  level: ScoreLevelProgress
): BadgeProgress {
  const current = getBadgeMetricValue(
    badge.metric,
    statistics,
    level
  );

  const target = badge.target;

  const remaining = Math.max(
    0,
    target - current
  );

  const unlocked = current >= target;

  const percentage =
    target > 0
      ? Math.min(
          100,
          (current / target) * 100
        )
      : 100;

  return {
    badge,
    current,
    target,
    remaining,
    percentage,
    unlocked,
  };
}


// ============================================================
// ALL BADGES
// ============================================================

export function calculateBadgeProgressList(
  statistics: ScoreStatistics,
  level: ScoreLevelProgress
): BadgeProgress[] {
  return BADGE_DEFINITIONS.map(
    (badge) =>
      calculateBadgeProgress(
        badge,
        statistics,
        level
      )
  );
}


// ============================================================
// BADGE FILTERING
// ============================================================

export function getUnlockedBadges(
  badges: readonly BadgeProgress[]
): BadgeProgress[] {
  return badges.filter(
    (item) => item.unlocked
  );
}


export function getLockedBadges(
  badges: readonly BadgeProgress[]
): BadgeProgress[] {
  return badges.filter(
    (item) => !item.unlocked
  );
}


export function getBadgesByCategory(
  badges: readonly BadgeProgress[],
  category: BadgeCategory
): BadgeProgress[] {
  return badges
    .filter(
      (item) =>
        item.badge.category === category
    )
    .sort(
      (a, b) =>
        a.badge.tier - b.badge.tier
    );
}


// ============================================================
// NEXT BADGE
// ============================================================

export function getNextBadge(
  badges: readonly BadgeProgress[]
): BadgeProgress | null {
  const locked = getLockedBadges(badges);

  if (locked.length === 0) {
    return null;
  }

  locked.sort((a, b) => {
    // Prefer the badge with the highest
    // completion percentage.

    if (a.percentage !== b.percentage) {
      return b.percentage - a.percentage;
    }

    // Prefer lower tiers when percentages
    // are identical.

    if (a.badge.tier !== b.badge.tier) {
      return a.badge.tier - b.badge.tier;
    }

    // Stable and deterministic fallback.

    return a.badge.id.localeCompare(
      b.badge.id
    );
  });

  return locked[0];
}


export function getNextBadgeInCategory(
  badges: readonly BadgeProgress[],
  category: BadgeCategory
): BadgeProgress | null {
  return (
    getBadgesByCategory(
      badges,
      category
    ).find(
      (item) => !item.unlocked
    ) ?? null
  );
}


// ============================================================
// HIGHEST UNLOCKED TIER
// ============================================================

export function getHighestUnlockedBadge(
  badges: readonly BadgeProgress[],
  category: BadgeCategory
): BadgeProgress | null {
  const unlocked = getBadgesByCategory(
    badges,
    category
  ).filter(
    (item) => item.unlocked
  );

  return (
    unlocked[unlocked.length - 1] ??
    null
  );
}


// ============================================================
// BADGE SUMMARY
// ============================================================

export function calculateBadgeSummary(
  statistics: ScoreStatistics,
  level: ScoreLevelProgress
): BadgeSummary {
  const badges =
    calculateBadgeProgressList(
      statistics,
      level
    );

  const unlockedBadges =
    getUnlockedBadges(badges);

  const lockedBadges =
    getLockedBadges(badges);

  const total = badges.length;

  const unlocked =
    unlockedBadges.length;

  const locked =
    lockedBadges.length;

  const percentage =
    total > 0
      ? (unlocked / total) * 100
      : 0;

  return {
    total,
    unlocked,
    locked,
    percentage,

    badges,
    unlockedBadges,
    lockedBadges,

    nextBadge: getNextBadge(badges),
  };
}


// ============================================================
// NEWLY UNLOCKED BADGES
// ============================================================

export function getNewlyUnlockedBadges(
  previous: BadgeSummary,
  current: BadgeSummary
): BadgeProgress[] {
  const previousIds = new Set(
    previous.unlockedBadges.map(
      (item) => item.badge.id
    )
  );

  return current.unlockedBadges.filter(
    (item) =>
      !previousIds.has(item.badge.id)
  );
}


// ============================================================
// LOST BADGES
// ============================================================

export function getLostBadges(
  previous: BadgeSummary,
  current: BadgeSummary
): BadgeProgress[] {
  const currentIds = new Set(
    current.unlockedBadges.map(
      (item) => item.badge.id
    )
  );

  return previous.unlockedBadges.filter(
    (item) =>
      !currentIds.has(item.badge.id)
  );
}
