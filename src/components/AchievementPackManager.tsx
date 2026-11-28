import {
  useRef,
  useState,
} from "react";

import {
  Package,
  Upload,
  Download,
  FileJson,
  X,
  CheckCircle2,
  AlertTriangle,
  BookOpen,
  Search,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

import type { Game } from "../types";

import type {
  AchievementPack,
  ImportMode,
  ImportResult,
} from "../types/achievementPack";

import { useAuth } from "../context/AuthContext";

import {
  BUILT_IN_ACHIEVEMENT_PACKS,
} from "../data/achievementPacks";

import {
  MAX_PACK_SIZE,
  parseAchievementPack,
  getImportPreview,
  createAchievementPack,
  createPackTemplate,
  downloadJson,
  getPackFilename,
  normalizeAchievementName,
} from "../utils/achievementPackUtils";

import {
  getErrorMessage,
} from "../utils/achievementUtils";

import {
  importAchievementPack,
} from "../services/achievementPackService";

import "../styles/achievementPacks.css";

interface Props {
  game: Game;
}

type Tab = "library" | "import" | "export";

export default function AchievementPackManager({
  game,
}: Props) {
  const { user } = useAuth();

  const fileInput =
    useRef<HTMLInputElement>(null);

  const [expanded, setExpanded] =
    useState(false);

  const [tab, setTab] =
    useState<Tab>("library");

  const [search, setSearch] =
    useState("");

  const [onlyMatching, setOnlyMatching] =
    useState(true);

  const [jsonText, setJsonText] =
    useState("");

  const [filename, setFilename] =
    useState("");

  const [pack, setPack] =
    useState<AchievementPack | null>(null);

  const [mode, setMode] =
    useState<ImportMode>("skip");

  const [
    preserveProgress,
    setPreserveProgress,
  ] = useState(true);

  const [
    includeProgress,
    setIncludeProgress,
  ] = useState(false);

  const [
    allowDifferentGame,
    setAllowDifferentGame,
  ] = useState(false);

  const [
    confirmOverwrite,
    setConfirmOverwrite,
  ] = useState(false);

  const [showAchievements, setShowAchievements] =
    useState(false);

  const [busy, setBusy] =
    useState(false);

  const [error, setError] =
    useState("");

  const [result, setResult] =
    useState<ImportResult | null>(null);

  const gameName =
    normalizeAchievementName(game.title);

  const filteredPacks =
    BUILT_IN_ACHIEVEMENT_PACKS.filter(
      (item) => {
        const title =
          normalizeAchievementName(
            item.pack.game.title
          );

        if (
          onlyMatching &&
          title !== gameName
        ) {
          return false;
        }

        return title.includes(
          normalizeAchievementName(search)
        );
      }
    );

  const differentGame =
    pack !== null &&
    normalizeAchievementName(
      pack.game.title
    ) !== gameName;

  const preview = pack
    ? getImportPreview(
        pack,
        game.achievements,
        {
          mode,
          preserveProgress,
        }
      )
    : null;

  function clearMessages() {
    setError("");
    setResult(null);
  }

  function changeTab(next: Tab) {
    if (busy) return;

    setTab(next);
    clearMessages();
  }

  function resetImport() {
    setPack(null);
    setJsonText("");
    setFilename("");
    setAllowDifferentGame(false);
    setConfirmOverwrite(false);
    setShowAchievements(false);
    clearMessages();

    if (fileInput.current) {
      fileInput.current.value = "";
    }
  }

  function loadPack(
    text: string,
    source: string
  ) {
    clearMessages();
    setPack(null);
    setAllowDifferentGame(false);
    setConfirmOverwrite(false);
    setShowAchievements(false);

    try {
      const parsed =
        parseAchievementPack(text);

      setPack(parsed);
      setJsonText(text);
      setFilename(source);
      setTab("import");
      setExpanded(true);
    } catch (error) {
      setError(
        getErrorMessage(error)
      );
    }
  }

  async function handleFile(
    file?: File
  ) {
    if (!file || busy) return;

    clearMessages();
    setPack(null);
    setFilename("");
    setJsonText("");

    if (file.size > MAX_PACK_SIZE) {
      setError(
        "Plik nie może przekraczać 2 MB."
      );

      return;
    }

    try {
      const text = await file.text();

      setJsonText(text);
      setFilename(file.name);

      loadPack(text, file.name);
    } catch (error) {
      setError(
        getErrorMessage(error)
      );
    } finally {
      if (fileInput.current) {
        fileInput.current.value = "";
      }
    }
  }

  function selectBuiltInPack(
    selected: AchievementPack
  ) {
    loadPack(
      JSON.stringify(selected, null, 2),
      selected.metadata.title
    );
  }

  async function handleImport() {
    if (!pack || !user || busy) {
      return;
    }

    if (
      differentGame &&
      !allowDifferentGame
    ) {
      setError(
        "Potwierdź import pakietu do innej gry."
      );

      return;
    }

    if (
      mode === "update" &&
      !preserveProgress &&
      !confirmOverwrite
    ) {
      setError(
        "Potwierdź możliwość nadpisania postępu."
      );

      return;
    }

    setBusy(true);
    clearMessages();

    try {
      const imported =
        await importAchievementPack(
          user.uid,
          game.id,
          pack,
          {
            mode,
            preserveProgress,
          }
        );

      resetImport();
      setResult(imported);
    } catch (error) {
      setError(
        getErrorMessage(error)
      );
    } finally {
      setBusy(false);
    }
  }

  function handleExport() {
    clearMessages();

    try {
      if (!game.achievements.length) {
        throw new Error(
          "Gra nie posiada osiągnięć do wyeksportowania."
        );
      }

      const exported =
        createAchievementPack(
          game,
          includeProgress
        );

      // Eksportowany pakiet musi być
      // możliwy do ponownego zaimportowania.
      parseAchievementPack(
        JSON.stringify(exported)
      );

      downloadJson(
        exported,
        getPackFilename(game.title)
      );
    } catch (error) {
      setError(
        getErrorMessage(error)
      );
    }
  }

  function handleTemplate() {
    clearMessages();

    downloadJson(
      createPackTemplate(game),
      "completionist-template.json"
    );
  }

  return (
    <section className="pack-manager">
      <button
        type="button"
        className="pack-manager-header"
        aria-expanded={expanded}
        disabled={busy}
        onClick={() =>
          setExpanded(!expanded)
        }
      >
        <div className="pack-header-icon">
          <Package size={25} />
        </div>

        <div className="pack-header-text">
          <h2>Pakiety osiągnięć</h2>

          <p>
            Importuj, eksportuj i aktualizuj
            osiągnięcia.
          </p>
        </div>

        {expanded ? (
          <ChevronUp size={21} />
        ) : (
          <ChevronDown size={21} />
        )}
      </button>

      {expanded && (
        <div className="pack-manager-content">
          <div className="pack-tabs">
            <button
              className={
                tab === "library"
                  ? "pack-tab active"
                  : "pack-tab"
              }
              disabled={busy}
              onClick={() =>
                changeTab("library")
              }
            >
              <BookOpen size={17} />
              Gotowe pakiety
            </button>

            <button
              className={
                tab === "import"
                  ? "pack-tab active"
                  : "pack-tab"
              }
              disabled={busy}
              onClick={() =>
                changeTab("import")
              }
            >
              <Upload size={17} />
              Import JSON
            </button>

            <button
              className={
                tab === "export"
                  ? "pack-tab active"
                  : "pack-tab"
              }
              disabled={busy}
              onClick={() =>
                changeTab("export")
              }
            >
              <Download size={17} />
              Eksport JSON
            </button>
          </div>

          {/* BIBLIOTEKA PAKIETÓW */}

          {tab === "library" && (
            <div className="pack-section">
              <div className="pack-section-heading">
                <h3>Biblioteka pakietów</h3>

                <p>
                  Wybierz przygotowany wcześniej
                  zestaw osiągnięć.
                </p>
              </div>

              <div className="pack-search">
                <Search size={18} />

                <input
                  value={search}
                  placeholder="Szukaj pakietu..."
                  aria-label="Szukaj pakietu"
                  onChange={(event) =>
                    setSearch(
                      event.target.value
                    )
                  }
                />
              </div>

              <label className="pack-checkbox">
                <input
                  type="checkbox"
                  checked={onlyMatching}
                  onChange={(event) =>
                    setOnlyMatching(
                      event.target.checked
                    )
                  }
                />

                Pokazuj tylko pakiety dla tej gry
              </label>

              {filteredPacks.length === 0 ? (
                <div className="pack-empty">
                  <Package size={38} />

                  <h3>Brak gotowych pakietów</h3>

                  <p>
                    Możesz zaimportować własny
                    plik JSON lub wyświetlić
                    pozostałe pakiety.
                  </p>

                  <button
                    className="secondary-button"
                    onClick={() =>
                      changeTab("import")
                    }
                  >
                    Importuj własny pakiet
                  </button>
                </div>
              ) : (
                <div className="pack-library-grid">
                  {filteredPacks.map(
                    (item) => (
                      <article
                        className="pack-library-card"
                        key={item.id}
                      >
                        <img
                          src={item.coverUrl}
                          alt={item.pack.game.title}
                          loading="lazy"
                          onError={(event) => {
                            event.currentTarget.style.display =
                              "none";
                          }}
                        />

                        <div className="pack-library-body">
                          <h3>
                            {item.pack.game.title}
                          </h3>

                          <p>
                            {
                              item.pack.metadata
                                .description
                            }
                          </p>

                          <div className="pack-meta">
                            <span>
                              {
                                item.pack
                                  .achievements.length
                              }{" "}
                              osiągnięcia
                            </span>

                            <span>
                              {
                                item.pack.metadata
                                  .language
                              }
                            </span>

                            <span>
                              v
                              {
                                item.pack.metadata
                                  .packVersion
                              }
                            </span>
                          </div>

                          <button
                            className="primary-button action-button"
                            onClick={() =>
                              selectBuiltInPack(
                                item.pack
                              )
                            }
                          >
                            <Download size={16} />
                            Wybierz pakiet
                          </button>
                        </div>
                      </article>
                    )
                  )}
                </div>
              )}
            </div>
          )}

          {/* IMPORT */}

          {tab === "import" && (
            <div className="pack-section">
              <div className="pack-section-heading">
                <h3>Importuj pakiet JSON</h3>

                <p>
                  Wczytaj plik lub wklej
                  jego zawartość.
                </p>
              </div>

              <input
                ref={fileInput}
                type="file"
                accept=".json,application/json"
                hidden
                disabled={busy}
                onChange={(event) =>
                  void handleFile(
                    event.target.files?.[0]
                  )
                }
              />

              <button
                type="button"
                className="pack-dropzone"
                disabled={busy}
                onClick={() =>
                  fileInput.current?.click()
                }
                onDragOver={(event) => {
                  event.preventDefault();
                }}
                onDrop={(event) => {
                  event.preventDefault();

                  if (!busy) {
                    void handleFile(
                      event.dataTransfer.files[0]
                    );
                  }
                }}
              >
                <FileJson size={38} />

                <strong>
                  {filename ||
                    "Wybierz lub przeciągnij plik JSON"}
                </strong>

                <span>
                  Maksymalny rozmiar: 2 MB
                </span>
              </button>

              <label className="form-field">
                Zawartość JSON

                <textarea
                  className="pack-json-input"
                  value={jsonText}
                  rows={7}
                  disabled={busy}
                  placeholder={
                    '{\n  "format": "completionist",\n  "version": 1\n}'
                  }
                  onChange={(event) => {
                    setJsonText(
                      event.target.value
                    );

                    setPack(null);
                    setFilename("");
                    setAllowDifferentGame(false);
                    setConfirmOverwrite(false);
                    clearMessages();
                  }}
                />
              </label>

              <div className="pack-actions">
                <button
                  className="secondary-button"
                  disabled={busy}
                  onClick={resetImport}
                >
                  <X size={16} />
                  Wyczyść
                </button>

                <button
                  className="primary-button action-button"
                  disabled={
                    busy || !jsonText.trim()
                  }
                  onClick={() =>
                    loadPack(
                      jsonText,
                      filename || "Wklejony JSON"
                    )
                  }
                >
                  <CheckCircle2 size={16} />
                  Sprawdź pakiet
                </button>
              </div>

              {pack && preview && (
                <div className="pack-preview">
                  <div className="pack-preview-heading">
                    <CheckCircle2 size={22} />

                    <div>
                      <h3>Pakiet jest poprawny</h3>

                      <p>
                        {pack.metadata.title}
                      </p>
                    </div>
                  </div>

                  <div className="pack-info">
                    <span>
                      Gra: {pack.game.title}
                    </span>

                    <span>
                      Autor: {pack.metadata.author}
                    </span>

                    <span>
                      Wersja:{" "}
                      {pack.metadata.packVersion}
                    </span>

                    <span>
                      Język: {pack.metadata.language}
                    </span>

                    <span>
                      Postęp w pakiecie:{" "}
                      {pack.metadata.includesProgress
                        ? "Tak"
                        : "Nie"}
                    </span>
                  </div>

                  {differentGame && (
                    <div className="pack-warning">
                      <AlertTriangle size={20} />

                      <div>
                        <strong>
                          Pakiet jest przeznaczony
                          dla innej gry.
                        </strong>

                        <p>
                          Importujesz pakiet dla{" "}
                          {pack.game.title} do gry{" "}
                          {game.title}.
                        </p>

                        <label className="pack-checkbox">
                          <input
                            type="checkbox"
                            checked={
                              allowDifferentGame
                            }
                            disabled={busy}
                            onChange={(event) =>
                              setAllowDifferentGame(
                                event.target.checked
                              )
                            }
                          />

                          Chcę kontynuować mimo to
                        </label>
                      </div>
                    </div>
                  )}

                  <div className="pack-preview-stats">
                    <div>
                      <span>W pakiecie</span>
                      <strong>
                        {preview.total}
                      </strong>
                    </div>

                    <div>
                      <span>Nowe</span>
                      <strong className="pack-green">
                        {preview.newAchievements}
                      </strong>
                    </div>

                    <div>
                      <span>Duplikaty</span>
                      <strong className="pack-yellow">
                        {preview.duplicates}
                      </strong>
                    </div>
                  </div>

                  <button
                    className="pack-preview-toggle"
                    aria-expanded={showAchievements}
                    onClick={() =>
                      setShowAchievements(
                        !showAchievements
                      )
                    }
                  >
                    {showAchievements
                      ? "Ukryj listę osiągnięć"
                      : "Pokaż listę osiągnięć"}

                    {showAchievements ? (
                      <ChevronUp size={17} />
                    ) : (
                      <ChevronDown size={17} />
                    )}
                  </button>

                  {showAchievements && (
                    <div className="pack-preview-list">
                      {pack.achievements.map(
                        (achievement) => {
                          const duplicate =
                            game.achievements.some(
                              (existing) =>
                                normalizeAchievementName(
                                  existing.name
                                ) ===
                                normalizeAchievementName(
                                  achievement.name
                                )
                            );

                          return (
                            <div
                              className="pack-preview-item"
                              key={achievement.name}
                            >
                              <div>
                                <strong>
                                  {achievement.name}
                                </strong>

                                <p>
                                  {
                                    achievement.description
                                  }
                                </p>
                              </div>

                              <span
                                className={
                                  duplicate
                                    ? "pack-yellow"
                                    : "pack-green"
                                }
                              >
                                {duplicate
                                  ? "Istnieje"
                                  : "Nowe"}
                              </span>
                            </div>
                          );
                        }
                      )}
                    </div>
                  )}

                  <fieldset
                    className="pack-options"
                    disabled={busy}
                  >
                    <legend>
                      Obsługa duplikatów
                    </legend>

                    <label className="pack-radio">
                      <input
                        type="radio"
                        name="pack-import-mode"
                        checked={mode === "skip"}
                        onChange={() => {
                          setMode("skip");
                          setConfirmOverwrite(false);
                        }}
                      />

                      <div>
                        <strong>
                          Pomiń istniejące
                        </strong>

                        <span>
                          Dodaj wyłącznie nowe
                          osiągnięcia.
                        </span>
                      </div>
                    </label>

                    <label className="pack-radio">
                      <input
                        type="radio"
                        name="pack-import-mode"
                        checked={mode === "update"}
                        onChange={() =>
                          setMode("update")
                        }
                      />

                      <div>
                        <strong>
                          Aktualizuj istniejące
                        </strong>

                        <span>
                          Zastąp opisy, poradniki
                          i pozostałe informacje
                          danymi z pakietu.
                        </span>
                      </div>
                    </label>

                    {mode === "update" && (
                      <>
                        <label className="pack-checkbox">
                          <input
                            type="checkbox"
                            checked={preserveProgress}
                            onChange={(event) => {
                              setPreserveProgress(
                                event.target.checked
                              );

                              setConfirmOverwrite(false);
                            }}
                          />

                          Zachowaj mój postęp,
                          notatki i własne podzadania
                        </label>

                        {!preserveProgress && (
                          <div className="pack-warning">
                            <AlertTriangle size={19} />

                            <div>
                              <p>
                                Dotychczasowy postęp,
                                notatki i podzadania
                                mogą zostać nadpisane.
                              </p>

                              <label className="pack-checkbox">
                                <input
                                  type="checkbox"
                                  checked={
                                    confirmOverwrite
                                  }
                                  onChange={(event) =>
                                    setConfirmOverwrite(
                                      event.target.checked
                                    )
                                  }
                                />

                                Potwierdzam nadpisanie
                              </label>
                            </div>
                          </div>
                        )}
                      </>
                    )}
                  </fieldset>

                  <div className="pack-summary">
                    <div>
                      <span>Do dodania</span>
                      <strong>
                        {preview.toCreate}
                      </strong>
                    </div>

                    <div>
                      <span>Do aktualizacji</span>
                      <strong>
                        {preview.toUpdate}
                      </strong>
                    </div>

                    <div>
                      <span>Do pominięcia</span>
                      <strong>
                        {preview.toSkip}
                      </strong>
                    </div>

                    <div>
                      <span>Do usunięcia</span>
                      <strong>0</strong>
                    </div>
                  </div>

                  <button
                    className="primary-button action-button pack-import-button"
                    disabled={
                      busy ||
                      !user ||
                      (
                        differentGame &&
                        !allowDifferentGame
                      ) ||
                      (
                        mode === "update" &&
                        !preserveProgress &&
                        !confirmOverwrite
                      ) ||
                      (
                        preview.toCreate === 0 &&
                        preview.toUpdate === 0
                      )
                    }
                    onClick={() =>
                      void handleImport()
                    }
                  >
                    <Upload size={18} />

                    {busy
                      ? "Importowanie..."
                      : "Importuj osiągnięcia"}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* EKSPORT */}

          {tab === "export" && (
            <div className="pack-section">
              <div className="pack-section-heading">
                <h3>Eksportuj osiągnięcia</h3>

                <p>
                  Zapisz pakiet na komputerze
                  lub udostępnij go innej osobie.
                </p>
              </div>

              <div className="pack-export-card">
                <FileJson size={42} />

                <div>
                  <h3>
                    {getPackFilename(game.title)}
                  </h3>

                  <p>
                    {game.achievements.length}{" "}
                    osiągnięć · JSON v1
                  </p>
                </div>
              </div>

              <label className="pack-checkbox">
                <input
                  type="checkbox"
                  checked={includeProgress}
                  onChange={(event) =>
                    setIncludeProgress(
                      event.target.checked
                    )
                  }
                />

                Dołącz mój postęp i notatki
              </label>

              <div className="pack-export-description">
                {includeProgress
                  ? "Pakiet będzie zawierał zdobyte osiągnięcia, liczniki, statusy podzadań oraz Twoje notatki."
                  : "Pakiet będzie zawierał opisy, poradniki, liczniki i checklisty bez osobistego postępu i notatek."}
              </div>

              <button
                className="primary-button action-button"
                disabled={
                  game.achievements.length === 0
                }
                onClick={handleExport}
              >
                <Download size={18} />
                Pobierz pakiet JSON
              </button>

              <div className="pack-template">
                <div>
                  <h3>Własny pakiet</h3>

                  <p>
                    Pobierz przykładowy szablon,
                    aby przygotować własną listę
                    osiągnięć.
                  </p>
                </div>

                <button
                  className="secondary-button"
                  onClick={handleTemplate}
                >
                  <FileJson size={17} />
                  Pobierz szablon
                </button>
              </div>
            </div>
          )}

          {/* KOMUNIKATY */}

          {error && (
            <div
              className="pack-error"
              role="alert"
            >
              <AlertTriangle size={21} />
              <span>{error}</span>
            </div>
          )}

          {result && (
            <div
              className="pack-success"
              role="status"
            >
              <CheckCircle2 size={25} />

              <div>
                <h3>Import zakończony pomyślnie</h3>

                <p>
                  Dodano: {result.created}
                  {" · "}
                  Zaktualizowano: {result.updated}
                  {" · "}
                  Pominięto: {result.skipped}
                </p>
              </div>

              <button
                className="icon-button"
                aria-label="Zamknij komunikat"
                onClick={() => setResult(null)}
              >
                <X size={18} />
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}