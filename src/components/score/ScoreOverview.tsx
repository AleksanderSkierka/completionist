
import { Zap } from "lucide-react";

import type {
  CSSProperties,
} from "react";

import type {
  CompletionistScore,
} from "../../types/score";

import LevelBadge from "./LevelBadge";
import LevelProgress from "./LevelProgress";

import "../../styles/score.css";

interface ScoreOverviewProps {
  score: CompletionistScore;
  compact?: boolean;
}

const numberFormatter =
  new Intl.NumberFormat("pl-PL");

export default function ScoreOverview({
  score,
  compact = false,
}: ScoreOverviewProps) {
  const { level } = score;

  const style = {
    "--score-rank-color": level.rank.color,
  } as CSSProperties;

  return (
    <section
      className={[
        "score-overview",
        compact
          ? "score-overview--compact"
          : "",
      ].filter(Boolean).join(" ")}
      style={style}
      aria-label="Completionist Score"
    >
      <div className="score-overview-main">
        <LevelBadge
          level={level}
          size={compact ? "medium" : "large"}
          showRank={false}
        />

        <div className="score-overview-info">
          <span className="score-overview-eyebrow">
            COMPLETIONIST SCORE
          </span>

          <h2 className="score-overview-rank">
            {level.rank.name}
          </h2>

          <div className="score-overview-xp">
            <Zap
              size={compact ? 20 : 28}
              aria-hidden="true"
            />

            <strong>
              {numberFormatter.format(score.totalXP)}
            </strong>

            <span>XP</span>
          </div>

          {!compact && (
            <p className="score-overview-description">
              Twój całkowity wynik za zdobyte
              osiągnięcia i ukończone cele.
            </p>
          )}
        </div>
      </div>

      <LevelProgress
        level={level}
        compact={compact}
        showNextRank={!compact}
      />
    </section>
  );
}
