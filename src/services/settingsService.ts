import {
  doc,
  onSnapshot,
  setDoc,
  serverTimestamp,
} from "firebase/firestore";

import { db } from "../lib/firebase";

import {
  DEFAULT_SETTINGS,
  SETTINGS_SCHEMA_VERSION,
  createDefaultSettings,
} from "../config/settingsConfig";

import type {
  SettingsPatch,
  UserSettings,
} from "../types/settings";

function getSettingsRef(uid: string) {
  if (!db) {
    throw new Error(
      "Firebase nie jest skonfigurowany."
    );
  }

  return doc(
    db,
    "users",
    uid,
    "settings",
    "preferences"
  );
}

function isRecord(
  value: unknown
): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

const allowedValues: Record<
  string,
  readonly string[]
> = {
  "general.startPage": [
    "dashboard", "library", "tracker",
  ],
  "appearance.theme": [
    "steam", "oled", "light", "midnight",
  ],
  "appearance.accentColor": [
    "blue", "green", "purple",
    "gold", "red", "teal",
  ],
  "library.view": ["grid", "list"],
  "library.sortBy": [
    "name", "progress", "xp", "addedAt",
  ],
  "library.sortDirection": ["asc", "desc"],
  "tracker.view": ["table", "board"],
  "activity.defaultPeriod": ["rolling", "year"],
  "integrations.steamLanguage": [
    "polish", "english",
  ],
  "privacy.profile": [
    "everyone", "friends", "private",
  ],
  "privacy.library": [
    "everyone", "friends", "private",
  ],
  "privacy.achievements": [
    "everyone", "friends", "private",
  ],
  "privacy.activity": [
    "everyone", "friends", "private",
  ],
  "privacy.wishlist": [
    "everyone", "friends", "private",
  ],
};

export function normalizeSettings(
  raw: unknown
): UserSettings {
  const result = createDefaultSettings();

  if (!isRecord(raw)) {
    return result;
  }

  for (const [category, defaults] of Object.entries(
    DEFAULT_SETTINGS
  )) {
    if (!isRecord(defaults)) continue;

    const incoming = raw[category];

    if (!isRecord(incoming)) continue;

    const target = (
      result as unknown as Record<string, unknown>
    )[category];

    if (!isRecord(target)) continue;

    for (const [key, defaultValue] of Object.entries(
      defaults
    )) {
      const value = incoming[key];

      if (typeof value !== typeof defaultValue) {
        continue;
      }

      if (typeof value === "string") {
        const options =
          allowedValues[`${category}.${key}`];

        if (!options?.includes(value)) {
          continue;
        }
      }

      if (
        category === "notifications" &&
        key === "duration" &&
        ![3, 5, 8, 10].includes(value as number)
      ) {
        continue;
      }

      target[key] = value;
    }
  }

  return result;
}

export function subscribeToSettings(
  uid: string,
  onChange: (settings: UserSettings) => void,
  onError: (error: Error) => void
) {
  return onSnapshot(
    getSettingsRef(uid),

    (snapshot) => {
      onChange(
        normalizeSettings(snapshot.data())
      );
    },

    onError
  );
}

export async function saveSettings(
  uid: string,
  patch: SettingsPatch
): Promise<void> {
  await setDoc(
    getSettingsRef(uid),
    {
      ...patch,
      schemaVersion: SETTINGS_SCHEMA_VERSION,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

export async function resetUserSettings(
  uid: string
): Promise<void> {
  await setDoc(
    getSettingsRef(uid),
    {
      ...createDefaultSettings(),
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}