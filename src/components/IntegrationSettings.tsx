import { useSettings } from "../hooks/useSettings";

export default function IntegrationSettings() {
  const {
    settings,
    loading,
    saving,
    updateSettings,
  } = useSettings();

  const disabled = loading || saving;

  return (
    <div className="settings-card">
      <h3>Integracja Steam</h3>

      <p>
        Skonfiguruj domyślne preferencje
        importowania osiągnięć ze Steam.
      </p>

      <div className="privacy-sections">
        <div className="privacy-row">
          <div className="privacy-row-info">
            <label htmlFor="steam-default-language">
              Język osiągnięć
            </label>

            <p>
              Domyślny język nazw i opisów
              importowanych osiągnięć.
            </p>
          </div>

          <select
            id="steam-default-language"
            className="privacy-select"
            value={settings.integrations.steamLanguage}
            disabled={disabled}
            onChange={event => {
              void updateSettings("integrations", {
                steamLanguage:
                  event.target.value === "english"
                    ? "english"
                    : "polish",
              }).catch(() => {});
            }}
          >
            <option value="polish">Polski</option>
            <option value="english">Angielski</option>
          </select>
        </div>

        <div className="privacy-row">
          <div className="privacy-row-info">
            <label>
              Synchronizuj postęp Steam
            </label>

            <p>
              Domyślnie uwzględniaj zdobyte
              osiągnięcia podczas importowania
              danych z konta Steam.
            </p>
          </div>

          <button
            type="button"
            role="switch"
            aria-label="Synchronizuj postęp Steam"
            aria-checked={
              settings.integrations.steamSyncProgress
            }
            disabled={disabled}
            className={
              "privacy-switch" +
              (
                settings.integrations.steamSyncProgress
                  ? " enabled"
                  : ""
              )
            }
            onClick={() => {
              void updateSettings("integrations", {
                steamSyncProgress:
                  !settings.integrations.steamSyncProgress,
              }).catch(() => {});
            }}
          >
            <span />
          </button>
        </div>
      </div>

      <div className="privacy-notice">
        <div>
          <strong>Informacje o integracji</strong>

          <p>
            Synchronizacja postępu wymaga
            poprawnego Steam ID oraz dostępu
            do danych gracza.
            W przypadku gier z innych platform
            importowane są wyłącznie informacje
            o osiągnięciach.
          </p>
        </div>
      </div>
    </div>
  );
}