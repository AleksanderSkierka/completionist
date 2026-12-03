import {
  Gamepad2,
  Trophy,
  CircleCheck,
  Target,
  ArrowRight,
} from "lucide-react";

import { Link } from "react-router-dom";

import StatCard from "../components/StatCard";
import GameCard from "../components/GameCard";
import GameProgressBar from "../components/GameProgressBar";

import {
  useGames,
  getGameProgress,
} from "../context/GameContext";

export default function Dashboard() {
  const { games } = useGames();

  const totalAchievements = games.reduce(
    (sum, game) => sum + game.achievements.length,
    0
  );

  const completedAchievements = games.reduce(
    (sum, game) =>
      sum + getGameProgress(game).completed,
    0
  );

  const completedGames = games.filter(
    (game) =>
      getGameProgress(game).percentage === 100
  ).length;

  const overallProgress =
    totalAchievements > 0
      ? Math.round(
          (completedAchievements /
            totalAchievements) *
            100
        )
      : 0;

  const activeGames = games.filter(
    (game) =>
      getGameProgress(game).percentage < 100
  );

  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">
            TWÓJ PROFIL GRACZA
          </span>

          <h1>Dashboard</h1>

          <p>
            Każde osiągnięcie przybliża Cię do 100%.
          </p>
        </div>
      </div>

      <div className="stats-grid">
        <StatCard
          title="Gry w bibliotece"
          value={games.length}
          icon={Gamepad2}
          description="Wszystkie platformy"
        />

        <StatCard
          title="Osiągnięcia"
          value={`${completedAchievements}/${totalAchievements}`}
          icon={Trophy}
          description="Zdobyte osiągnięcia"
          color="#e8bd68"
        />

        <StatCard
          title="Ukończone gry"
          value={completedGames}
          icon={CircleCheck}
          description="Gry ukończone w 100%"
          color="#91ba54"
        />

        <StatCard
          title="Ogólny postęp"
          value={`${overallProgress}%`}
          icon={Target}
          description="Wszystkie osiągnięcia"
        />
      </div>

      <section className="overview-panel">
        <div className="overview-heading">
          <div>
            <span className="eyebrow">
              ROAD TO 100%
            </span>

            <h2>Twój ogólny postęp</h2>

            <p>
              Pozostało{" "}
              {totalAchievements -
                completedAchievements}{" "}
              osiągnięć do zdobycia.
            </p>
          </div>

          <div className="overview-percentage">
            {overallProgress}%
          </div>
        </div>

        <GameProgressBar
          games={games}
          large
        />
      </section>

      <section>
        <div className="section-heading">
          <h2>Aktualnie realizowane gry</h2>

          <Link
            to="/library"
            className="text-link"
          >
            Biblioteka <ArrowRight size={16} />
          </Link>
        </div>

        {activeGames.length > 0 ? (
          <div className="games-grid">
            {activeGames
              .slice(0, 3)
              .map((game) => (
                <GameCard
                  key={game.id}
                  game={game}
                />
              ))}
          </div>
        ) : (
          <div className="empty-state">
            Brak gier do ukończenia.
          </div>
        )}
      </section>

      <section>
        <div className="section-heading">
          <h2>Moja biblioteka</h2>
        </div>

        <div className="games-grid">
          {games.map((game) => (
            <GameCard
              key={game.id}
              game={game}
            />
          ))}
        </div>
      </section>
    </div>
  );
}