import {
  LayoutDashboard,
  Library,
  Kanban,
  CheckCircle2,
  Circle,
} from "lucide-react";

import { useSettings } from "../hooks/useSettings";

const START_PAGES = [
  {
    id: "dashboard",
    title: "Dashboard",
    description:
      "Podsumowanie postępów i aktywności.",
    icon: LayoutDashboard,
  },
  {
    id: "library",
    title: "Biblioteka",
    description:
      "Twoja kolekcja gier i osiągnięć.",
    icon: Library,
  },
  {
    id: "tracker",
    title: "Game Tracker",
    description:
      "Zarządzanie grami i priorytetami.",
    icon: Kanban,
  },
] as const;

export default function GeneralSettings() {
  const {
    settings,
    loading,
    saving,
    updateSettings,
  } = useSettings();

  return (
    <div className="settings-card">
      <h3>Strona startowa</h3>

      <p>
        Wybierz stronę otwieraną po
        uruchomieniu Completionist.
      </p>

      <div
        className="settings-start-pages"
        role="group"
        aria-label="Strona startowa"
      >
        {START_PAGES.map(page => {
          const Icon = page.icon;

          const selected =
            settings.general.startPage === page.id;

          return (
            <button
              key={page.id}
              type="button"
              disabled={loading || saving}
              aria-pressed={selected}
              className={[
                "settings-start-page",
                selected ? "active" : "",
              ].filter(Boolean).join(" ")}
              onClick={() => {
                void updateSettings("general", {
                  startPage: page.id,
                }).catch(() => {});
              }}
            >
              <div className="settings-start-icon">
                <Icon size={25} />
              </div>

              <div className="settings-start-info">
                <strong>{page.title}</strong>
                <span>{page.description}</span>
              </div>

              {selected
                ? <CheckCircle2 size={21} />
                : <Circle size={21} />}
            </button>
          );
        })}
      </div>
    </div>
  );
}