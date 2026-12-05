
import {
  ArrowRight,
  Medal,
  Flame,
  Gem,
  Trophy,
  Target,
  Crown,
  AlertTriangle,
} from "lucide-react";

import type { LucideIcon } from "lucide-react";

import { Link } from "react-router-dom";

import {
  useCompletionistScore,
} from "../../hooks/useCompletionistScore";

import {
  getXPToNextRank,
} from "../../utils/levelUtils";

import {
  BADGE_TIERS,
} from "../../config/badgeConfig";

import ScoreOverview from "./ScoreOverview";

import "../../styles/dashboard-score.css";

interface DashboardMetricProps {
  title: string;
  value: string;
  description: string;
  icon: LucideIcon;
  color: string;
  percentage?: number;
}

const numberFormatter =
  new Intl.NumberFormat("pl-PL");

const percentFormatter =
  new Intl.NumberFormat("pl-PL", {
    maximumFractionDigits: 1,
  });

function formatNumber(value: number): string {
  return numberFormatter.format(value);
}

function formatPercentage(value: number): string {
  return percentFormatter.format(value);
}

function DashboardMetric({
  title,
  value,
  description,
  icon: Icon,
  color,
  percentage,
}: DashboardMetricProps) {
  return (
    <article className="dash-score-metric">
      <div className="dash-score-metric-heading">
        <span>{title}</span>

        <div
          className="dash-score-metric-icon"
          style={{ color }}
        >
          <Icon size={21} aria-hidden="true" />
        </div>
      </div>

      <strong
        className="dash-score-metric-value"
        style={{ color }}
      >
        {value}
      </strong>

      {percentage !== undefined && (
        <div
          className="score-progress-track score-progress-track--small"
          role="progressbar"
          aria-label={title}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percentage}
        >
          <div
            className="score-progress-fill"
            style={{
              width: `${percentage}%`,
              backgroundColor: color,
            }}
          />
        </div>
      )}

      <span className="dash-score-metric-description">
        {description}
      </span>
    </article>
  );
}

