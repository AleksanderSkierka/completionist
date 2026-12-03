import {
  useEffect,
  useState,
  useRef,
  useSyncExternalStore,
} from "react";

import type {
  FormEvent,
} from "react";

import {
  Map as MapIcon,
  Plus,
  Pencil,
  Trash2,
  ChevronUp,
  ChevronDown,
  ExternalLink,
  RefreshCw,
  Maximize,
  Minimize,
  Maximize2,
  Minimize2,
  PanelLeftClose,
  PanelLeftOpen,
  Save,
  X,
} from "lucide-react";

import {
  useAuth,
} from "../context/AuthContext";

import type {
  Game,
} from "../types";

import type {
  GameMap,
  GameMapInput,
} from "../types/gameMap";

import {
  DEFAULT_MAP_INPUT,
  MAP_HEIGHT_OPTIONS,
} from "../types/gameMap";

import {
  subscribeToGameMaps,
  createGameMap,
  updateGameMap,
  deleteGameMap,
  moveGameMap,
} from "../services/mapService";

import {
  groupGameMaps,
  getSafeMapUrl,
  getExternalMapUrl,
} from "../utils/mapUtils";

import {
  getErrorMessage,
} from "../utils/achievementUtils";

import "../styles/maps.css";

interface GameMapsProps {
  game: Game;
}

interface MapFormState {
  mapId?: string;
  input: GameMapInput;
}

interface MapViewPreferences {
  maximized: boolean;
  sidebarCollapsed: boolean;
}

function readMapViewPreferences(key: string): MapViewPreferences {
  try {
    const saved = JSON.parse(localStorage.getItem(key) || "null");
    return {
      maximized: saved?.maximized === true,
      sidebarCollapsed: saved?.sidebarCollapsed === true,
    };
  } catch {
    return { maximized: false, sidebarCollapsed: false };
  }
}

function readSelectedMap(
  storageKey: string
): string {
  try {
    return localStorage.getItem(storageKey) || "";
  } catch {
    return "";
  }
}

function subscribeNetwork(callback: () => void) {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

function getNetworkSnapshot() {
  return navigator.onLine;
}

function MapFrame({ url, name, height, online, onRetry }: {
  url: string;
  name: string;
  height: number;
  online: boolean;
  onRetry: () => void;
}) {
  const [loaded, setLoaded] = useState(false);
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    if (loaded || !online) return;
    const timer = window.setTimeout(() => setSlow(true), 15000);
    return () => window.clearTimeout(timer);
  }, [loaded, online]);

  return (
    <div className="game-map-frame-container" style={{ height }}>
      <iframe
        src={url}
        title={name}
        className="game-map-iframe"
        onLoad={() => setLoaded(true)}
        referrerPolicy="strict-origin-when-cross-origin"
        allowFullScreen
      />
      {!online ? (
        <div className="game-map-network-banner" role="status">
          Brak połączenia sieciowego. Po odzyskaniu połączenia możesz odświeżyć mapę.
        </div>
      ) : !loaded && (
        <div className="game-map-loading-overlay" role="status">
          <div className="spinner" />
          <strong>{slow ? "Mapa ładuje się dłużej niż zwykle" : "Ładowanie mapy…"}</strong>
          {slow && <p>Możesz poczekać lub ponowić próbę.</p>}
          {slow && <button type="button" className="game-map-button" onClick={onRetry}>Ponów ładowanie</button>}
        </div>
      )}
    </div>
  );
}

