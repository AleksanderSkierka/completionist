
import type { CSSProperties } from "react";

import {
  Shield,
  Compass,
  Layers,
  Target,
  Swords,
  Trophy,
  Crown,
  Gem,
} from "lucide-react";

import type {
  ScoreLevelProgress,
  ScoreRankId,
} from "../../types/score";

import "../..//styles/score.css";

type LevelBadgeSize =
  | "small"
  | "medium"
  | "large";

interface LevelBadgeProps {
  level: ScoreLevelProgress;
  size?: LevelBadgeSize;
  showRank?: boolean;
  className?: string;
}

const RANK_ICONS = {
  rookie: Shield,
  explorer: Compass,
  collector: Layers,
  achievement_hunter: Target,
  elite_hunter: Swords,
  completion_master: Trophy,
  grandmaster: Crown,
  completionist_legend: Gem,
} satisfies Record<ScoreRankId, typeof Shield>;

const numberFormatter =
  new Intl.NumberFormat("pl-PL");

export default function LevelBadge({
  level,
  size = "medium",
  showRank = true,
  className = "",
}: LevelBadgeProps) {
  const { rank } = level;

  const RankIcon = RANK_ICONS[rank.id];

  const formattedLevel =
    numberFormatter.format(level.level);

  const fontSize =
    formattedLevel.length > 6
      ? 15
      : formattedLevel.length > 4
        ? 22
        : formattedLevel.length > 3
          ? 28
          : 36;

  const style = {
    "--score-rank-color": rank.color,
  } as CSSProperties;

  return (
    <div
      className={[
        "score-level-badge",
        `score-level-badge--${size}`,
        className,
      ].filter(Boolean).join(" ")}
      style={style}
      role="img"
      aria-label={
        `Poziom ${formattedLevel}, ranga ${rank.name}`
      }
    >
      <div
        className="score-level-badge-emblem"
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 100 110"
          className="score-level-badge-svg"
          focusable="false"
        >
          <path
            d="M50 4 L94 28 L94 79 L50 106 L6 79 L6 28 Z"
            className="score-level-badge-outer"
          />

          <path
            d="M50 12 L86 33 L86 74 L50 97 L14 74 L14 33 Z"
            className="score-level-badge-inner"
          />

          <text
            x="50"
            y="39"
            textAnchor="middle"
            className="score-level-badge-label"
          >
            LEVEL
          </text>

          <text
            x="50"
            y="74"
            textAnchor="middle"
            fontSize={fontSize}
            className="score-level-badge-number"
          >
            {formattedLevel}
          </text>
        </svg>
      </div>

      {showRank && (
        <div
          className="score-level-badge-rank"
          aria-hidden="true"
        >
          <RankIcon size={16} />

          <span>{rank.name}</span>
        </div>
      )}
    </div>
  );
}
