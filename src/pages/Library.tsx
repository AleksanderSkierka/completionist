
import { useCallback, useMemo, useState } from "react";

import {
  Search,
  LibraryBig,
  Plus,
  Trash2,
  AlertTriangle,
  X,
  LayoutGrid,
  List,
} from "lucide-react";

import GameCard from "../components/GameCard";
import GameListItem from "../components/GameListItem";

import { useSettings } from "../hooks/useSettings";
import { useCompletionistScore } from "../hooks/useCompletionistScore";

import type {
  LibraryView,
  LibrarySettings,
} from "../types/settings";
import GameForm from "../components/GameForm";

import { useGames } from "../context/GameContext";

import {
  getGameProgress,
} from "../utils/gameProgress";

import type {
  Game,
  GameInput,
} from "../types";

import "../styles/library.css";

export default function Library() {
  const {
    games,
    addGame,
    editGame,
    removeGame,
  } = useGames();

  const {
    settings,
    loading: settingsLoading,
    saving: settingsSaving,
    error: settingsError,
    updateSettings,
  } = useSettings();

  const view = settings.library.view;

  async function changeView(nextView: LibraryView) {
    if (nextView === view) return;

    try {
      await updateSettings("library", {
        view: nextView,
      });
    } catch {
      // Błąd obsługiwany przez SettingsProvider.
    }
  }

  const [search, setSearch] = useState("");
  const [platform, setPlatform] = useState("all");
  const [status, setStatus] = useState("all");
  const { gameScores } = useCompletionistScore();

  const {
    sortBy,
    sortDirection,
    showCompleted,
  } = settings.library;

  const sort = `${sortBy}:${sortDirection}`;

  async function changeSort(value: string) {
    const [field, direction] = value.split(":");

    try {
      await updateSettings("library", {
        sortBy: field as LibrarySettings["sortBy"],
        sortDirection:
          direction === "desc" ? "desc" : "asc",
      });
    } catch {
      // Błąd obsługiwany przez SettingsProvider.
    }
  }

  const [formOpen, setFormOpen] =
    useState(false);

  const [editingGame, setEditingGame] =
    useState<Game | undefined>();

  const [deletingGame, setDeletingGame] =
    useState<Game | null>(null);

  const [deleting, setDeleting] =
    useState(false);

  const [deleteError, setDeleteError] =
    useState("");

  const platforms = useMemo(
    () => [
    ...new Set(
      games.map((game) => game.platform)
    ),
  ],
    [games]
  );

  const progressByGame = useMemo(() => new Map(games.map(game => [game.id, getGameProgress(game)] as const)), [games]);

  const filteredGames = useMemo(() => games
    .filter((game) => {
      const progress = progressByGame.get(game.id)!;

      const matchesSearch = game.title
        .toLowerCase()
        .includes(search.trim().toLowerCase());

      const matchesPlatform =
        platform === "all" ||
        game.platform === platform;

      const matchesStatus =
        status === "all" ||
        progress.status === status ||
        (
          status === "no_achievements" &&
          progress.total === 0
        );

      return (
        matchesSearch &&
        matchesPlatform &&
        matchesStatus &&
        (
          showCompleted ||
          !progress.isCompleted
        )
      );
    })

    .sort((a, b) => {
      let comparison = 0;

      switch (sortBy) {
        case "name":
          comparison = a.title.localeCompare(
            b.title,
            "pl"
          );
          break;

        case "progress":
          comparison =
            progressByGame.get(a.id)!.percentage -
            progressByGame.get(b.id)!.percentage;
          break;

        case "xp":
          comparison =
            (gameScores.get(a.id)?.totalXP ?? 0) -
            (gameScores.get(b.id)?.totalXP ?? 0);
          break;

        case "addedAt":
          comparison = a.addedAt.localeCompare(
            b.addedAt
          );
          break;
      }

      if (comparison === 0) {
        return a.title.localeCompare(b.title, "pl");
      }

      return sortDirection === "desc"
        ? -comparison
        : comparison;
    }), [
      games,
      progressByGame,
      gameScores,
      search,
      platform,
      status,
      sortBy,
      sortDirection,
      showCompleted,
    ]);

  function openAddForm() {
    setEditingGame(undefined);
    setFormOpen(true);
  }

  const openEditForm = useCallback((game: Game) => {
    setEditingGame(game);
    setFormOpen(true);
  }, []);

  function closeForm() {
    setFormOpen(false);
    setEditingGame(undefined);
  }

  async function handleSaveGame(
    input: GameInput
  ) {
    if (editingGame) {
      await editGame(
        editingGame.id,
        input
      );
    } else {
      await addGame(input);
    }
  }

  const openDeleteDialog = useCallback((game: Game) => {
    setDeleteError("");
    setDeletingGame(game);
  }, []);

  function closeDeleteDialog() {
    if (deleting) return;

    setDeletingGame(null);
    setDeleteError("");
  }

  async function handleDeleteGame() {
    if (!deletingGame) return;

    setDeleting(true);
    setDeleteError("");

    try {
      await removeGame(deletingGame.id);
      setDeletingGame(null);
    } catch (error) {
      console.error(error);

      setDeleteError(
        "Nie udało się usunąć gry. " +
        "Spróbuj ponownie."
      );
    } finally {
      setDeleting(false);
    }
  }

  function resetFilters() {
    setSearch("");
    setPlatform("all");
    setStatus("all");
    void changeSort("addedAt:desc");
  }

  return (
    <div className="page">
      <div className="page-heading library-heading">
        <div>
          <span className="eyebrow">
            TWOJA KOLEKCJA
          </span>

          <h1>Biblioteka gier</h1>

          <p>
            Zarządzaj swoimi grami
            i śledź postępy.
          </p>
        </div>

        <button
          className="primary-button action-button"
          onClick={openAddForm}
        >
          <Plus size={19} />
          Dodaj grę
        </button>
      </div>

      {games.length > 0 && (
        <>
          <div className="filter-bar">
            <div className="search-field">
              <Search size={19} />

              <input
                placeholder="Szukaj gry..."
                aria-label="Szukaj gry"
                value={search}
                onChange={(event) =>
                  setSearch(event.target.value)
                }
              />
            </div>

            <select
              value={platform}
              onChange={(event) =>
                setPlatform(event.target.value)
              }
              aria-label="Platforma"
            >
              <option value="all">
                Wszystkie platformy
              </option>

              {platforms.map((item) => (
                <option
                  key={item}
                  value={item}
                >
                  {item === "Other"
                    ? "Inna"
                    : item}
                </option>
              ))}
            </select>

            <select
              value={status}
              onChange={(event) =>
                setStatus(event.target.value)
              }
              aria-label="Status gry"
            >
              <option value="all">
                Wszystkie statusy
              </option>

              <option value="in_progress">
                W trakcie
              </option>

              <option value="completed">
                Ukończone
              </option>

              <option value="not_started">
                Nierozpoczęte
              </option>

              <option value="no_achievements">
                Brak osiągnięć
              </option>
            </select>

            <select
              value={sort}
              onChange={(event) =>
                void changeSort(event.target.value)
              }
              disabled={settingsLoading || settingsSaving}
              aria-label="Sortowanie"
            >
              <option value="addedAt:desc">
                Ostatnio dodane
              </option>

              <option value="addedAt:asc">
                Najstarsze
              </option>

              <option value="name:asc">
                Nazwa A-Z
              </option>

              <option value="name:desc">
                Nazwa Z-A
              </option>

              <option value="progress:desc">
                Największy postęp
              </option>

              <option value="progress:asc">
                Najmniejszy postęp
              </option>

              <option value="xp:desc">
                Najwięcej XP
              </option>

              <option value="xp:asc">
                Najmniej XP
              </option>
            </select>
          </div>

          <div className="library-results-toolbar">
            <div className="results-count">
              Wyświetlono {filteredGames.length}
              {" "}z {games.length} gier
            </div>

            <div
              className="library-view-switch"
              role="group"
              aria-label="Widok biblioteki"
            >
              <button
                type="button"
                title="Widok kafelków"
                aria-pressed={view === "grid"}
                disabled={settingsLoading || settingsSaving}
                className={
                  view === "grid"
                    ? "active"
                    : ""
                }
                onClick={() => void changeView("grid")}
              >
                <LayoutGrid size={17} />
                <span>Kafelki</span>
              </button>

              <button
                type="button"
                title="Widok listy"
                aria-pressed={view === "list"}
                disabled={settingsLoading || settingsSaving}
                className={
                  view === "list"
                    ? "active"
                    : ""
                }
                onClick={() => void changeView("list")}
              >
                <List size={18} />
                <span>Lista</span>
              </button>
            </div>
          </div>

          {settingsError && (
            <p
              className="library-settings-error"
              role="alert"
            >
              {settingsError}
            </p>
          )}
        </>
      )}

      {games.length === 0 ? (
        <div className="empty-state library-empty">
          <div className="empty-library-icon">
            <LibraryBig size={48} />
          </div>

          <h2>Twoja biblioteka jest pusta</h2>

          <p>
            Dodaj swoją pierwszą grę
            i rozpocznij drogę do 100%.
          </p>

          <button
            className="primary-button action-button"
            onClick={openAddForm}
          >
            <Plus size={18} />
            Dodaj pierwszą grę
          </button>
        </div>
      ) : filteredGames.length > 0 ? (
        view === "grid" ? (
          <div className="games-grid">
            {filteredGames.map((game) => (
              <GameCard
                key={game.id}
                game={game}
                onEdit={openEditForm}
                onDelete={openDeleteDialog}
              />
            ))}
          </div>
        ) : (
          <div className="games-list">
            {filteredGames.map((game) => (
              <GameListItem
                key={game.id}
                game={game}
                onEdit={openEditForm}
                onDelete={openDeleteDialog}
              />
            ))}
          </div>
        )
      ) : (
        <div className="empty-state">
          <Search size={42} />

          <h3>Nie znaleziono gier</h3>

          <p>
            Zmień kryteria wyszukiwania.
          </p>

          <button
            className="secondary-button"
            onClick={resetFilters}
          >
            Wyczyść filtry
          </button>
        </div>
      )}

      {formOpen && (
        <GameForm
          key={editingGame?.id ?? "new"}
          game={editingGame}
          onSubmit={handleSaveGame}
          onClose={closeForm}
        />
      )}

      {deletingGame && (
        <div
          className="modal-overlay"
          onClick={closeDeleteDialog}
        >
          <div
            className="game-modal delete-modal"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-title"
            aria-describedby="delete-description"
            onClick={(event) =>
              event.stopPropagation()
            }
          >
            <div className="modal-header">
              <div className="modal-heading">
                <div className="delete-modal-icon">
                  <AlertTriangle size={25} />
                </div>

                <h2 id="delete-title">
                  Usunąć grę?
                </h2>
              </div>

              <button
                className="icon-button"
                onClick={closeDeleteDialog}
                disabled={deleting}
                aria-label="Zamknij"
              >
                <X size={20} />
              </button>
            </div>

            <div className="delete-modal-content">
              <p id="delete-description">
                Czy na pewno chcesz usunąć grę
                {" "}
                <strong>
                  {deletingGame.title}
                </strong>
                ?
              </p>

              <div className="delete-warning">
                Wszystkie osiągnięcia i zapisane
                postępy tej gry zostaną usunięte.
                Tej operacji nie można cofnąć.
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
                  onClick={closeDeleteDialog}
                  disabled={deleting}
                  autoFocus
                >
                  Anuluj
                </button>

                <button
                  className="danger-button"
                  onClick={handleDeleteGame}
                  disabled={deleting}
                >
                  <Trash2 size={17} />

                  {deleting
                    ? "Usuwanie..."
                    : "Usuń grę"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
