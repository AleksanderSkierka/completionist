import {
  Shield,
  Compass,
  Layers,
  Target,
  Swords,
  Trophy,
  Crown,
  Gem,
  Check,
  Lock,
  ArrowRight,
} from "lucide-react";

import type {
  ScoreLevelProgress,
  ScoreRankId,
} from "../../types/score";

import {
  SCORE_RANKS,
} from "../../config/scoreConfig";

import {
  getXPForLevel,
} from "../../utils/levelUtils";

import "../../styles/score.css";

interface RankRoadmapProps {
  level: ScoreLevelProgress;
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

function formatNumber(value: number): string {
  return numberFormatter.format(value);
}

export default function RankRoadmap({
  level,
}: RankRoadmapProps) {
  return (
    <section className="score-panel score-rank-roadmap">
      <div className="score-panel-heading">
        <div>
          <h2>Droga do najwyższej rangi</h2>

          <p>
            Zdobywaj kolejne poziomy i odblokowuj
            nowe rangi.
          </p>
        </div>

        <Crown size={24} />
      </div>

      <div className="score-rank-list">
        {SCORE_RANKS.map((rank) => {
          const Icon = RANK_ICONS[rank.id];

          const isCurrent =
            level.rank.id === rank.id;

          const isNext =
            level.nextRank?.id === rank.id;

          const isUnlocked =
            level.level >= rank.minLevel;

          const requiredXP =
            getXPForLevel(rank.minLevel);

          const remainingXP = Math.max(
            0,
            requiredXP - level.totalXP
          );

          const status = isCurrent
            ? "current"
            : isUnlocked
              ? "unlocked"
              : isNext
                ? "next"
                : "locked";

          return (
            <article
              key={rank.id}
              className={
                `score-rank-row score-rank-row--${status}`
              }
              aria-current={
                isCurrent ? "step" : undefined
              }
            >
              <div
                className="score-rank-icon"
                style={{ color: rank.color }}
              >
                <Icon size={24} />
              </div>

              <div className="score-rank-info">
                <strong
                  style={{
                    color: isUnlocked || isNext
                      ? rank.color
                      : undefined,
                  }}
                >
                  {rank.name}
                </strong>

                <span>
                  Poziom {rank.minLevel}
                  {" · "}
                  {formatNumber(requiredXP)} XP
                </span>

                {isNext && (
                  <small>
                    Pozostało{" "}
                    {formatNumber(remainingXP)} XP
                  </small>
                )}
              </div>

              <div className="score-rank-status">
                {isCurrent ? (
                  <span
                    className="score-rank-current-label"
                    style={{ color: rank.color }}
                  >
                    Aktualna
                  </span>
                ) : isUnlocked ? (
                  <Check
                    size={20}
                    className="score-rank-unlocked-icon"
                    aria-label="Osiągnięta"
                  />
                ) : isNext ? (
                  <ArrowRight
                    size={20}
                    style={{ color: rank.color }}
                    aria-label="Następna ranga"
                  />
                ) : (
                  <Lock
                    size={17}
                    aria-label="Zablokowana"
                  />
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}