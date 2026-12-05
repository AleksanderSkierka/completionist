
import {
  Target,
  Crown,
} from "lucide-react";

import type {
  ScoreLevelProgress,
} from "../../types/score";

import {
  getXPForLevel,
} from "../../utils/levelUtils";

import "../../styles/score.css";

interface LevelProgressProps {
  level: ScoreLevelProgress;
  compact?: boolean;
  showNextRank?: boolean;
}

const numberFormatter =
  new Intl.NumberFormat("pl-PL");

const percentFormatter =
  new Intl.NumberFormat("pl-PL", {
    maximumFractionDigits: 2,
  });

function formatNumber(value: number): string {
  return numberFormatter.format(value);
}

export default function LevelProgress({
  level,
  compact = false,
  showNextRank = true,
}: LevelProgressProps) {
  const percentage = Math.max(
    0,
    Math.min(100, level.percentage)
  );

  const nextRank = level.nextRank;

  const remainingRankXP = nextRank
    ? Math.max(
        0,
        getXPForLevel(nextRank.minLevel) -
          level.totalXP
      )
    : 0;

  return (
    <div
      className={[
        "score-level-progress",
        compact
          ? "score-level-progress--compact"
          : "",
      ].filter(Boolean).join(" ")}
    >
      <div className="score-level-progress-heading">
        <span>
          Poziom {formatNumber(level.level)}
        </span>

        <span>
          Poziom {formatNumber(level.nextLevel)}
        </span>
      </div>

      <div
        className="score-progress-track"
        role="progressbar"
        aria-label="Postęp do następnego poziomu"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percentage}
        aria-valuetext={
          `${formatNumber(level.earnedXP)} z ` +
          `${formatNumber(level.requiredXP)} XP`
        }
      >
        <div
          className="score-progress-fill"
          style={{
            width: `${percentage}%`,
            backgroundColor: level.rank.color,
          }}
        />
      </div>

      <div className="score-level-progress-footer">
        <span>
          {formatNumber(level.earnedXP)}
          {" / "}
          {formatNumber(level.requiredXP)} XP
        </span>

        <strong
          style={{ color: level.rank.color }}
        >
          {percentFormatter.format(percentage)}%
        </strong>
      </div>

      {!compact && (
        <p className="score-level-remaining">
          Pozostało{" "}
          <strong>
            {formatNumber(level.remainingXP)} XP
          </strong>
          {" "}do następnego poziomu.
        </p>
      )}

      {showNextRank && !compact && (
        <div className="score-next-rank">
          {nextRank ? (
            <>
              <div
                className="score-next-rank-icon"
                style={{ color: nextRank.color }}
              >
                <Target size={25} />
              </div>

              <div className="score-next-rank-content">
                <span>Następna ranga</span>

                <strong
                  style={{ color: nextRank.color }}
                >
                  {nextRank.name}
                </strong>

                <small>
                  Poziom{" "}
                  {formatNumber(nextRank.minLevel)}
                  {" · "}
                  {formatNumber(remainingRankXP)}
                  {" XP do zdobycia"}
                </small>
              </div>
            </>
          ) : (
            <>
              <div
                className="score-next-rank-icon"
                style={{ color: level.rank.color }}
              >
                <Crown size={25} />
              </div>

              <div className="score-next-rank-content">
                <span>Najwyższa ranga</span>

                <strong
                  style={{ color: level.rank.color }}
                >
                  Completionist Legend
                </strong>

                <small>
                  Możesz nadal zdobywać kolejne poziomy.
                </small>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
