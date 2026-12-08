import {
  ShieldCheck,
  UserCircle,
  Library,
  Trophy,
  CalendarDays,
  Heart,
  Users,
  Info,
  Lock,
} from "lucide-react";

import { useSettings } from "../hooks/useSettings";

import type {
  PrivacyVisibility,
  PrivacySettings as PrivacySettingsType,
} from "../types/settings";

type VisibilitySection = Exclude<
  keyof PrivacySettingsType,
  "allowFriendRequests"
>;

const SECTIONS = [
  {
    id: "profile",
    title: "Profil użytkownika",
    description:
      "BIO, baner, data dołączenia i wyróżnione elementy profilu.",
    icon: UserCircle,
  },
  {
    id: "library",
    title: "Biblioteka gier",
    description:
      "Lista posiadanych gier oraz informacje o platformach.",
    icon: Library,
  },
  {
    id: "achievements",
    title: "Osiągnięcia i statystyki",
    description:
      "Postęp gier, XP, poziom, ranga, odznaki i ranking.",
    icon: Trophy,
  },
  {
    id: "activity",
    title: "Aktywność",
    description:
      "Kalendarz aktywności oraz daty zdobycia osiągnięć.",
    icon: CalendarDays,
  },
  {
    id: "wishlist",
    title: "Lista życzeń",
    description:
      "Gry, które planujesz kupić lub dodać do biblioteki.",
    icon: Heart,
  },
] as const;

const VISIBILITY_OPTIONS: {
  value: PrivacyVisibility;
  label: string;
}[] = [
  {
    value: "everyone",
    label: "Wszyscy zalogowani",
  },
  {
    value: "friends",
    label: "Znajomi",
  },
  {
    value: "private",
    label: "Tylko ja",
  },
];

export default function PrivacySettings() {
  const {
    settings,
    loading,
    saving,
    updateSettings,
  } = useSettings();

  const privacy = settings.privacy;

  const disabled = loading || saving;

  function changeVisibility(
    section: VisibilitySection,
    value: PrivacyVisibility
  ) {
    void updateSettings("privacy", {
      [section]: value,
    }).catch(() => {
      // Błąd obsługuje SettingsProvider.
    });
  }

  function changeFriendRequests(value: boolean) {
    void updateSettings("privacy", {
      allowFriendRequests: value,
    }).catch(() => {
      // Błąd obsługuje SettingsProvider.
    });
  }

  const privateSections = SECTIONS.filter(
    section => privacy[section.id] === "private"
  ).length;

  return (
    <div className="privacy-settings">
      <div className="settings-card">
        <div className="privacy-header">
          <div className="privacy-header-icon">
            <ShieldCheck size={30} />
          </div>

          <div>
            <h3>Widoczność Twoich danych</h3>

            <p>
              Zdecyduj, które informacje mogą
              zobaczyć inni gracze.
            </p>
          </div>
        </div>

        <div className="privacy-summary">
          <Lock size={18} />

          <span>
            Prywatne sekcje:{" "}
            <strong>
              {privateSections} / {SECTIONS.length}
            </strong>
          </span>
        </div>

        <div className="privacy-sections">
          {SECTIONS.map(section => {
            const Icon = section.icon;

            return (
              <div
                key={section.id}
                className="privacy-row"
              >
                <div className="privacy-row-icon">
                  <Icon size={22} />
                </div>

                <div className="privacy-row-info">
                  <label
                    htmlFor={`privacy-${section.id}`}
                  >
                    {section.title}
                  </label>

                  <p>{section.description}</p>
                </div>

                <select
                  id={`privacy-${section.id}`}
                  className="privacy-select"
                  value={privacy[section.id]}
                  disabled={disabled}
                  onChange={event =>
                    changeVisibility(
                      section.id,
                      event.target.value as PrivacyVisibility
                    )
                  }
                >
                  {VISIBILITY_OPTIONS.map(option => (
                    <option
                      key={option.value}
                      value={option.value}
                    >
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            );
          })}
        </div>
      </div>

      <div className="settings-card">
        <h3>Zaproszenia do znajomych</h3>

        <div className="privacy-row">
          <div className="privacy-row-icon">
            <Users size={22} />
          </div>

          <div className="privacy-row-info">
            <label htmlFor="privacy-friend-requests">
              Zezwalaj na zaproszenia
            </label>

            <p>
              Inni gracze mogą wysyłać Ci
              zaproszenia do znajomych.
            </p>
          </div>

          <button
            id="privacy-friend-requests"
            type="button"
            role="switch"
            aria-label="Zezwalaj na zaproszenia"
            aria-checked={privacy.allowFriendRequests}
            disabled={disabled}
            className={[
              "privacy-switch",
              privacy.allowFriendRequests
                ? "enabled"
                : "",
            ].filter(Boolean).join(" ")}
            onClick={() =>
              changeFriendRequests(
                !privacy.allowFriendRequests
              )
            }
          >
            <span />
          </button>
        </div>

        {!privacy.allowFriendRequests && (
          <div className="privacy-notice">
            <Info size={18} />

            <p>
              Nowe zaproszenia są zablokowane.
              Istniejące znajomości i wcześniej
              otrzymane zaproszenia pozostają
              bez zmian.
            </p>
          </div>
        )}
      </div>

      <div className="settings-card">
        <h3>Jak działa prywatność?</h3>

        <div className="privacy-notice">
          <Info size={20} />

          <div>
            <strong>
              Podstawowe informacje o graczu
            </strong>

            <p>
              Nick, awatar i sześciocyfrowe ID
              pozostają dostępne dla zalogowanych
              użytkowników na potrzeby systemu
              znajomych.
            </p>
          </div>
        </div>

        <div className="privacy-notice">
          <Trophy size={20} />

          <div>
            <strong>Ranking znajomych</strong>

            <p>
              Aby inni gracze mogli zobaczyć Twoje
              statystyki w rankingu, muszą mieć
              dostęp do Twojego profilu,
              biblioteki oraz osiągnięć.
            </p>
          </div>
        </div>

        <div className="privacy-notice">
          <CalendarDays size={20} />

          <div>
            <strong>Szczegółowe osiągnięcia</strong>

            <p>
              Wyświetlenie szczegółowej listy
              osiągnięć wymaga dostępu do biblioteki,
              osiągnięć i aktywności, ponieważ
              zawiera ona daty ich zdobycia.
            </p>
          </div>
        </div>

        <div className="privacy-notice">
          <ShieldCheck size={20} />

          <div>
            <strong>Prywatne dane</strong>

            <p>
              Twój adres e-mail, prywatne notatki
              i ustawienia konta nie są udostępniane
              innym graczom.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}