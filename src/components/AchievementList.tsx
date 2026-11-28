import { useState } from "react";

import {
  Search,
  Trophy,
  Plus,
  AlertTriangle,
  SlidersHorizontal,
  RotateCcw,
  ChevronDown,
  ChevronUp,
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

  const selectedGameExists = games.some(
    (game) => game.id === filters.gameFilter
  );

  const effectiveGameFilter =
    showGameTitle && selectedGameExists
      ? filters.gameFilter
      : "all";

  const roadmapGames =
    effectiveGameFilter === "all"
      ? games
      : games.filter(
          (game) => game.id === effectiveGameFilter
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

  const dlcs = [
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
  );

  const completed = items.filter(
    (item) => item.achievement.completed
  ).length;

  const roadmapStages =
    roadmapGames.flatMap((game) =>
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

  const effectiveFilters = {
    ...filters,
    gameFilter: effectiveGameFilter,
    dlc: effectiveDlc,
    roadmap: invalidRoadmapStage
      ? "all"
      : filters.roadmap,
  };

  const filtered =
    filterAndSortAchievements(
      items,
      effectiveFilters,
      roadmaps
    );

  const activeFilters =
    countActiveFilters(effectiveFilters);

  const waitingForRoadmaps =
    filters.roadmap !== "all" &&
    roadmapsLoading;

  const roadmapErrorCount =
    Object.keys(roadmapErrors).length;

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