import { useContext } from "react";

import {
  SettingsContext,
} from "../context/SettingsContext";

export function useSettings() {
  const context = useContext(SettingsContext);

  if (!context) {
    throw new Error(
      "useSettings musi być używany " +
      "wewnątrz SettingsProvider."
    );
  }

  return context;
}