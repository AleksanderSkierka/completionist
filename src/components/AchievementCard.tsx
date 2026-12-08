import { useSettings } from "../hooks/useSettings";
import { memo, useState } from "react";

import {
  Trophy,
  ChevronDown,
  ChevronUp,
  Pencil,
  Trash2,
  Minus,
  Plus,
  AlertTriangle,
  Globe,
  EyeOff,
  ExternalLink,
  Save,
  NotebookPen,
} from "lucide-react";

import { Link } from "react-router-dom";

import type { Achievement } from "../types";

import AchievementXP from "./score/AchievementXP";

import { useGameActions } from "../context/GameContext";

import {
  getCategoryLabel,
  getDifficultyLabel,
  getSafeUrl,
  getErrorMessage,
} from "../utils/achievementUtils";

interface Props {
  gameId: string;
  gameTitle?: string;
  achievement: Achievement;
  onEdit: (gameId: string, achievement: Achievement) => void;
  onDelete: (gameId: string, achievement: Achievement) => void;
  selectionMode?: boolean;
  selected?: boolean;
  selectionDisabled?: boolean;
  onSelect?: (gameId: string, achievementId: string) => void;
}

/* GLOBALNA RZADKOŚĆ STEAM */

function getSteamRarity(
  value: number | null | undefined
) {
  if (
    typeof value !== "number" ||
    !Number.isFinite(value) ||
    value < 0 ||
    value > 100
  ) {
    return null;
  }

  if (value < 1) {
    return {
      percent: value,
      label: "Legendarne",
      className: "rarity-legendary",
    };
  }

  if (value < 10) {
    return {
      percent: value,
      label: "Bardzo rzadkie",
      className: "rarity-very-rare",
    };
  }

  if (value < 25) {
    return {
      percent: value,
      label: "Rzadkie",
      className: "rarity-rare",
    };
  }

  if (value < 50) {
    return {
      percent: value,
      label: "Niepowszechne",
      className: "rarity-uncommon",
    };
  }

  return {
    percent: value,
    label: "Powszechne",
    className: "rarity-common",
  };
}

function formatSteamPercent(value: number) {
  if (value > 0 && value < 0.01) {
    return "<0,01%";
  }

  return (
    value.toLocaleString("pl-PL", {
      minimumFractionDigits: 1,
      maximumFractionDigits: value < 1 ? 2 : 1,
    }) + "%"
  );
}

