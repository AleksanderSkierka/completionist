import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import type { ReactNode } from "react";

import { useAuth } from "./AuthContext";

import {
  SettingsContext,
} from "./SettingsContext";

import {
  createDefaultSettings,
} from "../config/settingsConfig";

import {
  normalizeSettings,
  subscribeToSettings,
  saveSettings,
  resetUserSettings,
  synchronizeCommunityNotificationPreferences,
} from "../services/settingsService";

import type {
  UserSettings,
  SettingsCategory,
  SettingsPatch,
} from "../types/settings";

interface SettingsProviderProps {
  children: ReactNode;
}

interface SettingsSessionProps {
  uid: string;
  children: ReactNode;
}

function getCacheKey(uid: string) {
  return `completionist:settings:${uid}`;
}

function readCachedSettings(
  uid: string
): UserSettings {
  try {
    const cached = localStorage.getItem(
      getCacheKey(uid)
    );

    if (cached) {
      return normalizeSettings(
        JSON.parse(cached)
      );
    }
  } catch {
    // Brak dostępu do pamięci lokalnej
    // nie blokuje działania aplikacji.
  }

  return createDefaultSettings();
}

function cacheSettings(
  uid: string,
  settings: UserSettings
) {
  try {
    localStorage.setItem(
      getCacheKey(uid),
      JSON.stringify(settings)
    );
  } catch {
    // Pamięć lokalna jest opcjonalna.
  }
}

function SettingsSession({
  uid,
  children,
}: SettingsSessionProps) {
  const [settings, setSettings] =
    useState<UserSettings>(
      () => readCachedSettings(uid)
    );

  const [loading, setLoading] =
    useState(true);

  const [pendingWrites, setPendingWrites] =
    useState(0);

  const [error, setError] =
    useState<string | null>(null);

  useEffect(() => {
    void synchronizeCommunityNotificationPreferences(
      uid
    ).catch((migrationError) => {
      console.error(
        "Community preferences synchronization error:",
        migrationError
      );
    });
  }, [uid]);

  useEffect(() => {
    return subscribeToSettings(
      uid,

      (nextSettings) => {
        setSettings(nextSettings);
        cacheSettings(uid, nextSettings);
        setLoading(false);
      },

      (subscriptionError) => {
        console.error(
          "Settings subscription error:",
          subscriptionError
        );

        setError(
          "Nie udało się pobrać ustawień."
        );

        setLoading(false);
      }
    );
  }, [uid]);

  const updateSettings = useCallback(
    async <K extends SettingsCategory,>(
      category: K,
      patch: Partial<UserSettings[K]>
    ) => {
      setPendingWrites(
        (previous) => previous + 1
      );

      setError(null);

      try {
        await saveSettings(uid, {
          [category]: patch,
        } as SettingsPatch);
      } catch (saveError) {
        console.error(
          "Settings save error:",
          saveError
        );

        setError(
          "Nie udało się zapisać ustawień."
        );

        throw saveError;
      } finally {
        setPendingWrites(
          (previous) => Math.max(
            0,
            previous - 1
          )
        );
      }
    },
    [uid]
  );

  const resetSettings = useCallback(
    async () => {
      setPendingWrites(
        (previous) => previous + 1
      );

      setError(null);

      try {
        await resetUserSettings(uid);
      } catch (resetError) {
        console.error(
          "Settings reset error:",
          resetError
        );

        setError(
          "Nie udało się przywrócić ustawień."
        );

        throw resetError;
      } finally {
        setPendingWrites(
          (previous) => Math.max(
            0,
            previous - 1
          )
        );
      }
    },
    [uid]
  );

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const value = useMemo(
    () => ({
      settings,
      loading,
      saving: pendingWrites > 0,
      error,
      updateSettings,
      resetSettings,
      clearError,
    }),
    [
      settings,
      loading,
      pendingWrites,
      error,
      updateSettings,
      resetSettings,
      clearError,
    ]
  );

  return (
    <SettingsContext.Provider value={value}>
      {children}
    </SettingsContext.Provider>
  );
}

export function SettingsProvider({
  children,
}: SettingsProviderProps) {
  const { user } = useAuth();

  if (!user) {
    return null;
  }

  return (
    <SettingsSession
      key={user.uid}
      uid={user.uid}
    >
      {children}
    </SettingsSession>
  );
}