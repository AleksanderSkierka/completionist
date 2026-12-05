
import {
  ArrowRight,
  Medal,
  AlertTriangle,
} from "lucide-react";

import { Link } from "react-router-dom";

import {
  useCompletionistScore,
} from "../../hooks/useCompletionistScore";

import LevelBadge from "./LevelBadge";
import LevelProgress from "./LevelProgress";

import "../../styles/sidebar-score.css";

interface SidebarScoreProps {
  onNavigate?: () => void;
}

const numberFormatter =
  new Intl.NumberFormat("pl-PL");

function formatNumber(value: number): string {
  return numberFormatter.format(value);
}

export default function SidebarScore({
  onNavigate,
}: SidebarScoreProps) {
  const {
    score,
    loading,
    error,
    isReady,
  } = useCompletionistScore();

  if (loading) {
    return (
      <section
        className="sidebar-score sidebar-score--loading"
        role="status"
        aria-live="polite"
      >
        <div
          className="sidebar-score-spinner"
          aria-hidden="true"
        />

        <span>Obliczanie punktacji...</span>
      </section>
    );
  }

  if (error) {
    return (
      <section
        className="sidebar-score sidebar-score--error"
        role="alert"
      >
        <AlertTriangle size={18} />

        <span>
          Completionist Score jest niedostępny.
        </span>
      </section>
    );
  }

  if (!isReady || !score) {
    return null;
  }

  const {
    level,
    badges,
    totalXP,
  } = score;

  return (
    <section
      className="sidebar-score"
      aria-label="Completionist Score"
    >
      <div className="sidebar-score-heading">
        COMPLETIONIST SCORE
      </div>

      <div className="sidebar-score-player">
        <LevelBadge
          level={level}
          size="small"
          showRank={false}
        />

        <div className="sidebar-score-player-info">
          <strong
            className="sidebar-score-rank"
            style={{ color: level.rank.color }}
          >
            {level.rank.name}
          </strong>

          <div
            className="sidebar-score-xp"
            style={{ color: level.rank.color }}
          >
            <strong>
              {formatNumber(totalXP)}
            </strong>

            <span>XP</span>
          </div>
        </div>
      </div>

      <LevelProgress
        level={level}
        compact
        showNextRank={false}
      />

      <p className="sidebar-score-remaining">
        <strong
          style={{ color: level.rank.color }}
        >
          {formatNumber(level.remainingXP)} XP
        </strong>
        {" "}do poziomu{" "}
        {formatNumber(level.nextLevel)}
      </p>

      <div className="sidebar-score-badges">
        <div className="sidebar-score-badges-heading">
          <Medal
            size={17}
            aria-hidden="true"
          />

          <span>Zdobyte odznaki</span>

          <strong>
            {badges.unlocked}
            {" / "}
            {badges.total}
          </strong>
        </div>

        <div
          className="score-progress-track score-progress-track--small"
          role="progressbar"
          aria-label="Postęp kolekcji odznak"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={badges.percentage}
          aria-valuetext={
            `${badges.unlocked} z ${badges.total} odznak`
          }
        >
          <div
            className="score-progress-fill"
            style={{
              width: `${badges.percentage}%`,
              backgroundColor: "#b49ae8",
            }}
          />
        </div>
      </div>

      <Link
        to="/profile"
        className="sidebar-score-profile-link"
        onClick={onNavigate}
      >
        <span>Zobacz mój profil</span>

        <ArrowRight
          size={15}
          aria-hidden="true"
        />
      </Link>
    </section>
  );
}
