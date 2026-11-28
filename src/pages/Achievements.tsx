import { Trophy } from "lucide-react";

import { useGames } from "../context/GameContext";

import AchievementList from
  "../components/AchievementList";

import "../styles/achievements.css";

export default function Achievements() {
  const { games } = useGames();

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

      <AchievementList
        games={games}
        showGameTitle
      />
    </div>
  );
}