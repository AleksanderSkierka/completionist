
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import type {
  CompletionistScore,
  ScoreNotification,
} from "../types/score";

import {
  SCORE_NOTIFICATION_CONFIG,
} from "../config/notificationConfig";

import {
  detectScoreNotifications,
  enqueueScoreNotifications,
  removeScoreNotification,
  getVisibleScoreNotifications,
} from "../utils/scoreNotificationUtils";

export function useScoreNotifications(
  score: CompletionistScore
) {
  const [queue, setQueue] =
    useState<ScoreNotification[]>([]);

  const previousScore =
    useRef<CompletionistScore | null>(null);

  const sequence = useRef(0);

  useEffect(() => {
    // Initial score is a baseline.
    // Never notify about historical progress.

    if (previousScore.current === null) {
      previousScore.current = score;
      return;
    }

    // Wait for related score updates to settle.

    const timeoutId = window.setTimeout(() => {
      const previous = previousScore.current;

      previousScore.current = score;

      sequence.current += 1;

      const batchId =
        `score-${Date.now()}-${sequence.current}`;

      const notifications =
        detectScoreNotifications(
          previous,
          score,
          batchId
        );

      if (notifications.length === 0) {
        return;
      }

      setQueue((currentQueue) =>
        enqueueScoreNotifications(
          currentQueue,
          notifications
        )
      );
    }, SCORE_NOTIFICATION_CONFIG.debounceMs);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [score]);

  const dismiss = useCallback((id: string) => {
    setQueue((currentQueue) =>
      removeScoreNotification(
        currentQueue,
        id
      )
    );
  }, []);

  const clearAll = useCallback(() => {
    setQueue([]);
  }, []);

  const visible =
    getVisibleScoreNotifications(queue);

  return {
    visible,
    pendingCount: queue.length - visible.length,
    dismiss,
    clearAll,
  };
}
