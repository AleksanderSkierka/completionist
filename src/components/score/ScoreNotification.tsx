import { useSettings } from "../../hooks/useSettings";

import {
  useEffect,
  useState,
} from "react";

import type {
  CSSProperties,
} from "react";

import {
  createPortal,
} from "react-dom";

import {
  Zap,
  ArrowUp,
  Trophy,
  Medal,
  X,
  Shield,
  Compass,
  Layers,
  Target,
  Swords,
  Crown,
  Gem,
  Flame,
  Route,
  Puzzle,
  Gamepad2,
} from "lucide-react";

import type {
  CompletionistScore,
  ScoreNotification as Notification,
  ScoreNotificationType,
  ScoreRankId,
  BadgeCategory,
} from "../../types/score";

import {
  useAuth,
} from "../../context/AuthContext";

import {
  useCompletionistScore,
} from "../../hooks/useCompletionistScore";

import {
  useScoreNotifications,
} from "../../hooks/useScoreNotifications";

import {
  SCORE_NOTIFICATION_CONFIG,
} from "../../config/notificationConfig";

import {
  BADGE_TIERS,
} from "../../config/badgeConfig";

import "../../styles/score-notifications.css";

const notificationLabels: Record<
  ScoreNotificationType,
  string
> = {
  xp_gained: "EXPERIENCE GAINED",
  level_up: "LEVEL UP!",
  rank_up: "RANK UP!",
  badge_unlocked: "BADGE UNLOCKED!",
};

const rankIcons = {
  rookie: Shield,
  explorer: Compass,
  collector: Layers,
  achievement_hunter: Target,
  elite_hunter: Swords,
  completion_master: Trophy,
  grandmaster: Crown,
  completionist_legend: Gem,
} satisfies Record<ScoreRankId, typeof Shield>;

const badgeIcons = {
  achievement_collector: Medal,
  perfectionist: Trophy,
  legend_hunter: Gem,
  on_fire: Flame,
  roadmap_master: Route,
  dlc_conqueror: Puzzle,
  game_explorer: Gamepad2,
  veteran: Shield,
} satisfies Record<BadgeCategory, typeof Medal>;

interface NotificationCardProps {
  notification: Notification;
  onDismiss: (id: string) => void;
}


// ============================================================
// NOTIFICATION EMBLEM
// ============================================================

function NotificationEmblem({
  notification,
}: {
  notification: Notification;
}) {
  if (
    notification.type === "level_up" &&
    notification.level !== undefined
  ) {
    const level =
      new Intl.NumberFormat("pl-PL")
        .format(notification.level);

    return (
      <svg
        className="score-toast-level"
        viewBox="0 0 100 110"
        aria-hidden="true"
      >
        <path
          d="M50 4 L94 28 L94 79 L50 106 L6 79 L6 28 Z"
          fill="currentColor"
          fillOpacity="0.08"
          stroke="currentColor"
          strokeWidth="2"
        />

        <text
          x="50"
          y="37"
          textAnchor="middle"
          fontSize="12"
          fill="currentColor"
        >
          LEVEL
        </text>

        <text
          x="50"
          y="76"
          textAnchor="middle"
          fontSize={level.length > 4 ? 18 : 34}
          fontWeight="750"
          fill="currentColor"
        >
          {level}
        </text>
      </svg>
    );
  }

  if (
    notification.type === "rank_up" &&
    notification.rank
  ) {
    const Icon =
      rankIcons[notification.rank.id];

    return <Icon size={28} aria-hidden="true" />;
  }

  if (
    notification.type === "badge_unlocked" &&
    notification.badge
  ) {
    const badge = notification.badge;

    const Icon = badgeIcons[badge.category];

    return (
      <div className="score-toast-badge-emblem">
        <Icon size={25} aria-hidden="true" />

        <span>
          {BADGE_TIERS[badge.tier].roman}
        </span>
      </div>
    );
  }

  const Icon =
    notification.type === "xp_gained"
      ? Zap
      : notification.type === "level_up"
        ? ArrowUp
        : notification.type === "rank_up"
          ? Trophy
          : Medal;

  return <Icon size={28} aria-hidden="true" />;
}


// ============================================================
// SINGLE NOTIFICATION
// ============================================================

function NotificationCard({
  notification,
  onDismiss,
}: NotificationCardProps) {
  const [hovered, setHovered] =
    useState(false);

  const [focused, setFocused] =
    useState(false);

  const paused = hovered || focused;

  const { settings } = useSettings();

  const duration =
    settings.notifications.duration * 1000;

  useEffect(() => {
    if (paused) {
      return;
    }

    const timeoutId = window.setTimeout(
      () => onDismiss(notification.id),
      duration
    );

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [
    notification.id,
    duration,
    onDismiss,
    paused,
  ]);

  const color =
    notification.badge?.color ??
    (
      notification.type === "rank_up"
        ? notification.rank?.color
        : undefined
    ) ??
    SCORE_NOTIFICATION_CONFIG.colors[
      notification.type
    ];

  const style = {
    "--toast-color": color,
    "--toast-duration": `${duration}ms`,
  } as CSSProperties;

  return (
    <article
      className={
        `score-toast score-toast--${notification.type}`
      }
      style={style}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(event) => {
        if (
          !event.currentTarget.contains(
            event.relatedTarget
          )
        ) {
          setFocused(false);
        }
      }}
    >
      <div className="score-toast-icon">
        <NotificationEmblem
          notification={notification}
        />
      </div>

      <div className="score-toast-content">
        <span className="score-toast-label">
          {notificationLabels[notification.type]}
        </span>

        <strong className="score-toast-title">
          {notification.title}
        </strong>

        <p className="score-toast-description">
          {notification.description}
        </p>
      </div>

      <button
        type="button"
        className="score-toast-close"
        aria-label={
          `Zamknij powiadomienie: ${notification.title}`
        }
        onClick={() => onDismiss(notification.id)}
      >
        <X size={17} aria-hidden="true" />
      </button>

      {!paused && (
        <div
          className="score-toast-timer"
          aria-hidden="true"
        />
      )}
    </article>
  );
}


// ============================================================
// NOTIFICATION SESSION
// ============================================================

function NotificationSession({
  score,
}: {
  score: CompletionistScore;
}) {
  const {
    visible,
    pendingCount,
    dismiss,
    clearAll,
  } = useScoreNotifications(score);

  return createPortal(
    <div
      className="score-notification-stack"
      aria-label="Powiadomienia Completionist"
    >
      <div
        className="score-notification-live"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {visible.map((notification) => (
          <span key={notification.id}>
            {notification.title}.{" "}
            {notification.description}.{" "}
          </span>
        ))}
      </div>

      {visible.map((notification) => (
        <NotificationCard
          key={notification.id}
          notification={notification}
          onDismiss={dismiss}
        />
      ))}

      {pendingCount > 0 && (
        <div className="score-notification-pending">
          <span>
            W kolejce: {pendingCount}
          </span>

          <button
            type="button"
            onClick={clearAll}
          >
            Zamknij wszystkie
          </button>
        </div>
      )}
    </div>,
    document.body
  );
}


// ============================================================
// GLOBAL NOTIFICATION COMPONENT
// ============================================================

export default function ScoreNotification() {
  const { user } = useAuth();

  const { settings } = useSettings();

  const {
    score,
    isReady,
    error,
  } = useCompletionistScore();

  if (
    !user ||
    !settings.notifications.enabled ||
    !score ||
    !isReady ||
    error
  ) {
    return null;
  }

  return (
    <NotificationSession
      key={user.uid}
      score={score}
    />
  );
}