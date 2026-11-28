
import { useEffect, useState } from "react";
import type { FormEvent } from "react";

import {
  X,
  Gamepad2,
  Save,
  ImageIcon,
  WandSparkles,
} from "lucide-react";

import {
  PLATFORMS,
} from "../types";

import type {
  Game,
  GameInput,
  Platform,
} from "../types";

import {
  getSteamCoverUrl,
  isValidImageUrl,
} from "../utils/gameProgress";

interface GameFormProps {
  game?: Game;

  onSubmit: (
    input: GameInput
  ) => Promise<void>;

  onClose: () => void;
}

export default function GameForm({
  game,
  onSubmit,
  onClose,
}: GameFormProps) {
  const [title, setTitle] =
    useState(game?.title ?? "");

  const [platform, setPlatform] =
    useState<Platform>(
      game?.platform ?? "Steam"
    );

  const [coverUrl, setCoverUrl] =
    useState(game?.coverUrl ?? "");

  const [description, setDescription] =
    useState(game?.description ?? "");

  const [steamAppId, setSteamAppId] =
    useState(
      game?.steamAppId?.toString() ?? ""
    );

  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");

  const [failedImageUrl, setFailedImageUrl] =
    useState("");

  const validSteamId =
    /^\d+$/.test(steamAppId.trim()) &&
    Number.isSafeInteger(Number(steamAppId)) &&
    Number(steamAppId) > 0;

  const previewUrl =
    coverUrl.trim() ||
    (
      platform === "Steam" && validSteamId
        ? getSteamCoverUrl(Number(steamAppId))
        : ""
    );

  useEffect(() => {
    const previousOverflow =
      document.body.style.overflow;

    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow =
        previousOverflow;
    };
  }, []);

  useEffect(() => {
    function handleKeyDown(
      event: KeyboardEvent
    ) {
      if (event.key === "Escape" && !saving) {
        onClose();
      }
    }

    window.addEventListener(
      "keydown",
      handleKeyDown
    );

    return () => {
      window.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };
  }, [onClose, saving]);

  function generateSteamCover() {
    if (!validSteamId) {
      setError(
        "Wprowadź poprawny Steam App ID."
      );

      return;
    }

    setCoverUrl(
      getSteamCoverUrl(Number(steamAppId))
    );

    setFailedImageUrl("");
    setError("");
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    setError("");

    const cleanTitle = title.trim();

    if (!cleanTitle) {
      setError("Podaj tytuł gry.");
      return;
    }

    if (cleanTitle.length > 150) {
      setError(
        "Tytuł może mieć maksymalnie 150 znaków."
      );

      return;
    }

    if (
      platform === "Steam" &&
      steamAppId.trim() &&
      !validSteamId
    ) {
      setError(
        "Steam App ID musi być dodatnią liczbą całkowitą."
      );

      return;
    }

    if (!isValidImageUrl(previewUrl)) {
      setError(
        "Podaj poprawny adres URL okładki."
      );

      return;
    }

    const input: GameInput = {
      title: cleanTitle,
      platform,
      coverUrl: previewUrl,
      description: description.trim(),
    };

    if (
      platform === "Steam" &&
      validSteamId
    ) {
      input.steamAppId = Number(steamAppId);
    }

    setSaving(true);

    try {
      await onSubmit(input);
      onClose();
    } catch (error) {
      console.error(error);

      setError(
        "Nie udało się zapisać gry. " +
        "Sprawdź połączenie z Firebase."
      );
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
        className="game-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="game-form-title"
        onClick={(event) =>
          event.stopPropagation()
        }
      >
        <div className="modal-header">
          <div className="modal-heading">
            <div className="modal-icon">
              <Gamepad2 size={24} />
            </div>

            <div>
              <h2 id="game-form-title">
                {game
                  ? "Edytuj grę"
                  : "Dodaj nową grę"}
              </h2>

              <p>
                {game
                  ? "Zaktualizuj informacje o grze."
                  : "Rozbuduj swoją bibliotekę."}
              </p>
            </div>
          </div>

          <button
            className="icon-button"
            onClick={onClose}
            disabled={saving}
            aria-label="Zamknij formularz"
          >
            <X size={22} />
          </button>
        </div>

        <form
          className="game-form"
          onSubmit={handleSubmit}
        >
          <div className="form-field">
            <label htmlFor="game-title">
              Tytuł gry *
            </label>

            <input
              id="game-title"
              value={title}
              onChange={(event) =>
                setTitle(event.target.value)
              }
              placeholder="np. Red Dead Redemption 2"
              maxLength={150}
              disabled={saving}
              autoFocus
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="game-platform">
              Platforma *
            </label>

            <select
              id="game-platform"
              value={platform}
              disabled={saving}
              onChange={(event) =>
                setPlatform(
                  event.target.value as Platform
                )
              }
            >
              {PLATFORMS.map((item) => (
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
          </div>

          {platform === "Steam" && (
            <div className="form-field">
              <label htmlFor="steam-app-id">
                Steam App ID
              </label>

              <div className="form-inline">
                <input
                  id="steam-app-id"
                  type="text"
                  inputMode="numeric"
                  value={steamAppId}
                  onChange={(event) =>
                    setSteamAppId(
                      event.target.value
                    )
                  }
                  placeholder="np. 1174180"
                  disabled={saving}
                />

                <button
                  type="button"
                  className="secondary-button"
                  onClick={generateSteamCover}
                  disabled={
                    saving || !validSteamId
                  }
                >
                  <WandSparkles size={16} />
                  Okładka
                </button>
              </div>

              <span className="field-hint">
                Identyfikator znajdziesz
                w adresie strony gry w Steam.
              </span>
            </div>
          )}

          <div className="form-field">
            <label htmlFor="game-cover">
              Adres URL okładki
            </label>

            <input
              id="game-cover"
              value={coverUrl}
              onChange={(event) => {
                setCoverUrl(event.target.value);
                setFailedImageUrl("");
              }}
              placeholder="https://..."
              disabled={saving}
            />
          </div>

          <div className="cover-preview">
            {previewUrl &&
            isValidImageUrl(previewUrl) &&
            failedImageUrl !== previewUrl ? (
              <img
                src={previewUrl}
                alt="Podgląd okładki gry"
                onError={() =>
                  setFailedImageUrl(previewUrl)
                }
              />
            ) : (
              <div className="cover-placeholder">
                <ImageIcon size={34} />

                <span>
                  {previewUrl &&
                  failedImageUrl === previewUrl
                    ? "Nie udało się wczytać okładki"
                    : "Podgląd okładki"}
                </span>
              </div>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="game-description">
              Opis gry
            </label>

            <textarea
              id="game-description"
              value={description}
              onChange={(event) =>
                setDescription(event.target.value)
              }
              placeholder="Krótki opis gry..."
              rows={4}
              maxLength={2000}
              disabled={saving}
            />

            <span className="field-hint character-count">
              {description.length}/2000
            </span>
          </div>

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
                : game
                ? "Zapisz zmiany"
                : "Dodaj grę"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
