import { useSettings } from "../hooks/useSettings";
import { useCallback, useMemo, useState } from "react";

import {
  Search,
  Trophy,
  Plus,
  AlertTriangle,
  SlidersHorizontal,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  ListChecks,
  CheckSquare,
  Square,
  ArrowLeftRight,
  X,
  CheckCircle,
} from "lucide-react";

import type {
  Achievement,
  Game,
} from "../types";

import type {
  AchievementInput,
} from "../services/achievementService";

import { useGames } from "../context/GameContext";
import { useAuth } from "../context/AuthContext";

import AchievementCard from "./AchievementCard";
import AchievementForm from "./AchievementForm";
import AchievementBulkEdit from "./AchievementBulkEdit";
import { bulkUpdateAchievements, BULK_ACHIEVEMENT_LIMIT, type BulkAchievementChanges } from "../services/achievementService";

function getSelectionKey(gameId: string, achievementId: string): string {
  return JSON.stringify([gameId, achievementId]);
}

import {
  ACHIEVEMENT_CATEGORIES,
  getErrorMessage,
} from "../utils/achievementUtils";

import {
  RARITY_OPTIONS,
  DIFFICULTY_OPTIONS,
  SORT_OPTIONS,
  filterAndSortAchievements,
  countActiveFilters,
  getRoadmapStageValue,
} from "../utils/achievementFilters.ts";

import type {
  AchievementItem,
} from "../utils/achievementFilters.ts";

import {
  useAchievementFilters,
} from "../hooks/useAchievementFilters";

import {
  useAchievementRoadmaps,
} from "../hooks/useAchievementRoadmaps";

import "../styles/achievements.css";

interface Props {
  games: Game[];
  showGameTitle?: boolean;
  allowAdd?: boolean;
}

export default function AchievementList(
  props: Props
) {
  const { user } = useAuth();

  const scope = props.showGameTitle
    ? "global"
    : `game:${props.games[0]?.id ?? "empty"}`;

  const storageScope =
    `${user?.uid ?? "guest"}:${scope}`;

  return (
    <AchievementListContent
      key={storageScope}
      {...props}
      storageScope={storageScope}
      userId={user?.uid}
    />
  );
}

interface ContentProps extends Props {
  storageScope: string;
  userId?: string;
}

