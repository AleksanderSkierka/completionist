import { useState } from "react";

import {
  Gamepad2,
  Trophy,
  Search,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";

import { useGames } from "../../../context/GameContext";

import {
  createSharedGame,
  createSharedAchievement,
} from "../../../services/messengerAttachmentService";

import type {
  MessageAttachment,
} from "../../../types/messenger";

interface SharePickerProps {
  onSelect: (attachment: MessageAttachment) => void;
  onClose: () => void;
}

export default function SharePicker({
  onSelect,
  onClose,
}: SharePickerProps) {
  const { games } = useGames();

  const [mode, setMode] =
    useState<"game" | "achievement">("game");

  const [search, setSearch] = useState("");

  const [selectedGameId, setSelectedGameId] =
    useState<string | null>(null);

  const selectedGame = games.find(
    game => game.id === selectedGameId
  );

  const normalizedSearch =
    search.trim().toLocaleLowerCase();

  const filteredGames = games
    .filter(game =>
      game.title.toLocaleLowerCase()
        .includes(normalizedSearch)
    )
    .sort((a, b) =>
      a.title.localeCompare(b.title)
    );

  const filteredAchievements =
    selectedGame?.achievements.filter(
      achievement =>
        achievement.name.toLocaleLowerCase()
          .includes(normalizedSearch)
    ) ?? [];

  function changeMode(
    nextMode: "game" | "achievement"
  ) {
    setMode(nextMode);
    setSearch("");
    setSelectedGameId(null);
  }

  return (
    <section
      className="messenger-share-picker"
      aria-label="Udostępnij z biblioteki"
      onKeyDown={event => {
        if (event.key === "Escape") {
          onClose();
        }
      }}
    >
      <div className="messenger-share-header">
        <Gamepad2 size={20} />

        <strong>Udostępnij z biblioteki</strong>

        <button
          type="button"
          className="messenger-share-close"
          onClick={onClose}
          aria-label="Zamknij"
        >
          <X size={19} />
        </button>
      </div>

      <div className="messenger-share-tabs">
        <button
          type="button"
          className={mode === "game" ? "active" : ""}
          onClick={() => changeMode("game")}
        >
          <Gamepad2 size={16} />
          Gry
        </button>

        <button
          type="button"
          className={
            mode === "achievement" ? "active" : ""
          }
          onClick={() => changeMode("achievement")}
        >
          <Trophy size={16} />
          Osiągnięcia
        </button>
      </div>

      {selectedGame && (
        <button
          type="button"
          className="messenger-share-back"
          onClick={() => {
            setSelectedGameId(null);
            setSearch("");
          }}
        >
          <ChevronLeft size={17} />
          {selectedGame.title}
        </button>
      )}

      <div className="messenger-share-search">
        <Search size={17} />

        <input
          value={search}
          onChange={event =>
            setSearch(event.target.value)
          }
          placeholder={
            selectedGame
              ? "Wyszukaj osiągnięcie..."
              : "Wyszukaj grę..."
          }
          aria-label="Wyszukaj element"
        />
      </div>

      <div className="messenger-share-list">
        {selectedGame ? (
          <>
            {filteredAchievements.length === 0 && (
              <div className="messenger-share-empty">
                Brak osiągnięć do wyświetlenia.
              </div>
            )}

            {filteredAchievements.map(achievement => (
              <button
                key={achievement.id}
                type="button"
                className="messenger-share-item"
                onClick={() =>
                  onSelect(
                    createSharedAchievement(
                      selectedGame,
                      achievement
                    )
                  )
                }
              >
                <div className="messenger-share-thumbnail">
                  <Trophy size={22} />

                  {(achievement.iconUrl ||
                    achievement.steamIconUrl) && (
                    <img
                      src={
                        achievement.iconUrl ||
                        achievement.steamIconUrl
                      }
                      alt=""
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      onError={event => {
                        event.currentTarget.hidden = true;
                      }}
                    />
                  )}
                </div>

                <div className="messenger-share-item-info">
                  <strong>{achievement.name}</strong>

                  <span>
                    {achievement.completed
                      ? "Zdobyte"
                      : "Niezdobyte"}
                  </span>
                </div>

                <ChevronRight size={17} />
              </button>
            ))}
          </>
        ) : (
          <>
            {filteredGames.length === 0 && (
              <div className="messenger-share-empty">
                Nie znaleziono gier.
              </div>
            )}

            {filteredGames.map(game => {
              const total = game.achievements.length;

              const completed =
                game.achievements.filter(
                  achievement => achievement.completed
                ).length;

              return (
                <button
                  key={game.id}
                  type="button"
                  className="messenger-share-item"
                  onClick={() => {
                    if (mode === "game") {
                      onSelect(createSharedGame(game));
                    } else {
                      setSelectedGameId(game.id);
                      setSearch("");
                    }
                  }}
                >
                  <div className="messenger-share-thumbnail">
                    <Gamepad2 size={22} />

                    {game.coverUrl && (
                      <img
                        src={game.coverUrl}
                        alt=""
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        onError={event => {
                          event.currentTarget.hidden = true;
                        }}
                      />
                    )}
                  </div>

                  <div className="messenger-share-item-info">
                    <strong>{game.title}</strong>

                    <span>
                      {game.platform} · {completed}/{total}
                    </span>
                  </div>

                  <ChevronRight size={17} />
                </button>
              );
            })}
          </>
        )}
      </div>
    </section>
  );
}
