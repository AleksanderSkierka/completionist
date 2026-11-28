import { useEffect, useState } from "react";

import {
  Map,
  Plus,
  Pencil,
  Trash2,
  ChevronDown,
  ChevronUp,
  ArrowUp,
  ArrowDown,
  CheckCircle2,
  Target,
  Search,
  Flag,
  Save,
  X,
  AlertTriangle,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { useGames } from "../context/GameContext";

import type { Game } from "../types";

import type {
  Roadmap,
  RoadmapStage,
  RoadmapStageInput,
  RoadmapPriority,
} from "../types/roadmap";

import { ROADMAP_PRIORITIES } from "../types/roadmap";

import {
  subscribeRoadmap,
  createRoadmapStage,
  updateRoadmapStage,
  deleteRoadmapStage,
  moveRoadmapStage,
  getStageProgress,
  getTotalRoadmapProgress,
} from "../services/roadmapService";

import { getErrorMessage } from "../utils/achievementUtils";

import "../styles/roadmaps.css";

interface Props {
  game: Game;
}

interface FormState {
  stageId?: string;
  input: RoadmapStageInput;
}

function createEmptyForm(): FormState {
  return {
    input: {
      title: "",
      description: "",
      priority: "normal",
      achievementIds: [],
    },
  };
}

export default function GameRoadmap({ game }: Props) {
  const { user } = useAuth();

  const { toggleAchievement } = useGames();

  const userId = user?.uid;

  const [roadmap, setRoadmap] = useState<Roadmap>({
    stages: [],
    updatedAt: "",
  });

  const [loading, setLoading] = useState(true);

  const [busy, setBusy] = useState(false);

  const [error, setError] = useState("");

  const [expanded, setExpanded] = useState<string[]>([]);

  const [form, setForm] = useState<FormState | null>(null);

  const [search, setSearch] = useState("");

  const [deleting, setDeleting] = useState<RoadmapStage | null>(null);

  useEffect(() => {
    if (!userId) return;

    return subscribeRoadmap(
      userId,
      game.id,
      (data) => {
        setRoadmap(data);
        setLoading(false);
      },
      (error) => {
        setError(getErrorMessage(error));
        setLoading(false);
      },
    );
  }, [userId, game.id]);

  const progress = getTotalRoadmapProgress(roadmap.stages, game.achievements);

  const assignedIds = new Set(
    roadmap.stages.flatMap((stage) => stage.achievementIds),
  );

  const unassigned = game.achievements.filter(
    (achievement) => !assignedIds.has(achievement.id),
  ).length;

  const completedStages = roadmap.stages.filter(
    (stage) => getStageProgress(stage, game.achievements).isCompleted,
  ).length;

  const filteredAchievements = game.achievements.filter((achievement) => {
    const isAssigned =
      form?.input.achievementIds.includes(achievement.id) ?? false;

    const matchesStatus = !achievement.completed || isAssigned;

    const matchesSearch = [achievement.name, achievement.description]
      .join(" ")
      .toLowerCase()
      .includes(search.trim().toLowerCase());

    return matchesStatus && matchesSearch;
  });

  async function performAction(action: () => Promise<void>) {
    if (busy) return;

    setBusy(true);
    setError("");

    try {
      await action();
    } catch (error) {
      setError(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  function toggleExpanded(stageId: string) {
    setExpanded((previous) =>
      previous.includes(stageId)
        ? previous.filter((id) => id !== stageId)
        : [...previous, stageId],
    );
  }

  function openCreateForm() {
    setSearch("");
    setError("");
    setForm(createEmptyForm());
  }

  function openEditForm(stage: RoadmapStage) {
    setSearch("");
    setError("");

    setForm({
      stageId: stage.id,
      input: {
        title: stage.title,
        description: stage.description,
        priority: stage.priority,
        achievementIds: [...stage.achievementIds],
      },
    });
  }

  function updateForm(patch: Partial<RoadmapStageInput>) {
    setForm((previous) =>
      previous
        ? {
            ...previous,
            input: {
              ...previous.input,
              ...patch,
            },
          }
        : null,
    );
  }

  function toggleAssignedAchievement(achievementId: string) {
    setForm((previous) => {
      if (!previous) return null;

      const ids = previous.input.achievementIds;

      return {
        ...previous,
        input: {
          ...previous.input,
          achievementIds: ids.includes(achievementId)
            ? ids.filter((id) => id !== achievementId)
            : [...ids, achievementId],
        },
      };
    });
  }

  function selectVisibleAchievements() {
    setForm((previous) => {
      if (!previous) return null;

      return {
        ...previous,
        input: {
          ...previous.input,
          achievementIds: [
            ...new Set([
              ...previous.input.achievementIds,
              ...filteredAchievements.map((achievement) => achievement.id),
            ]),
          ],
        },
      };
    });
  }

  async function handleSave() {
    if (!userId || !form) return;

    await performAction(async () => {
      if (form.stageId) {
        await updateRoadmapStage(userId, game.id, form.stageId, form.input);
      } else {
        const id = await createRoadmapStage(userId, game.id, form.input);

        setExpanded((previous) => [...previous, id]);
      }

      setForm(null);
    });
  }

  async function handleDelete() {
    if (!userId || !deleting) return;

    await performAction(async () => {
      await deleteRoadmapStage(userId, game.id, deleting.id);

      setExpanded((previous) => previous.filter((id) => id !== deleting.id));

      setDeleting(null);
    });
  }

  async function handleMove(stageId: string, direction: -1 | 1) {
    if (!userId) return;

    await performAction(() =>
      moveRoadmapStage(userId, game.id, stageId, direction),
    );
  }

  if (loading) {
    return (
      <div className="roadmap-loading">
        <div className="spinner" />
        Ładowanie roadmapy...
      </div>
    );
  }

  return (
    <section className="roadmap">
      <div className="roadmap-heading">
        <div>
          <h2>
            <Map size={23} />
            Roadmapa ukończenia gry
          </h2>

          <p>Zaplanuj swoją drogę do 100%.</p>
        </div>

        <button
          className="primary-button action-button"
          disabled={busy}
          onClick={openCreateForm}
        >
          <Plus size={18} />
          Dodaj etap
        </button>
      </div>

      <div className="roadmap-overview">
        <div className="roadmap-stat-grid">
          <div className="roadmap-stat">
            <span>Postęp roadmapy</span>
            <strong>{progress.percentage}%</strong>
          </div>

          <div className="roadmap-stat">
            <span>Zdobyte osiągnięcia</span>
            <strong>
              {progress.completed}/{progress.total}
            </strong>
          </div>

          <div className="roadmap-stat">
            <span>Ukończone etapy</span>
            <strong>
              {completedStages}/{roadmap.stages.length}
            </strong>
          </div>

          <div className="roadmap-stat">
            <span>Nieprzypisane</span>
            <strong>{unassigned}</strong>
          </div>
        </div>

        <div
          className="roadmap-progress-track"
          role="progressbar"
          aria-label="Postęp roadmapy"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress.percentage}
        >
          <div
            className={
              "roadmap-progress-fill" +
              (progress.isCompleted ? " finished" : "")
            }
            style={{
              width: `${progress.percentage}%`,
            }}
          />
        </div>
      </div>

      {error && !form && !deleting && (
        <div className="roadmap-error" role="alert">
          <AlertTriangle size={17} />
          {error}
        </div>
      )}

      {roadmap.stages.length === 0 ? (
        <div className="roadmap-empty">
          <Map size={48} />

          <h3>Brak etapów roadmapy</h3>

          <p>Podziel grę na etapy i przypisz do nich osiągnięcia.</p>

          <button
            className="primary-button action-button"
            onClick={openCreateForm}
            disabled={busy}
          >
            <Plus size={17} />
            Utwórz pierwszy etap
          </button>
        </div>
      ) : (
        <div className="roadmap-stages">
          {roadmap.stages.map((stage, index) => {
            const stageProgress = getStageProgress(stage, game.achievements);

            const isExpanded = expanded.includes(stage.id);

            const achievements = game.achievements.filter((achievement) =>
              stage.achievementIds.includes(achievement.id),
            );

            const missingCount =
              stage.achievementIds.length - achievements.length;

            const priority = ROADMAP_PRIORITIES.find(
              (item) => item.value === stage.priority,
            );

            return (
              <article
                className={
                  "roadmap-stage" +
                  (stageProgress.isCompleted ? " stage-completed" : "")
                }
                key={stage.id}
              >
                <div className="roadmap-stage-header">
                  <div className="roadmap-stage-number">
                    {stageProgress.isCompleted ? (
                      <CheckCircle2 size={22} />
                    ) : (
                      index + 1
                    )}
                  </div>

                  <div className="roadmap-stage-summary">
                    <div className="roadmap-stage-title">
                      <h3>{stage.title}</h3>

                      <span
                        className={
                          "roadmap-priority priority-" + stage.priority
                        }
                      >
                        <Flag size={12} />
                        {priority?.label}
                      </span>
                    </div>

                    {stage.description && <p>{stage.description}</p>}

                    <div className="roadmap-stage-progress">
                      <div className="roadmap-progress-track">
                        <div
                          className={
                            "roadmap-progress-fill" +
                            (stageProgress.isCompleted ? " finished" : "")
                          }
                          style={{
                            width: `${stageProgress.percentage}%`,
                          }}
                        />
                      </div>

                      <span>
                        {stageProgress.completed}/{stageProgress.total}
                      </span>
                    </div>
                  </div>

                  <button
                    className="roadmap-icon-button"
                    aria-expanded={isExpanded}
                    aria-label={isExpanded ? "Zwiń etap" : "Rozwiń etap"}
                    onClick={() => toggleExpanded(stage.id)}
                  >
                    {isExpanded ? (
                      <ChevronUp size={20} />
                    ) : (
                      <ChevronDown size={20} />
                    )}
                  </button>
                </div>

                {isExpanded && (
                  <div className="roadmap-stage-body">
                    <div className="roadmap-stage-actions">
                      <button
                        className="roadmap-icon-button"
                        disabled={busy || index === 0}
                        title="Przenieś wyżej"
                        aria-label="Przenieś wyżej"
                        onClick={() => void handleMove(stage.id, -1)}
                      >
                        <ArrowUp size={17} />
                      </button>

                      <button
                        className="roadmap-icon-button"
                        disabled={busy || index === roadmap.stages.length - 1}
                        title="Przenieś niżej"
                        aria-label="Przenieś niżej"
                        onClick={() => void handleMove(stage.id, 1)}
                      >
                        <ArrowDown size={17} />
                      </button>

                      <button
                        className="secondary-button"
                        disabled={busy}
                        onClick={() => openEditForm(stage)}
                      >
                        <Pencil size={15} />
                        Edytuj
                      </button>

                      <button
                        className="danger-button"
                        disabled={busy}
                        onClick={() => {
                          setError("");
                          setDeleting(stage);
                        }}
                      >
                        <Trash2 size={15} />
                        Usuń
                      </button>
                    </div>

                    {missingCount > 0 && (
                      <div className="roadmap-notice">
                        <AlertTriangle size={16} />
                        {missingCount} przypisanych osiągnięć nie istnieje już w
                        bibliotece.
                      </div>
                    )}

                    {achievements.length === 0 ? (
                      <div className="roadmap-stage-empty">
                        <Target size={25} />

                        <p>Brak przypisanych osiągnięć.</p>

                        <button
                          className="secondary-button"
                          disabled={busy}
                          onClick={() => openEditForm(stage)}
                        >
                          <Plus size={15} />
                          Przypisz osiągnięcia
                        </button>
                      </div>
                    ) : (
                      <div className="roadmap-achievements">
                        {achievements.map((achievement) => (
                          <label
                            key={achievement.id}
                            className={
                              "roadmap-achievement" +
                              (achievement.completed ? " completed" : "")
                            }
                          >
                            <input
                              type="checkbox"
                              checked={achievement.completed}
                              disabled={busy}
                              onChange={() =>
                                void performAction(() =>
                                  toggleAchievement(game.id, achievement.id),
                                )
                              }
                            />

                            <div>
                              <strong>{achievement.name}</strong>

                              {achievement.description && (
                                <span>{achievement.description}</span>
                              )}
                            </div>
                          </label>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {form && (
        <div
          className="modal-overlay"
          onClick={() => {
            if (!busy) setForm(null);
          }}
        >
          <div
            className="game-modal roadmap-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="roadmap-form-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="roadmap-modal-header">
              <h2 id="roadmap-form-title">
                {form.stageId ? "Edytuj etap" : "Nowy etap roadmapy"}
              </h2>

              <button
                className="roadmap-icon-button"
                aria-label="Zamknij"
                disabled={busy}
                onClick={() => setForm(null)}
              >
                <X size={21} />
              </button>
            </div>

            <form
              className="roadmap-form"
              onSubmit={(event) => {
                event.preventDefault();
                void handleSave();
              }}
            >
              <label>
                Nazwa etapu
                <input
                  required
                  maxLength={100}
                  value={form.input.title}
                  disabled={busy}
                  placeholder="Np. Ukończenie fabuły"
                  onChange={(event) =>
                    updateForm({
                      title: event.target.value,
                    })
                  }
                />
              </label>

              <label>
                Opis i instrukcje
                <textarea
                  rows={4}
                  maxLength={5000}
                  value={form.input.description}
                  disabled={busy}
                  placeholder="Co należy zrobić na tym etapie?"
                  onChange={(event) =>
                    updateForm({
                      description: event.target.value,
                    })
                  }
                />
              </label>

              <label>
                Priorytet
                <select
                  value={form.input.priority}
                  disabled={busy}
                  onChange={(event) =>
                    updateForm({
                      priority: event.target.value as RoadmapPriority,
                    })
                  }
                >
                  {ROADMAP_PRIORITIES.map((priority) => (
                    <option key={priority.value} value={priority.value}>
                      {priority.label}
                    </option>
                  ))}
                </select>
              </label>

              <div className="roadmap-picker-heading">
                <h3>
                  {form.stageId
                    ? "Przypisz osiągnięcia"
                    : "Przypisz niezdobyte osiągnięcia"}
                </h3>

                <span>Wybrano: {form.input.achievementIds.length}</span>
              </div>

              <div className="roadmap-search">
                <Search size={17} />

                <input
                  aria-label="Szukaj osiągnięć"
                  placeholder="Szukaj osiągnięć..."
                  value={search}
                  disabled={busy}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </div>

              <div className="roadmap-picker-actions">
                <button
                  type="button"
                  className="secondary-button"
                  disabled={busy}
                  onClick={selectVisibleAchievements}
                >
                  Zaznacz widoczne
                </button>

                <button
                  type="button"
                  className="secondary-button"
                  disabled={busy}
                  onClick={() =>
                    updateForm({
                      achievementIds: [],
                    })
                  }
                >
                  Odznacz wszystkie
                </button>
              </div>

              <div className="roadmap-picker">
                {filteredAchievements.length === 0 && (
                  <p> 
                    {search.trim()
                      ? "Nie znaleziono pasujących osiągnięć."
                      : "Brak osiągnięć do przypisania."}
                  </p>
                )}

                {filteredAchievements.map((achievement) => (
                  <label className="roadmap-picker-item" key={achievement.id}>
                    <input
                      type="checkbox"
                      disabled={busy}
                      checked={form.input.achievementIds.includes(
                        achievement.id,
                      )}
                      onChange={() => toggleAssignedAchievement(achievement.id)}
                    />

                    <span>{achievement.name}</span>

                    {achievement.completed && (
                      <CheckCircle2
                        className="roadmap-completed-icon"
                        size={17}
                      />
                    )}
                  </label>
                ))}
              </div>

              {error && (
                <div className="roadmap-error" role="alert">
                  {error}
                </div>
              )}

              <div className="modal-footer">
                <button
                  type="button"
                  className="secondary-button"
                  disabled={busy}
                  onClick={() => setForm(null)}
                >
                  Anuluj
                </button>

                <button
                  type="submit"
                  className="primary-button action-button"
                  disabled={busy}
                >
                  <Save size={16} />

                  {busy ? "Zapisywanie..." : "Zapisz etap"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleting && (
        <div
          className="modal-overlay"
          onClick={() => {
            if (!busy) setDeleting(null);
          }}
        >
          <div
            className="game-modal delete-modal"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="roadmap-delete-title"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="roadmap-delete-title">Usunąć etap?</h2>

            <p>
              Czy na pewno chcesz usunąć etap <strong>{deleting.title}</strong>?
            </p>

            <div className="roadmap-notice">
              Przypisane osiągnięcia pozostaną w bibliotece. Usunięty zostanie
              wyłącznie etap roadmapy.
            </div>

            {error && (
              <div className="roadmap-error" role="alert">
                {error}
              </div>
            )}

            <div className="modal-footer">
              <button
                className="secondary-button"
                disabled={busy}
                onClick={() => setDeleting(null)}
              >
                Anuluj
              </button>

              <button
                className="danger-button"
                disabled={busy}
                onClick={() => void handleDelete()}
              >
                {busy ? "Usuwanie..." : "Usuń etap"}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
