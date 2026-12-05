
import { Trophy, Zap } from "lucide-react";

import { useGames } from "../context/GameContext";

import {
  useCompletionistScore,
} from "../hooks/useCompletionistScore";

import AchievementList from
  "../components/AchievementList";

import "../styles/achievements.css";
import "../styles/card-score.css";

const formatter = new Intl.NumberFormat("pl-PL");

export default function Achievements() {
  const { games } = useGames();

  const {
    score,
    isReady,
    loading,
    error,
  } = useCompletionistScore();

  const achievements = games.flatMap(
    (game) => game.achievements
  );

  const total = achievements.length;

  const completed = achievements.filter(
    (achievement) => achievement.completed
  ).length;

  const percentage =
    total > 0
      ? Math.floor(completed / total * 100)
      : 0;

  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">
            TWOJE OSIĄGNIĘCIA
          </span>

          <h1>Centrum osiągnięć</h1>

          <p>
            Wszystkie osiągnięcia ze wszystkich
            Twoich gier w jednym miejscu.
          </p>
        </div>
      </div>

      <div className="achievement-overview">
        <div className="achievement-overview-icon">
          <Trophy size={34} />
        </div>

        <div className="achievement-overview-content">
          <h2>
            {completed} / {total}
          </h2>

          <p>Zdobyte osiągnięcia</p>

          <div className="achievement-progress-track">
            <div
              className="achievement-progress-fill"
              style={{
                width: `${percentage}%`,
              }}
            />
          </div>
        </div>

        <strong className="achievement-overview-percentage">
          {percentage}%
        </strong>
      </div>

      <section
        className="achievement-overview-xp"
        aria-label="XP za osiągnięcia"
      >
        <div className="achievement-overview-xp-icon">
          <Zap size={25} aria-hidden="true" />
        </div>

        <div className="achievement-overview-xp-content">
          <span>Doświadczenie zdobyte za osiągnięcia</span>

          {isReady && score ? (
            <>
              <strong>
                {formatter.format(
                  score.breakdown.achievementXP
                )} XP
              </strong>

              <small>
                Punkty za wszystkie zdobyte osiągnięcia
                w bibliotece, bez bonusów za ukończenie.
              </small>
            </>
          ) : (
            <small role="status">
              {loading
                ? "Obliczanie punktacji..."
                : error
                  ? "Punktacja niedostępna."
                  : "Brak dostępnych danych punktacji."}
            </small>
          )}
        </div>
      </section>

      <AchievementList
        games={games}
        showGameTitle
      />
    </div>
  );
}
