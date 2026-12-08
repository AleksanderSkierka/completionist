import { useSettings } from "../hooks/useSettings";

import { useEffect, useState } from "react";

import {
  Gamepad2,
  RefreshCw,
  Download,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  CheckCircle2,
  Search,
  ExternalLink,
  Trophy,
  Save,
} from "lucide-react";

import type { Game } from "../types";

import type {
  SteamGameData,
  SteamLanguage,
  SteamSyncResult,
  SteamSyncPreview,
} from "../types/steam";

import { useAuth } from "../context/AuthContext";

import {
  fetchSteamAchievements,
  resolveSteamProfile,
} from "../services/steamService";

import {
  getSteamProfileSettings,
  saveSteamProfileSettings,
  getSteamGameSettings,
  getSteamSyncPreview,
  syncSteamAchievements,
} from "../services/steamSyncService";

import "../styles/steam.css";

interface Props {
  game: Game;
}

function errorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Wystąpił nieoczekiwany błąd.";
}

function normalizeName(value: string): string {
  return value
    .normalize("NFKC")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();
}

function formatDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleString("pl-PL");
}

function isValidAppId(value: string): boolean {
  const normalized = value.trim();

  return (
    /^[1-9]\d{0,9}$/.test(normalized) &&
    Number(normalized) <= 4294967295
  );
}

function isValidSteamId(value: string): boolean {
  return /^\d{17}$/.test(value.trim());
}

