import { createContext } from "react";

import type {
  UserSettings,
  SettingsCategory,
} from "../types/settings";

export interface SettingsContextType {
  settings: UserSettings;

  loading: boolean;
  saving: boolean;
  error: string | null;

  updateSettings: <
    K extends SettingsCategory
  >(
    category: K,
    patch: Partial<UserSettings[K]>
  ) => Promise<void>;

  resetSettings: () => Promise<void>;
  clearError: () => void;
}

export const SettingsContext =
  createContext<SettingsContextType | null>(
    null
  );