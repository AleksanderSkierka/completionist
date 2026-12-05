
import type {
  ScoreNotificationType,
} from "../types/score";

export const SCORE_NOTIFICATION_CONFIG = {
  maxVisible: 3,
  maxQueued: 12,
  debounceMs: 800,

  durations: {
    xp_gained: 3000,
    level_up: 5000,
    rank_up: 6000,
    badge_unlocked: 6000,
  },

  colors: {
    xp_gained: "#66c0f4",
    level_up: "#66c0f4",
    rank_up: "#b49ae8",
    badge_unlocked: "#e8bd68",
  },
} as const satisfies {
  maxVisible: number;
  maxQueued: number;
  debounceMs: number;
  durations: Record<ScoreNotificationType, number>;
  colors: Record<ScoreNotificationType, string>;
};
