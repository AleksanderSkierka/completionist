
import type {
  CompletionistScore,
  ScoreNotification,
} from "../types/score";

import {
  getNewlyUnlockedBadges,
} from "./badgeUtils";

import {
  SCORE_NOTIFICATION_CONFIG,
} from "../config/notificationConfig";

const formatter = new Intl.NumberFormat("pl-PL");

export function detectScoreNotifications(
  previous: CompletionistScore | null,
  current: CompletionistScore,
  batchId: string,
  now = new Date()
): ScoreNotification[] {
  if (!previous) {
    return [];
  }

  const notifications: ScoreNotification[] = [];

  const createdAt = now.toISOString();

  const gainedXP =
    current.totalXP - previous.totalXP;

  // XP GAINED

  if (gainedXP > 0) {
    notifications.push({
      id: `${batchId}-xp`,
      type: "xp_gained",
      title: `+${formatter.format(gainedXP)} XP`,
      description: "Twoja punktacja wzrosła.",
      xp: gainedXP,
      createdAt,
    });
  }

  // LEVEL UP

  if (
    current.level.level >
    previous.level.level
  ) {
    notifications.push({
      id: `${batchId}-level`,
      type: "level_up",
      title:
        `Osiągnięto poziom ` +
        formatter.format(current.level.level),
      description:
        "Gratulacje! Awans na kolejny poziom.",
      level: current.level.level,
      rank: current.level.rank,
      createdAt,
    });
  }

  // RANK UP

  if (
    current.level.rank.minLevel >
    previous.level.rank.minLevel
  ) {
    notifications.push({
      id: `${batchId}-rank`,
      type: "rank_up",
      title: current.level.rank.name,
      description:
        "Odblokowano nową rangę!",
      rank: current.level.rank,
      level: current.level.level,
      createdAt,
    });
  }

  // BADGE UNLOCKED

  const newBadges = getNewlyUnlockedBadges(
    previous.badges,
    current.badges
  );

  if (newBadges.length === 1) {
    const badge = newBadges[0].badge;

    notifications.push({
      id: `${batchId}-badge-${badge.id}`,
      type: "badge_unlocked",
      title: badge.name,
      description: badge.description,
      badge,
      createdAt,
    });
  }

  if (newBadges.length > 1) {
    notifications.push({
      id: `${batchId}-badges`,
      type: "badge_unlocked",
      title:
        `Nowe odznaki: ${newBadges.length}`,
      description: newBadges
        .map((item) => item.badge.name)
        .join(", "),
      createdAt,
    });
  }

  return notifications;
}


// ============================================================
// NOTIFICATION QUEUE
// ============================================================

export function enqueueScoreNotifications(
  queue: readonly ScoreNotification[],
  incoming: readonly ScoreNotification[]
): ScoreNotification[] {
  const result = [...queue];

  const ids = new Set(
    result.map((notification) => notification.id)
  );

  for (const notification of incoming) {
    if (ids.has(notification.id)) {
      continue;
    }

    result.push(notification);
    ids.add(notification.id);
  }

  const {
    maxVisible,
    maxQueued,
  } = SCORE_NOTIFICATION_CONFIG;

  const limit = maxVisible + maxQueued;

  if (result.length <= limit) {
    return result;
  }

  // Preserve currently visible notifications.
  // Keep the most recent pending notifications.

  return [
    ...result.slice(0, maxVisible),
    ...result.slice(-maxQueued),
  ];
}


export function removeScoreNotification(
  queue: readonly ScoreNotification[],
  id: string
): ScoreNotification[] {
  return queue.filter(
    (notification) => notification.id !== id
  );
}


export function getVisibleScoreNotifications(
  queue: readonly ScoreNotification[]
): ScoreNotification[] {
  return queue.slice(
    0,
    SCORE_NOTIFICATION_CONFIG.maxVisible
  );
}


export function getNotificationDuration(
  type: ScoreNotification["type"]
): number {
  return SCORE_NOTIFICATION_CONFIG.durations[type];
}
