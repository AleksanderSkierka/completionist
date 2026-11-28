import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  runTransaction,
} from "firebase/firestore";

import { db } from "../lib/firebase";

import type {
  Achievement,
  Game,
} from "../types";

import type {
  SteamAchievement,
  SteamAchievementFields,
  SteamGameData,
  SteamGameSettings,
  SteamProfileSettings,
  SteamSyncOptions,
  SteamSyncPreview,
  SteamSyncResult,
} from "../types/steam";

import {
  normalizeAchievementName,
} from "../utils/achievementPackUtils";

type SyncedAchievement =
  Achievement & SteamAchievementFields;

const MAX_SYNC_ACHIEVEMENTS = 400;

function requireDatabase() {
  if (!db) {
    throw new Error(
      "Firestore nie jest skonfigurowany."
    );
  }

  return db;
}

/* USTAWIENIA PROFILU */

export async function getSteamProfileSettings(
  userId: string
): Promise<SteamProfileSettings> {
  const database = requireDatabase();

  const reference = doc(
    database,
    "users",
    userId,
    "settings",
    "steam"
  );

  const snapshot = await getDoc(reference);

  if (!snapshot.exists()) {
    return {
      steamId: "",
      language: "polish",
    };
  }

  const data = snapshot.data();

  return {
    steamId:
      typeof data.steamId === "string"
        ? data.steamId
        : "",

    language:
      data.language === "english"
        ? "english"
        : "polish",
  };
}

export async function saveSteamProfileSettings(
  userId: string,
  settings: SteamProfileSettings
): Promise<void> {
  const database = requireDatabase();

  if (
    settings.steamId &&
    !/^\d{17}$/.test(settings.steamId)
  ) {
    throw new Error(
      "Nieprawidłowy Steam ID64."
    );
  }

  await setDoc(
    doc(
      database,
      "users",
      userId,
      "settings",
      "steam"
    ),

    {
      steamId: settings.steamId,
      language: settings.language,
      updatedAt: new Date().toISOString(),
    },

    {
      merge: true,
    }
  );
}

/* USTAWIENIA GRY */

export async function getSteamGameSettings(
  userId: string,
  gameId: string
): Promise<SteamGameSettings> {
  const database = requireDatabase();

  const snapshot = await getDoc(
    doc(
      database,
      "users",
      userId,
      "games",
      gameId
    )
  );

  const data = snapshot.data();

  return {
    appId:
      String(data?.steamAppId ?? ""),

    lastSyncAt:
      typeof data?.steamLastSyncAt === "string"
        ? data.steamLastSyncAt
        : undefined,
  };
}

/* DOPASOWYWANIE OSIĄGNIĘĆ */

function findExistingAchievement(
  incoming: SteamAchievement,
  appId: string,
  existing: SyncedAchievement[]
): SyncedAchievement | undefined {
  const exactMatches = existing.filter(
    (item) =>
      item.steamApiName === incoming.apiName &&
      item.steamAppId === appId
  );

  if (exactMatches.length > 1) {
    throw new Error(
      `Powtarzający się identyfikator Steam: ${incoming.apiName}.`
    );
  }

  if (exactMatches.length === 1) {
    return exactMatches[0];
  }

  const names = new Set(
    [
      incoming.name,
      incoming.englishName,
    ].map(normalizeAchievementName)
  );

  const nameMatches = existing.filter(
    (item) =>
      !item.steamApiName &&
      names.has(
        normalizeAchievementName(item.name)
      )
  );

  if (nameMatches.length > 1) {
    throw new Error(
      `Istnieje kilka osiągnięć pasujących do "${incoming.name}". Usuń duplikaty przed synchronizacją.`
    );
  }

  return nameMatches[0];
}

/* PODGLĄD */