export default function SteamIntegration({ game }: Props) {
  const { user } = useAuth();

  const { settings: userSettings } = useSettings();

  const {
    steamLanguage,
    steamSyncProgress,
  } = userSettings.integrations;

  const userId = user?.uid;
  const isSteamGame = game.platform === "Steam";

  const [expanded, setExpanded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [appId, setAppId] = useState("");
  const [savedAppId, setSavedAppId] = useState("");

  const [steamId, setSteamId] = useState("");
  const [profileInput, setProfileInput] = useState("");

  const [language, setLanguage] =
    useState<SteamLanguage>(steamLanguage);

  const [syncProgress, setSyncProgress] = useState(false);
  const [lastSync, setLastSync] = useState("");

  const [data, setData] = useState<SteamGameData | null>(null);

  const [result, setResult] =
    useState<SteamSyncResult | null>(null);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");

  const [allowDifferentGame, setAllowDifferentGame] =
    useState(false);

  const [showList, setShowList] = useState(false);

  /* WCZYTYWANIE USTAWIEŃ */

  useEffect(() => {
    if (!userId) {
      return;
    }

    let active = true;

    Promise.all([
      getSteamProfileSettings(userId),
      getSteamGameSettings(userId, game.id),
    ])
      .then(([profile, settings]) => {
        if (!active) {
          return;
        }

        setSteamId(profile.steamId);
        setLanguage(steamLanguage);

        setSyncProgress(
          isSteamGame &&
          steamSyncProgress &&
          Boolean(profile.steamId)
        );

        setAppId(settings.appId);
        setSavedAppId(settings.appId);

        setLastSync(settings.lastSyncAt || "");

        setLoading(false);
      })
      .catch((error: unknown) => {
        if (!active) {
          return;
        }

        setError(errorMessage(error));
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [
    userId,
    game.id,
    isSteamGame,
    steamLanguage,
    steamSyncProgress,
  ]);

  /* CZYSZCZENIE KOMUNIKATÓW */

  function clearPreview(): void {
    setData(null);
    setResult(null);
    setError("");
    setMessage("");
    setAllowDifferentGame(false);
    setShowList(false);
    setSearch("");
  }

  function clearMessages(): void {
    setError("");
    setMessage("");
    setResult(null);
  }

  /* PODGLĄD SYNCHRONIZACJI */

  let preview: SteamSyncPreview | null = null;
  let previewError = "";

  if (data) {
    try {
      preview = getSteamSyncPreview(data, game);
    } catch (error: unknown) {
      previewError = errorMessage(error);
    }
  }

  const differentGame =
    data !== null &&
    normalizeName(data.gameName) !== normalizeName(game.title);

  const filteredAchievements =
    data?.achievements.filter((achievement) => {
      const query = search.toLowerCase().trim();

      return [
        achievement.name,
        achievement.englishName,
        achievement.description,
      ].some((value) =>
        value.toLowerCase().includes(query)
      );
    }) ?? [];

  /* ROZPOZNAWANIE PROFILU STEAM */

  async function handleResolveProfile(): Promise<void> {
    if (!profileInput.trim() || busy) {
      return;
    }

    setBusy(true);
    clearPreview();

    try {
      const resolved = await resolveSteamProfile(
        profileInput.trim()
      );

      setSteamId(resolved);
      setSyncProgress(
        isSteamGame && steamSyncProgress
      );
      setProfileInput("");

      setMessage("Rozpoznano Steam ID64.");
    } catch (error: unknown) {
      setError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  /* ZAPIS USTAWIEŃ PROFILU */

  async function handleSaveSettings(): Promise<void> {
    if (!userId || busy) {
      return;
    }

    clearMessages();

    if (steamId.trim() && !isValidSteamId(steamId)) {
      setError("Steam ID64 musi zawierać dokładnie 17 cyfr.");
      return;
    }

    setBusy(true);

    try {
      await saveSteamProfileSettings(userId, {
        steamId: steamId.trim(),
        language,
      });

      setMessage("Ustawienia profilu Steam zapisane.");
    } catch (error: unknown) {
      setError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  /* POBIERANIE OSIĄGNIĘĆ */

  async function handleFetch(): Promise<void> {
    if (busy) {
      return;
    }

    clearPreview();

    if (!isValidAppId(appId)) {
      setError("Podaj prawidłowy Steam App ID.");
      return;
    }

    if (isSteamGame && syncProgress && !isValidSteamId(steamId)) {
      setError("Podaj prawidłowy Steam ID64.");
      return;
    }

    setBusy(true);

    try {
      const response = await fetchSteamAchievements({
        appId: appId.trim(),
        steamId: steamId.trim(),
        language,
        includeProgress: isSteamGame && syncProgress,
      });

      setData(response);
      setSearch("");
      setShowList(false);
    } catch (error: unknown) {
      setError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  /* SYNCHRONIZACJA Z FIRESTORE */

  async function handleSync(): Promise<void> {
    if (
      !userId ||
      !data ||
      !preview ||
      busy ||
      previewError
    ) {
      return;
    }

    if (differentGame && !allowDifferentGame) {
      setError(
        "Potwierdź zgodność gry przed synchronizacją."
      );

      return;
    }

    setBusy(true);
    clearMessages();

    try {
      const imported = await syncSteamAchievements(
        userId,
        game.id,
        data,
        {
          syncProgress: isSteamGame && data.progressIncluded,
        }
      );

      setSavedAppId(data.appId);
      setLastSync(new Date().toISOString());

      setResult(imported);
      setData(null);
      setShowList(false);
      setAllowDifferentGame(false);
    } catch (error: unknown) {
      setError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  /* INTERFEJS */

  return (
    <section className="steam-panel">
      <button
        type="button"
        className="steam-panel-header"
        aria-expanded={expanded}
        disabled={busy}
        onClick={() => setExpanded(!expanded)}
      >
        <div className="steam-panel-icon">
          <Gamepad2 size={26} />
        </div>

        <div className="steam-panel-title">
          <h2>
            {isSteamGame
              ? "Integracja Steam"
              : "Import osiągnięć ze Steam"}
          </h2>

          <p>
            {isSteamGame
              ? "Importuj osiągnięcia, ikony i postęp gracza."
              : "Importuj osiągnięcia, ikony i globalną rzadkość."}
          </p>
        </div>

        {savedAppId && (
          <span className="steam-connected">
            Powiązano
          </span>
        )}

        {expanded ? (
          <ChevronUp size={21} />
        ) : (
          <ChevronDown size={21} />
        )}
      </button>

      {expanded && (
        <div className="steam-panel-content">
          {loading ? (
            <p className="steam-muted">
              Wczytywanie ustawień...
            </p>
          ) : (
            <>
              {/* OSTATNIA SYNCHRONIZACJA */}

              {lastSync && (
                <div className="steam-last-sync">
                  <RefreshCw size={17} />

                  <div>
                    <span>Ostatnia synchronizacja</span>

                    <strong>
                      {formatDate(lastSync)}
                    </strong>
                  </div>
                </div>
              )}

              {!isSteamGame && (
                <div className="steam-info">
                  <Gamepad2 size={20} />

                  <div>
                    <strong>
                      Import międzyplatformowy
                    </strong>

                    <p>
                      Platforma gry: {game.platform}.
                    </p>

                    <p>
                      Nie musisz posiadać tej gry na Steam.
                      Możesz pobrać listę osiągnięć, ich opisy,
                      ikony oraz globalną rzadkość.
                    </p>

                    <p>
                      Postęp aktualizujesz ręcznie.
                      Lista osiągnięć może różnić się
                      między platformami.
                    </p>
                  </div>
                </div>
              )}

              {/* KONFIGURACJA GRY */}

              <div className="steam-section">
                <h3>Konfiguracja gry</h3>

                <label className="steam-field">
                  Steam App ID

                  <input
                    value={appId}
                    inputMode="numeric"
                    placeholder="np. 1174180"
                    disabled={busy || Boolean(savedAppId)}
                    onChange={(event) => {
                      setAppId(event.target.value);
                      clearPreview();
                    }}
                  />
                </label>

                <p className="steam-muted">
                  Identyfikator znajdziesz w adresie strony
                  gry w sklepie Steam.
                </p>

                <a
                  className="steam-link"
                  href={`https://store.steampowered.com/search/?term=${encodeURIComponent(game.title)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Znajdź grę w katalogu Steam
                  <ExternalLink size={14} />
                </a>

                {isValidAppId(appId) && (
                  <a
                    className="steam-link"
                    href={`https://store.steampowered.com/app/${appId.trim()}/`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Otwórz grę w Steam
                    <ExternalLink size={14} />
                  </a>
                )}

                <label className="steam-field">
                  Język osiągnięć

                  <select
                    value={language}
                    disabled={busy}
                    onChange={(event) => {
                      const selectedLanguage: SteamLanguage =
                        event.target.value === "english"
                          ? "english"
                          : "polish";

                      setLanguage(selectedLanguage);
                      clearPreview();
                    }}
                  >
                    <option value="polish">
                      Polski
                    </option>

                    <option value="english">
                      English
                    </option>
                  </select>
                </label>
              </div>

              {/* PROFIL STEAM */}

              {isSteamGame && (
              <div className="steam-section">
                <h3>Twój profil Steam</h3>

                <label className="steam-field">
                  Steam ID64

                  <input
                    value={steamId}
                    inputMode="numeric"
                    placeholder="7656119XXXXXXXXXX"
                    disabled={busy}
                    maxLength={17}
                    onChange={(event) => {
                      setSteamId(event.target.value);
                      clearPreview();
                    }}
                  />
                </label>

                <div className="steam-resolver">
                  <label className="steam-field">
                    Adres lub nazwa profilu

                    <input
                      value={profileInput}
                      disabled={busy}
                      placeholder="https://steamcommunity.com/id/..."
                      onChange={(event) => {
                        setProfileInput(event.target.value);
                      }}
                    />
                  </label>

                  <button
                    type="button"
                    className="secondary-button"
                    disabled={busy || !profileInput.trim()}
                    onClick={() => void handleResolveProfile()}
                  >
                    <Search size={16} />
                    Znajdź ID
                  </button>
                </div>

                <button
                  type="button"
                  className="secondary-button steam-save"
                  disabled={busy}
                  onClick={() => void handleSaveSettings()}
                >
                  <Save size={16} />
                  Zapisz profil Steam
                </button>

                <p className="steam-muted">
                  Pobieranie samej listy osiągnięć nie wymaga
                  podawania profilu gracza.
                </p>

                <label className="steam-checkbox">
                  <input
                    type="checkbox"
                    checked={syncProgress}
                    disabled={busy}
                    onChange={(event) => {
                      setSyncProgress(event.target.checked);
                      clearPreview();
                    }}
                  />

                  Synchronizuj mój postęp ze Steam
                </label>

                <label className="steam-checkbox">
                  <input
                    type="checkbox"
                    checked
                    disabled
                    readOnly
                  />

                  Zachowaj moje poradniki, checklisty,
                  liczniki i notatki
                </label>

                {syncProgress && (
                  <div className="steam-info">
                    <AlertTriangle size={18} />

                    <div>
                      <strong>Prywatność profilu</strong>

                      <p>
                        Profil oraz szczegóły gier muszą być
                        dostępne dla Steam Web API.
                      </p>

                      <a
                        href="https://steamcommunity.com/my/edit/settings"
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Ustawienia prywatności Steam
                      </a>
                    </div>
                  </div>
                )}
              </div>

              )}

              {/* PRZYCISK POBIERANIA */}

              <button
                type="button"
                className="primary-button action-button steam-full-button"
                disabled={
                  busy ||
                  !isValidAppId(appId) ||
                  (isSteamGame && syncProgress && !isValidSteamId(steamId))
                }
                onClick={() => void handleFetch()}
              >
                <RefreshCw
                  size={18}
                  className={busy ? "steam-spin" : ""}
                />

                {busy
                  ? "Przetwarzanie..."
                  : "Pobierz osiągnięcia ze Steam"}
              </button>

              {/* PODGLĄD POBRANYCH DANYCH */}

              {data && (
                <div className="steam-preview">
                  <div className="steam-preview-heading">
                    <CheckCircle2 size={24} />

                    <div>
                      <h3>{data.gameName}</h3>
                      <p>Dane pobrane ze Steam</p>
                    </div>
                  </div>

                  {/* WERYFIKACJA NAZWY GRY */}

                  {differentGame && (
                    <div className="steam-warning">
                      <AlertTriangle size={20} />

                      <div>
                        <strong>Nazwa gry jest inna.</strong>

                        <p>Steam: {data.gameName}</p>
                        <p>Biblioteka: {game.title}</p>

                        <label className="steam-checkbox">
                          <input
                            type="checkbox"
                            checked={allowDifferentGame}
                            disabled={busy}
                            onChange={(event) => {
                              setAllowDifferentGame(
                                event.target.checked
                              );
                            }}
                          />

                          Potwierdzam, że jest to właściwa gra
                        </label>
                      </div>
                    </div>
                  )}

                  {/* OSTRZEŻENIA STEAM API */}

                  {data.warnings.map((warning, index) => (
                    <div
                      className="steam-warning"
                      key={`${index}-${warning}`}
                    >
                      <AlertTriangle size={18} />
                      <span>{warning}</span>
                    </div>
                  ))}

                  {previewError && (
                    <div className="steam-error" role="alert">
                      <AlertTriangle size={18} />
                      <span>{previewError}</span>
                    </div>
                  )}

                  {/* STATYSTYKI PODGLĄDU */}

                  {preview && (
                    <>
                      <div className="steam-stats">
                        <div>
                          <span>Wszystkie</span>
                          <strong>{preview.total}</strong>
                        </div>

                        <div>
                          <span>Nowe</span>
                          <strong>
                            {preview.newAchievements}
                          </strong>
                        </div>

                        <div>
                          <span>Istniejące</span>
                          <strong>
                            {preview.existingAchievements}
                          </strong>
                        </div>

                        <div>
                          <span>Zdobyte w Steam</span>

                          <strong>
                            {data.progressIncluded
                              ? preview.unlockedOnSteam
                              : "—"}
                          </strong>
                        </div>
                      </div>

                      {data.progressIncluded && (
                        <p className="steam-muted">
                          Nowe odblokowania:{" "}
                          {preview.newlyUnlocked}
                        </p>
                      )}
                    </>
                  )}

                  {/* ROZWIJANIE LISTY OSIĄGNIĘĆ */}

                  <button
                    type="button"
                    className="steam-list-toggle"
                    aria-expanded={showList}
                    disabled={busy}
                    onClick={() => setShowList(!showList)}
                  >
                    {showList
                      ? "Ukryj osiągnięcia"
                      : "Pokaż osiągnięcia"}

                    {showList ? (
                      <ChevronUp size={18} />
                    ) : (
                      <ChevronDown size={18} />
                    )}
                  </button>

                  {/* LISTA OSIĄGNIĘĆ */}

                  {showList && (
                    <>
                      <label className="steam-field">
                        Wyszukaj osiągnięcie

                        <input
                          value={search}
                          placeholder="Nazwa lub opis..."
                          disabled={busy}
                          onChange={(event) => {
                            setSearch(event.target.value);
                          }}
                        />
                      </label>

                      <p className="steam-muted">
                        Wyświetlono{" "}
                        {filteredAchievements.length} z{" "}
                        {data.achievements.length} osiągnięć.
                      </p>

                      <div className="steam-achievements">
                        {filteredAchievements.length === 0 && (
                          <p
                            className="steam-muted"
                            style={{ padding: "16px" }}
                          >
                            Nie znaleziono pasujących
                            osiągnięć.
                          </p>
                        )}

                        {filteredAchievements.map(
                          (achievement) => {
                            const icon =
                              achievement.completed === true
                                ? achievement.iconUrl
                                : achievement.lockedIconUrl ||
                                  achievement.iconUrl;

                            return (
                              <article
                                className="steam-achievement"
                                key={achievement.apiName}
                              >
                                <div
                                  className="steam-achievement-icon"
                                  style={{ position: "relative" }}
                                >
                                  <Trophy size={22} />

                                  {icon && (
                                    <img
                                      src={icon}
                                      alt=""
                                      loading="lazy"
                                      style={{
                                        position: "absolute",
                                        inset: 0,
                                      }}
                                      onError={(event) => {
                                        event.currentTarget.style.display =
                                          "none";
                                      }}
                                    />
                                  )}
                                </div>

                                <div className="steam-achievement-body">
                                  <strong>
                                    {achievement.name}
                                  </strong>

                                  <p>
                                    {achievement.description ||
                                      "Brak opisu."}
                                  </p>

                                  <div className="steam-achievement-tags">
                                    {achievement.hidden && (
                                      <span>Ukryte</span>
                                    )}

                                    {achievement.completed ===
                                      true && (
                                      <span className="steam-unlocked">
                                        Zdobyte
                                      </span>
                                    )}

                                    {achievement.completed ===
                                      false && (
                                      <span>Niezdobyte</span>
                                    )}
                                  </div>
                                </div>

                                {achievement.globalPercent !==
                                  null && (
                                  <div className="steam-rarity">
                                    <strong>
                                      {achievement.globalPercent.toFixed(
                                        1
                                      )}
                                      %
                                    </strong>

                                    <span>Graczy</span>
                                  </div>
                                )}
                              </article>
                            );
                          }
                        )}
                      </div>
                    </>
                  )}

                  {/* ZAPIS I SYNCHRONIZACJA */}

                  <button
                    type="button"
                    className="primary-button action-button steam-full-button"
                    disabled={
                      busy ||
                      !preview ||
                      Boolean(previewError) ||
                      (differentGame && !allowDifferentGame)
                    }
                    onClick={() => void handleSync()}
                  >
                    <Download size={18} />

                    {busy
                      ? "Zapisywanie..."
                      : data.progressIncluded
                        ? "Zapisz i synchronizuj"
                        : "Importuj osiągnięcia"}
                  </button>
                </div>
              )}

              {/* KOMUNIKAT POWODZENIA */}

              {message && (
                <div className="steam-success" role="status">
                  <CheckCircle2 size={20} />
                  <span>{message}</span>
                </div>
              )}

              {/* KOMUNIKAT BŁĘDU */}

              {error && (
                <div className="steam-error" role="alert">
                  <AlertTriangle size={20} />
                  <span>{error}</span>
                </div>
              )}

              {/* WYNIK SYNCHRONIZACJI */}

              {result && (
                <div className="steam-success" role="status">
                  <CheckCircle2 size={24} />

                  <div>
                    <h3>
                      {isSteamGame && syncProgress
                        ? "Synchronizacja zakończona"
                        : "Import zakończony"}
                    </h3>

                    <p>Dodano: {result.created}</p>

                    <p>
                      Zaktualizowano: {result.updated}
                    </p>

                    <p>
                      Zdobyte w zestawie osiągnięć:{" "}
                      {result.completed} / {result.total}
                    </p>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </section>
  );
}
