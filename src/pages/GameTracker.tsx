import { Fragment, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import {
  LayoutGrid,
  List,
  Plus,
  Search,
  X,
  Gamepad2,
  Heart,
  Trophy,
  ArrowUpDown,
  ChevronDown,
  ChevronRight,
  SlidersHorizontal,
  Bookmark,
  Trash2,
} from "lucide-react";

import { useGames } from "../context/GameContext";
import { useSettings } from "../hooks/useSettings";
import { useCompletionistScore } from "../hooks/useCompletionistScore";

import TrackerCard from "../components/tracker/TrackerCard";
import TrackerColumnSettings from "../components/tracker/TrackerColumnSettings";

import {
  TRACKER_COLUMNS,
  GAME_PRIORITIES,
  getTrackerStatus,
  getGamePriority,
} from "../utils/trackerUtils";

import { getGameProgress } from "../utils/gameProgress";

import type {
  Game,
  GamePriority,
  TrackerStatus,
} from "../types";

import type { TrackerView } from "../types/settings";

import "../styles/tracker.css";

type SortKey =
  | "name"
  | "platform"
  | "progress"
  | "priority"
  | "xp";

const priorityOrder = {
  high: 3,
  medium: 2,
  low: 1,
};

export default function GameTracker() {
  const {
    trackerGames,
    updateTracker,
    addGame,
    removeGame,
  } = useGames();

  const {
    settings,
    saving,
    updateSettings,
  } = useSettings();

  const { getGameScore } = useCompletionistScore();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [sortKey, setSortKey] = useState<SortKey>("name");
  const [ascending, setAscending] = useState(true);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [dragOver, setDragOver] =
    useState<TrackerStatus | null>(null);

  const [selectedId, setSelectedId] =
    useState<string | null>(null);

  const [showAdd, setShowAdd] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newCover, setNewCover] = useState("");

  const [expandedIds, setExpandedIds] =
    useState<string[]>([]);

  const [checkedIds, setCheckedIds] =
    useState<string[]>([]);

  const [showColumns, setShowColumns] = useState(false);
  const [filterName, setFilterName] = useState("");
  const [activeFilterId, setActiveFilterId] = useState("");

  const [bulkStatus, setBulkStatus] =
    useState<TrackerStatus | "">("");

  const [bulkPriority, setBulkPriority] =
    useState<GamePriority | "">("");

  const view = settings.tracker.view;
  const columns = settings.tracker.columns;

  const visibleColumnCount =
    2 + Object.values(columns).filter(Boolean).length;

  const selectedGame = trackerGames.find(
    game => game.id === selectedId
  );

  const filteredGames = useMemo(() => {
    const result = trackerGames.filter(game => {
      const status = getTrackerStatus(game);
      const priority = getGamePriority(game);

      return (
        game.title
          .toLowerCase()
          .includes(search.toLowerCase().trim()) &&
        (
          statusFilter === "all" ||
          status === statusFilter
        ) &&
        (
          priorityFilter === "all" ||
          priority === priorityFilter
        ) &&
        (
          settings.tracker.showCompleted ||
          status !== "finished"
        )
      );
    });

    result.sort((a, b) => {
      let comparison = 0;

      switch (sortKey) {
        case "name":
          comparison = a.title.localeCompare(b.title);
          break;

        case "platform":
          comparison = a.platform.localeCompare(b.platform);
          break;

        case "progress":
          comparison =
            getGameProgress(a).percentage -
            getGameProgress(b).percentage;
          break;

        case "priority":
          comparison =
            priorityOrder[getGamePriority(a)] -
            priorityOrder[getGamePriority(b)];
          break;

        case "xp":
          comparison =
            (getGameScore(a.id)?.totalXP ?? 0) -
            (getGameScore(b.id)?.totalXP ?? 0);
          break;
      }

      return ascending ? comparison : -comparison;
    });

    return result;
  }, [
    trackerGames,
    search,
    statusFilter,
    priorityFilter,
    sortKey,
    ascending,
    settings.tracker.showCompleted,
    getGameScore,
  ]);

  const checkedGames = filteredGames.filter(
    game => checkedIds.includes(game.id)
  );

  const allChecked =
    filteredGames.length > 0 &&
    checkedGames.length === filteredGames.length;

  function toggleChecked(id: string) {
    setCheckedIds(previous =>
      previous.includes(id)
        ? previous.filter(item => item !== id)
        : [...previous, id]
    );
  }

  function toggleExpanded(id: string) {
    setExpandedIds(previous =>
      previous.includes(id)
        ? previous.filter(item => item !== id)
        : [...previous, id]
    );
  }

  async function applyBulkChanges() {
    if (
      busy ||
      checkedGames.length === 0 ||
      (!bulkStatus && !bulkPriority)
    ) return;

    if (
      bulkStatus === "wishlist" &&
      !window.confirm(
        "Przeniesienie gier na listę życzeń wykluczy je " +
        "ze statystyk i XP. Kontynuować?"
      )
    ) return;

    setBusy(true);
    setError("");

    const patch = {
      ...(bulkStatus ? { trackerStatus: bulkStatus } : {}),
      ...(bulkPriority ? { priority: bulkPriority } : {}),
    };

    const failedIds: string[] = [];

    try {
      for (const game of checkedGames) {
        try {
          await updateTracker(game.id, patch);
        } catch {
          failedIds.push(game.id);
        }
      }

      setCheckedIds(failedIds);

      if (failedIds.length > 0) {
        setError(
          `Nie udało się zaktualizować ${failedIds.length} gier.`
        );
      } else {
        setBulkStatus("");
        setBulkPriority("");
      }
    } finally {
      setBusy(false);
    }
  }

  async function saveCurrentFilter() {
    const name = filterName.trim();

    if (!name || saving) return;

    if (settings.tracker.savedFilters.length >= 20) {
      setError("Możesz zapisać maksymalnie 20 filtrów.");
      return;
    }

    if (settings.tracker.savedFilters.some(
      item => item.name.toLowerCase() === name.toLowerCase()
    )) {
      setError("Filtr o tej nazwie już istnieje.");
      return;
    }

    const filter = {
      id: crypto.randomUUID(),
      name,
      search,
      status: statusFilter,
      priority: priorityFilter,
    };

    setError("");

    try {
      await updateSettings("tracker", {
        savedFilters: [
          ...settings.tracker.savedFilters,
          filter,
        ],
      });

      setActiveFilterId(filter.id);
      setFilterName("");
    } catch {
      setError("Nie udało się zapisać filtra.");
    }
  }

  function loadSavedFilter(id: string) {
    const filter = settings.tracker.savedFilters.find(
      item => item.id === id
    );

    setActiveFilterId(id);
    setCheckedIds([]);

    if (!filter) {
      setSearch("");
      setStatusFilter("all");
      setPriorityFilter("all");
      return;
    }

    setSearch(filter.search);
    setStatusFilter(filter.status);
    setPriorityFilter(filter.priority);
  }

  async function deleteSavedFilter() {
    if (!activeFilterId || saving) return;

    setError("");

    try {
      await updateSettings("tracker", {
        savedFilters: settings.tracker.savedFilters.filter(
          item => item.id !== activeFilterId
        ),
      });

      setActiveFilterId("");
    } catch {
      setError("Nie udało się usunąć filtra.");
    }
  }

  async function changeView(nextView: TrackerView) {
    setError("");

    try {
      await updateSettings("tracker", {
        view: nextView,
      });
    } catch {
      setError("Nie udało się zapisać widoku.");
    }
  }

  async function changeStatus(
    game: Game,
    status: TrackerStatus
  ) {
    if (busy || getTrackerStatus(game) === status) return;

    if (
      status === "wishlist" &&
      game.achievements.length > 0
    ) {
      const confirmed = window.confirm(
        "Przeniesienie gry na listę życzeń wykluczy ją " +
        "ze statystyk i XP. Osiągnięcia pozostaną zapisane. " +
        "Czy kontynuować?"
      );

      if (!confirmed) return;
    }

    setBusy(true);
    setError("");

    try {
      await updateTracker(game.id, {
        trackerStatus: status,
      });
    } catch {
      setError("Nie udało się zmienić statusu gry.");
    } finally {
      setBusy(false);
    }
  }

  async function changePriority(
    gameId: string,
    priority: GamePriority
  ) {
    if (busy) return;

    setBusy(true);
    setError("");

    try {
      await updateTracker(gameId, { priority });
    } catch {
      setError("Nie udało się zmienić priorytetu.");
    } finally {
      setBusy(false);
    }
  }

  async function addWishlistGame() {
    if (!newTitle.trim() || busy) return;

    setBusy(true);
    setError("");

    try {
      await addGame({
        title: newTitle.trim(),
        platform: "Other",
        coverUrl: newCover.trim(),
        description: "",
        trackerStatus: "wishlist",
        priority: "medium",
      });

      setNewTitle("");
      setNewCover("");
      setShowAdd(false);
    } catch {
      setError("Nie udało się dodać gry.");
    } finally {
      setBusy(false);
    }
  }

  async function deleteSelectedGame() {
    if (!selectedGame || busy) return;

    if (!window.confirm(
      `Usunąć grę "${selectedGame.title}" i jej dane?`
    )) return;

    setBusy(true);
    setError("");

    try {
      await removeGame(selectedGame.id);
      setSelectedId(null);
    } catch {
      setError("Nie udało się usunąć gry.");
    } finally {
      setBusy(false);
    }
  }

  function changeSort(key: SortKey) {
    if (key === sortKey) {
      setAscending(value => !value);
    } else {
      setSortKey(key);
      setAscending(true);
    }
  }

  return (
    <div className="tracker-page">
      <header className="tracker-header">
        <div>
          <h1>Game Tracker</h1>
          <p>
            Planuj rozgrywkę i zarządzaj swoją kolekcją.
          </p>
        </div>

        <button
          className="tracker-primary"
          onClick={() => setShowAdd(true)}
        >
          <Plus size={18} />
          Dodaj do listy życzeń
        </button>
      </header>

      <div className="tracker-summary">
        {TRACKER_COLUMNS.map(column => (
          <button
            key={column.id}
            className={
              `tracker-summary-item ${
                statusFilter === column.id ? "active" : ""
              }`
            }
            onClick={() =>
              setStatusFilter(
                statusFilter === column.id
                  ? "all"
                  : column.id
              )
            }
          >
            <span>{column.label}</span>
            <strong style={{ color: column.color }}>
              {
                trackerGames.filter(
                  game =>
                    getTrackerStatus(game) === column.id
                ).length
              }
            </strong>
          </button>
        ))}
      </div>

      <div className="tracker-toolbar">
        <div className="tracker-search">
          <Search size={17} />
          <input
            placeholder="Szukaj gry..."
            maxLength={200}
            value={search}
            onChange={event =>
              setSearch(event.target.value)
            }
          />
        </div>

        <select
          aria-label="Filtr statusu"
          value={statusFilter}
          onChange={event =>
            setStatusFilter(event.target.value)
          }
        >
          <option value="all">Wszystkie statusy</option>

          {TRACKER_COLUMNS.map(column => (
            <option key={column.id} value={column.id}>
              {column.label}
            </option>
          ))}
        </select>

        <select
          aria-label="Filtr priorytetu"
          value={priorityFilter}
          onChange={event =>
            setPriorityFilter(event.target.value)
          }
        >
          <option value="all">Wszystkie priorytety</option>

          {GAME_PRIORITIES.map(priority => (
            <option key={priority.id} value={priority.id}>
              {priority.label}
            </option>
          ))}
        </select>

        <div className="tracker-view-switch">
          <button
            disabled={saving}
            className={view === "board" ? "active" : ""}
            aria-pressed={view === "board"}
            onClick={() => void changeView("board")}
          >
            <LayoutGrid size={17} />
            Kanban
          </button>

          <button
            disabled={saving}
            className={view === "table" ? "active" : ""}
            aria-pressed={view === "table"}
            onClick={() => void changeView("table")}
          >
            <List size={17} />
            Tabela
          </button>
        </div>
      </div>

      {error && (
        <p className="tracker-error" role="alert">
          {error}
        </p>
      )}

      <div className="tracker-extra-toolbar">
        <select
          aria-label="Zapisane filtry"
          value={activeFilterId}
          onChange={event => loadSavedFilter(event.target.value)}
        >
          <option value="">Zapisane filtry</option>

          {settings.tracker.savedFilters.map(filter => (
            <option key={filter.id} value={filter.id}>
              {filter.name}
            </option>
          ))}
        </select>

        <button
          type="button"
          className="tracker-secondary"
          disabled={!activeFilterId || saving}
          onClick={() => void deleteSavedFilter()}
          aria-label="Usuń zapisany filtr"
        >
          <Trash2 size={16} />
        </button>

        <input
          placeholder="Nazwa nowego filtra"
          maxLength={60}
          value={filterName}
          onChange={event => setFilterName(event.target.value)}
        />

        <button
          type="button"
          className="tracker-secondary"
          disabled={!filterName.trim() || saving}
          onClick={() => void saveCurrentFilter()}
        >
          <Bookmark size={16} />
          Zapisz filtr
        </button>

        {view === "table" && (
          <button
            type="button"
            className="tracker-secondary"
            aria-expanded={showColumns}
            onClick={() => setShowColumns(value => !value)}
          >
            <SlidersHorizontal size={16} />
            Kolumny
          </button>
        )}
      </div>

      {view === "table" && showColumns && (
        <div className="tracker-options-panel">
          <TrackerColumnSettings />
        </div>
      )}

      {view === "table" && checkedGames.length > 0 && (
        <div className="tracker-bulk-toolbar">
          <strong>Zaznaczono: {checkedGames.length}</strong>

          <select
            aria-label="Masowa zmiana statusu"
            value={bulkStatus}
            disabled={busy}
            onChange={event =>
              setBulkStatus(event.target.value as TrackerStatus | "")
            }
          >
            <option value="">Nie zmieniaj statusu</option>

            {TRACKER_COLUMNS.map(column => (
              <option key={column.id} value={column.id}>
                {column.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Masowa zmiana priorytetu"
            value={bulkPriority}
            disabled={busy}
            onChange={event =>
              setBulkPriority(event.target.value as GamePriority | "")
            }
          >
            <option value="">Nie zmieniaj priorytetu</option>

            {GAME_PRIORITIES.map(priority => (
              <option key={priority.id} value={priority.id}>
                {priority.label}
              </option>
            ))}
          </select>

          <button
            className="tracker-primary"
            disabled={busy || (!bulkStatus && !bulkPriority)}
            onClick={() => void applyBulkChanges()}
          >
            {busy ? "Zapisywanie..." : "Zastosuj"}
          </button>

          <button
            className="tracker-secondary"
            disabled={busy}
            onClick={() => setCheckedIds([])}
          >
            Odznacz
          </button>
        </div>
      )}

      <div className="tracker-result-count">
        Wyświetlono {filteredGames.length} z{" "}
        {trackerGames.length} gier
      </div>

      {view === "board" ? (
        <div className="tracker-board">
          {TRACKER_COLUMNS.map(column => {
            const games = filteredGames.filter(
              game =>
                getTrackerStatus(game) === column.id
            );

            return (
              <section
                key={column.id}
                className={
                  `tracker-column ${
                    dragOver === column.id
                      ? "drag-over"
                      : ""
                  }`
                }
                onDragOver={event => {
                  event.preventDefault();
                  event.dataTransfer.dropEffect = "move";
                  setDragOver(column.id);
                }}
                onDragLeave={event => {
                  if (!event.currentTarget.contains(
                    event.relatedTarget as Node | null
                  )) {
                    setDragOver(null);
                  }
                }}
                onDrop={event => {
                  event.preventDefault();
                  setDragOver(null);

                  const id = event.dataTransfer.getData(
                    "text/plain"
                  );

                  const game = trackerGames.find(
                    item => item.id === id
                  );

                  if (game) {
                    void changeStatus(game, column.id);
                  }
                }}
              >
                <div
                  className="tracker-column-accent"
                  style={{ background: column.color }}
                />

                <div className="tracker-column-heading">
                  <h2 style={{ color: column.color }}>
                    {column.label}
                  </h2>
                  <span>{games.length}</span>
                </div>

                <div className="tracker-column-content">
                  {games.map(game => (
                    <TrackerCard
                      key={game.id}
                      game={game}
                      busy={busy}
                      onStatusChange={status =>
                        void changeStatus(game, status)
                      }
                      onPriorityChange={priority =>
                        void changePriority(
                          game.id,
                          priority
                        )
                      }
                      onDetails={() =>
                        setSelectedId(game.id)
                      }
                    />
                  ))}

                  {games.length === 0 && (
                    <div className="tracker-empty-column">
                      <Gamepad2 size={25} />
                      <span>Brak gier</span>
                      <small>Przeciągnij tutaj grę</small>
                    </div>
                  )}
                </div>

                {column.id === "wishlist" && (
                  <button
                    className="tracker-column-add"
                    onClick={() => setShowAdd(true)}
                  >
                    <Plus size={16} />
                    Dodaj grę
                  </button>
                )}
              </section>
            );
          })}
        </div>
      ) : (
        <div className="tracker-table-wrapper">
          <table className="tracker-table">
            <thead>
              <tr>
                <th>
                  <input
                    type="checkbox"
                    aria-label="Zaznacz wszystkie widoczne gry"
                    checked={allChecked}
                    disabled={busy}
                    onChange={() =>
                      setCheckedIds(
                        allChecked
                          ? []
                          : filteredGames.map(game => game.id)
                      )
                    }
                  />
                </th>
                <th>
                  <button onClick={() => changeSort("name")}>
                    Gra <ArrowUpDown size={13} />
                  </button>
                </th>

                {columns.platform && (<th>
                  <button onClick={() => changeSort("platform")}>
                    Platforma <ArrowUpDown size={13} />
                  </button>
                </th>)}

                {columns.status && (<th>Status</th>)}

                {columns.priority && (<th>
                  <button onClick={() => changeSort("priority")}>
                    Priorytet <ArrowUpDown size={13} />
                  </button>
                </th>)}

                {columns.progress && (<th>
                  <button onClick={() => changeSort("progress")}>
                    Postęp <ArrowUpDown size={13} />
                  </button>
                </th>)}

                {columns.xp && (<th>
                  <button onClick={() => changeSort("xp")}>
                    XP <ArrowUpDown size={13} />
                  </button>
                </th>)}
              </tr>
            </thead>

            <tbody>
              {filteredGames.map(game => {
                const status = getTrackerStatus(game);
                const progress = getGameProgress(game);

                return (
                  <Fragment key={game.id}>
                  <tr>
                    <td>
                      <input
                        type="checkbox"
                        aria-label={`Zaznacz ${game.title}`}
                        checked={checkedIds.includes(game.id)}
                        disabled={busy}
                        onChange={() => toggleChecked(game.id)}
                      />
                    </td>
                    <td>
                      <div className="tracker-table-title">
                        <button
                          className="tracker-expand-button"
                          aria-label={`Osiągnięcia: ${game.title}`}
                          aria-expanded={expandedIds.includes(game.id)}
                          onClick={() => toggleExpanded(game.id)}
                        >
                          {expandedIds.includes(game.id)
                            ? <ChevronDown size={17} />
                            : <ChevronRight size={17} />}
                        </button>

                      <button
                        className="tracker-table-game"
                        onClick={() =>
                          setSelectedId(game.id)
                        }
                      >
                        {game.coverUrl && (
                          <img
                            src={game.coverUrl}
                            alt=""
                            loading="lazy"
                          />
                        )}
                        <span>{game.title}</span>
                      </button>
                      </div>
                    </td>

                    {columns.platform && (<td>{game.platform}</td>)}

                    {columns.status && (<td>
                      <select
                        aria-label={`Status: ${game.title}`}
                        disabled={busy}
                        value={status}
                        onChange={event =>
                          void changeStatus(
                            game,
                            event.target.value as TrackerStatus
                          )
                        }
                      >
                        {TRACKER_COLUMNS.map(column => (
                          <option
                            key={column.id}
                            value={column.id}
                          >
                            {column.label}
                          </option>
                        ))}
                      </select>
                    </td>)}

                    {columns.priority && (<td>
                      <select
                        aria-label={`Priorytet: ${game.title}`}
                        disabled={busy}
                        value={getGamePriority(game)}
                        onChange={event =>
                          void changePriority(
                            game.id,
                            event.target.value as GamePriority
                          )
                        }
                      >
                        {GAME_PRIORITIES.map(priority => (
                          <option
                            key={priority.id}
                            value={priority.id}
                          >
                            {priority.label}
                          </option>
                        ))}
                      </select>
                    </td>)}

                    {columns.progress && (<td>
                      {status === "wishlist" ? "—" : (
                        <div className="tracker-progress">
                          <div className="tracker-progress-label">
                            <span>
                              {progress.completed}/{progress.total}
                            </span>
                            <strong>
                              {progress.percentage}%
                            </strong>
                          </div>

                          <div className="tracker-progress-track">
                            <div
                              style={{
                                width: `${progress.percentage}%`,
                              }}
                            />
                          </div>
                        </div>
                      )}
                    </td>)}

                    {columns.xp && (<td className="tracker-xp">
                      {status === "wishlist"
                        ? "—"
                        : (
                          getGameScore(game.id)?.totalXP ?? 0
                        ).toLocaleString("pl-PL")}
                    </td>)}
                  </tr>

                  {expandedIds.includes(game.id) && (
                    <tr className="tracker-expanded-row">
                      <td colSpan={visibleColumnCount}>
                        <div className="tracker-expanded-content">
                          <strong>
                            Osiągnięcia – {game.title}
                          </strong>

                          <div className="tracker-expanded-achievements">
                            {game.achievements.map(item => (
                              <div key={item.id}>
                                <Trophy
                                  size={16}
                                  color={
                                    item.completed
                                      ? "#91ba54"
                                      : "var(--muted)"
                                  }
                                />
                                <span>
                                  {item.hidden &&
                                   !item.completed &&
                                   settings.achievements.spoilerProtection
                                    ? "Ukryte osiągnięcie"
                                    : item.name}
                                </span>
                                <small>
                                  {item.completed
                                    ? "Zdobyte"
                                    : "Do zdobycia"}
                                </small>
                              </div>
                            ))}

                            {game.achievements.length === 0 && (
                              <p>Brak osiągnięć.</p>
                            )}
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>

          {filteredGames.length === 0 && (
            <p className="tracker-empty-column">
              Nie znaleziono gier.
            </p>
          )}
        </div>
      )}

      {showAdd && (
        <div className="tracker-overlay">
          <form
            className="tracker-modal"
            onSubmit={event => {
              event.preventDefault();
              void addWishlistGame();
            }}
          >
            <div className="tracker-modal-heading">
              <Heart size={22} />
              <h2>Dodaj do listy życzeń</h2>

              <button
                type="button"
                disabled={busy}
                aria-label="Zamknij"
                onClick={() => setShowAdd(false)}
              >
                <X size={20} />
              </button>
            </div>

            <label>
              Tytuł gry
              <input
                required
                maxLength={200}
                value={newTitle}
                onChange={event =>
                  setNewTitle(event.target.value)
                }
                placeholder="np. The Witcher IV"
              />
            </label>

            <label>
              Adres URL okładki (opcjonalnie)
              <input
                type="url"
                value={newCover}
                onChange={event =>
                  setNewCover(event.target.value)
                }
                placeholder="https://..."
              />
            </label>

            {error && (
              <p role="alert" className="tracker-error">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="tracker-primary"
              disabled={busy || !newTitle.trim()}
            >
              <Plus size={17} />
              {busy ? "Zapisywanie..." : "Dodaj grę"}
            </button>
          </form>
        </div>
      )}

      {selectedGame && (
        <div
          className="tracker-overlay"
          onClick={() => setSelectedId(null)}
        >
          <aside
            className="tracker-drawer"
            onClick={event => event.stopPropagation()}
          >
            <div className="tracker-modal-heading">
              <h2>Szczegóły gry</h2>

              <button
                aria-label="Zamknij"
                onClick={() => setSelectedId(null)}
              >
                <X size={20} />
              </button>
            </div>

            {selectedGame.coverUrl && (
              <img
                className="tracker-drawer-cover"
                src={selectedGame.coverUrl}
                alt={selectedGame.title}
              />
            )}

            <h2>{selectedGame.title}</h2>

            <p>{selectedGame.platform}</p>
            <p>{selectedGame.description}</p>

            <label className="tracker-field">
              Status

              <select
                disabled={busy}
                value={getTrackerStatus(selectedGame)}
                onChange={event =>
                  void changeStatus(
                    selectedGame,
                    event.target.value as TrackerStatus
                  )
                }
              >
                {TRACKER_COLUMNS.map(column => (
                  <option
                    key={column.id}
                    value={column.id}
                  >
                    {column.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="tracker-field">
              Priorytet

              <select
                disabled={busy}
                value={getGamePriority(selectedGame)}
                onChange={event =>
                  void changePriority(
                    selectedGame.id,
                    event.target.value as GamePriority
                  )
                }
              >
                {GAME_PRIORITIES.map(priority => (
                  <option
                    key={priority.id}
                    value={priority.id}
                  >
                    {priority.label}
                  </option>
                ))}
              </select>
            </label>

            {getTrackerStatus(selectedGame) !== "wishlist" && (
              <>
                <h3>Osiągnięcia</h3>

                <div className="tracker-drawer-achievements">
                  {selectedGame.achievements.map(item => (
                    <div key={item.id}>
                      <Trophy
                        size={17}
                        color={
                          item.completed
                            ? "#91ba54"
                            : "#64748b"
                        }
                      />
                      <span>{item.name}</span>
                      <small>
                        {item.completed ? "Zdobyte" : "Do zdobycia"}
                      </small>
                    </div>
                  ))}
                </div>

                <Link
                  className="tracker-primary"
                  to={`/library/${selectedGame.id}`}
                >
                  Otwórz szczegóły gry
                </Link>
              </>
            )}

            {error && (
              <p className="tracker-error" role="alert">
                {error}
              </p>
            )}

            <button
              className="tracker-delete"
              disabled={busy}
              onClick={() => void deleteSelectedGame()}
            >
              Usuń grę
            </button>
          </aside>
        </div>
      )}
    </div>
  );
}