import type { CSSProperties } from "react";

import {
  Check,
  Monitor,
  Palette,
  LayoutList,
  Zap,
} from "lucide-react";

import { useSettings } from "../hooks/useSettings";

import {
  THEME_OPTIONS,
  ACCENT_COLORS,
} from "../config/settingsConfig";

import type {
  AppTheme,
  AccentColor,
  UserSettings,
} from "../types/settings";

const THEME_PREVIEWS: Record<
  AppTheme,
  {
    background: string;
    sidebar: string;
    surface: string;
    text: string;
    muted: string;
    description: string;
  }
> = {
  steam: {
    background: "#1b2838",
    sidebar: "#171d25",
    surface: "#23374b",
    text: "#e5edf5",
    muted: "#9aafc3",
    description: "Klasyczny wygląd inspirowany Steam.",
  },

  oled: {
    background: "#000000",
    sidebar: "#080808",
    surface: "#141414",
    text: "#f0f0f0",
    muted: "#a0a0a0",
    description: "Głęboka czerń i minimalistyczny wygląd.",
  },

  light: {
    background: "#f0f3f7",
    sidebar: "#ffffff",
    surface: "#ffffff",
    text: "#243447",
    muted: "#526579",
    description: "Jasny i przejrzysty interfejs.",
  },

  midnight: {
    background: "#101222",
    sidebar: "#15172c",
    surface: "#23263e",
    text: "#e1e4fa",
    muted: "#a1a7c7",
    description: "Ciemny granat z fioletowymi odcieniami.",
  },
};

const ACCENT_LABELS: Record<AccentColor, string> = {
  blue: "Niebieski",
  green: "Zielony",
  purple: "Fioletowy",
  gold: "Złoty",
  red: "Czerwony",
  teal: "Turkusowy",
};

export default function AppearanceSettings() {
  const {
    settings,
    loading,
    saving,
    updateSettings,
  } = useSettings();

  const appearance = settings.appearance;

  const disabled = loading || saving;

  function update(
    patch: Partial<UserSettings["appearance"]>
  ) {
    void updateSettings(
      "appearance",
      patch
    ).catch(() => undefined);
  }

  return (
    <div className="appearance-settings">

      {/* MOTYW */}

      <section className="settings-card">
        <div className="appearance-section-heading">
          <Monitor size={21} />

          <div>
            <h3>Motyw aplikacji</h3>

            <p>
              Wybierz preferowany wygląd Completionist.
            </p>
          </div>
        </div>

        <div className="appearance-theme-grid">
          {THEME_OPTIONS.map(option => {
            const preview = THEME_PREVIEWS[option.value];

            const active =
              appearance.theme === option.value;

            const previewStyle = {
              "--preview-bg": preview.background,
              "--preview-sidebar": preview.sidebar,
              "--preview-surface": preview.surface,
              "--preview-text": preview.text,
              "--preview-muted": preview.muted,
              "--preview-accent":
                ACCENT_COLORS[appearance.accentColor],
            } as CSSProperties;

            return (
              <button
                key={option.value}
                type="button"
                disabled={disabled}
                aria-pressed={active}
                className={
                  `appearance-theme-option ${
                    active ? "active" : ""
                  }`
                }
                onClick={() =>
                  update({ theme: option.value })
                }
              >
                <div
                  className="appearance-theme-preview"
                  style={previewStyle}
                >
                  <div className="appearance-preview-sidebar">
                    <div className="appearance-preview-logo" />

                    {[1, 2, 3, 4, 5].map(item => (
                      <div
                        key={item}
                        className={
                          `appearance-preview-nav ${
                            item === 1 ? "active" : ""
                          }`
                        }
                      />
                    ))}
                  </div>

                  <div className="appearance-preview-main">
                    <strong>Dashboard</strong>

                    <div className="appearance-preview-stats">
                      {[12, 48, 85].map(value => (
                        <div key={value}>
                          <strong>{value}</strong>
                          <span />
                        </div>
                      ))}
                    </div>

                    <div className="appearance-preview-panel">
                      {[80, 45, 65].map(value => (
                        <div
                          key={value}
                          className="appearance-preview-track"
                        >
                          <div
                            style={{
                              width: `${value}%`,
                            }}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="appearance-theme-description">
                  <div>
                    <strong>{option.label}</strong>

                    <small>{preview.description}</small>
                  </div>

                  {active && (
                    <span className="appearance-selected">
                      <Check size={17} />
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* KOLOR AKCENTU */}

      <section className="settings-card">
        <div className="appearance-section-heading">
          <Palette size={21} />

          <div>
            <h3>Kolor akcentu</h3>

            <p>
              Dostosuj kolor aktywnych elementów,
              przycisków i pasków postępu.
            </p>
          </div>
        </div>

        <div className="appearance-accent-grid">
          {(
            Object.entries(ACCENT_COLORS) as [
              AccentColor,
              string
            ][]
          ).map(([key, color]) => (
            <button
              key={key}
              type="button"
              disabled={disabled}
              aria-pressed={
                appearance.accentColor === key
              }
              className={
                `appearance-accent-option ${
                  appearance.accentColor === key
                    ? "active"
                    : ""
                }`
              }
              onClick={() =>
                update({ accentColor: key })
              }
            >
              <span
                className="appearance-accent-circle"
                style={{ background: color }}
              >
                {appearance.accentColor === key && (
                  <Check size={22} />
                )}
              </span>

              <span>{ACCENT_LABELS[key]}</span>
            </button>
          ))}
        </div>

        <div className="appearance-accent-preview">
          <div className="appearance-progress-heading">
            <span>Podgląd postępu osiągnięć</span>
            <strong>75%</strong>
          </div>

          <div className="appearance-progress-track">
            <div style={{ width: "75%" }} />
          </div>

          <div className="appearance-button-preview">
            <span className="appearance-demo-primary">
              Dodaj grę
            </span>

            <span className="appearance-demo-secondary">
              Szczegóły
            </span>
          </div>
        </div>
      </section>

      {/* TRYB KOMPAKTOWY */}

      <section className="settings-card">
        <div className="appearance-toggle-row">
          <LayoutList size={23} />

          <div>
            <h3>Tryb kompaktowy</h3>

            <p>
              Zmniejsz odstępy i rozmiary elementów,
              aby wyświetlać więcej informacji.
            </p>
          </div>

          <label className="appearance-switch">
            <input
              type="checkbox"
              aria-label="Tryb kompaktowy"
              checked={appearance.compactMode}
              disabled={disabled}
              onChange={event =>
                update({
                  compactMode: event.target.checked,
                })
              }
            />

            <span />
          </label>
        </div>
      </section>

      {/* ANIMACJE */}

      <section className="settings-card">
        <div className="appearance-toggle-row">
          <Zap size={23} />

          <div>
            <h3>Animacje interfejsu</h3>

            <p>
              Włącz płynne przejścia, animacje
              i efekty wizualne.
            </p>
          </div>

          <label className="appearance-switch">
            <input
              type="checkbox"
              aria-label="Animacje interfejsu"
              checked={appearance.animations}
              disabled={disabled}
              onChange={event =>
                update({
                  animations: event.target.checked,
                })
              }
            />

            <span />
          </label>
        </div>
      </section>
    </div>
  );
}