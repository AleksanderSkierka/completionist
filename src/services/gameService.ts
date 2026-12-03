
import {
  deleteAllGameMaps,
} from "./mapService";

import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  deleteField,
  onSnapshot,
  orderBy,
  query,
  getDocs,
  writeBatch,
  limit,
  runTransaction,
} from "firebase/firestore";

import type { Unsubscribe } from "firebase/firestore";

import { db } from "../lib/firebase";

import type {
  Game,
  GameInput,
  GameDocument,
  Achievement,
} from "../types";

function requireDb() {
  if (!db) {
    throw new Error(
      "Baza Firestore nie jest skonfigurowana."
    );
  }

  return db;
}

function gamesCollection(userId: string) {
  return collection(
    requireDb(),
    "users",
    userId,
    "games"
  );
}

function gameDocument(
  userId: string,
  gameId: string
) {
  return doc(
    requireDb(),
    "users",
    userId,
    "games",
    gameId
  );
}

function achievementsCollection(
  userId: string,
  gameId: string
) {
  return collection(
    requireDb(),
    "users",
    userId,
    "games",
    gameId,
    "achievements"
  );
}

/* DODAWANIE GRY */

export async function createGame(
  userId: string,
  input: GameInput
): Promise<string> {
  const now = new Date().toISOString();

  const data: GameDocument = {
    title: input.title.trim(),
    platform: input.platform,
    coverUrl: input.coverUrl.trim(),
    description: input.description.trim(),
    addedAt: now,
    updatedAt: now,
  };

  if (
    input.platform === "Steam" &&
    input.steamAppId !== undefined
  ) {
    data.steamAppId = input.steamAppId;
  }

  const reference = await addDoc(
    gamesCollection(userId),
    data
  );

  return reference.id;
}

/* EDYCJA GRY */

export async function updateGame(
  userId: string,
  gameId: string,
  input: GameInput
): Promise<void> {
  await updateDoc(
    gameDocument(userId, gameId),
    {
      title: input.title.trim(),
      platform: input.platform,
      coverUrl: input.coverUrl.trim(),
      description: input.description.trim(),
      updatedAt: new Date().toISOString(),

      steamAppId:
        input.platform === "Steam" &&
        input.steamAppId !== undefined
          ? input.steamAppId
          : deleteField(),
    }
  );
}

/* USUWANIE GRY */

/* USUWANIE GRY */

export async function deleteGame(
  userId: string,
  gameId: string
): Promise<void> {
  const database = requireDb();

  const achievementsRef =
    achievementsCollection(userId, gameId);

  // Usuwamy wszystkie osiągnięcia gry.

  while (true) {
    const snapshot = await getDocs(
      query(achievementsRef, limit(400))
    );

    if (snapshot.empty) {
      break;
    }

    const batch = writeBatch(database);

    snapshot.docs.forEach((achievement) => {
      batch.delete(achievement.ref);
    });

    await batch.commit();
  }

  // Usuwamy wszystkie mapy gry.

  await deleteAllGameMaps(
    userId,
    gameId
  );

  // Usuwamy dokument gry wraz z roadmapą.

  await deleteDoc(
    gameDocument(userId, gameId)
  );
}

/* SYNCHRONIZACJA BIBLIOTEKI */

export function subscribeToGames(
  userId: string,
  onData: (games: Game[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  let active = true;

  let currentGames: Game[] = [];

  const achievementData =
    new Map<string, Achievement[]>();

  const achievementListeners =
    new Map<string, Unsubscribe>();

  function emitGames() {
    if (!active) return;

    // Czekamy na pierwsze dane wszystkich gier.
    const allReady = currentGames.every(
      (game) => achievementData.has(game.id)
    );

    if (!allReady) return;

    onData(
      currentGames.map((game) => ({
        ...game,
        achievements:
          achievementData.get(game.id) ?? [],
      }))
    );
  }

  const gamesQuery = query(
    gamesCollection(userId),
    orderBy("addedAt", "desc")
  );

  const unsubscribeGames = onSnapshot(
    gamesQuery,
    (snapshot) => {
      if (!active) return;

      currentGames = snapshot.docs.map(
        (gameDoc) => ({
          ...(gameDoc.data() as GameDocument),
          id: gameDoc.id,
          achievements: [],
        })
      );

      const currentIds = new Set(
        currentGames.map((game) => game.id)
      );

      // Usuwamy nasłuchiwanie skasowanych gier.

      achievementListeners.forEach(
        (unsubscribe, gameId) => {
          if (!currentIds.has(gameId)) {
            unsubscribe();

            achievementListeners.delete(gameId);
            achievementData.delete(gameId);
          }
        }
      );

      // Dodajemy nasłuchiwanie nowych gier.

      currentGames.forEach((game) => {
        if (achievementListeners.has(game.id)) {
          return;
        }

        const unsubscribe = onSnapshot(
          achievementsCollection(userId, game.id),

          (achievementSnapshot) => {
            if (!active) return;

            achievementData.set(
              game.id,
              achievementSnapshot.docs.map(
                (achievementDoc) => ({
                  ...(achievementDoc.data() as
                    Omit<Achievement, "id">),

                  id: achievementDoc.id,
                })
              )
            );

            emitGames();
          },

          (error) => {
            if (active) onError(error);
          }
        );

        achievementListeners.set(
          game.id,
          unsubscribe
        );
      });

      emitGames();
    },

    (error) => {
      if (active) onError(error);
    }
  );

  return () => {
    active = false;

    unsubscribeGames();

    achievementListeners.forEach(
      (unsubscribe) => unsubscribe()
    );

    achievementListeners.clear();
    achievementData.clear();
  };
}

/* ZMIANA STATUSU OSIĄGNIĘCIA */

export async function toggleAchievement(
  userId: string,
  gameId: string,
  achievementId: string
): Promise<void> {
  const database = requireDb();

  const reference = doc(
    database,
    "users",
    userId,
    "games",
    gameId,
    "achievements",
    achievementId
  );

  await runTransaction(
    database,
    async (transaction) => {
      const snapshot =
        await transaction.get(reference);

      if (!snapshot.exists()) {
        throw new Error(
          "Nie znaleziono osiągnięcia."
        );
      }

      const completed =
        !snapshot.data().completed;

      transaction.update(reference, {
        completed,

        completedAt: completed
          ? new Date().toISOString()
          : deleteField(),
      });
    }
  );
}