export default function DashboardScore() {
  const {
    score,
    loading,
    error,
    isReady,
  } = useCompletionistScore();

  if (loading) {
    return (
      <section
        className="dash-panel dash-score-state"
        role="status"
        aria-live="polite"
      >
        <div className="spinner" />

        <p>Obliczanie Completionist Score...</p>
      </section>
    );
  }

  if (error) {
    return (
      <section
        className="dash-panel dash-score-state dash-score-state--error"
        role="alert"
      >
        <AlertTriangle size={25} />

        <div>
          <h2>Completionist Score jest niedostępny</h2>

          <p>{error}</p>
        </div>
      </section>
    );
  }

  if (!isReady || !score) {
    return null;
  }

  const {
    level,
    statistics,
    badges,
  } = score;

  const nextBadge = badges.nextBadge;

  const nextRank = level.nextRank;

  const remainingRankXP =
    getXPToNextRank(score.totalXP);

  const completedGamesPercentage =
    statistics.totalGames > 0
      ? (
          statistics.completedGames /
          statistics.totalGames
        ) * 100
      : 0;

  return (
    <section
      className="dash-panel dash-score"
      aria-label="Rozwój gracza"
    >
      <div className="dash-score-heading">
        <div>
          <span className="eyebrow">
            COMPLETIONIST GAMIFICATION
          </span>

          <h2>Twój rozwój</h2>

          <p>
            Zdobywaj doświadczenie, rozwijaj
            swój poziom i odblokowuj odznaki.
          </p>
        </div>

        <Link
          className="text-link dash-score-profile-link"
          to="/profile"
        >
          Mój profil
          <ArrowRight size={17} />
        </Link>
      </div>

      <div className="dash-score-main-grid">
        <div className="dash-score-player">
          <ScoreOverview
            score={score}
            compact
          />

          <p className="dash-score-remaining">
            Pozostało{" "}
            <strong
              style={{ color: level.rank.color }}
            >
              {formatNumber(level.remainingXP)} XP
            </strong>
            {" "}do następnego poziomu.
          </p>

          <div className="dash-score-next-rank">
            <div
              className="dash-score-next-rank-icon"
              style={{
                color:
                  nextRank?.color ??
                  level.rank.color,
              }}
            >
              {nextRank ? (
                <Target size={25} />
              ) : (
                <Crown size={25} />
              )}
            </div>

            <div className="dash-score-next-rank-info">
              <span>
                {nextRank
                  ? "Następna ranga"
                  : "Najwyższa ranga"}
              </span>

              <strong
                style={{
                  color:
                    nextRank?.color ??
                    level.rank.color,
                }}
              >
                {nextRank?.name ?? level.rank.name}
              </strong>

              <small>
                {nextRank
                  ? `Poziom ${formatNumber(
                      nextRank.minLevel
                    )} · ${formatNumber(
                      remainingRankXP ?? 0
                    )} XP do awansu`
                  : "Możesz nadal zdobywać kolejne poziomy."}
              </small>
            </div>
          </div>
        </div>

        <div className="dash-score-metrics">
          <DashboardMetric
            title="Zdobyte odznaki"
            value={`${badges.unlocked} / ${badges.total}`}
            description={`${formatPercentage(
              badges.percentage
            )}% kolekcji`}
            icon={Medal}
            color="#b49ae8"
            percentage={badges.percentage}
          />

          <DashboardMetric
            title="Najdłuższa seria"
            value={formatNumber(
              statistics.longestStreak
            )}
            description={`Dni z rzędu · aktualna seria: ${formatNumber(
              statistics.currentStreak
            )}`}
            icon={Flame}
            color="#f39c62"
          />

          <DashboardMetric
            title="Legendarne osiągnięcia"
            value={formatNumber(
              statistics.legendaryAchievements
            )}
            description="Zdobyte osiągnięcia o rzadkości poniżej 1%"
            icon={Gem}
            color="#e8bd68"
          />

          <DashboardMetric
            title="Ukończone gry"
            value={`${formatNumber(
              statistics.completedGames
            )} / ${formatNumber(
              statistics.totalGames
            )}`}
            description={`${formatPercentage(
              completedGamesPercentage
            )}% biblioteki`}
            icon={Trophy}
            color="#91ba54"
            percentage={completedGamesPercentage}
          />
        </div>
      </div>

      {nextBadge ? (
        <Link
          to="/profile"
          className="dash-score-next-badge"
          aria-label={`Najbliższa odznaka: ${nextBadge.badge.name}. Przejdź do profilu.`}
        >
          <div
            className="dash-score-badge-emblem"
            style={{
              color: nextBadge.badge.color,
            }}
            aria-hidden="true"
          >
            <svg
              viewBox="0 0 100 110"
              className="dash-score-badge-svg"
            >
              <path
                d="M50 4 L94 28 L94 79 L50 106 L6 79 L6 28 Z"
                fill="currentColor"
                fillOpacity="0.08"
                stroke="currentColor"
                strokeWidth="2"
              />

              <path
                d="M50 12 L86 33 L86 74 L50 97 L14 74 L14 33 Z"
                fill="none"
                stroke="currentColor"
                strokeOpacity="0.4"
              />

              <text
                x="50"
                y="88"
                textAnchor="middle"
                fill="currentColor"
                fontSize="13"
                fontWeight="700"
              >
                {BADGE_TIERS[nextBadge.badge.tier].roman}
              </text>
            </svg>

            <span className="dash-score-badge-icon">
              <Medal size={29} />
            </span>
          </div>

          <div className="dash-score-next-badge-info">
            <span className="dash-score-next-badge-label">
              NAJBLIŻSZA ODZNAKA DO ZDOBYCIA
            </span>

            <strong
              style={{
                color: nextBadge.badge.color,
              }}
            >
              {nextBadge.badge.name}
            </strong>

            <p>
              {BADGE_TIERS[nextBadge.badge.tier].name}
              {" · "}
              {nextBadge.badge.description}
            </p>

            <div
              className="score-progress-track score-progress-track--small"
              role="progressbar"
              aria-label="Postęp najbliższej odznaki"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={nextBadge.percentage}
            >
              <div
                className="score-progress-fill"
                style={{
                  width: `${nextBadge.percentage}%`,
                  backgroundColor:
                    nextBadge.badge.color,
                }}
              />
            </div>

            <div className="dash-score-next-badge-footer">
              <span>
                {formatNumber(nextBadge.current)}
                {" / "}
                {formatNumber(nextBadge.target)}
              </span>

              <span>
                Pozostało:{" "}
                {formatNumber(nextBadge.remaining)}
              </span>
            </div>
          </div>

          <div className="dash-score-next-badge-end">
            <strong
              style={{
                color: nextBadge.badge.color,
              }}
            >
              {formatPercentage(
                nextBadge.percentage
              )}%
            </strong>

            <ArrowRight size={18} />
          </div>
        </Link>
      ) : (
        <Link
          to="/profile"
          className="dash-score-collection-complete"
        >
          <Trophy size={30} />

          <div>
            <strong>Kompletna kolekcja!</strong>

            <p>
              Zdobyto wszystkie {badges.total} odznak.
            </p>
          </div>

          <ArrowRight size={18} />
        </Link>
      )}
    </section>
  );
}
