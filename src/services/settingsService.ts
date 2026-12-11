import {
  doc,
  onSnapshot,
  setDoc,
  runTransaction,
  writeBatch,
  serverTimestamp,
} from "firebase/firestore";

import { db } from "../lib/firebase";

import {
  getCommunityNotificationPreferencesRef,
} from "./communityNotificationPreferencesService";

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

      if (category === "tracker" && key === "columns") {
        if (isRecord(value)) {
          target[key] = Object.fromEntries(
            Object.entries(DEFAULT_SETTINGS.tracker.columns)
              .map(([column, fallback]) => [
                column,
                typeof value[column] === "boolean"
                  ? value[column]
                  : fallback,
              ])
          );
        }
        continue;
      }

      if (category === "tracker" && key === "savedFilters") {
        if (Array.isArray(value)) {
          target[key] = value.filter(item =>
            isRecord(item) &&
            typeof item.id === "string" &&
            typeof item.name === "string" &&
            item.name.trim().length > 0 &&
            item.name.length <= 60 &&
            typeof item.search === "string" &&
            item.search.length <= 200 &&
            ["all", "wishlist", "backlog", "playing",
             "paused", "finished"].includes(item.status as string) &&
            ["all", "low", "medium", "high"]
              .includes(item.priority as string)
          ).slice(0, 20).map(item => ({
            id: item.id,
            name: item.name,
            search: item.search,
            status: item.status,
            priority: item.priority,
          }));
        }
        continue;
      }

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
  if (patch.communityNotifications) {
    if (!db) {
      throw new Error(
        "Firebase nie jest skonfigurowany."
      );
    }

    const database = db;
    const settingsRef = getSettingsRef(uid);

    const preferencesRef =
      getCommunityNotificationPreferencesRef(
        database,
        uid
      );

    await runTransaction(
      database,
      async transaction => {
        const snapshot =
          await transaction.get(settingsRef);

        const current =
          normalizeSettings(snapshot.data());

        const preferences =
          normalizeSettings({
            communityNotifications: {
              ...current.communityNotifications,
              ...patch.communityNotifications,
            },
          }).communityNotifications;

        transaction.set(
          settingsRef,
          {
            ...patch,
            communityNotifications: preferences,
            schemaVersion: SETTINGS_SCHEMA_VERSION,
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );

        transaction.set(
          preferencesRef,
          preferences
        );
      }
    );

    return;
  }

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
  if (!db) {
    throw new Error(
      "Firebase nie jest skonfigurowany."
    );
  }

  const defaults = createDefaultSettings();
  const batch = writeBatch(db);

  batch.set(
    getSettingsRef(uid),
    {
      ...defaults,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );

  batch.set(
    getCommunityNotificationPreferencesRef(
      db,
      uid
    ),
    defaults.communityNotifications
  );

  await batch.commit();
}

export async function synchronizeCommunityNotificationPreferences(
  uid: string
): Promise<void> {
  if (!db) {
    return;
  }

  const database = db;
  const settingsRef = getSettingsRef(uid);

  const preferencesRef =
    getCommunityNotificationPreferencesRef(
      database,
      uid
    );

  await runTransaction(
    database,
    async transaction => {
      const settingsSnapshot =
        await transaction.get(settingsRef);

      const raw = settingsSnapshot.data();

      if (!raw?.communityNotifications) {
        return;
      }

      const preferences =
        normalizeSettings(raw)
          .communityNotifications;

      const preferencesSnapshot =
        await transaction.get(preferencesRef);

      const existing =
        preferencesSnapshot.data();

      const entries =
        Object.entries(preferences);

      const alreadySynchronized =
        preferencesSnapshot.exists() &&
        Object.keys(existing ?? {}).length ===
          entries.length &&
        entries.every(
          ([key, value]) =>
            existing?.[key] === value
        );

      const privatePreferences =
        raw.communityNotifications;

      const privateSettingsValid =
        typeof privatePreferences === "object" &&
        privatePreferences !== null &&
        Object.keys(privatePreferences).length ===
          entries.length &&
        entries.every(
          ([key, value]) =>
            privatePreferences[key] === value
        );

      if (
        alreadySynchronized &&
        privateSettingsValid
      ) {
        return;
      }

      transaction.set(
        settingsRef,
        {
          communityNotifications: preferences,
          updatedAt: serverTimestamp(),
        },
        { mergeFields: [
          "communityNotifications",
          "updatedAt",
        ] }
      );

      transaction.set(
        preferencesRef,
        preferences
      );
    }
  );
}
