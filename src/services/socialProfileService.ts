import {
  collection,
  doc,
  getDocFromServer,
  getDocsFromServer,
} from "firebase/firestore";

import { db } from "../lib/firebase";

import type {
  UserProfile,
  ProfileImages,
} from "../types/profile";

import type {
  FriendIdentity,
} from "../types/friends";

import type {
  SocialStatistics,
  SocialGame,
  SocialGameProgress,
  SocialAchievement,
  SocialActivityDay,
} from "../types/social";

export type SocialReadResult<T> =
  | { status: "available"; data: T }
  | { status: "private" }
  | { status: "missing" }
  | { status: "error"; message: string };

function getDatabase() {
  if (!db) {
    throw new Error(
      "Firebase nie został zainicjalizowany."
    );
  }

  return db;
}

async function readSection<T>(
  reader: () => Promise<T | null>
): Promise<SocialReadResult<T>> {
  try {
    const data = await reader();

    return data === null
      ? { status: "missing" }
      : { status: "available", data };
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "permission-denied"
    ) {
      return { status: "private" };
    }

    console.error("Social profile read error:", error);

    return {
      status: "error",
      message: "Nie udało się pobrać danych.",
    };
  }
}

function readDocument<T>(path: string) {
  return readSection<T>(async () => {
    const snapshot = await getDocFromServer(
      doc(getDatabase(), path)
    );

    return snapshot.exists()
      ? snapshot.data() as T
      : null;
  });
}

function readCollection<T>(
  path: string,
  mapper: (
    id: string,
    data: Record<string, unknown>
  ) => T
) {
  return readSection<T[]>(async () => {
    const snapshot = await getDocsFromServer(
      collection(getDatabase(), path)
    );

    return snapshot.docs.map(item =>
      mapper(item.id, item.data())
    );
  });
}

export function readFriendIdentity(userId: string) {
  return readDocument<FriendIdentity>(
    `friendIdentities/${userId}`
  );
}

export function readSocialProfile(userId: string) {
  return readDocument<UserProfile>(
    `publicProfiles/${userId}`
  );
}

export function readSocialImages(userId: string) {
  return readDocument<ProfileImages>(
    `profileImages/${userId}`
  );
}

export function readSocialStatistics(userId: string) {
  return readDocument<SocialStatistics>(
    `socialStatistics/${userId}`
  );
}

export function readSocialLibrary(userId: string) {
  return readCollection<SocialGame>(
    `socialLibraries/${userId}/games`,
    (id, data) => ({
      ...data,
      id,
    }) as SocialGame
  );
}

export function readSocialWishlist(userId: string) {
  return readCollection<SocialGame>(
    `socialWishlists/${userId}/games`,
    (id, data) => ({
      ...data,
      id,
    }) as SocialGame
  );
}

export function readSocialProgress(userId: string) {
  return readCollection<
    SocialGameProgress & { gameId: string }
  >(
    `socialAchievements/${userId}/games`,
    (id, data) => ({
      ...data,
      gameId: id,
    }) as SocialGameProgress & { gameId: string }
  );
}

export function readSocialAchievements(
  userId: string,
  gameId: string
) {
  return readCollection<SocialAchievement>(
    `socialAchievements/${userId}/games/${gameId}/achievements`,
    (id, data) => ({
      ...data,
      id,
    }) as SocialAchievement
  );
}

export function readSocialActivity(userId: string) {
  return readCollection<SocialActivityDay>(
    `socialActivity/${userId}/days`,
    (id, data) => ({
      ...data,
      date: id,
    }) as SocialActivityDay
  );
}