export function getSteamSyncPreview(
  data: SteamGameData,
  game: Game
): SteamSyncPreview {
  const existing =
    game.achievements as SyncedAchievement[];

  let newAchievements = 0;
  let existingAchievements = 0;
  let newlyUnlocked = 0;

  const usedIds = new Set<string>();

  for (const achievement of data.achievements) {
    const previous =
      findExistingAchievement(
        achievement,
        data.appId,
        existing
      );

    if (previous) {
      if (usedIds.has(previous.id)) {
        throw new Error(
          "Kilka osiągnięć Steam pasuje do tego samego dokumentu."
        );
      }

      usedIds.add(previous.id);

      existingAchievements++;
    } else {
      newAchievements++;
    }

    if (
      achievement.completed === true &&
      !previous?.completed
    ) {
      newlyUnlocked++;
    }
  }

  return {
    total: data.achievements.length,
    newAchievements,
    existingAchievements,
    newlyUnlocked,

    unlockedOnSteam:
      data.achievements.filter(
        (item) => item.completed === true
      ).length,
  };
}

/* IDENTYFIKATORY DOKUMENTÓW */

async function getSteamDocumentId(
  appId: string,
  apiName: string
): Promise<string> {
  const buffer = await crypto.subtle.digest(
    "SHA-256",

    new TextEncoder().encode(
      `${appId}:${apiName}`
    )
  );

  const hash = Array.from(
    new Uint8Array(buffer)
  )
    .map((byte) =>
      byte.toString(16).padStart(2, "0")
    )
    .join("");

  return `steam_${hash}`;
}

/* DATA ZDOBYCIA */

function getUnlockDate(
  unlockTime: number | null
): string | undefined {
  if (
    unlockTime === null ||
    !Number.isSafeInteger(unlockTime) ||
    unlockTime <= 0 ||
    unlockTime > 253402300799
  ) {
    return undefined;
  }

  return new Date(
    unlockTime * 1000
  ).toISOString();
}

/* SYNCHRONIZACJA */

