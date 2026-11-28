import { useState } from "react";

import {
  Search,
  Trophy,
  Plus,
  AlertTriangle,
} from "lucide-react";

import type {
  Achievement,
  Game,
} from "../types";

import type {
  AchievementInput,
} from "../services/achievementService";

import { useGames } from "../context/GameContext";

import AchievementCard from "./AchievementCard";
import AchievementForm from "./AchievementForm";

import {
  ACHIEVEMENT_CATEGORIES,
  getAchievementProgress,
  getErrorMessage,
} from "../utils/achievementUtils";

import "../styles/achievements.css";

interface Props {
  games: Game[];
  showGameTitle?: boolean;
  allowAdd?: boolean;
}

interface AchievementItem {
  game: Game;
  achievement: Achievement;
}

export default function AchievementList({
  games,
  showGameTitle = false,
  allowAdd = false,
}: Props) {
  const {
    addAchievement,
    editAchievement,
    removeAchievement,
  } = useGames();

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [category, setCategory] = useState("all");
  const [type, setType] = useState("all");
  const [dlc, setDlc] = useState("all");
  const [gameFilter, setGameFilter] = useState("all");
  const [sort, setSort] = useState("name");

  const [form, setForm] = useState<{
    gameId: string;
    achievement?: Achievement;
  } | null>(null);

  const [deleting, setDeleting] =
    useState<AchievementItem | null>(null);

  const [deleteBusy, setDeleteBusy] =
    useState(false);

  const [deleteError, setDeleteError] =
    useState("");

  const items: AchievementItem[] =
    games.flatMap((game) =>
      game.achievements.map((achievement) => ({
        game,
        achievement,
      }))
    );

  const dlcs = [
    ...new Set(
      items
        .map((item) => item.achievement.dlc)
        .filter(
          (value): value is string =>
            Boolean(value)
        )
    ),
  ];

  const completed = items.filter(
    (item) => item.achievement.completed
  ).length;

  const filtered = items
    .filter(({ game, achievement }) => {
      const query = search.trim().toLowerCase();

      const text = [
        achievement.name,
        achievement.description,
        game.title,
      ]
        .join(" ")
        .toLowerCase();

      if (!text.includes(query)) return false;

      if (
        status === "completed" &&
        !achievement.completed
      ) {
        return false;
      }

      if (
        status === "remaining" &&
        achievement.completed
      ) {
        return false;
      }

      if (
        category !== "all" &&
        achievement.category !== category
      ) {
        return false;
      }

      if (
        type === "missable" &&
        !achievement.missable
      ) {
        return false;
      }

      if (
        type === "online" &&
        !achievement.online
      ) {
        return false;
      }

      if (
        type === "hidden" &&
        !achievement.hidden
      ) {
        return false;
      }

      if (
        dlc === "base" &&
        achievement.dlc
      ) {
        return false;
      }

      if (
        dlc.startsWith("dlc:") &&
        achievement.dlc !== dlc.slice(4)
      ) {
        return false;
      }

      if (
        gameFilter !== "all" &&
        game.id !== gameFilter
      ) {
        return false;
      }

      return true;
    })
    .sort((a, b) => {
      const first = a.achievement;
      const second = b.achievement;

      switch (sort) {
        case "name_desc":
          return second.name.localeCompare(
            first.name
          );

        case "difficulty":
          return (
            (first.difficulty ?? 6) -
            (second.difficulty ?? 6)
          );

        case "difficulty_desc":
          return (
            (second.difficulty ?? 0) -
            (first.difficulty ?? 0)
          );

        case "progress":
          return (
            getAchievementProgress(second) -
            getAchievementProgress(first)
          );

        default:
          return first.name.localeCompare(
            second.name
          );
      }
    });

  function resetFilters() {
    setSearch("");
    setStatus("all");
    setCategory("all");
    setType("all");
    setDlc("all");
    setGameFilter("all");
    setSort("name");
  }

  function openAddForm() {
    if (games.length === 1) {
      setForm({
        gameId: games[0].id,
      });
    }
  }

  async function handleSave(
    input: AchievementInput
  ) {
    if (!form) return;

    if (form.achievement) {
      await editAchievement(
        form.gameId,
        form.achievement.id,
        input
      );
    } else {
      await addAchievement(
        form.gameId,
        input
      );
    }
  }

  async function handleDelete() {
    if (!deleting) return;

    setDeleteBusy(true);
    setDeleteError("");

    try {
      await removeAchievement(
        deleting.game.id,
        deleting.achievement.id
      );

      setDeleting(null);
    } catch (error) {
      setDeleteError(
        getErrorMessage(error)
      );
    } finally {
      setDeleteBusy(false);
    }
  }

  return (
    <section className="achievement-list">
      <div className="achievement-list-heading">
        <h2>Osiągnięcia</h2>

        {allowAdd && games.length === 1 && (
          <button
            className="primary-button action-button"
            onClick={openAddForm}
          >
            <Plus size={18} />
            Dodaj osiągnięcie
          </button>
        )}
      </div>

      <div className="achievement-tabs">
        {[
          {
            value: "all",
            label: `Wszystkie (${items.length})`,
          },
          {
            value: "remaining",
            label:
              `Do zdobycia (${items.length - completed})`,
          },
          {
            value: "completed",
            label: `Zdobyte (${completed})`,
          },
        ].map((tab) => (
          <button
            key={tab.value}
            className={
              status === tab.value
                ? "achievement-tab active"
                : "achievement-tab"
            }
            onClick={() =>
              setStatus(tab.value)
            }
          >
            {tab.label}
          </button>
        ))}
      </div>

      {items.length > 0 && (
        <div className="achievement-filters">
          <div className="search-field">
            <Search size={18} />

            <input
              value={search}
              placeholder="Szukaj osiągnięcia..."
              aria-label="Szukaj osiągnięcia"
              onChange={(event) =>
                setSearch(event.target.value)
              }
            />
          </div>

          {showGameTitle && (
            <select
              value={gameFilter}
              aria-label="Filtr gry"
              onChange={(event) =>
                setGameFilter(event.target.value)
              }
            >
              <option value="all">
                Wszystkie gry
              </option>

              {games.map((game) => (
                <option
                  key={game.id}
                  value={game.id}
                >
                  {game.title}
                </option>
              ))}
            </select>
          )}

          <select
            value={category}
            aria-label="Kategoria"
            onChange={(event) =>
              setCategory(event.target.value)
            }
          >
            <option value="all">
              Wszystkie kategorie
            </option>

            {ACHIEVEMENT_CATEGORIES.map(
              (item) => (
                <option
                  key={item.value}
                  value={item.value}
                >
                  {item.label}
                </option>
              )
            )}
          </select>

          <select
            value={type}
            aria-label="Typ osiągnięcia"
            onChange={(event) =>
              setType(event.target.value)
            }
          >
            <option value="all">
              Wszystkie typy
            </option>

            <option value="missable">
              Do pominięcia
            </option>

            <option value="online">
              Online
            </option>

            <option value="hidden">
              Ukryte
            </option>
          </select>

          <select
            value={dlc}
            aria-label="Rozszerzenie"
            onChange={(event) =>
              setDlc(event.target.value)
            }
          >
            <option value="all">
              Wszystkie rozszerzenia
            </option>

            <option value="base">
              Podstawowa gra
            </option>

            {dlcs.map((item) => (
              <option
                key={item}
                value={`dlc:${item}`}
              >
                {item}
              </option>
            ))}
          </select>

          <select
            value={sort}
            aria-label="Sortowanie"
            onChange={(event) =>
              setSort(event.target.value)
            }
          >
            <option value="name">
              Nazwa A-Z
            </option>

            <option value="name_desc">
              Nazwa Z-A
            </option>

            <option value="difficulty">
              Od najłatwiejszych
            </option>

            <option value="difficulty_desc">
              Od najtrudniejszych
            </option>

            <option value="progress">
              Największy postęp
            </option>
          </select>
        </div>
      )}

      <div className="results-count">
        Wyświetlono {filtered.length} z{" "}
        {items.length} osiągnięć
      </div>

      {items.length === 0 ? (
        <div className="empty-state achievement-empty">
          <Trophy size={48} />

          <h3>Brak osiągnięć</h3>

          <p>
            Dodaj pierwsze osiągnięcie
            i rozpocznij śledzenie postępu.
          </p>

          {allowAdd && (
            <button
              className="primary-button action-button"
              onClick={openAddForm}
            >
              <Plus size={17} />
              Dodaj osiągnięcie
            </button>
          )}
        </div>
      ) : filtered.length === 0 ? (
        <div className="empty-state">
          <Search size={40} />

          <h3>Nie znaleziono osiągnięć</h3>

          <button
            className="secondary-button"
            onClick={resetFilters}
          >
            Wyczyść filtry
          </button>
        </div>
      ) : (
        <div className="achievement-cards">
          {filtered.map(
            ({ game, achievement }) => (
              <AchievementCard
                key={`${game.id}/${achievement.id}`}
                gameId={game.id}
                gameTitle={
                  showGameTitle
                    ? game.title
                    : undefined
                }
                achievement={achievement}
                onEdit={() =>
                  setForm({
                    gameId: game.id,
                    achievement,
                  })
                }
                onDelete={() => {
                  setDeleteError("");

                  setDeleting({
                    game,
                    achievement,
                  });
                }}
              />
            )
          )}
        </div>
      )}

      {form && (
        <AchievementForm
          key={
            form.achievement?.id ?? "new"
          }
          achievement={form.achievement}
          onSubmit={handleSave}
          onClose={() => setForm(null)}
        />
      )}

      {deleting && (
        <div
          className="modal-overlay"
          onClick={() => {
            if (!deleteBusy) {
              setDeleting(null);
            }
          }}
        >
          <div
            className="game-modal delete-modal"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-achievement-title"
            onClick={(event) =>
              event.stopPropagation()
            }
          >
            <div className="modal-header">
              <div className="modal-heading">
                <AlertTriangle size={24} />

                <h2 id="delete-achievement-title">
                  Usunąć osiągnięcie?
                </h2>
              </div>
            </div>

            <div className="delete-modal-content">
              <p>
                Czy na pewno chcesz usunąć{" "}
                <strong>
                  {deleting.achievement.name}
                </strong>
                ?
              </p>

              <div className="delete-warning">
                Licznik, checklista i notatki
                zostaną trwale usunięte.
              </div>

              {deleteError && (
                <div
                  className="error-message"
                  role="alert"
                >
                  {deleteError}
                </div>
              )}

              <div className="modal-footer">
                <button
                  className="secondary-button"
                  disabled={deleteBusy}
                  onClick={() =>
                    setDeleting(null)
                  }
                >
                  Anuluj
                </button>

                <button
                  className="danger-button"
                  disabled={deleteBusy}
                  onClick={handleDelete}
                >
                  {deleteBusy
                    ? "Usuwanie..."
                    : "Usuń osiągnięcie"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}