function AchievementListContent({
  games,
  showGameTitle = false,
  allowAdd = false,
  storageScope,
  userId,
}: ContentProps) {
  const {
    addAchievement,
    editAchievement,
    removeAchievement,
  } = useGames();

  const {
    filters,
    updateFilter,
    resetFilters,
  } = useAchievementFilters(storageScope);

  const [form, setForm] = useState<{
    gameId: string;
    achievement?: Achievement;
  } | null>(null);

  const [deleting, setDeleting] =
    useState<{ gameId: string; achievement: Achievement } | null>(null);

  const [deleteBusy, setDeleteBusy] =
    useState(false);

  const [deleteError, setDeleteError] =
    useState("");

  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(() => new Set());
  const [bulkEditOpen, setBulkEditOpen] = useState(false);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [bulkSuccess, setBulkSuccess] = useState("");

  const items: AchievementItem[] = useMemo(
    () => games.flatMap((game) =>
      game.achievements.map((achievement) => ({
        game,
        achievement,
      }))
    ),
    [games]
  );

  const selectedGameExists = games.some(
    (game) => game.id === filters.gameFilter
  );

  const effectiveGameFilter =
    showGameTitle && selectedGameExists
      ? filters.gameFilter
      : "all";

  const roadmapGames = useMemo(
    () => effectiveGameFilter === "all"
      ? games
      : games.filter(
          (game) => game.id === effectiveGameFilter
        ),
    [games, effectiveGameFilter]
  );

  const needsRoadmaps =
    filters.advanced ||
    filters.roadmap !== "all";

  const {
    roadmaps,
    loading: roadmapsLoading,
    errors: roadmapErrors,
  } = useAchievementRoadmaps(
    userId,
    roadmapGames,
    needsRoadmaps
  );

  const dlcs = useMemo(
    () => [
    ...new Set(
      items
        .filter(
          ({ game }) =>
            effectiveGameFilter === "all" ||
            game.id === effectiveGameFilter
        )
        .map((item) => item.achievement.dlc)
        .filter(
          (value): value is string =>
            Boolean(value)
        )
    ),
  ].sort((a, b) =>
    a.localeCompare(b, "pl")
  ),
    [items, effectiveGameFilter]
  );

  const completed = useMemo(
    () => items.filter(
    (item) => item.achievement.completed
  ).length,
    [items]
  );

  const roadmapStages = useMemo(
    () => roadmapGames.flatMap((game) =>
      (roadmaps[game.id]?.stages ?? []).map(
        (stage, index) => ({
          value: getRoadmapStageValue(
            game.id,
            stage.id
          ),
          label:
            (showGameTitle
              ? `${game.title} — `
              : "") +
            `${index + 1}. ${stage.title}`,
        })
      )
    ),
    [roadmapGames, roadmaps, showGameTitle]
  );

  const effectiveDlc =
    filters.dlc.startsWith("dlc:") &&
    !dlcs.includes(filters.dlc.slice(4))
      ? "all"
      : filters.dlc;

  const invalidRoadmapStage =
    filters.roadmap.startsWith("stage:") &&
    !roadmapsLoading &&
    !roadmapStages.some(
      (stage) => stage.value === filters.roadmap
    ) &&
    Object.keys(roadmapErrors).length === 0;

  const effectiveFilters = useMemo(() => ({
    ...filters,
    gameFilter: effectiveGameFilter,
    dlc: effectiveDlc,
    roadmap: invalidRoadmapStage
      ? "all"
      : filters.roadmap,
  }), [filters, effectiveGameFilter, effectiveDlc, invalidRoadmapStage]);

  const { settings } = useSettings();

  const {
    showHidden,
    showCompleted,
  } = settings.achievements;

  const filtered = useMemo(
    () => filterAndSortAchievements(
      items,
      effectiveFilters,
      roadmaps
    ).filter(({ achievement }) =>
      (showHidden || !achievement.hidden) &&
      (showCompleted || !achievement.completed)
    ),
    [
      items,
      effectiveFilters,
      roadmaps,
      showHidden,
      showCompleted,
    ]
  );

  const activeFilters =
    countActiveFilters(effectiveFilters);

  const waitingForRoadmaps =
    filters.roadmap !== "all" &&
    roadmapsLoading;

  const roadmapErrorCount =
    Object.keys(roadmapErrors).length;

  const selectedItems = useMemo(() => items.filter(({game, achievement}) => selectedKeys.has(getSelectionKey(game.id, achievement.id))), [items, selectedKeys]);
  const selectedCount = selectedItems.length;
  const visibleKeys = useMemo(() => waitingForRoadmaps ? [] : filtered.map(({game, achievement}) => getSelectionKey(game.id, achievement.id)), [waitingForRoadmaps, filtered]);
  const visibleKeySet = useMemo(() => new Set(visibleKeys), [visibleKeys]);
  const selectedVisibleCount = visibleKeys.filter(key => selectedKeys.has(key)).length;
  const selectedHiddenCount = selectedItems.filter(({game, achievement}) => !visibleKeySet.has(getSelectionKey(game.id, achievement.id))).length;
  const selectedGameCount = new Set(selectedItems.map(({game}) => game.id)).size;
  const allVisibleSelected = visibleKeys.length > 0 && selectedVisibleCount === visibleKeys.length;

  function startSelection() {
    setBulkSuccess(""); setSelectedKeys(new Set()); setSelectionMode(true);
  }
  function stopSelection() {
    if (bulkBusy) return;
    setSelectedKeys(new Set()); setBulkEditOpen(false); setSelectionMode(false);
  }
  const toggleSelection = useCallback((gameId: string, achievementId: string) => {
    if (bulkBusy || bulkEditOpen) return;
    const key = getSelectionKey(gameId, achievementId);
    setSelectedKeys(previous => {
      const next = new Set(previous);
      if (next.has(key)) next.delete(key); else next.add(key);
      return next;
    });
  }, [bulkBusy, bulkEditOpen]);

  const openEdit = useCallback((gameId: string, achievement: Achievement) => {
    setForm({ gameId, achievement });
  }, []);

  const openDelete = useCallback((gameId: string, achievement: Achievement) => {
    setDeleteError("");
    setDeleting({ gameId, achievement });
  }, []);

  function toggleAllVisible() {
    if (bulkBusy || bulkEditOpen) return;
    setSelectedKeys(previous => {
      const next = new Set(previous);
      for (const key of visibleKeys) {
        if (allVisibleSelected) next.delete(key); else next.add(key);
      }
      return next;
    });
  }
  function invertVisibleSelection() {
    if (bulkBusy || bulkEditOpen) return;
    setSelectedKeys(previous => {
      const next = new Set(previous);
      for (const key of visibleKeys) {
        if (next.has(key)) next.delete(key); else next.add(key);
      }
      return next;
    });
  }
  function clearHiddenSelection() {
    if (bulkBusy || bulkEditOpen) return;
    setSelectedKeys(previous => new Set([...previous].filter(key => visibleKeySet.has(key))));
  }
  async function handleBulkSave(changes: BulkAchievementChanges) {
    if (!userId) throw new Error("Musisz być zalogowany.");
    if (bulkBusy) return;
    const targets = selectedItems.map(({game, achievement}) => ({gameId: game.id, achievementId: achievement.id}));
    setBulkBusy(true);
    try {
      const updated = await bulkUpdateAchievements(userId, targets, changes);
      setBulkEditOpen(false); setSelectedKeys(new Set()); setSelectionMode(false);
      setBulkSuccess(`Zaktualizowano ${updated} osiągnięć.`);
    } finally { setBulkBusy(false); }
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

    setForm(null);
  }

  async function handleDelete() {
    if (!deleting) return;

    setDeleteBusy(true);
    setDeleteError("");

    try {
      await removeAchievement(
        deleting.gameId,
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
        <div className="achievement-heading-actions">
          {userId && (items.length > 0 || selectionMode) && (
            <button type="button" className={"secondary-button bulk-mode-button" + (selectionMode ? " active" : "")}
              disabled={bulkBusy || bulkEditOpen} aria-pressed={selectionMode}
              onClick={selectionMode ? stopSelection : startSelection}>
              {selectionMode ? <X size={17} /> : <ListChecks size={17} />}
              {selectionMode ? "Zakończ zaznaczanie" : "Zaznacz osiągnięcia"}
            </button>
          )}
          {allowAdd && games.length === 1 && !selectionMode && (
            <button className="primary-button action-button" onClick={openAddForm}>
              <Plus size={18} /> Dodaj osiągnięcie
            </button>
          )}
        </div>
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
              filters.status === tab.value
                ? "achievement-tab active"
                : "achievement-tab"
            }
            aria-pressed={
              filters.status === tab.value
            }
            onClick={() =>
              updateFilter("status", tab.value)
            }
          >
            {tab.label}
          </button>
        ))}
      </div>

      {items.length > 0 && (
        <div className="achievement-filter-panel">
          <div className="achievement-filters">
            <div className="search-field">
              <Search size={18} />

              <input
                value={filters.search}
                placeholder="Szukaj osiągnięcia..."
                aria-label="Szukaj osiągnięcia"
                onChange={(event) =>
                  updateFilter(
                    "search",
                    event.target.value
                  )
                }
              />
            </div>

            {showGameTitle && (
              <select
                value={effectiveGameFilter}
                aria-label="Filtr gry"
                onChange={(event) => {
                  updateFilter(
                    "gameFilter",
                    event.target.value
                  );

                  updateFilter("roadmap", "all");
                  updateFilter("dlc", "all");
                }}
              >
                <option value="all">
                  Wszystkie gry
                </option>

                {[...games]
                  .sort((a, b) =>
                    a.title.localeCompare(
                      b.title,
                      "pl"
                    )
                  )
                  .map((game) => (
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
              value={filters.category}
              aria-label="Kategoria"
              onChange={(event) =>
                updateFilter(
                  "category",
                  event.target.value
                )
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
              value={filters.sort}
              aria-label="Sortowanie"
              onChange={(event) =>
                updateFilter(
                  "sort",
                  event.target.value
                )
              }
            >
              {SORT_OPTIONS.map((item) => (
                <option
                  key={item.value}
                  value={item.value}
                >
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          <div className="achievement-filter-actions">
            <button
              type="button"
              className={
                "achievement-filter-toggle" +
                (filters.advanced
                  ? " active"
                  : "")
              }
              aria-expanded={filters.advanced}
              onClick={() =>
                updateFilter(
                  "advanced",
                  !filters.advanced
                )
              }
            >
              <SlidersHorizontal size={17} />

              Filtry zaawansowane

              {filters.advanced ? (
                <ChevronUp size={16} />
              ) : (
                <ChevronDown size={16} />
              )}
            </button>

            <button
              type="button"
              className="achievement-filter-reset"
              onClick={resetFilters}
            >
              <RotateCcw size={15} />
              Resetuj filtry
            </button>
          </div>

          {filters.advanced && (
            <div className="achievement-advanced-filters">
              <label>
                <span>Rzadkość Steam</span>

                <select
                  value={filters.rarity}
                  onChange={(event) =>
                    updateFilter(
                      "rarity",
                      event.target.value
                    )
                  }
                >
                  {RARITY_OPTIONS.map((item) => (
                    <option
                      key={item.value}
                      value={item.value}
                    >
                      {item.label}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                <span>Trudność</span>

                <select
                  value={filters.difficulty}
                  onChange={(event) =>
                    updateFilter(
                      "difficulty",
                      event.target.value
                    )
                  }
                >
                  {DIFFICULTY_OPTIONS.map((item) => (
                    <option
                      key={item.value}
                      value={item.value}
                    >
                      {item.label}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                <span>Typ osiągnięcia</span>

                <select
                  value={filters.type}
                  onChange={(event) =>
                    updateFilter(
                      "type",
                      event.target.value
                    )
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
              </label>

              <label>
                <span>Rozszerzenie</span>

                <select
                  value={effectiveDlc}
                  onChange={(event) =>
                    updateFilter(
                      "dlc",
                      event.target.value
                    )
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
              </label>

              <label className="achievement-roadmap-filter">
                <span>Etap roadmapy</span>

                <select
                  value={effectiveFilters.roadmap}
                  disabled={
                    roadmapsLoading ||
                    !userId
                  }
                  onChange={(event) =>
                    updateFilter(
                      "roadmap",
                      event.target.value
                    )
                  }
                >
                  <option value="all">
                    Wszystkie osiągnięcia
                  </option>

                  <option value="assigned">
                    Przypisane do roadmapy
                  </option>

                  <option value="unassigned">
                    Nieprzypisane do roadmapy
                  </option>

                  {filters.roadmap.startsWith("stage:") &&
                    !roadmapStages.some(
                      (stage) =>
                        stage.value === filters.roadmap
                    ) &&
                    !invalidRoadmapStage && (
                      <option value={filters.roadmap}>
                        Zapisany etap roadmapy
                      </option>
                    )}

                  {roadmapStages.length > 0 && (
                    <optgroup label="Etapy roadmap">
                      {roadmapStages.map((stage) => (
                        <option
                          key={stage.value}
                          value={stage.value}
                        >
                          {stage.label}
                        </option>
                      ))}
                    </optgroup>
                  )}
                </select>
              </label>

              {roadmapsLoading && (
                <div className="achievement-filter-notice">
                  Ładowanie etapów roadmap...
                </div>
              )}

              {!userId && (
                <div className="achievement-filter-notice">
                  Zaloguj się, aby korzystać
                  z filtrów roadmapy.
                </div>
              )}
            </div>
          )}

          {roadmapErrorCount > 0 && (
            <div
              className="achievement-filter-notice filter-error"
              role="alert"
            >
              <AlertTriangle size={16} />

              Nie udało się pobrać roadmap dla{" "}
              {roadmapErrorCount} gier.
              Wyniki filtrowania roadmap mogą
              być niepełne.
            </div>
          )}
        </div>
      )}

      <div className="achievement-results-bar">
        <div className="results-count">
          {waitingForRoadmaps
            ? "Ładowanie wyników..."
            : `Wyświetlono ${filtered.length} z ${items.length} osiągnięć`}
        </div>

        {activeFilters > 0 && (
          <span className="achievement-active-filters">
            Aktywne filtry: {activeFilters}
          </span>
        )}
      </div>

      {bulkSuccess && (
        <div className="bulk-success-message" role="status">
          <CheckCircle size={19} /><span>{bulkSuccess}</span>
          <button type="button" className="icon-button" aria-label="Zamknij komunikat" onClick={() => setBulkSuccess("")}><X size={16} /></button>
        </div>
      )}
      {selectionMode && (
        <div className="achievement-bulk-toolbar">
          <div className="bulk-toolbar-heading">
            <div className="bulk-toolbar-title"><ListChecks size={21} /><div>
              <strong>Zaznaczono: {selectedCount}</strong>
              <span>Widoczne: {selectedVisibleCount} / {visibleKeys.length}</span>
            </div></div>
            <button type="button" className="primary-button action-button"
              disabled={selectedCount === 0 || selectedCount > BULK_ACHIEVEMENT_LIMIT || bulkBusy || bulkEditOpen}
              onClick={() => setBulkEditOpen(true)}><ListChecks size={17} /> Edytuj zaznaczone ({selectedCount})</button>
          </div>
          <div className="bulk-toolbar-actions">
            <button type="button" className="bulk-toolbar-button" disabled={!visibleKeys.length || bulkBusy || bulkEditOpen} onClick={toggleAllVisible}>
              {allVisibleSelected ? <Square size={16} /> : <CheckSquare size={16} />}
              {allVisibleSelected ? "Odznacz widoczne" : "Zaznacz widoczne"}
            </button>
            <button type="button" className="bulk-toolbar-button" disabled={!visibleKeys.length || bulkBusy || bulkEditOpen} onClick={invertVisibleSelection}><ArrowLeftRight size={16} /> Odwróć zaznaczenie</button>
            <button type="button" className="bulk-toolbar-button" disabled={!selectedCount || bulkBusy || bulkEditOpen} onClick={() => setSelectedKeys(new Set())}><X size={16} /> Wyczyść</button>
          </div>
          {selectedHiddenCount > 0 && (
            <div className="bulk-selection-warning"><AlertTriangle size={17} />
              <span>{selectedHiddenCount} zaznaczonych osiągnięć znajduje się poza aktualnymi filtrami. One również zostaną zmienione.</span>
              <button type="button" className="bulk-toolbar-button" disabled={bulkBusy || bulkEditOpen} onClick={clearHiddenSelection}>Odznacz niewidoczne</button>
            </div>
          )}
          {selectedCount > BULK_ACHIEVEMENT_LIMIT && (
            <div className="bulk-selection-warning"><AlertTriangle size={17} /><span>Przekroczono limit {BULK_ACHIEVEMENT_LIMIT} osiągnięć na jedną operację.</span></div>
          )}
        </div>
      )}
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
      ) : waitingForRoadmaps ? (
        <div className="empty-state">
          <div className="spinner" />
          <p>Ładowanie roadmap...</p>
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
                selectionMode={selectionMode}
                selected={selectedKeys.has(getSelectionKey(game.id, achievement.id))}
                selectionDisabled={bulkBusy || bulkEditOpen}
                onSelect={toggleSelection}
                onEdit={openEdit}
                onDelete={openDelete}
              />
            )
          )}
        </div>
      )}

      {bulkEditOpen && (
        <AchievementBulkEdit count={selectedCount} gameCount={selectedGameCount}
          onSubmit={handleBulkSave} onClose={() => { if (!bulkBusy) setBulkEditOpen(false); }} />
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