
import {
  Medal,
  Trophy,
  Gem,
  Flame,
  Route,
  Puzzle,
  Gamepad2,
  Shield,
  Lock,
  CircleCheck,
} from "lucide-react";

import type { CSSProperties } from "react";

import type {
  BadgeCategory,
  BadgeProgress,
} from "../../types/score";

import {
  BADGE_TIERS,
} from "../../config/badgeConfig";

import "../../styles/badges.css";

interface BadgeCardProps {
  progress: BadgeProgress;
  onSelect?: (progress: BadgeProgress) => void;
  highlighted?: boolean;
}

const BADGE_ICONS = {
  achievement_collector: Medal,
  perfectionist: Trophy,
  legend_hunter: Gem,
  on_fire: Flame,
  roadmap_master: Route,
  dlc_conqueror: Puzzle,
  game_explorer: Gamepad2,
  veteran: Shield,
} satisfies Record<BadgeCategory, typeof Medal>;

const numberFormatter = new Intl.NumberFormat("pl-PL");

const percentageFormatter = new Intl.NumberFormat(
  "pl-PL",
  {
    maximumFractionDigits: 1,
  }
);

export default function BadgeCard({
  progress,
  onSelect,
  highlighted = false,
}: BadgeCardProps) {
  const {
    badge,
    current,
    target,
    percentage,
    unlocked,
  } = progress;

  const Icon = BADGE_ICONS[badge.category];

  const tier = BADGE_TIERS[badge.tier];

  const styles = {
    "--badge-color": badge.color,
    "--badge-category-color": badge.categoryColor,
  } as CSSProperties;

  const className = [
    "score-badge-card",
    unlocked
      ? "score-badge-card--unlocked"
      : "score-badge-card--locked",
    highlighted
      ? "score-badge-card--highlighted"
      : "",
    onSelect
      ? "score-badge-card--interactive"
      : "",
  ]
    .filter(Boolean)
    .join(" ");

  const content = (
    <>
      <span className="score-badge-card-status">
        {unlocked ? (
          <CircleCheck size={17} />
        ) : (
          <Lock size={15} />
        )}
      </span>

      <span
        className="score-badge-emblem"
        aria-hidden="true"
      >
        <svg
          className="score-badge-emblem-svg"
          viewBox="0 0 100 110"
        >
          <path
            className="score-badge-emblem-outer"
            d="M50 4 L94 28 L94 79 L50 106 L6 79 L6 28 Z"
          />

          <path
            className="score-badge-emblem-inner"
            d="M50 12 L86 33 L86 74 L50 97 L14 74 L14 33 Z"
          />

          <text
            x="50"
            y="88"
            textAnchor="middle"
            className="score-badge-emblem-tier"
          >
            {tier.roman}
          </text>
        </svg>

        <span className="score-badge-emblem-icon">
          <Icon size={34} strokeWidth={1.7} />
        </span>
      </span>

      <span className="score-badge-card-name">
        {badge.name}
      </span>

      <span className="score-badge-card-tier">
        {tier.name}
      </span>

      <span className="score-badge-card-state">
        {unlocked ? "Zdobyta" : "Zablokowana"}
      </span>

      {highlighted && !unlocked && (
        <span className="score-badge-card-next">
          Najbliższa odznaka
        </span>
      )}

      <span className="score-badge-card-progress">
        <span
          className="score-badge-card-track"
          aria-hidden="true"
        >
          <span
            className="score-badge-card-fill"
            style={{
              width: `${percentage}%`,
            }}
          />
        </span>

        <span className="score-badge-card-progress-info">
          <span>
            {numberFormatter.format(
              Math.min(current, target)
            )}
            {" / "}
            {numberFormatter.format(target)}
          </span>

          <span>
            {percentageFormatter.format(percentage)}%
          </span>
        </span>
      </span>
    </>
  );

  const accessibleLabel =
    `${badge.name}, ${tier.name}, ` +
    `${unlocked ? "zdobyta" : "zablokowana"}, ` +
    `postęp ${numberFormatter.format(current)} ` +
    `z ${numberFormatter.format(target)}.`;

  if (onSelect) {
    return (
      <button
        type="button"
        className={className}
        style={styles}
        onClick={() => onSelect(progress)}
        aria-label={`${accessibleLabel} Pokaż szczegóły.`}
      >
        {content}
      </button>
    );
  }

  return (
    <article
      className={className}
      style={styles}
      aria-label={accessibleLabel}
    >
      {content}
    </article>
  );
}
