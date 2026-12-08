import { useLayoutEffect } from "react";

import { useSettings } from "../hooks/useSettings";

export default function AppearanceController() {
  const { settings } = useSettings();

  const {
    theme,
    accentColor,
    compactMode,
    animations,
  } = settings.appearance;

  useLayoutEffect(() => {
    const root = document.documentElement;

    root.dataset.theme = theme;
    root.dataset.accent = accentColor;
    root.dataset.compact = String(compactMode);
    root.dataset.animations = String(animations);

    return () => {
      delete root.dataset.theme;
      delete root.dataset.accent;
      delete root.dataset.compact;
      delete root.dataset.animations;
    };
  }, [
    theme,
    accentColor,
    compactMode,
    animations,
  ]);

  return null;
}