export async function syncSteamAchievements(
  userId: string,
  gameId: string,
  data: SteamGameData,
  options: SteamSyncOptions
): Promise<SteamSyncResult> {
  const database = requireDatabase();

  if (
    data.achievements.length === 0
  ) {
    throw new Error(
      "Brak osiągnięć do synchronizacji."
    );
  }

  if (
    data.achievements.length >
    MAX_SYNC_ACHIEVEMENTS
  ) {
    throw new Error(
      `Jednorazowa synchronizacja obsługuje maksymalnie ${MAX_SYNC_ACHIEVEMENTS} osiągnięć.`
    );
  }

  if (
    options.syncProgress &&
    !data.progressIncluded
  ) {
    throw new Error(
      "Podgląd nie zawiera postępu Steam."
    );
  }

  const gameRef = doc(
    database,
    "users",
    userId,
    "games",
    gameId
  );

  const achievementsRef = collection(
    gameRef,
    "achievements"
  );

  const existingSnapshot =
    await getDocs(achievementsRef);

  const existing =
    existingSnapshot.docs.map(
      (snapshot) => ({
        ...snapshot.data(),
        id: snapshot.id,
      })
    ) as SyncedAchievement[];

  const usedIds = new Set<string>();
  const usedApiNames = new Set<string>();

  const plans = await Promise.all(
    data.achievements.map(
      async (achievement) => {
        if (
          usedApiNames.has(
            achievement.apiName
          )
        ) {
          throw new Error(
            "Steam zwrócił powtarzające się identyfikatory."
          );
        }

        usedApiNames.add(
          achievement.apiName
        );

        const previous =
          findExistingAchievement(
            achievement,
            data.appId,
            existing
          );

        const id =
          previous?.id ??
          await getSteamDocumentId(
            data.appId,
            achievement.apiName
          );

        if (usedIds.has(id)) {
          throw new Error(
            "Wykryto niejednoznaczne dopasowanie osiągnięć."
          );
        }

        usedIds.add(id);

        return {
          achievement,
          reference: doc(
            achievementsRef,
            id
          ),
        };
      }
    )
  );

  return runTransaction(
    database,

    async (transaction) => {
      const gameSnapshot =
        await transaction.get(gameRef);

      if (!gameSnapshot.exists()) {
        throw new Error(
          "Nie znaleziono gry."
        );
      }

      const savedAppId = String(
        gameSnapshot.data()?.steamAppId ?? ""
      );

      if (
        savedAppId &&
        savedAppId !== data.appId
      ) {
        throw new Error(
          "Gra jest już powiązana z innym Steam App ID."
        );
      }

      const snapshots = await Promise.all(
        plans.map((plan) =>
          transaction.get(plan.reference)
        )
      );

      const result: SteamSyncResult = {
        created: 0,
        updated: 0,
        completed: 0,
        total: plans.length,
      };

      const now = new Date().toISOString();

      for (
        let index = 0;
        index < plans.length;
        index++
      ) {
        const plan = plans[index];
        const snapshot = snapshots[index];

        const incoming =
          plan.achievement;

        const previous = snapshot.exists()
          ? ({
              ...snapshot.data(),
              id: snapshot.id,
            } as SyncedAchievement)
          : undefined;

        if (previous?.steamApiName) {
          if (
            previous.steamApiName !==
              incoming.apiName ||
            previous.steamAppId !==
              data.appId
          ) {
            throw new Error(
              "Powiązanie osiągnięcia zmieniło się. Ponów synchronizację."
            );
          }
        } else if (previous) {
          const names = [
            incoming.name,
            incoming.englishName,
          ].map(normalizeAchievementName);

          if (
            !names.includes(
              normalizeAchievementName(
                previous.name
              )
            )
          ) {
            throw new Error(
              "Nazwa osiągnięcia zmieniła się. Ponów synchronizację."
            );
          }
        }

        const completedFromSteam =
          options.syncProgress &&
          incoming.completed === true;

        const completed =
          previous?.completed === true ||
          completedFromSteam;

        const steamFields:
          SteamAchievementFields = {
            steamApiName:
              incoming.apiName,

            steamAppId:
              data.appId,

            steamName:
              incoming.name,

            steamEnglishName:
              incoming.englishName,

            steamDescription:
              incoming.description,

            steamIconUrl:
              incoming.iconUrl,

            steamLockedIconUrl:
              incoming.lockedIconUrl,

            steamLastSyncAt:
              now,
          };

        if (
          incoming.globalPercent !== null
        ) {
          steamFields.steamGlobalPercent =
            incoming.globalPercent;
        }

        if (
          options.syncProgress &&
          incoming.completed !== null
        ) {
          steamFields.steamCompleted =
            incoming.completed;

          steamFields.steamUnlockTime =
            incoming.unlockTime;
        }

        const completedAt =
          completed
            ? (
                previous?.completedAt ||
                (
                  completedFromSteam
                    ? getUnlockDate(
                        incoming.unlockTime
                      )
                    : undefined
                ) ||
                now
              )
            : undefined;

        if (previous) {
          // Aktualizujemy tylko pola Steam.
          // Własne dane pozostają bez zmian.

          const updates = {
            ...steamFields,

            completed,

            iconUrl:
              incoming.iconUrl ||
              previous.iconUrl ||
              "",

            hidden:
              previous.hidden === true ||
              incoming.hidden,

            ...(
              !previous.description &&
              incoming.description
                ? {
                    description:
                      incoming.description,
                  }
                : {}
            ),

            ...(
              completedAt
                ? { completedAt }
                : {}
            ),
          };

          transaction.set(
            plan.reference,
            updates,
            { merge: true }
          );

          result.updated++;
        } else {
          const achievement = {
            name:
              incoming.name,

            description:
              incoming.description,

            guide: "",
            notes: "",
            category: "other",

            completed,

            hidden:
              incoming.hidden,

            missable: false,
            online: false,

            dlc: "",

            iconUrl:
              incoming.iconUrl,

            subtasks: [],
            links: [],

            ...steamFields,

            ...(
              completedAt
                ? { completedAt }
                : {}
            ),
          };

          transaction.set(
            plan.reference,
            achievement
          );

          result.created++;
        }

        if (completed) {
          result.completed++;
        }
      }

      transaction.set(
        gameRef,

        {
          steamAppId: data.appId,
          steamLastSyncAt: now,
        },

        {
          merge: true,
        }
      );

      return result;
    }
  );
}