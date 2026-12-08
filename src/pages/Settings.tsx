import TrackerColumnSettings from "../components/tracker/TrackerColumnSettings";
import "../styles/tracker.css";
import { useState } from "react";
import AppearanceSettings from "../components/AppearanceSettings";
import PrivacySettings from "../components/PrivacySettings";
import IntegrationSettings from "../components/IntegrationSettings";
import ProgressSettings from "../components/ProgressSettings";
import GeneralSettings from "../components/GeneralSettings";
import LibraryPreferences from "../components/LibraryPreferences";

import {
  Settings as SettingsIcon,
  UserCircle,
  Palette,
  Library,
  Kanban,
  CalendarDays,
  Trophy,
  Bell,
  Plug,
  ShieldCheck,
  Info,
  ChevronRight,
  RotateCcw,
  GitBranch,
  ExternalLink,
  LogOut,
  CheckCircle2,
  AlertTriangle,
  LoaderCircle,
  Construction,
} from "lucide-react";

import { Link } from "react-router-dom";

import { useAuth } from "../context/AuthContext";

import { useSettings } from "../hooks/useSettings";

import "../styles/settings.css";
import "../styles/library.css";

const categories = [
  {
    id: "general",
    label: "Ogólne",
    icon: SettingsIcon,
  },
  {
    id: "account",
    label: "Konto",
    icon: UserCircle,
  },
  {
    id: "appearance",
    label: "Wygląd",
    icon: Palette,
  },
  {
    id: "library",
    label: "Biblioteka",
    icon: Library,
  },
  {
    id: "tracker",
    label: "Game Tracker",
    icon: Kanban,
  },
  {
    id: "activity",
    label: "Aktywność",
    icon: CalendarDays,
  },
  {
    id: "achievements",
    label: "Osiągnięcia",
    icon: Trophy,
  },
  {
    id: "notifications",
    label: "Powiadomienia",
    icon: Bell,
  },
  {
    id: "integrations",
    label: "Integracje",
    icon: Plug,
  },
  {
    id: "privacy",
    label: "Prywatność",
    icon: ShieldCheck,
  },
  {
    id: "about",
    label: "O aplikacji",
    icon: Info,
  },
] as const;

type Section =
  (typeof categories)[number]["id"];

const upcomingSections: Partial<
  Record<Section, string>
> = {
  appearance:
    "Motywy, kolory akcentów, animacje " +
    "i personalizacja interfejsu.",

  library:
    "Domyślny widok biblioteki, sortowanie " +
    "oraz wyświetlanie informacji o grach.",

  tracker:
    "Preferencje tabeli, tablicy Kanban " +
    "i zarządzania grami.",

  activity:
    "Domyślny okres kalendarza aktywności.",

  integrations:
    "Centralna konfiguracja integracji Steam.",

};