function GameMapsContent({
  game,
  userId,
}: GameMapsProps & {
  userId: string;
}) {
  const storageKey =
    `completionist:selected-map:${userId}:${game.id}`;

  const [maps, setMaps] =
    useState<GameMap[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [busy, setBusy] =
    useState(false);

  const [error, setError] =
    useState("");

  const [subscriptionError, setSubscriptionError] =
    useState("");

  const [retryKey, setRetryKey] =
    useState(0);

  const [form, setForm] =
    useState<MapFormState | null>(null);

  const [selectedId, setSelectedId] =
    useState(() => readSelectedMap(storageKey));

  const [reloadKey, setReloadKey] =
    useState(0);

  const viewStorageKey = `completionist:map-view:${userId}:${game.id}`;
  const [viewPreferences, setViewPreferences] = useState<MapViewPreferences>(
    () => readMapViewPreferences(viewStorageKey)
  );
  const [isFullscreen, setIsFullscreen] = useState(false);
  const layoutRef = useRef<HTMLDivElement>(null);
  const { maximized, sidebarCollapsed } = viewPreferences;
  const expanded = maximized || isFullscreen;
  const online = useSyncExternalStore(subscribeNetwork, getNetworkSnapshot);

useEffect(() => {
  let active = true;
  let unsubscribe: (() => void) | undefined;

  function handleSubscriptionError(error: unknown) {
    if (!active) return;

    setSubscriptionError(
      getErrorMessage(error)
    );

    setLoading(false);
  }

  queueMicrotask(() => {
    if (!active) return;

    try {
      unsubscribe = subscribeToGameMaps(
        userId,
        game.id,

        (updatedMaps) => {
          if (!active) return;

          setMaps(updatedMaps);
          setSubscriptionError("");
          setLoading(false);
        },

        handleSubscriptionError
      );
    } catch (error) {
      handleSubscriptionError(error);
    }
  });

  return () => {
    active = false;
    unsubscribe?.();
  };
}, [userId, game.id, retryKey]);

  useEffect(() => {
    try {
      localStorage.setItem(viewStorageKey, JSON.stringify(viewPreferences));
    } catch {
      // Brak localStorage nie blokuje map.
    }
  }, [viewStorageKey, viewPreferences]);

  useEffect(() => {
    function handleFullscreenChange() {
      setIsFullscreen(document.fullscreenElement === layoutRef.current && layoutRef.current !== null);
    }
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);

  useEffect(() => {
    if (!expanded || loading || maps.length === 0) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previousOverflow; };
  }, [expanded, loading, maps.length]);

  useEffect(() => {
    if (!maximized || isFullscreen) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setViewPreferences(previous => ({ ...previous, maximized: false }));
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [maximized, isFullscreen]);

  const selectedMap =
    maps.find(
      (map) => map.id === selectedId
    ) ?? maps[0];

  const groups = groupGameMaps(maps);

  const selectedUrl = selectedMap
    ? getSafeMapUrl(selectedMap.url)
    : null;

  const externalUrl = selectedMap
    ? getExternalMapUrl(selectedMap.url)
    : null;

  const actionsDisabled =
    busy ||
    loading ||
    Boolean(subscriptionError);

  function toggleSidebar() {
    setViewPreferences(previous => ({ ...previous, sidebarCollapsed: !previous.sidebarCollapsed }));
  }

  function toggleMaximized() {
    setViewPreferences(previous => ({ ...previous, maximized: !previous.maximized }));
  }

  async function toggleFullscreen() {
    const element = layoutRef.current;
    if (!element) return;
    if (document.fullscreenElement === element) {
      try { await document.exitFullscreen(); }
      catch { setError("Nie udało się wyłączyć pełnego ekranu."); }
      return;
    }
    try {
      if (!document.fullscreenEnabled || typeof element.requestFullscreen !== "function") {
        setViewPreferences(previous => ({ ...previous, maximized: true }));
        return;
      }
      await element.requestFullscreen();
    } catch {
      setViewPreferences(previous => ({ ...previous, maximized: true }));
    }
  }

  function selectMap(mapId: string) {
    setSelectedId(mapId);

    try {
      localStorage.setItem(
        storageKey,
        mapId
      );
    } catch {
      // Aplikacja działa również bez localStorage.
    }
  }

  function openCreateForm() {
    setError("");

    setForm({
      input: {
        ...DEFAULT_MAP_INPUT,
      },
    });
  }

  function openEditForm(map: GameMap) {
    setError("");

    setForm({
      mapId: map.id,
      input: {
        name: map.name,
        url: map.url,
        group: map.group,
        description: map.description,
        height: map.height,
      },
    });
  }

  function updateForm<
    K extends keyof GameMapInput
  >(
    field: K,
    value: GameMapInput[K]
  ) {
    setForm((previous) =>
      previous
        ? {
            ...previous,
            input: {
              ...previous.input,
              [field]: value,
            },
          }
        : null
    );
  }

  async function handleSave(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (!form || actionsDisabled) return;

    setBusy(true);
    setError("");

    try {
      if (form.mapId) {
        await updateGameMap(
          userId,
          game.id,
          form.mapId,
          form.input
        );

        selectMap(form.mapId);
      } else {
        const mapId = await createGameMap(
          userId,
          game.id,
          form.input
        );

        selectMap(mapId);
      }

      setForm(null);
    } catch (saveError) {
      setError(
        getErrorMessage(saveError)
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(
    map: GameMap
  ) {
    if (actionsDisabled) return;

    const confirmed = window.confirm(
      `Czy na pewno chcesz usunąć mapę "${map.name}"?`
    );

    if (!confirmed) return;

    setBusy(true);
    setError("");

    try {
      await deleteGameMap(
        userId,
        game.id,
        map.id
      );

      if (selectedMap?.id === map.id) {
        const nextMap = maps.find(
          (item) => item.id !== map.id
        );

        selectMap(nextMap?.id || "");
      }

      if (form?.mapId === map.id) {
        setForm(null);
      }
    } catch (deleteError) {
      setError(
        getErrorMessage(deleteError)
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleMove(
    mapId: string,
    targetMapId: string
  ) {
    if (actionsDisabled) return;

    setBusy(true);
    setError("");

    try {
      await moveGameMap(
        userId,
        game.id,
        mapId,
        targetMapId
      );
    } catch (moveError) {
      setError(
        getErrorMessage(moveError)
      );
    } finally {
      setBusy(false);
    }
  }

  function retrySubscription() {
    setLoading(true);
    setSubscriptionError("");
    setRetryKey((previous) => previous + 1);
  }

  return (
    <section className="game-maps">
      <header className="game-maps-heading">
        <div>
          <h2>
            <MapIcon size={22} />
            Mapy gry
            <span className="game-maps-count">
              {maps.length}
            </span>
          </h2>

          <p>
            Zarządzaj interaktywnymi mapami
            przypisanymi do gry.
          </p>
        </div>

        <button
          type="button"
          className="game-map-button primary"
          onClick={openCreateForm}
          disabled={actionsDisabled || Boolean(form)}
        >
          <Plus size={18} />
          Dodaj mapę
        </button>
      </header>

      {!online && !expanded && (
        <div className="game-map-network-banner standalone" role="status">
          Brak połączenia sieciowego. Synchronizacja map może być niedostępna.
        </div>
      )}

      {subscriptionError && (
        <div
          className="game-map-error"
          role="alert"
        >
          <p>{subscriptionError}</p>

          <button
            type="button"
            className="game-map-button"
            onClick={retrySubscription}
          >
            Ponów połączenie
          </button>
        </div>
      )}

      {error && (
        <div
          className="game-map-error"
          role="alert"
        >
          <span>{error}</span>

          <button
            type="button"
            className="game-map-icon-button"
            aria-label="Zamknij komunikat"
            onClick={() => setError("")}
          >
            <X size={17} />
          </button>
        </div>
      )}

      {form && (
        <form
          className="game-map-form"
          onSubmit={handleSave}
        >
          <div className="game-map-form-heading">
            <h3>
              {form.mapId
                ? "Edytuj mapę"
                : "Dodaj nową mapę"}
            </h3>

            <button
              type="button"
              className="game-map-icon-button"
              aria-label="Zamknij formularz"
              disabled={busy}
              onClick={() => setForm(null)}
            >
              <X size={20} />
            </button>
          </div>

          <fieldset disabled={actionsDisabled}>
            <label>
              Nazwa mapy

              <input
                required
                maxLength={100}
                value={form.input.name}
                placeholder="np. The Lands Between"
                onChange={(event) =>
                  updateForm(
                    "name",
                    event.target.value
                  )
                }
              />
            </label>

            <label>
              Adres URL lub kod iframe

              <textarea
                required
                maxLength={10000}
                rows={4}
                value={form.input.url}
                placeholder="https://mapgenie.io/..."
                onChange={(event) =>
                  updateForm(
                    "url",
                    event.target.value
                  )
                }
              />

              <small>
                Wklej adres konkretnej mapy
                lub kod osadzania z MapGenie.
              </small>
            </label>

            <label>
              Grupa / region / DLC

              <input
                maxLength={100}
                value={form.input.group}
                placeholder="np. Gra podstawowa"
                onChange={(event) =>
                  updateForm(
                    "group",
                    event.target.value
                  )
                }
              />
            </label>

            <label>
              Opis (opcjonalny)

              <textarea
                rows={3}
                maxLength={2000}
                value={form.input.description}
                placeholder="Dodatkowe informacje..."
                onChange={(event) =>
                  updateForm(
                    "description",
                    event.target.value
                  )
                }
              />
            </label>

            <label>
              Wysokość mapy

              <select
                value={form.input.height}
                onChange={(event) =>
                  updateForm(
                    "height",
                    Number(event.target.value)
                  )
                }
              >
                {MAP_HEIGHT_OPTIONS.map(
                  (option) => (
                    <option
                      key={option.value}
                      value={option.value}
                    >
                      {option.label}
                    </option>
                  )
                )}
              </select>
            </label>
          </fieldset>

          <div className="game-map-form-actions">
            <button
              type="button"
              className="game-map-button"
              disabled={busy}
              onClick={() => setForm(null)}
            >
              Anuluj
            </button>

            <button
              type="submit"
              className="game-map-button primary"
              disabled={actionsDisabled}
            >
              <Save size={17} />

              {busy
                ? "Zapisywanie..."
                : "Zapisz mapę"}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="game-maps-empty">
          <div className="spinner" />
          Ładowanie map...
        </div>
      ) : !subscriptionError &&
        maps.length === 0 &&
        !form ? (
        <div className="game-maps-empty">
          <MapIcon size={48} />

          <h3>Brak zapisanych map</h3>

          <p>
            Dodaj pierwszą mapę MapGenie
            do gry {game.title}.
          </p>

          <button
            type="button"
            className="game-map-button primary"
            onClick={openCreateForm}
            disabled={actionsDisabled}
          >
            <Plus size={18} />
            Dodaj pierwszą mapę
          </button>
        </div>
      ) : maps.length > 0 && (
        <div ref={layoutRef} className={[
          "game-maps-layout",
          maximized ? "is-maximized" : "",
          isFullscreen ? "is-fullscreen" : "",
          sidebarCollapsed ? "is-sidebar-collapsed" : "",
        ].filter(Boolean).join(" ")}>
          <aside className="game-maps-sidebar">
            <div className="game-maps-sidebar-heading">
              <h3>Dostępne mapy</h3>
              <button type="button" className="game-map-icon-button" title="Zwiń panel boczny" aria-label="Zwiń panel boczny" onClick={toggleSidebar}>
                <PanelLeftClose size={17} />
              </button>
            </div>

            {groups.map((group) => (
              <div
                className="game-map-group"
                key={group.name}
              >
                <div className="game-map-group-title">
                  {group.name}
                </div>

                {group.maps.map((map, index) => (
                  <div
                    className={
                      "game-map-item" +
                      (selectedMap?.id === map.id
                        ? " active"
                        : "")
                    }
                    key={map.id}
                  >
                    <button
                      type="button"
                      className="game-map-select"
                      aria-pressed={
                        selectedMap?.id === map.id
                      }
                      onClick={() =>
                        selectMap(map.id)
                      }
                    >
                      <MapIcon size={17} />
                      <span>{map.name}</span>
                    </button>

                    <div className="game-map-item-actions">
                      <button
                        type="button"
                        className="game-map-icon-button"
                        title="Przenieś wyżej"
                        aria-label={`Przenieś ${map.name} wyżej`}
                        disabled={
                          actionsDisabled ||
                          index === 0
                        }
                        onClick={() =>
                          handleMove(
                            map.id,
                            group.maps[index - 1].id
                          )
                        }
                      >
                        <ChevronUp size={15} />
                      </button>

                      <button
                        type="button"
                        className="game-map-icon-button"
                        title="Przenieś niżej"
                        aria-label={`Przenieś ${map.name} niżej`}
                        disabled={
                          actionsDisabled ||
                          index === group.maps.length - 1
                        }
                        onClick={() =>
                          handleMove(
                            map.id,
                            group.maps[index + 1].id
                          )
                        }
                      >
                        <ChevronDown size={15} />
                      </button>

                      <button
                        type="button"
                        className="game-map-icon-button"
                        title="Edytuj mapę"
                        aria-label={`Edytuj ${map.name}`}
                        disabled={actionsDisabled || expanded}
                        onClick={() =>
                          openEditForm(map)
                        }
                      >
                        <Pencil size={14} />
                      </button>

                      <button
                        type="button"
                        className="game-map-icon-button danger"
                        title="Usuń mapę"
                        aria-label={`Usuń ${map.name}`}
                        disabled={actionsDisabled}
                        onClick={() =>
                          handleDelete(map)
                        }
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </aside>

          {selectedMap && (
            <div className="game-map-viewer">
              <div className="game-map-viewer-heading">
                <div className="game-map-viewer-title">
                  <button type="button" className="game-map-icon-button"
                    title={sidebarCollapsed ? "Rozwiń panel boczny" : "Zwiń panel boczny"}
                    aria-label={sidebarCollapsed ? "Rozwiń panel boczny" : "Zwiń panel boczny"}
                    aria-expanded={!sidebarCollapsed} onClick={toggleSidebar}>
                    {sidebarCollapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
                  </button>

                  <div>
                    <h3>{selectedMap.name}</h3>
                    <span>MapGenie{isFullscreen ? " · Pełny ekran" : maximized ? " · Widok powiększony" : ""}</span>
                  </div>
                </div>

                <div className="game-map-viewer-actions">
                  <select className="game-map-quick-select" aria-label="Wybierz mapę" value={selectedMap.id} onChange={event => selectMap(event.target.value)}>
                    {groups.map(group => (
                      <optgroup key={group.name} label={group.name}>
                        {group.maps.map(map => <option key={map.id} value={map.id}>{map.name}</option>)}
                      </optgroup>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="game-map-icon-button"
                    title="Odśwież mapę"
                    aria-label="Odśwież mapę"
                    onClick={() =>
                      setReloadKey(
                        (previous) => previous + 1
                      )
                    }
                  >
                    <RefreshCw size={17} />
                  </button>

                  {externalUrl && (
                    <a
                      className="game-map-icon-button"
                      href={externalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Otwórz w MapGenie"
                      aria-label="Otwórz w MapGenie"
                    >
                      <ExternalLink size={17} />
                    </a>
                  )}
                  {!isFullscreen && (
                    <button type="button" className={"game-map-icon-button" + (maximized ? " is-active" : "")}
                      title={maximized ? "Przywróć standardowy widok" : "Maksymalizuj mapę"}
                      aria-label={maximized ? "Przywróć standardowy widok" : "Maksymalizuj mapę"}
                      aria-pressed={maximized} onClick={toggleMaximized}>
                      {maximized ? <Minimize2 size={17} /> : <Maximize2 size={17} />}
                    </button>
                  )}
                  <button type="button" className={"game-map-icon-button" + (isFullscreen ? " is-active" : "")}
                    title={isFullscreen ? "Wyłącz pełny ekran" : "Włącz pełny ekran"}
                    aria-label={isFullscreen ? "Wyłącz pełny ekran" : "Włącz pełny ekran"}
                    aria-pressed={isFullscreen} onClick={toggleFullscreen}>
                    {isFullscreen ? <Minimize size={17} /> : <Maximize size={17} />}
                  </button>
                </div>
              </div>

              {selectedMap.description && (
                <div className="game-map-description">
                  {selectedMap.description}
                </div>
              )}

              {selectedUrl ? (
                <MapFrame
                  key={JSON.stringify([selectedMap.id, selectedUrl, reloadKey])}
                  url={selectedUrl}
                  name={selectedMap.name}
                  height={selectedMap.height}
                  online={online}
                  onRetry={() => setReloadKey(previous => previous + 1)}
                />
              ) : (
                <div className="game-map-error">
                  Nieprawidłowy adres mapy.
                  Edytuj mapę, aby go poprawić.
                </div>
              )}

              <div className="game-map-viewer-footer">
                <span>Mapa dostarczana przez MapGenie.</span>
                {expanded ? (
                  <span className="game-map-keyboard-hint"><kbd>Esc</kbd> – wyjdź z powiększonego widoku</span>
                ) : <span>Wymaga połączenia z internetem.</span>}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

export default function GameMaps({
  game,
}: GameMapsProps) {
  const { user } = useAuth();

  if (!user) {
    return (
      <div className="game-maps-empty">
        Zaloguj się, aby zarządzać mapami.
      </div>
    );
  }

  return (
    <GameMapsContent
      key={`${user.uid}-${game.id}`}
      userId={user.uid}
      game={game}
    />
  );
}