function AchievementCard({
  gameId,
  gameTitle,
  achievement,
  onEdit,
  onDelete,
  selectionMode = false,
  selected = false,
  selectionDisabled = false,
  onSelect,
}: Props) {
  const {
    toggleAchievement,
    changeProgress,
    toggleSubtask,
    saveNotes,
  } = useGameActions();

  const { settings } = useSettings();

  const preferences = settings.achievements;

  const [revealed, setRevealed] =
    useState(false);

  const spoilerHidden =
    preferences.spoilerProtection &&
    achievement.hidden &&
    !achievement.completed &&
    !revealed;

  const [expanded, setExpanded] =
    useState(false);

  const [busy, setBusy] =
    useState(false);

  const [error, setError] =
    useState("");

  const [notesDraft, setNotesDraft] =
    useState<string | null>(null);

  const [failedIcon, setFailedIcon] =
    useState("");

  const notes =
    notesDraft ?? achievement.notes ?? "";

  const icon = getSafeUrl(
    achievement.iconUrl ?? ""
  );

  const completedSubtasks =
    achievement.subtasks?.filter(
      (task) => task.completed
    ).length ?? 0;

  const totalSubtasks =
    achievement.subtasks?.length ?? 0;

  const progress = achievement.progress;

  const percentage =
    progress && progress.target > 0
      ? Math.min(
          100,
          Math.max(
            0,
            (progress.current /
              progress.target) *
              100
          )
        )
      : 0;

  /* RZADKOŚĆ OSIĄGNIĘCIA */

  const rarity = getSteamRarity(
    achievement.steamGlobalPercent
  );

  async function performAction(
    action: () => Promise<void>
  ) {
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

  if (spoilerHidden) {
    return (
      <article className="achievement-card">
        <div className="achievement-card-main">
          <div className="achievement-icon">
            <EyeOff size={28} />
          </div>

          <div className="achievement-summary">
            <h3>Ukryte osiągnięcie</h3>

            <p>
              Szczegóły zostały ukryte
              w ramach ochrony przed spoilerami.
            </p>

            <button
              type="button"
              className="secondary-button"
              onClick={() => setRevealed(true)}
            >
              Pokaż osiągnięcie
            </button>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article
      className={
        "achievement-card" +
        (achievement.completed
          ? " achievement-is-completed"
          : "") +
        (selectionMode ? " achievement-selection-mode" : "") +
        (selectionMode && selected ? " achievement-is-selected" : "")
      }
    >
      <div className="achievement-card-main">
        {selectionMode && (
          <div className="achievement-selection-control">
            <input type="checkbox" className="achievement-selection-checkbox"
              checked={selected} disabled={selectionDisabled}
              aria-label={`Zaznacz osiągnięcie: ${achievement.name}`}
              onChange={() => onSelect?.(gameId, achievement.id)} />
          </div>
        )}
        <div className="achievement-icon">
          {icon && failedIcon !== icon ? (
            <img
              src={icon}
              alt=""
              loading="lazy"
              onError={() =>
                setFailedIcon(icon)
              }
            />
          ) : (
            <Trophy size={28} />
          )}
        </div>

        <div className="achievement-summary">
          {gameTitle && (
            <Link
              className="achievement-game-link"
              to={`/library/${gameId}`}
            >
              {gameTitle}
            </Link>
          )}

          <h3>{achievement.name}</h3>

          <p>
            {achievement.description ||
              "Brak opisu."}
          </p>

          <div className="achievement-tags">
            <span className="achievement-tag">
              {getCategoryLabel(
                achievement.category
              )}
            </span>

            {achievement.missable && (
              <span className="achievement-tag tag-warning">
                <AlertTriangle size={12} />
                Do pominięcia
              </span>
            )}

            {achievement.online && (
              <span className="achievement-tag tag-online">
                <Globe size={12} />
                Online
              </span>
            )}

            {achievement.hidden && (
              <span className="achievement-tag">
                <EyeOff size={12} />
                Ukryte
              </span>
            )}

            {achievement.dlc && (
              <span className="achievement-tag tag-dlc">
                {achievement.dlc}
              </span>
            )}
          </div>

          {preferences.showXP && (
            <AchievementXP achievement={achievement} />
          )}

          {/* GLOBALNA RZADKOŚĆ STEAM */}

          {preferences.showRarity && rarity && (
            <div
              className={
                "achievement-steam-rarity " +
                rarity.className
              }
            >
              <div className="steam-rarity-header">
                <span className="steam-rarity-label">
                  <Trophy size={13} />
                  {rarity.label}
                </span>

                <span className="steam-rarity-percent">
                  {formatSteamPercent(
                    rarity.percent
                  )}{" "}
                  graczy
                </span>
              </div>

              <div
                className="steam-rarity-track"
                role="meter"
                aria-label="Globalny odsetek graczy Steam, którzy zdobyli osiągnięcie"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={rarity.percent}
                aria-valuetext={
                  formatSteamPercent(
                    rarity.percent
                  ) + " graczy"
                }
              >
                <div
                  className="steam-rarity-fill"
                  style={{
                    width: `${rarity.percent}%`,
                  }}
                />
              </div>
            </div>
          )}
        </div>

        <div className="achievement-header-actions" hidden={selectionMode}>
          <input
            type="checkbox"
            className="achievement-complete-checkbox"
            checked={achievement.completed}
            disabled={busy}
            aria-label={
              achievement.completed
                ? "Oznacz jako niezdobyte"
                : "Oznacz jako zdobyte"
            }
            onChange={() => {
              if (
                achievement.completed &&
                preferences.confirmUncomplete &&
                !window.confirm(
                  "Czy na pewno cofnąć zdobycie osiągnięcia?"
                )
              ) {
                return;
              }

              void performAction(() =>
                toggleAchievement(
                  gameId,
                  achievement.id
                )
              );
            }}
          />

          <button
            className="icon-button"
            aria-expanded={expanded}
            aria-label={
              expanded
                ? "Zwiń osiągnięcie"
                : "Rozwiń osiągnięcie"
            }
            onClick={() =>
              setExpanded(!expanded)
            }
          >
            {expanded ? (
              <ChevronUp size={20} />
            ) : (
              <ChevronDown size={20} />
            )}
          </button>
        </div>
      </div>

      {!selectionMode && progress && (
        <div className="achievement-counter">
          <div className="achievement-counter-label">
            <span>Postęp</span>

            <strong>
              {progress.current} / {progress.target}
            </strong>
          </div>

          <div className="achievement-counter-controls">
            <button
              className="counter-button"
              disabled={
                busy || progress.current <= 0
              }
              aria-label="Zmniejsz licznik"
              onClick={() =>
                void performAction(() =>
                  changeProgress(
                    gameId,
                    achievement.id,
                    -1
                  )
                )
              }
            >
              <Minus size={16} />
            </button>

            <div
              className="achievement-progress-track"
              role="progressbar"
              aria-valuenow={progress.current}
              aria-valuemin={0}
              aria-valuemax={progress.target}
              aria-label="Postęp osiągnięcia"
            >
              <div
                className={
                  "achievement-progress-fill" +
                  (percentage === 100
                    ? " progress-finished"
                    : "")
                }
                style={{
                  width: `${percentage}%`,
                }}
              />
            </div>

            <button
              className="counter-button"
              disabled={
                busy ||
                progress.current >= progress.target
              }
              aria-label="Zwiększ licznik"
              onClick={() =>
                void performAction(() =>
                  changeProgress(
                    gameId,
                    achievement.id,
                    1
                  )
                )
              }
            >
              <Plus size={16} />
            </button>
          </div>
        </div>
      )}

      {!selectionMode && totalSubtasks > 0 && !expanded && (
        <div className="achievement-mini-info">
          Podzadania: {completedSubtasks}/
          {totalSubtasks}
        </div>
      )}

      {!selectionMode && expanded && (
        <div className="achievement-expanded">
          <div className="achievement-metadata">
            <span>
              Trudność:{" "}
              <strong>
                {getDifficultyLabel(
                  achievement.difficulty
                )}
              </strong>
            </span>

            {achievement.completedAt && (
              <span>
                Zdobyto:{" "}
                {new Date(
                  achievement.completedAt
                ).toLocaleDateString("pl-PL")}
              </span>
            )}
          </div>

          <section className="achievement-section">
            <h4>Jak zdobyć osiągnięcie?</h4>

            <p className="achievement-guide">
              {achievement.guide ||
                "Nie dodano jeszcze poradnika."}
            </p>
          </section>

          {totalSubtasks > 0 && (
            <section className="achievement-section">
              <div className="achievement-section-heading">
                <h4>Checklista</h4>

                <span>
                  {completedSubtasks}/
                  {totalSubtasks}
                </span>
              </div>

              <div className="achievement-progress-track">
                <div
                  className="achievement-progress-fill"
                  style={{
                    width: `${
                      (completedSubtasks /
                        totalSubtasks) *
                      100
                    }%`,
                  }}
                />
              </div>

              <div className="achievement-subtasks">
                {achievement.subtasks?.map(
                  (task) => (
                    <label
                      className={
                        "achievement-subtask" +
                        (task.completed
                          ? " subtask-completed"
                          : "")
                      }
                      key={task.id}
                    >
                      <input
                        type="checkbox"
                        checked={task.completed}
                        disabled={busy}
                        onChange={() =>
                          void performAction(() =>
                            toggleSubtask(
                              gameId,
                              achievement.id,
                              task.id
                            )
                          )
                        }
                      />

                      <span>{task.title}</span>
                    </label>
                  )
                )}
              </div>
            </section>
          )}

          <section className="achievement-section">
            <h4>
              <NotebookPen size={16} />
              Moje notatki
            </h4>

            <textarea
              className="achievement-input achievement-notes"
              value={notes}
              rows={4}
              maxLength={10000}
              disabled={busy}
              onChange={(event) =>
                setNotesDraft(event.target.value)
              }
              placeholder="Dodaj własne wskazówki..."
            />

            <button
              className="secondary-button"
              disabled={
                busy ||
                notesDraft === null ||
                notes === (achievement.notes ?? "")
              }
              onClick={() =>
                void performAction(async () => {
                  await saveNotes(
                    gameId,
                    achievement.id,
                    notes
                  );

                  setNotesDraft(null);
                })
              }
            >
              <Save size={15} />
              Zapisz notatki
            </button>
          </section>

          {(achievement.links?.length ?? 0) > 0 && (
            <section className="achievement-section">
              <h4>Przydatne linki</h4>

              {achievement.links?.map(
                (link, index) => {
                  const url = getSafeUrl(link);

                  if (!url) return null;

                  return (
                    <a
                      key={`${link}-${index}`}
                      className="achievement-guide-link"
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <ExternalLink size={15} />
                      {link}
                    </a>
                  );
                }
              )}
            </section>
          )}

          <div className="achievement-footer">
            <button
              className="secondary-button"
              onClick={() => onEdit(gameId, achievement)}
              disabled={busy}
            >
              <Pencil size={15} />
              Edytuj
            </button>

            <button
              className="danger-button"
              onClick={() => onDelete(gameId, achievement)}
              disabled={busy}
            >
              <Trash2 size={15} />
              Usuń
            </button>
          </div>
        </div>
      )}

      {error && (
        <div
          className="achievement-action-error"
          role="alert"
        >
          {error}
        </div>
      )}
    </article>
  );
}
export default memo(AchievementCard);
