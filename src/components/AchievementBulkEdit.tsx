import { useState } from "react";

import {
  ListChecks,
  AlertTriangle,
  Save,
  X,
} from "lucide-react";

import type { Achievement } from "../types";

import {
  BULK_ACHIEVEMENT_LIMIT,
  type BulkAchievementChanges,
} from "../services/achievementService";

import {
  ACHIEVEMENT_CATEGORIES,
  getErrorMessage,
} from "../utils/achievementUtils";

interface Props {
  count: number;
  gameCount: number;

  onSubmit: (
    changes: BulkAchievementChanges
  ) => Promise<void>;

  onClose: () => void;
}

type BooleanChoice = "keep" | "yes" | "no";

interface BooleanFieldProps {
  label: string;
  value: BooleanChoice;
  disabled: boolean;

  onChange: (
    value: BooleanChoice
  ) => void;
}

function BooleanField({
  label,
  value,
  disabled,
  onChange,
}: BooleanFieldProps) {
  const options: {
    value: BooleanChoice;
    label: string;
  }[] = [
    {
      value: "keep",
      label: "Bez zmian",
    },
    {
      value: "yes",
      label: "Tak",
    },
    {
      value: "no",
      label: "Nie",
    },
  ];

  return (
    <fieldset className="bulk-boolean-field">
      <legend>{label}</legend>

      <div className="bulk-choice-group">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            disabled={disabled}
            aria-pressed={
              value === option.value
            }
            className={
              "bulk-choice" +
              (value === option.value
                ? " active"
                : "")
            }
            onClick={() =>
              onChange(option.value)
            }
          >
            {option.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export default function AchievementBulkEdit({
  count,
  gameCount,
  onSubmit,
  onClose,
}: Props) {
  const [online, setOnline] =
    useState<BooleanChoice>("keep");

  const [missable, setMissable] =
    useState<BooleanChoice>("keep");

  const [hidden, setHidden] =
    useState<BooleanChoice>("keep");

  const [category, setCategory] =
    useState("keep");

  const [difficulty, setDifficulty] =
    useState("keep");

  const [dlc, setDlc] =
    useState("keep");

  const [dlcName, setDlcName] =
    useState("");

  const [busy, setBusy] =
    useState(false);

  const [error, setError] =
    useState("");

  const [confirming, setConfirming] =
    useState(false);

  const changes: BulkAchievementChanges = {};

  if (online !== "keep") {
    changes.online = online === "yes";
  }

  if (missable !== "keep") {
    changes.missable = missable === "yes";
  }

  if (hidden !== "keep") {
    changes.hidden = hidden === "yes";
  }

  if (category !== "keep") {
    changes.category =
      category as Achievement["category"];
  }

  if (difficulty !== "keep") {
    changes.difficulty =
      difficulty === "none"
        ? null
        : Number(difficulty);
  }

  if (dlc === "base") {
    changes.dlc = null;
  }

  if (dlc === "custom") {
    changes.dlc = dlcName.trim();
  }

  const changeCount =
    Object.keys(changes).length;

  const canSubmit =
    !busy &&
    count > 0 &&
    count <= BULK_ACHIEVEMENT_LIMIT &&
    changeCount > 0 &&
    (
      dlc !== "custom" ||
      (
        dlcName.trim().length > 0 &&
        dlcName.trim().length <= 150
      )
    );

  const summary: string[] = [];

  if (changes.online !== undefined) {
    summary.push(
      `Online: ${changes.online ? "Tak" : "Nie"}`
    );
  }

  if (changes.missable !== undefined) {
    summary.push(
      `Do pominięcia: ${changes.missable ? "Tak" : "Nie"}`
    );
  }

  if (changes.hidden !== undefined) {
    summary.push(
      `Ukryte: ${changes.hidden ? "Tak" : "Nie"}`
    );
  }

  if (changes.category !== undefined) {
    const label =
      ACHIEVEMENT_CATEGORIES.find(
        (item) =>
          item.value === changes.category
      )?.label ?? changes.category;

    summary.push(`Kategoria: ${label}`);
  }

  if (changes.difficulty !== undefined) {
    summary.push(
      changes.difficulty === null
        ? "Trudność: Nieokreślona"
        : `Trudność: ${changes.difficulty}/5`
    );
  }

  if (changes.dlc !== undefined) {
    summary.push(
      changes.dlc === null
        ? "DLC: Gra podstawowa"
        : `DLC: ${changes.dlc}`
    );
  }

  async function handleSave() {
    if (!canSubmit) return;

    setBusy(true);
    setError("");

    try {
      await onSubmit(changes);
    } catch (error) {
      setError(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="modal-overlay"
      onClick={() => {
        if (!busy) onClose();
      }}
    >
      <div
        className="game-modal bulk-edit-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="bulk-edit-title"
        onClick={(event) =>
          event.stopPropagation()
        }
      >
        <div className="modal-header">
          <div className="modal-heading">
            <ListChecks size={24} />

            <h2 id="bulk-edit-title">
              Masowa edycja
            </h2>
          </div>

          <button
            type="button"
            className="icon-button"
            aria-label="Zamknij"
            disabled={busy}
            onClick={onClose}
          >
            <X size={20} />
          </button>
        </div>

        <div className="bulk-edit-content">
          <div className="bulk-edit-summary">
            <div>
              <strong>{count}</strong>
              <span>Osiągnięcia</span>
            </div>

            <div>
              <strong>{gameCount}</strong>
              <span>Gry</span>
            </div>

            <div>
              <strong>{changeCount}</strong>
              <span>Zmieniane pola</span>
            </div>
          </div>

          {!confirming ? (
            <>
              <p className="bulk-edit-description">
                Wybierz właściwości, które
                chcesz przypisać zaznaczonym
                osiągnięciom. Pola oznaczone
                jako „Bez zmian” pozostaną
                nienaruszone.
              </p>

              <BooleanField
                label="Online"
                value={online}
                disabled={busy}
                onChange={setOnline}
              />

              <BooleanField
                label="Do pominięcia (missable)"
                value={missable}
                disabled={busy}
                onChange={setMissable}
              />

              <BooleanField
                label="Ukryte"
                value={hidden}
                disabled={busy}
                onChange={setHidden}
              />

              <label className="bulk-edit-field">
                <span>Kategoria</span>

                <select
                  value={category}
                  disabled={busy}
                  onChange={(event) =>
                    setCategory(
                      event.target.value
                    )
                  }
                >
                  <option value="keep">
                    Bez zmian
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
              </label>

              <label className="bulk-edit-field">
                <span>Trudność</span>

                <select
                  value={difficulty}
                  disabled={busy}
                  onChange={(event) =>
                    setDifficulty(
                      event.target.value
                    )
                  }
                >
                  <option value="keep">
                    Bez zmian
                  </option>

                  <option value="none">
                    Nieokreślona
                  </option>

                  <option value="1">
                    1 – Bardzo łatwa
                  </option>

                  <option value="2">
                    2 – Łatwa
                  </option>

                  <option value="3">
                    3 – Średnia
                  </option>

                  <option value="4">
                    4 – Trudna
                  </option>

                  <option value="5">
                    5 – Bardzo trudna
                  </option>
                </select>
              </label>

              <label className="bulk-edit-field">
                <span>Rozszerzenie (DLC)</span>

                <select
                  value={dlc}
                  disabled={busy}
                  onChange={(event) =>
                    setDlc(event.target.value)
                  }
                >
                  <option value="keep">
                    Bez zmian
                  </option>

                  <option value="base">
                    Gra podstawowa
                  </option>

                  <option value="custom">
                    Przypisz do DLC
                  </option>
                </select>
              </label>

              {dlc === "custom" && (
                <label className="bulk-edit-field">
                  <span>Nazwa DLC</span>

                  <input
                    value={dlcName}
                    maxLength={150}
                    disabled={busy}
                    placeholder="Np. Shadow of the Erdtree"
                    onChange={(event) =>
                      setDlcName(
                        event.target.value
                      )
                    }
                  />
                </label>
              )}
            </>
          ) : (
            <div className="bulk-confirmation">
              <div className="bulk-confirmation-heading">
                <AlertTriangle size={22} />

                <h3>Potwierdź zmiany</h3>
              </div>

              <p>
                Poniższe właściwości zostaną
                przypisane do wszystkich
                {` ${count} `}
                zaznaczonych osiągnięć.
              </p>

              <ul>
                {summary.map((item) => (
                  <li key={item}>
                    {item}
                  </li>
                ))}
              </ul>

              <p>
                Pozostałe właściwości
                osiągnięć nie zostaną
                zmienione.
              </p>
            </div>
          )}

          {count > BULK_ACHIEVEMENT_LIMIT && (
            <div className="error-message">
              Jednorazowo możesz edytować
              maksymalnie{" "}
              {BULK_ACHIEVEMENT_LIMIT}
              {" "}osiągnięć.
            </div>
          )}

          {error && (
            <div
              className="error-message"
              role="alert"
            >
              {error}
            </div>
          )}

          <div className="modal-footer bulk-edit-footer">
            <button
              type="button"
              className="secondary-button"
              disabled={busy}
              onClick={() => {
                if (confirming) {
                  setConfirming(false);
                  setError("");
                } else {
                  onClose();
                }
              }}
            >
              {confirming
                ? "Wróć"
                : "Anuluj"}
            </button>

            <button
              type="button"
              className="primary-button action-button"
              disabled={!canSubmit}
              onClick={() => {
                if (confirming) {
                  void handleSave();
                } else {
                  setConfirming(true);
                }
              }}
            >
              <Save size={17} />

              {busy
                ? "Zapisywanie..."
                : confirming
                  ? "Zapisz zmiany"
                  : "Zastosuj zmiany"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}