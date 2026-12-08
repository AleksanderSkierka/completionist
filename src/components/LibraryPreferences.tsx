import { useSettings } from "../hooks/useSettings";

import type {
  LibrarySettings,
} from "../types/settings";

const DISPLAY_OPTIONS = [
  {
    id: "showCompleted",
    title: "Pokazuj ukończone gry",
    description:
      "Uwzględniaj gry ze wszystkimi zdobytymi osiągnięciami.",
  },
  {
    id: "showXP",
    title: "Pokazuj punkty XP",
    description:
      "Wyświetlaj punkty doświadczenia na kafelkach i liście gier.",
  },
] as const;

export default function LibraryPreferences() {
  const {
    settings,
    loading,
    saving,
    updateSettings,
  } = useSettings();

  const library = settings.library;
  const disabled = loading || saving;

  function update(patch: Partial<LibrarySettings>) {
    void updateSettings("library", patch)
      .catch(() => {});
  }

  return (
    <>
      <div className="settings-card">
        <h3>Domyślne sortowanie</h3>

        <p>
          Dostosuj kolejność wyświetlania
          gier w bibliotece.
        </p>

        <div className="privacy-sections">
          <div className="privacy-row">
            <div className="privacy-row-info">
              <label htmlFor="library-sort-by">
                Sortuj według
              </label>
            </div>

            <select
              id="library-sort-by"
              className="privacy-select"
              value={library.sortBy}
              disabled={disabled}
              onChange={event =>
                update({
                  sortBy:
                    event.target.value as
                      LibrarySettings["sortBy"],
                })
              }
            >
              <option value="name">
                Nazwa gry
              </option>

              <option value="progress">
                Postęp
              </option>

              <option value="xp">
                Punkty XP
              </option>

              <option value="addedAt">
                Data dodania
              </option>
            </select>
          </div>

          <div className="privacy-row">
            <div className="privacy-row-info">
              <label htmlFor="library-sort-direction">
                Kierunek sortowania
              </label>
            </div>

            <select
              id="library-sort-direction"
              className="privacy-select"
              value={library.sortDirection}
              disabled={disabled}
              onChange={event =>
                update({
                  sortDirection:
                    event.target.value === "desc"
                      ? "desc"
                      : "asc",
                })
              }
            >
              <option value="asc">
                Rosnąco
              </option>

              <option value="desc">
                Malejąco
              </option>
            </select>
          </div>
        </div>
      </div>

      <div className="settings-card">
        <h3>Wyświetlanie gier</h3>

        <div className="privacy-sections">
          {DISPLAY_OPTIONS.map(option => (
            <div
              className="privacy-row"
              key={option.id}
            >
              <div className="privacy-row-info">
                <label>{option.title}</label>

                <p>{option.description}</p>
              </div>

              <button
                type="button"
                role="switch"
                aria-label={option.title}
                aria-checked={library[option.id]}
                disabled={disabled}
                className={
                  "privacy-switch" +
                  (
                    library[option.id]
                      ? " enabled"
                      : ""
                  )
                }
                onClick={() =>
                  update({
                    [option.id]: !library[option.id],
                  })
                }
              >
                <span />
              </button>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}