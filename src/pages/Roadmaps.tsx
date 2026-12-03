import { useState } from "react";

import {
  Map,
  Gamepad2,
  Search,
} from "lucide-react";

import { useGames } from "../context/GameContext";

import GameRoadmap from "../components/GameRoadmap";
import GameProgressBar from "../components/GameProgressBar";

import "../styles/roadmaps.css";

export default function Roadmaps() {
  const {
    games,
    loading,
    error,
  } = useGames();

  const [search, setSearch] =
    useState("");

  const [selectedGameId, setSelectedGameId] =
    useState("");

  const filteredGames = games.filter(
    (game) =>
      game.title
        .toLowerCase()
        .includes(
          search.trim().toLowerCase()
        )
  );

  const selectedGame = games.find(
    (game) =>
      game.id === selectedGameId
  );

  return (
    <div className="page roadmaps-page">
      <div className="roadmaps-page-heading">
        <div>
          <h1>Roadmapy</h1>

          <p>
            Zaplanuj ukończenie swoich gier
            i śledź kolejne etapy.
          </p>
        </div>

        <Map size={32} />
      </div>

      {loading ? (
        <div className="roadmap-loading">
          <div className="spinner" />
          Ładowanie biblioteki...
        </div>
      ) : error ? (
        <div className="roadmap-error">
          {error}
        </div>
      ) : games.length === 0 ? (
        <div className="roadmap-empty">
          <Gamepad2 size={48} />

          <h3>Brak gier</h3>

          <p>
            Dodaj grę do biblioteki,
            aby utworzyć roadmapę.
          </p>
        </div>
      ) : (
        <>
          <div className="roadmap-search">
            <Search size={18} />

            <input
              value={search}
              aria-label="Szukaj gry"
              placeholder="Szukaj gry..."
              onChange={(event) =>
                setSearch(event.target.value)
              }
            />
          </div>

          <div className="roadmap-game-grid">
            {filteredGames.map((game) => {
              const completed =
                game.achievements.filter(
                  (achievement) =>
                    achievement.completed
                ).length;

              return (
                <button
                  key={game.id}
                  className={
                    "roadmap-game-card" +
                    (selectedGameId === game.id
                      ? " active"
                      : "")
                  }
                  aria-pressed={
                    selectedGameId === game.id
                  }
                  onClick={() =>
                    setSelectedGameId(game.id)
                  }
                >
                  <Gamepad2 size={24} />

                  <div>
                    <strong>{game.title}</strong>

                    <span>
                      {completed}/
                      {game.achievements.length}
                      {" osiągnięć w grze"}
                    </span>

                    <GameProgressBar
                      games={[game]}
                      showLegend
                    />
                  </div>

                  <Map size={18} />
                </button>
              );
            })}
          </div>

          {filteredGames.length === 0 && (
            <p className="roadmap-muted">
              Nie znaleziono gier.
            </p>
          )}

          {selectedGame ? (
            <GameRoadmap
              key={selectedGame.id}
              game={selectedGame}
            />
          ) : (
            <div className="roadmap-empty">
              <Map size={40} />

              <h3>Wybierz grę</h3>

              <p>
                Wybierz grę z listy,
                aby zarządzać jej roadmapą.
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
}