export default function Settings() {
  const { user, logout } = useAuth();

  const {
    settings,
    loading,
    saving,
    error,
    resetSettings,
    updateSettings,
    clearError,
  } = useSettings();

  const [section, setSection] =
    useState<Section>("general");

  const [feedback, setFeedback] =
    useState<string | null>(null);

  const activeCategory = categories.find(
    (category) => category.id === section
  )!;

  const ActiveIcon = activeCategory.icon;

  async function handleReset() {
    const confirmed = window.confirm(
      "Czy przywrócić wszystkie ustawienia " +
      "domyślne? Gry i osiągnięcia " +
      "nie zostaną usunięte."
    );

    if (!confirmed) return;

    setFeedback(null);

    try {
      await resetSettings();

      setFeedback(
        "Przywrócono ustawienia domyślne."
      );
    } catch {
      // Błąd obsługiwany przez SettingsProvider.
    }
  }

  async function handleLogout() {
    try {
      await logout();
    } catch {
      window.alert(
        "Nie udało się wylogować."
      );
    }
  }

  const createdAt = user?.metadata.creationTime;

  return (
    <div className="page settings-page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">
            COMPLETIONIST
          </span>

          <h1>Ustawienia</h1>

          <p>
            Zarządzaj kontem i dostosuj
            aplikację do swoich potrzeb.
          </p>
        </div>

        <div
          className="settings-save-status"
          role="status"
          aria-live="polite"
        >
          {loading || saving ? (
            <>
              <LoaderCircle
                size={17}
                className="settings-spinning"
              />

              {loading
                ? "Ładowanie..."
                : "Zapisywanie..."}
            </>
          ) : error ? (
            <>
              <AlertTriangle size={17} />
              Błąd synchronizacji
            </>
          ) : (
            <>
              <CheckCircle2 size={17} />
              Ustawienia gotowe
            </>
          )}
        </div>
      </div>

      {error && (
        <div
          className="settings-message settings-error"
          role="alert"
        >
          <AlertTriangle size={20} />

          <span>{error}</span>

          <button
            type="button"
            onClick={clearError}
          >
            Zamknij
          </button>
        </div>
      )}

      {feedback && (
        <div
          className="settings-message settings-success"
          role="status"
        >
          <CheckCircle2 size={20} />

          <span>{feedback}</span>

          <button
            type="button"
            onClick={() => setFeedback(null)}
          >
            Zamknij
          </button>
        </div>
      )}

      <div className="settings-layout">
        <nav
          className="settings-navigation"
          aria-label="Kategorie ustawień"
        >
          <span className="settings-navigation-label">
            PREFERENCJE
          </span>

          {categories.map((category) => {
            const Icon = category.icon;

            return (
              <button
                key={category.id}
                type="button"
                aria-current={
                  section === category.id
                    ? "page"
                    : undefined
                }
                className={
                  `settings-nav-item ${
                    section === category.id
                      ? "settings-nav-active"
                      : ""
                  }`
                }
                onClick={() => {
                  setSection(category.id);
                  setFeedback(null);
                }}
              >
                <Icon size={19} />

                <span>{category.label}</span>

                <ChevronRight
                  size={15}
                  className="settings-nav-arrow"
                />
              </button>
            );
          })}
        </nav>

        <section className="settings-content">
          <div className="settings-section-heading">
            <div className="settings-section-icon">
              <ActiveIcon size={25} />
            </div>

            <div>
              <h2>{activeCategory.label}</h2>

              <p>
                Zarządzaj preferencjami
                tej kategorii.
              </p>
            </div>
          </div>

          {section === "general" ? (
            <>
              <GeneralSettings />

              <div className="settings-card">
                <h3>Synchronizacja ustawień</h3>

                <p>
                  Twoje preferencje są przypisane
                  do konta i synchronizowane
                  przez Firebase.
                </p>

                <div className="settings-info-row">
                  <span>Przechowywanie</span>
                  <strong>Firebase Firestore</strong>
                </div>

                <div className="settings-info-row">
                  <span>Wersja konfiguracji</span>
                  <strong>
                    {settings.schemaVersion}
                  </strong>
                </div>
              </div>

              <div className="settings-card">
                <h3>Przywracanie ustawień</h3>

                <p>
                  Przywróć domyślne preferencje
                  aplikacji bez usuwania gier,
                  osiągnięć i roadmap.
                </p>

                <button
                  type="button"
                  className="settings-button"
                  onClick={handleReset}
                  disabled={loading || saving}
                >
                  <RotateCcw size={17} />
                  Przywróć domyślne
                </button>
              </div>
            </>
          ) : section === "appearance" ? (
            <AppearanceSettings />

          ) : section === "library" ? (
            <>
            <div className="settings-card">
              <h3>Widok biblioteki</h3>

              <p>
                Wybierz sposób wyświetlania
                gier w swojej bibliotece.
              </p>

              <div
                className="settings-library-views"
                role="group"
                aria-label="Domyślny widok biblioteki"
              >
                <button
                  type="button"
                  disabled={loading || saving}
                  aria-pressed={
                    settings.library.view === "grid"
                  }
                  className={
                    `settings-library-view ${
                      settings.library.view === "grid"
                        ? "active"
                        : ""
                    }`
                  }
                  onClick={() => {
                    void updateSettings("library", {
                      view: "grid",
                    }).catch(() => {});
                  }}
                >
                  <div className="settings-view-preview grid-preview">
                    {Array.from(
                      { length: 6 },
                      (_, index) => (
                        <span key={index} />
                      )
                    )}
                  </div>

                  <strong>Kafelki</strong>

                  <span>
                    Duże okładki i szczegóły gier
                  </span>
                </button>

                <button
                  type="button"
                  disabled={loading || saving}
                  aria-pressed={
                    settings.library.view === "list"
                  }
                  className={
                    `settings-library-view ${
                      settings.library.view === "list"
                        ? "active"
                        : ""
                    }`
                  }
                  onClick={() => {
                    void updateSettings("library", {
                      view: "list",
                    }).catch(() => {});
                  }}
                >
                  <div className="settings-view-preview list-preview">
                    {Array.from(
                      { length: 4 },
                      (_, index) => (
                        <span key={index} />
                      )
                    )}
                  </div>

                  <strong>Lista</strong>

                  <span>
                    Kompaktowe wiersze z postępem
                  </span>
                </button>
              </div>

              <p>
                Wybrany widok jest automatycznie
                zapisywany na Twoim koncie.
                Możesz go również zmienić
                bezpośrednio w bibliotece.
              </p>
            </div>

            <LibraryPreferences />
            </>
          ) : section === "tracker" ? (
            <div className="tracker-settings-content">
              <h2>Game Tracker</h2>

              <p>
                Dostosuj sposób zarządzania swoją kolekcją gier.
              </p>

              <div className="tracker-settings-block">
                <h3>Widok Game Trackera</h3>

                <div className="tracker-view-switch">
                  <button
                    className={
                      settings.tracker.view === "board"
                        ? "active"
                        : ""
                    }
                    disabled={loading || saving}
                    onClick={() =>
                      void updateSettings("tracker", {
                        view: "board",
                      }).catch(() => undefined)
                    }
                  >
                    Tablica Kanban
                  </button>

                  <button
                    className={
                      settings.tracker.view === "table"
                        ? "active"
                        : ""
                    }
                    disabled={loading || saving}
                    onClick={() =>
                      void updateSettings("tracker", {
                        view: "table",
                      }).catch(() => undefined)
                    }
                  >
                    Tabela
                  </button>
                </div>
              </div>

              <div className="tracker-settings-block">
                <h3>Widoczność gier</h3>

                <label className="tracker-setting-checkbox">
                  <input
                    type="checkbox"
                    checked={settings.tracker.showCompleted}
                    disabled={loading || saving}
                    onChange={event =>
                      void updateSettings("tracker", {
                        showCompleted: event.target.checked,
                      }).catch(() => undefined)
                    }
                  />

                  Pokazuj ukończone gry
                </label>

                <p>
                  Dotyczy statusu ukończenia rozgrywki,
                  niezależnie od procentu osiągnięć.
                </p>
              </div>

              <div className="tracker-settings-block">
                <h3>Kolumny tabeli</h3>

                <TrackerColumnSettings />
              </div>

              <div className="tracker-settings-block">
                <h3>Zapisane filtry</h3>

                <p>
                  Liczba zapisanych filtrów:
                  {" "}{settings.tracker.savedFilters.length}/20
                </p>

                {settings.tracker.savedFilters.map(filter => (
                  <div
                    className="tracker-settings-filter"
                    key={filter.id}
                  >
                    <span>{filter.name}</span>

                    <button
                      className="tracker-delete"
                      disabled={saving || loading}
                      onClick={() =>
                        void updateSettings("tracker", {
                          savedFilters:
                            settings.tracker.savedFilters.filter(
                              item => item.id !== filter.id
                            ),
                        }).catch(() => undefined)
                      }
                    >
                      Usuń
                    </button>
                  </div>
                ))}
              </div>
            </div>

          ) : section === "activity" ? (
            <div className="settings-card">
              <h3>Kalendarz aktywności</h3>

              <p>
                Wybierz domyślny okres wyświetlany
                po otwarciu kalendarza aktywności.
              </p>

              <label className="settings-info-row">
                <span>Domyślny okres</span>

                <select
                  className="activity-settings-select"
                  value={settings.activity.defaultPeriod}
                  disabled={loading || saving}
                  onChange={(event) => {
                    const value =
                      event.target.value === "year"
                        ? "year"
                        : "rolling";

                    void updateSettings("activity", {
                      defaultPeriod: value,
                    }).catch(() => {
                      // Błąd obsługuje SettingsProvider.
                    });
                  }}
                >
                  <option value="rolling">
                    Ostatnie 365 dni
                  </option>

                  <option value="year">
                    Bieżący rok
                  </option>
                </select>
              </label>

              <p>
                Możesz niezależnie przełączać lata
                bezpośrednio w kalendarzu.
                Zmiana domyślnego okresu jest
                synchronizowana z Twoim kontem.
              </p>
            </div>
          ) : section === "achievements" ||
            section === "notifications" ? (
            <ProgressSettings section={section} />
          ) : section === "integrations" ? (
            <IntegrationSettings />
          ) : section === "privacy" ? (
            <PrivacySettings />
          ) : section === "account" ? (
            <>
              <div className="settings-card">
                <div className="settings-account-header">
                  <div className="settings-account-avatar">
                    <UserCircle size={42} />
                  </div>

                  <div>
                    <h3>
                      {user?.displayName || "Gracz"}
                    </h3>

                    <p>{user?.email}</p>
                  </div>
                </div>

                <div className="settings-info-row">
                  <span>Adres e-mail</span>
                  <strong>
                    {user?.email || "—"}
                  </strong>
                </div>

                <div className="settings-info-row">
                  <span>Data utworzenia konta</span>

                  <strong>
                    {createdAt
                      ? new Date(
                          createdAt
                        ).toLocaleDateString("pl-PL")
                      : "—"}
                  </strong>
                </div>

                <Link
                  to="/profile"
                  className="settings-button"
                >
                  <UserCircle size={17} />
                  Przejdź do profilu
                </Link>
              </div>

              <div className="settings-card">
                <h3>Sesja użytkownika</h3>

                <p>
                  Wyloguj się z aktualnego konta.
                </p>

                <button
                  type="button"
                  className="settings-button"
                  onClick={handleLogout}
                >
                  <LogOut size={17} />
                  Wyloguj się
                </button>
              </div>
            </>
          ) : section === "about" ? (
            <>
              <div className="settings-card settings-about">
                <div className="settings-about-logo">
                  <Trophy size={38} />
                </div>

                <h2>Completionist</h2>

                <span className="settings-version">
                  v{__APP_VERSION__}
                </span>

                <p>YOUR ROAD TO 100%</p>

                <div className="settings-tech-stack">
                  {[
                    "React",
                    "TypeScript",
                    "Vite",
                    "Firebase",
                    "Vercel",
                  ].map((technology) => (
                    <span key={technology}>
                      {technology}
                    </span>
                  ))}
                </div>
              </div>

              <div className="settings-card">
                <h3>Projekt</h3>

                <a
                  className="settings-external-link"
                  href="https://github.com/AleksanderSkierka/completionist"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <GitBranch size={20} />
                  Repozytorium GitHub
                  <ExternalLink size={15} />
                </a>

                <a
                  className="settings-external-link"
                  href="https://github.com/AleksanderSkierka/completionist/releases"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Info size={20} />
                  Historia aktualizacji
                  <ExternalLink size={15} />
                </a>
              </div>
            </>
          ) : (
            <div className="settings-card settings-upcoming">
              <Construction size={38} />

              <h3>W przygotowaniu</h3>

              <p>
                {upcomingSections[section]}
              </p>

              <span>
                Completionist 1.2.0
              </span>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}