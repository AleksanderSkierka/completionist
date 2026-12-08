import { useSettings } from "../hooks/useSettings";

import type {
  AchievementSettings,
  NotificationSettings,
} from "../types/settings";

const ACHIEVEMENT_OPTIONS: {
  id: keyof AchievementSettings;
  title: string;
  description: string;
}[] = [
  {
    id: "spoilerProtection",
    title: "Ochrona przed spoilerami",
    description:
      "Ukrywaj szczegóły niezdobytych ukrytych osiągnięć.",
  },
  {
    id: "showHidden",
    title: "Pokazuj ukryte osiągnięcia",
    description:
      "Uwzględniaj ukryte osiągnięcia na listach.",
  },
  {
    id: "showCompleted",
    title: "Pokazuj ukończone osiągnięcia",
    description:
      "Wyświetlaj również zdobyte osiągnięcia.",
  },
  {
    id: "showRarity",
    title: "Pokazuj rzadkość Steam",
    description:
      "Wyświetlaj globalny procent zdobycia osiągnięcia.",
  },
  {
    id: "showXP",
    title: "Pokazuj wartość XP",
    description:
      "Wyświetlaj punkty doświadczenia na kartach osiągnięć.",
  },
  {
    id: "confirmUncomplete",
    title: "Potwierdzaj cofnięcie osiągnięcia",
    description:
      "Pytaj przed oznaczeniem osiągnięcia jako niezdobytego.",
  },
];

const NOTIFICATION_OPTIONS: {
  id: Exclude<keyof NotificationSettings, "duration">;
  title: string;
  description: string;
}[] = [
  {
    id: "enabled",
    title: "Włącz powiadomienia",
    description:
      "Wyświetlaj powiadomienia systemu gamifikacji.",
  },
  {
    id: "xp",
    title: "Zdobycie XP",
    description:
      "Informuj o zdobytych punktach doświadczenia.",
  },
  {
    id: "level",
    title: "Nowy poziom",
    description:
      "Informuj o awansie na kolejny poziom.",
  },
  {
    id: "rank",
    title: "Nowa ranga",
    description:
      "Informuj o zdobyciu wyższej rangi.",
  },
  {
    id: "badges",
    title: "Nowa odznaka",
    description:
      "Informuj o odblokowaniu odznaki.",
  },
];

interface ToggleProps {
  title: string;
  description: string;
  checked: boolean;
  disabled: boolean;
  onChange: (value: boolean) => void;
}

function SettingToggle({
  title,
  description,
  checked,
  disabled,
  onChange,
}: ToggleProps) {
  return (
    <div className="privacy-row">
      <div className="privacy-row-info">
        <label>{title}</label>
        <p>{description}</p>
      </div>

      <button
        type="button"
        role="switch"
        aria-label={title}
        aria-checked={checked}
        disabled={disabled}
        className={
          "privacy-switch" +
          (checked ? " enabled" : "")
        }
        onClick={() => onChange(!checked)}
      >
        <span />
      </button>
    </div>
  );
}

export default function ProgressSettings({
  section,
}: {
  section: "achievements" | "notifications";
}) {
  const {
    settings,
    loading,
    saving,
    updateSettings,
  } = useSettings();

  const disabled = loading || saving;

  if (section === "achievements") {
    return (
      <div className="settings-card">
        <h3>Wyświetlanie osiągnięć</h3>

        <p>
          Dostosuj sposób prezentowania
          osiągnięć w aplikacji.
        </p>

        <div className="privacy-sections">
          {ACHIEVEMENT_OPTIONS.map(option => (
            <SettingToggle
              key={option.id}
              title={option.title}
              description={option.description}
              checked={
                settings.achievements[option.id]
              }
              disabled={disabled}
              onChange={value => {
                void updateSettings(
                  "achievements",
                  { [option.id]: value }
                ).catch(() => {});
              }}
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="settings-card">
      <h3>Powiadomienia gamifikacji</h3>

      <p>
        Wybierz zdarzenia, o których
        Completionist ma Cię informować.
      </p>

      <div className="privacy-sections">
        {NOTIFICATION_OPTIONS.map(option => (
          <SettingToggle
            key={option.id}
            title={option.title}
            description={option.description}
            checked={
              settings.notifications[option.id]
            }
            disabled={
              disabled ||
              (
                option.id !== "enabled" &&
                !settings.notifications.enabled
              )
            }
            onChange={value => {
              void updateSettings(
                "notifications",
                { [option.id]: value }
              ).catch(() => {});
            }}
          />
        ))}
      </div>

      <div className="privacy-row">
        <div className="privacy-row-info">
          <label htmlFor="notification-duration">
            Czas wyświetlania
          </label>

          <p>
            Czas automatycznego zamknięcia
            powiadomienia.
          </p>
        </div>

        <select
          id="notification-duration"
          className="privacy-select"
          value={settings.notifications.duration}
          disabled={
            disabled ||
            !settings.notifications.enabled
          }
          onChange={event => {
            void updateSettings(
              "notifications",
              {
                duration: Number(event.target.value),
              }
            ).catch(() => {});
          }}
        >
          <option value={3}>3 sekundy</option>
          <option value={5}>5 sekund</option>
          <option value={7}>7 sekund</option>
          <option value={10}>10 sekund</option>
        </select>
      </div>
    </div>
  );
}