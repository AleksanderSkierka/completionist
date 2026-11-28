import { useEffect, useState } from "react";
import type { FormEvent } from "react";

import {
  X,
  Trophy,
  Plus,
  Trash2,
  Save,
} from "lucide-react";

import type {
  Achievement,
  AchievementCategory,
  Subtask,
} from "../types";

import type {
  AchievementInput,
} from "../services/achievementService";

import {
  ACHIEVEMENT_CATEGORIES,
  getSafeUrl,
  getErrorMessage,
} from "../utils/achievementUtils";

interface Props {
  achievement?: Achievement;

  onSubmit: (
    input: AchievementInput
  ) => Promise<void>;

  onClose: () => void;
}

export default function AchievementForm({
  achievement,
  onSubmit,
  onClose,
}: Props) {
  const [name, setName] =
    useState(achievement?.name ?? "");

  const [description, setDescription] =
    useState(achievement?.description ?? "");

  const [guide, setGuide] =
    useState(achievement?.guide ?? "");

  const [iconUrl, setIconUrl] =
    useState(achievement?.iconUrl ?? "");

  const [category, setCategory] =
    useState<AchievementCategory>(
      achievement?.category ?? "other"
    );

  const [difficulty, setDifficulty] =
    useState(achievement?.difficulty ?? 0);

  const [dlc, setDlc] =
    useState(achievement?.dlc ?? "");

  const [completed, setCompleted] =
    useState(achievement?.completed ?? false);

  const [hidden, setHidden] =
    useState(achievement?.hidden ?? false);

  const [missable, setMissable] =
    useState(achievement?.missable ?? false);

  const [online, setOnline] =
    useState(achievement?.online ?? false);

  const [useCounter, setUseCounter] =
    useState(Boolean(achievement?.progress));

  const [current, setCurrent] =
    useState(
      String(achievement?.progress?.current ?? 0)
    );

  const [target, setTarget] =
    useState(
      String(achievement?.progress?.target ?? 1)
    );

  const [subtasks, setSubtasks] =
    useState<Subtask[]>(
      achievement?.subtasks ?? []
    );

  const [newSubtask, setNewSubtask] =
    useState("");

  const [notes, setNotes] =
    useState(achievement?.notes ?? "");

  const [links, setLinks] =
    useState(
      achievement?.links?.join("\n") ?? ""
    );

  const [saving, setSaving] =
    useState(false);

  const [error, setError] =
    useState("");

  useEffect(() => {
    const previous =
      document.body.style.overflow;

    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape" && !saving) {
        onClose();
      }
    }

    window.addEventListener(
      "keydown",
      handleKey
    );

    return () => {
      window.removeEventListener(
        "keydown",
        handleKey
      );
    };
  }, [onClose, saving]);

  function addSubtask() {
    const title = newSubtask.trim();

    if (!title) return;

    setSubtasks((previous) => [
      ...previous,
      {
        id: crypto.randomUUID(),
        title,
        completed: false,
      },
    ]);

    setNewSubtask("");
  }

  function removeSubtask(id: string) {
    setSubtasks((previous) =>
      previous.filter(
        (task) => task.id !== id
      )
    );
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    setError("");

    if (!name.trim()) {
      setError("Podaj nazwę osiągnięcia.");
      return;
    }

    if (
      iconUrl.trim() &&
      !getSafeUrl(iconUrl.trim())
    ) {
      setError(
        "Podaj poprawny adres URL ikony."
      );
      return;
    }

    const parsedLinks = links
      .split("\n")
      .map((link) => link.trim())
      .filter(Boolean);

    if (
      parsedLinks.some(
        (link) => !getSafeUrl(link)
      )
    ) {
      setError(
        "Jeden z linków jest nieprawidłowy."
      );
      return;
    }

    const currentValue = Number(current);
    const targetValue = Number(target);

    if (
      useCounter &&
      (
        !current.trim() ||
        !target.trim() ||
        !Number.isSafeInteger(currentValue) ||
        !Number.isSafeInteger(targetValue) ||
        targetValue < 1 ||
        currentValue < 0 ||
        currentValue > targetValue
      )
    ) {
      setError(
        "Sprawdź wartości licznika postępu."
      );
      return;
    }

    if (
      subtasks.some(
        (task) => !task.title.trim()
      )
    ) {
      setError(
        "Podzadania nie mogą być puste."
      );
      return;
    }

    const input: AchievementInput = {
      name: name.trim(),
      description: description.trim(),
      guide: guide.trim(),
      iconUrl: iconUrl.trim(),
      category,
      completed,
      hidden,
      missable,
      online,
      dlc: dlc.trim(),
      notes: notes.trim(),
      links: parsedLinks,

      subtasks: subtasks.map((task) => ({
        ...task,
        title: task.title.trim(),
      })),

      ...(difficulty > 0
        ? { difficulty }
        : {}),

      ...(useCounter
        ? {
            progress: {
              current: currentValue,
              target: targetValue,
            },
          }
        : {}),
    };

    setSaving(true);

    try {
      await onSubmit(input);
      onClose();
    } catch (error) {
      setError(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="modal-overlay"
      onClick={() => {
        if (!saving) onClose();
      }}
    >
      <div
        className="game-modal achievement-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="achievement-form-title"
        onClick={(event) =>
          event.stopPropagation()
        }
      >
        <div className="modal-header">
          <div className="modal-heading">
            <div className="modal-icon">
              <Trophy size={24} />
            </div>

            <div>
              <h2 id="achievement-form-title">
                {achievement
                  ? "Edytuj osiągnięcie"
                  : "Dodaj osiągnięcie"}
              </h2>

              <p>
                Zaplanuj swoją drogę do 100%.
              </p>
            </div>
          </div>

          <button
            className="icon-button"
            disabled={saving}
            onClick={onClose}
            aria-label="Zamknij"
          >
            <X size={22} />
          </button>
        </div>

        <form
          className="game-form"
          onSubmit={handleSubmit}
        >
          <fieldset
            className="achievement-fieldset"
            disabled={saving}
          >
            <section className="achievement-form-section">
              <h3>01. Informacje podstawowe</h3>

              <label className="form-field">
                Nazwa osiągnięcia *

                <input
                  value={name}
                  onChange={(event) =>
                    setName(event.target.value)
                  }
                  maxLength={150}
                  placeholder="np. Gold Rush"
                  required
                  autoFocus
                />
              </label>

              <label className="form-field">
                Opis osiągnięcia

                <textarea
                  value={description}
                  onChange={(event) =>
                    setDescription(
                      event.target.value
                    )
                  }
                  rows={3}
                  maxLength={2000}
                  placeholder="Co należy zrobić?"
                />
              </label>

              <label className="form-field">
                Adres URL ikony

                <input
                  value={iconUrl}
                  onChange={(event) =>
                    setIconUrl(event.target.value)
                  }
                  placeholder="https://..."
                />
              </label>

              {getSafeUrl(iconUrl) && (
                <img
                  className="achievement-icon-preview"
                  src={getSafeUrl(iconUrl)}
                  alt="Podgląd ikony"
                />
              )}

              <div className="achievement-form-grid">
                <label className="form-field">
                  Kategoria

                  <select
                    value={category}
                    onChange={(event) =>
                      setCategory(
                        event.target.value as
                          AchievementCategory
                      )
                    }
                  >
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
                </label>

                <label className="form-field">
                  Poziom trudności

                  <select
                    value={difficulty}
                    onChange={(event) =>
                      setDifficulty(
                        Number(event.target.value)
                      )
                    }
                  >
                    <option value={0}>
                      Nie określono
                    </option>
                    <option value={1}>
                      1 – Bardzo łatwe
                    </option>
                    <option value={2}>
                      2 – Łatwe
                    </option>
                    <option value={3}>
                      3 – Średnie
                    </option>
                    <option value={4}>
                      4 – Trudne
                    </option>
                    <option value={5}>
                      5 – Bardzo trudne
                    </option>
                  </select>
                </label>
              </div>

              <label className="form-field">
                DLC / rozszerzenie

                <input
                  value={dlc}
                  onChange={(event) =>
                    setDlc(event.target.value)
                  }
                  maxLength={150}
                  placeholder="Puste = podstawowa gra"
                />
              </label>
            </section>

            <section className="achievement-form-section">
              <h3>02. Wymagania specjalne</h3>

              <label className="achievement-check">
                <input
                  type="checkbox"
                  checked={missable}
                  onChange={(event) =>
                    setMissable(event.target.checked)
                  }
                />
                Możliwe do pominięcia
              </label>

              <label className="achievement-check">
                <input
                  type="checkbox"
                  checked={online}
                  onChange={(event) =>
                    setOnline(event.target.checked)
                  }
                />
                Wymaga gry online
              </label>

              <label className="achievement-check">
                <input
                  type="checkbox"
                  checked={hidden}
                  onChange={(event) =>
                    setHidden(event.target.checked)
                  }
                />
                Ukryte osiągnięcie
              </label>

              <label className="achievement-check">
                <input
                  type="checkbox"
                  checked={completed}
                  onChange={(event) =>
                    setCompleted(event.target.checked)
                  }
                />
                Osiągnięcie już zdobyte
              </label>
            </section>

            <section className="achievement-form-section">
              <h3>03. Licznik postępu</h3>

              <label className="achievement-check">
                <input
                  type="checkbox"
                  checked={useCounter}
                  onChange={(event) =>
                    setUseCounter(
                      event.target.checked
                    )
                  }
                />
                Włącz licznik postępu
              </label>

              {useCounter && (
                <div className="achievement-form-grid">
                  <label className="form-field">
                    Aktualny wynik

                    <input
                      type="number"
                      min={0}
                      step={1}
                      value={current}
                      onChange={(event) =>
                        setCurrent(
                          event.target.value
                        )
                      }
                      required
                    />
                  </label>

                  <label className="form-field">
                    Wymagany wynik

                    <input
                      type="number"
                      min={1}
                      step={1}
                      value={target}
                      onChange={(event) =>
                        setTarget(
                          event.target.value
                        )
                      }
                      required
                    />
                  </label>
                </div>
              )}
            </section>

            <section className="achievement-form-section">
              <h3>
                04. Checklista podzadań
              </h3>

              {subtasks.map((task) => (
                <div
                  className="subtask-editor"
                  key={task.id}
                >
                  <input
                    type="checkbox"
                    checked={task.completed}
                    aria-label="Status podzadania"
                    onChange={(event) =>
                      setSubtasks((previous) =>
                        previous.map((item) =>
                          item.id === task.id
                            ? {
                                ...item,
                                completed:
                                  event.target.checked,
                              }
                            : item
                        )
                      )
                    }
                  />

                  <input
                    className="achievement-input"
                    value={task.title}
                    maxLength={300}
                    aria-label="Nazwa podzadania"
                    onChange={(event) =>
                      setSubtasks((previous) =>
                        previous.map((item) =>
                          item.id === task.id
                            ? {
                                ...item,
                                title:
                                  event.target.value,
                              }
                            : item
                        )
                      )
                    }
                  />

                  <button
                    type="button"
                    className="icon-button"
                    onClick={() =>
                      removeSubtask(task.id)
                    }
                    aria-label="Usuń podzadanie"
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              ))}

              <div className="form-inline">
                <input
                  className="achievement-input"
                  value={newSubtask}
                  maxLength={300}
                  placeholder="Nazwa podzadania..."
                  onChange={(event) =>
                    setNewSubtask(
                      event.target.value
                    )
                  }
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      addSubtask();
                    }
                  }}
                />

                <button
                  type="button"
                  className="secondary-button"
                  onClick={addSubtask}
                  disabled={!newSubtask.trim()}
                >
                  <Plus size={16} />
                  Dodaj
                </button>
              </div>
            </section>

            <section className="achievement-form-section">
              <h3>05. Poradnik i notatki</h3>

              <label className="form-field">
                Jak zdobyć osiągnięcie?

                <textarea
                  rows={6}
                  value={guide}
                  maxLength={20000}
                  onChange={(event) =>
                    setGuide(event.target.value)
                  }
                  placeholder="Szczegółowe instrukcje..."
                />
              </label>

              <label className="form-field">
                Moje notatki

                <textarea
                  rows={4}
                  value={notes}
                  maxLength={10000}
                  onChange={(event) =>
                    setNotes(event.target.value)
                  }
                />
              </label>

              <label className="form-field">
                Linki do poradników

                <textarea
                  rows={3}
                  value={links}
                  maxLength={10000}
                  onChange={(event) =>
                    setLinks(event.target.value)
                  }
                  placeholder="Jeden adres URL w każdej linii"
                />
              </label>
            </section>
          </fieldset>

          {error && (
            <div
              className="error-message"
              role="alert"
            >
              {error}
            </div>
          )}

          <div className="modal-footer">
            <button
              type="button"
              className="secondary-button"
              onClick={onClose}
              disabled={saving}
            >
              Anuluj
            </button>

            <button
              type="submit"
              className="primary-button action-button"
              disabled={saving}
            >
              <Save size={17} />

              {saving
                ? "Zapisywanie..."
                : "Zapisz osiągnięcie"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}