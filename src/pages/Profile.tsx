import {
  UserCircle,
  AlertTriangle,
  Gamepad2,
  ArrowRight,
  Info,
  Medal,
} from "lucide-react";

import { Link } from "react-router-dom";

import { useAuth } from "../context/AuthContext";

import {
  useCompletionistScore,
} from "../hooks/useCompletionistScore";

import ScoreOverview from
  "../components/score/ScoreOverview";

import ScoreBreakdown from
  "../components/score/ScoreBreakdown";

import ProfileStatistics from
  "../components/score/ProfileStatistics";

import RankRoadmap from
  "../components/score/RankRoadmap";

import "../styles/score.css";

export default function Profile() {
  const { user } = useAuth();

  const {
    score,
    loading,
    error,
    isReady,
  } = useCompletionistScore();

  return (
    <div className="page score-profile-page">
      <div className="page-heading score-profile-heading">
        <div>
          <span className="eyebrow">
            COMPLETIONIST GAMIFICATION
          </span>

          <h1>Mój profil</h1>

          <p>
            Twój poziom, osiągnięcia i droga
            do najwyższej rangi.
          </p>
        </div>

        <div className="score-profile-user">
          <div className="score-profile-avatar">
            <UserCircle size={30} />
          </div>

          <div className="score-profile-user-info">
            <strong>
              {user?.displayName || "Gracz"}
            </strong>

            <span>{user?.email}</span>
          </div>
        </div>
      </div>

      {loading ? (
        <div
          className="score-loading"
          role="status"
          aria-live="polite"
        >
          <div className="spinner" />

          <p>Obliczanie punktacji gracza...</p>
        </div>
      ) : error ? (
        <div
          className="score-error"
          role="alert"
        >
          <AlertTriangle size={24} />

          <div>
            <h3>
              Nie udało się obliczyć punktacji
            </h3>

            <p>{error}</p>
          </div>
        </div>
      ) : !isReady || !score ? (
        <div className="empty-state">
          <UserCircle size={36} />

          <h2>Profil jest niedostępny</h2>

          <p>
            Nie można obecnie wyświetlić
            punktacji gracza.
          </p>
        </div>
      ) : (
        <>
          <ScoreOverview score={score} />

          {score.statistics.totalGames === 0 && (
            <section className="score-panel score-empty-library">
              <Gamepad2 size={32} />

              <div>
                <h2>
                  Twoja przygoda dopiero się zaczyna
                </h2>

                <p>
                  Dodaj pierwszą grę i zdobywaj
                  osiągnięcia, aby zwiększać
                  swój Completionist Score.
                </p>
              </div>

              <Link
                to="/library"
                className="text-link"
              >
                Przejdź do biblioteki
                <ArrowRight size={17} />
              </Link>
            </section>
          )}

          <ProfileStatistics score={score} />

          <section className="score-panel score-badge-preview">
            <div className="score-badge-preview-icon">
              <Medal size={34} />
            </div>

            <div className="score-badge-preview-content">
              <h2>Odznaki gracza</h2>

              <p>
                Zdobywaj odznaki za osiągnięcia,
                ukończone gry i kolejne rekordy.
              </p>

              <div
                className="score-progress-track"
                role="progressbar"
                aria-label="Postęp zdobywania odznak"
                aria-valuemin={0}
                aria-valuemax={score.badges.total}
                aria-valuenow={score.badges.unlocked}
              >
                <div
                  className="score-progress-fill"
                  style={{
                    width: `${score.badges.percentage}%`,
                    backgroundColor: "#b49ae8",
                  }}
                />
              </div>
            </div>

            <div className="score-badge-preview-value">
              <strong>
                {score.badges.unlocked}
                {" / "}
                {score.badges.total}
              </strong>

              <span>Zdobyte odznaki</span>
            </div>
          </section>

          <div className="score-profile-columns">
            <ScoreBreakdown
              breakdown={score.breakdown}
            />

            <RankRoadmap level={score.level} />
          </div>

          <div className="score-profile-note">
            <Info size={18} />

            <p>
              Completionist Score jest obliczany
              na podstawie aktualnego stanu Twojej
              biblioteki. Cofnięcie osiągnięcia,
              usunięcie gry lub zmiana danych
              o rzadkości może wpłynąć na punktację,
              poziom, rangę i zdobyte odznaki.
            </p>
          </div>
        </>
      )}
    </div>
  );
}